import { createVoiceDetector, levelDbFromPcm, VoiceFrame } from '../components/VoiceDetector';

const STEP = 100; // o app recebe um bloco de áudio a cada ~100 ms

function run(levels: number[], options = {}, startMs = 0): VoiceFrame[] {
  const detector = createVoiceDetector(options);
  return levels.map((db, i) => detector.push(db, startMs + i * STEP));
}

const repeat = (db: number, times: number) => Array.from({ length: times }, () => db);
const triggers = (frames: VoiceFrame[]) => frames.filter((f) => f.triggered).length;

describe('VoiceDetector', () => {
  it('silêncio e barulho constante de ambiente nunca disparam', () => {
    expect(triggers(run(repeat(-60, 50)))).toBe(0);
    // TV ligada ao fundo: -35 dB com variação de ±2 dB
    const tv = Array.from({ length: 80 }, (_, i) => -35 + (i % 2 === 0 ? 2 : -2));
    expect(triggers(run(tv))).toBe(0);
  });

  it('um som de voz depois do silêncio dispara uma única vez', () => {
    const frames = run([...repeat(-60, 8), ...repeat(-25, 10), ...repeat(-60, 5)]);
    expect(triggers(frames)).toBe(1);
    // dispara quando o som completa 300 ms (4 blocos de 100 ms depois do primeiro)
    const at = frames.findIndex((f) => f.triggered);
    expect(at).toBe(8 + 3);
  });

  it('palma ou batida (som curtíssimo) não conta', () => {
    expect(triggers(run([...repeat(-60, 8), -8, ...repeat(-60, 10)]))).toBe(0);
    expect(triggers(run([...repeat(-60, 8), -8, -8, ...repeat(-60, 10)]))).toBe(0);
  });

  it('pausa curta no meio do mesmo som é tolerada', () => {
    const frames = run([...repeat(-60, 8), -25, -25, -60, -25, -25, ...repeat(-60, 5)]);
    expect(triggers(frames)).toBe(1);
  });

  it('pausa longa separa dois sons curtos: nenhum dos dois dispara', () => {
    const frames = run([...repeat(-60, 8), -25, -25, -60, -60, -60, -25, -25, ...repeat(-60, 5)]);
    expect(triggers(frames)).toBe(0);
  });

  it('em ambiente mais barulhento a voz precisa passar do ambiente, não de um valor fixo', () => {
    const noisy = repeat(-35, 8);
    expect(triggers(run([...noisy, ...repeat(-33, 10)]))).toBe(0); // quase igual ao ambiente
    expect(triggers(run([...noisy, ...repeat(-20, 10)]))).toBe(1); // 15 dB acima
  });

  it('acompanha um ambiente que vai ficando mais barulhento aos poucos', () => {
    // sobe 2 dB por segundo: de -50 para -40 em 5 s
    const rising = Array.from({ length: 60 }, (_, i) => (i < 8 ? -50 : -50 + ((i - 8) * STEP * 2) / 1000));
    expect(triggers(run(rising))).toBe(0);
  });

  it('som abaixo do mínimo absoluto nunca é voz, mesmo com ambiente silencioso', () => {
    expect(triggers(run([...repeat(-90, 8), ...repeat(-70, 20)]))).toBe(0);
  });

  it('durante a calibração nada dispara', () => {
    const frames = run(repeat(-20, 6));
    expect(frames.every((f) => f.calibrating && !f.triggered)).toBe(true);
  });

  it('o nível (0 a 1) acompanha a voz, para a tecla acender', () => {
    const frames = run([...repeat(-60, 8), -60, -40, -30, -20]);
    const tail = frames.slice(-4).map((f) => f.level);
    expect(tail[0]).toBe(0);
    expect(tail[1]).toBeLessThan(tail[2]);
    expect(tail[2]).toBeLessThan(tail[3]);
    expect(tail[3]).toBeLessThanOrEqual(1);
  });

  it('reset() libera para detectar de novo', () => {
    const detector = createVoiceDetector();
    const feed = (levels: number[]) => levels.map((db, i) => detector.push(db, i * STEP));
    expect(triggers(feed([...repeat(-60, 8), ...repeat(-25, 6)]))).toBe(1);
    detector.reset();
    expect(triggers(feed([...repeat(-60, 8), ...repeat(-25, 6)]))).toBe(1);
  });

  it('exigir sons mais longos (etapas avançadas) adia o disparo', () => {
    const speech = [...repeat(-60, 8), ...repeat(-25, 10)];
    const quick = run(speech, { minVoiceMs: 250 }).findIndex((f) => f.triggered);
    const slow = run(speech, { minVoiceMs: 600 }).findIndex((f) => f.triggered);
    expect(quick).toBeGreaterThan(-1);
    expect(slow).toBeGreaterThan(quick);
  });
});

describe('levelDbFromPcm', () => {
  const sine = (amplitude: number, n = 1600) => Array.from({ length: n }, (_, i) => amplitude * Math.sin((2 * Math.PI * 440 * i) / 16000));

  it('int16: onda de meia escala vale cerca de -9 dBFS', () => {
    const data = new Int16Array(sine(16384)).buffer;
    expect(levelDbFromPcm(data, 'int16')).toBeCloseTo(-9.03, 1);
  });

  it('float32: onda de 0,1 de amplitude vale cerca de -23 dBFS', () => {
    const data = new Float32Array(sine(0.1)).buffer;
    expect(levelDbFromPcm(data, 'float32')).toBeCloseTo(-23.0, 1);
  });

  it('silêncio digital e blocos vazios valem -100', () => {
    expect(levelDbFromPcm(new Int16Array(800).buffer, 'int16')).toBe(-100);
    expect(levelDbFromPcm(new ArrayBuffer(0), 'float32')).toBe(-100);
  });
});
