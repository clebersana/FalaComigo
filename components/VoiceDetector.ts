/**
 * Detector de voz: decide se a criança fez um som, a partir do volume do microfone.
 *
 * Importante: ele NÃO reconhece qual vogal foi dita (isso não é confiável em voz de criança).
 * Ele só percebe "houve um som de voz, e durou o suficiente". Por isso o jogo premia qualquer
 * vocalização primeiro, e só depois exige sons mais longos.
 *
 * Como funciona:
 * 1. Nos primeiros instantes ouvindo (calibração) ele mede o barulho do ambiente (TV, ventilador,
 *    o eco da fala do próprio app) e guarda como "piso".
 * 2. Depois, tudo que passar do piso por uma margem conta como voz. O piso acompanha o ambiente:
 *    desce rápido e sobe devagar, e só sobe quando não há voz.
 * 3. A voz precisa durar `minVoiceMs` (pausas curtas dentro do mesmo som são toleradas), então
 *    palmas, batidas e estalos não contam.
 */

export interface VoiceDetectorOptions {
  /** Tempo inicial só para medir o ambiente. */
  calibrationMs?: number;
  /** Quantos dB acima do piso um som precisa ter para contar como voz. */
  marginDb?: number;
  /** Duração mínima do som para disparar. */
  minVoiceMs?: number;
  /** Pausa máxima dentro de um mesmo som. */
  maxGapMs?: number;
  /** Folga para o som não "piscar" quando oscila perto do limite. */
  hysteresisDb?: number;
  /** Nunca trata como voz nada abaixo disso (dBFS). */
  absoluteMinDb?: number;
  /** Velocidade com que o piso sobe quando o ambiente fica mais barulhento (dB por segundo). */
  floorRiseDbPerSec?: number;
}

export interface VoiceFrame {
  /** Ainda medindo o ambiente: nada dispara. */
  calibrating: boolean;
  /** Há voz agora. */
  voiced: boolean;
  /** Intensidade de 0 a 1, para a tecla acender conforme ela fala. */
  level: number;
  /** Há quanto tempo (ms) o som atual já dura. */
  voicedMs: number;
  /** Verdadeiro uma única vez: no instante em que o som atingiu a duração mínima. */
  triggered: boolean;
}

export interface VoiceDetector {
  push(levelDb: number, nowMs: number): VoiceFrame;
  reset(): void;
}

const DEFAULTS: Required<VoiceDetectorOptions> = {
  calibrationMs: 600,
  marginDb: 10,
  minVoiceMs: 300,
  maxGapMs: 150,
  hysteresisDb: 3,
  absoluteMinDb: -55,
  floorRiseDbPerSec: 3,
};

const LEVEL_RANGE_DB = 28;

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return -100;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(p * (sorted.length - 1))));
  return sorted[idx];
}

export function createVoiceDetector(options: VoiceDetectorOptions = {}): VoiceDetector {
  const cfg = { ...DEFAULTS, ...options };

  let startMs: number | null = null;
  let lastMs: number | null = null;
  let calibration: number[] = [];
  let floor: number | null = null;
  let voicedSince: number | null = null;
  let lastVoicedAt = 0;
  let voicedNow = false;
  let alreadyTriggered = false;

  const reset = () => {
    startMs = null;
    lastMs = null;
    calibration = [];
    floor = null;
    voicedSince = null;
    lastVoicedAt = 0;
    voicedNow = false;
    alreadyTriggered = false;
  };

  const push = (levelDb: number, nowMs: number): VoiceFrame => {
    const db = Number.isFinite(levelDb) ? levelDb : -100;
    if (startMs === null) startMs = nowMs;
    const dt = lastMs === null ? 0 : Math.max(0, nowMs - lastMs);
    lastMs = nowMs;

    // 1) Calibração: usa um percentil baixo, assim um som no meio da medição não vira "ambiente".
    if (floor === null) {
      calibration.push(db);
      if (nowMs - startMs < cfg.calibrationMs) {
        return { calibrating: true, voiced: false, level: 0, voicedMs: 0, triggered: false };
      }
      floor = percentile([...calibration].sort((a, b) => a - b), 0.3);
    }

    // 2) O piso desce na hora e sobe devagar, e só sobe enquanto não há voz.
    if (db < floor) {
      floor = db;
    } else if (!voicedNow && dt > 0) {
      floor = Math.min(db, floor + (cfg.floorRiseDbPerSec * dt) / 1000);
    }

    // 3) Limite de voz, com folga (histerese) para quem já está falando.
    const threshold = Math.max(floor + cfg.marginDb, cfg.absoluteMinDb);
    const isVoice = db >= (voicedNow ? threshold - cfg.hysteresisDb : threshold);

    if (isVoice) {
      if (voicedSince === null) voicedSince = nowMs;
      lastVoicedAt = nowMs;
      voicedNow = true;
    } else {
      voicedNow = false;
      if (voicedSince !== null && nowMs - lastVoicedAt > cfg.maxGapMs) {
        voicedSince = null; // a pausa foi longa: era outro som
      }
    }

    const voicedMs = voicedSince === null ? 0 : lastVoicedAt - voicedSince;
    let triggered = false;
    if (!alreadyTriggered && voicedSince !== null && voicedMs >= cfg.minVoiceMs) {
      alreadyTriggered = true;
      triggered = true;
    }

    const level = Math.min(1, Math.max(0, (db - (floor + 3)) / LEVEL_RANGE_DB));
    return { calibrating: false, voiced: voicedNow, level, voicedMs, triggered };
  };

  return { push, reset };
}

/**
 * Nível (dBFS, de -100 a 0) de um bloco de áudio PCM do microfone.
 * `int16`: amostras de 16 bits com sinal; `float32`: amostras entre -1 e 1.
 */
export function levelDbFromPcm(data: ArrayBuffer, encoding: 'int16' | 'float32'): number {
  const bytesPerSample = encoding === 'int16' ? 2 : 4;
  if (!data || data.byteLength < bytesPerSample) return -100;

  const count = Math.floor(data.byteLength / bytesPerSample);
  const samples = encoding === 'int16' ? new Int16Array(data, 0, count) : new Float32Array(data, 0, count);
  const scale = encoding === 'int16' ? 32768 : 1;

  let sum = 0;
  for (let i = 0; i < count; i++) {
    const s = samples[i] / scale;
    sum += s * s;
  }
  const rms = Math.sqrt(sum / count);
  if (rms <= 0) return -100;
  return Math.max(-100, Math.min(0, 20 * Math.log10(rms)));
}
