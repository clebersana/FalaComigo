/**
 * Bolhas Musicais — as regras do jogo, sem tela (para poder testar sem desenhar nada).
 *
 * O jogo tem duas "voltas" de 5 níveis cada, uma depois da outra:
 *   - escala:   níveis 1 e 2 são livres (estourar as bolhas, em qualquer ordem, e ouvir as notas);
 *               nos níveis 3, 4 e 5 é preciso estourar na ordem da escala (Dó Ré Mi... até o Dó agudo);
 *   - parabens: uma música de verdade ("Parabéns pra Você", só a melodia, que é de domínio
 *               público), em 4 trechos. Os níveis 1 a 4 são um trecho cada; o 5 é a música
 *               inteira, um trecho depois do outro.
 *
 * TODA rodada começa com uma DEMONSTRAÇÃO, até nos níveis livres: as bolhas aparecem enfileiradas
 * na ordem certa e acendem uma a uma, cada uma tocando a sua nota (na música, os acordes também
 * aparecem e tocam). Só depois as bolhas são soltas, para ela estourar na mesma ordem (nos níveis
 * livres a ordem mostrada é o exemplo, mas qualquer ordem vale).
 *
 * Na música as bolhas são coloridas (uma cor por nota) e bolhas da mesma nota valem uma pela outra
 * (a melodia repete notas), então a conferência é por cor; na escala cada bolha é uma só.
 *
 * Só a melodia de "Parabéns pra Você" entra aqui: ela é a de "Good Morning to All", publicada em
 * 1893 (atribuída às irmãs Mildred e Patty Hill) e de domínio público. A letra em português tem
 * autoria própria e não é tratada como livre, por isso o jogo não escreve nem canta a letra.
 */

// ─── Notas ──────────────────────────────────────────────────────────────────────────────────

export type NoteId =
  | 'do' | 're' | 'mi' | 'fa' | 'sol' | 'la' | 'si'
  | 'do2' | 're2' | 'mi2' | 'fa2' | 'sol2';

export type PitchClass = 'do' | 're' | 'mi' | 'fa' | 'sol' | 'la' | 'si';

export interface NoteInfo {
  id: NoteId;
  /** Nome falado e escrito na bolha. O Dó grave e o agudo têm o mesmo nome. */
  name: string;
  pitchClass: PitchClass;
  /** Degraus acima do Dó central na escala de Dó (Dó = 0 ... Sol agudo = 11): a altura da nota na tela. */
  step: number;
  /** Frequência em hertz (a mesma usada por gen_xylo.js para gerar o som). */
  hz: number;
  /** Tom da voz ao falar o nome da nota (sobe junto com a escala, de 0.6 a 2.0). */
  speechPitch: number;
}

export const NOTE_INFO: Record<NoteId, NoteInfo> = {
  do:   { id: 'do',   name: 'Dó',  pitchClass: 'do',  step: 0,  hz: 261.63, speechPitch: 0.6 },
  re:   { id: 're',   name: 'Ré',  pitchClass: 're',  step: 1,  hz: 293.66, speechPitch: 0.75 },
  mi:   { id: 'mi',   name: 'Mi',  pitchClass: 'mi',  step: 2,  hz: 329.63, speechPitch: 0.9 },
  fa:   { id: 'fa',   name: 'Fá',  pitchClass: 'fa',  step: 3,  hz: 349.23, speechPitch: 1.05 },
  sol:  { id: 'sol',  name: 'Sol', pitchClass: 'sol', step: 4,  hz: 392.0,  speechPitch: 1.25 },
  la:   { id: 'la',   name: 'Lá',  pitchClass: 'la',  step: 5,  hz: 440.0,  speechPitch: 1.5 },
  si:   { id: 'si',   name: 'Si',  pitchClass: 'si',  step: 6,  hz: 493.88, speechPitch: 1.75 },
  do2:  { id: 'do2',  name: 'Dó',  pitchClass: 'do',  step: 7,  hz: 523.25, speechPitch: 2.0 },
  re2:  { id: 're2',  name: 'Ré',  pitchClass: 're',  step: 8,  hz: 587.33, speechPitch: 2.0 },
  mi2:  { id: 'mi2',  name: 'Mi',  pitchClass: 'mi',  step: 9,  hz: 659.25, speechPitch: 2.0 },
  fa2:  { id: 'fa2',  name: 'Fá',  pitchClass: 'fa',  step: 10, hz: 698.46, speechPitch: 2.0 },
  sol2: { id: 'sol2', name: 'Sol', pitchClass: 'sol', step: 11, hz: 783.99, speechPitch: 2.0 },
};

/** A escala de Dó, do Dó central ao Dó agudo (a ordem em que as bolhas da escala são estouradas). */
export const SCALE: NoteId[] = ['do', 're', 'mi', 'fa', 'sol', 'la', 'si', 'do2'];

/** Desenho de cada bolha da escala. Não é a nota: só ajuda a lembrar qual bolha era qual. */
export const SCALE_SYMBOLS = ['♩', '♪', '♫', '♬', '♭', '♮', '♯', '𝄞'];

// ─── Cores (uma por nota, pastéis; o Dó agudo e o grave usam a mesma cor) ───────────────────────

export interface NoteColor {
  fill: string;
  border: string;
  /** Cor do nome escrito na bolha: bem mais escura que o fundo, para ler com facilidade. */
  text: string;
}

export const NOTE_COLORS: Record<PitchClass, NoteColor> = {
  do:  { fill: '#F9B4BD', border: '#E4798A', text: '#6E2434' }, // rosa
  re:  { fill: '#FAD0A4', border: '#EBA45C', text: '#6E3E0E' }, // laranja
  mi:  { fill: '#F8EBA0', border: '#DCC24A', text: '#5F5009' }, // amarelo
  fa:  { fill: '#B7E4B4', border: '#6FBE6A', text: '#295C2C' }, // verde
  sol: { fill: '#A4E0E3', border: '#52B7BD', text: '#1B5A5F' }, // turquesa
  la:  { fill: '#AFC3F5', border: '#6F8FE0', text: '#27397D' }, // azul
  si:  { fill: '#D2B8F2', border: '#A27ADB', text: '#45287A' }, // violeta
};

// ─── Acordes ────────────────────────────────────────────────────────────────────────────────

export type ChordId = 'C' | 'G7' | 'F';

export interface ChordInfo {
  id: ChordId;
  /** Cifra, como aparece no cartão. */
  label: string;
  name: string;
  /** As notas do acorde, da mais grave para a mais aguda (todas dentro do alcance do xilofone). */
  notes: NoteId[];
}

export const CHORDS: Record<ChordId, ChordInfo> = {
  C:  { id: 'C',  label: 'C',  name: 'Dó maior',        notes: ['do', 'mi', 'sol'] },
  G7: { id: 'G7', label: 'G7', name: 'Sol com sétima',  notes: ['re', 'fa', 'sol', 'si'] },
  F:  { id: 'F',  label: 'F',  name: 'Fá maior',        notes: ['fa', 'la', 'do2'] },
};

// ─── Músicas ────────────────────────────────────────────────────────────────────────────────

export interface SongNote {
  note: NoteId;
  /** Duração em tempos (1 = uma semínima). */
  beats: number;
}

export interface SongPhrase {
  notes: SongNote[];
  /** Os acordes do trecho e em que tempo cada um entra (contado desde o começo do trecho). */
  chords: { chord: ChordId; atBeat: number }[];
}

export interface Song {
  id: string;
  title: string;
  bpm: number;
  phrases: SongPhrase[];
}

/**
 * Parabéns pra Você — só a melodia (domínio público), em Dó maior, do Sol ao Sol agudo. Compasso
 * 3/4: cada trecho começa com duas notas curtinhas (a primeira um pouco mais longa) e termina numa
 * nota longa. Os acordes são os três de sempre: C (Dó), G7 (Sol) e F (Fá).
 */
export const PARABENS: Song = {
  id: 'parabens',
  title: 'Parabéns pra Você',
  bpm: 70,
  phrases: [
    {
      notes: [
        { note: 'sol', beats: 0.75 }, { note: 'sol', beats: 0.25 }, { note: 'la', beats: 1 },
        { note: 'sol', beats: 1 }, { note: 'do2', beats: 1 }, { note: 'si', beats: 2 },
      ],
      chords: [{ chord: 'C', atBeat: 0 }, { chord: 'G7', atBeat: 4 }],
    },
    {
      notes: [
        { note: 'sol', beats: 0.75 }, { note: 'sol', beats: 0.25 }, { note: 'la', beats: 1 },
        { note: 'sol', beats: 1 }, { note: 're2', beats: 1 }, { note: 'do2', beats: 2 },
      ],
      chords: [{ chord: 'G7', atBeat: 0 }, { chord: 'C', atBeat: 4 }],
    },
    {
      notes: [
        { note: 'sol', beats: 0.75 }, { note: 'sol', beats: 0.25 }, { note: 'sol2', beats: 1 },
        { note: 'mi2', beats: 1 }, { note: 'do2', beats: 1 }, { note: 'si', beats: 1 }, { note: 'la', beats: 1 },
      ],
      chords: [{ chord: 'C', atBeat: 0 }, { chord: 'F', atBeat: 4 }],
    },
    {
      notes: [
        { note: 'fa2', beats: 0.75 }, { note: 'fa2', beats: 0.25 }, { note: 'mi2', beats: 1 },
        { note: 'do2', beats: 1 }, { note: 're2', beats: 1 }, { note: 'do2', beats: 3 },
      ],
      chords: [{ chord: 'F', atBeat: 0 }, { chord: 'C', atBeat: 4 }],
    },
  ],
};

/** Todas as notas da música, na ordem em que tocam. */
export function songNotes(song: Song): NoteId[] {
  return song.phrases.flatMap((phrase) => phrase.notes.map((n) => n.note));
}

/** Quantos tempos dura um trecho. */
export function phraseBeats(phrase: SongPhrase): number {
  return phrase.notes.reduce((sum, n) => sum + n.beats, 0);
}

// ─── Voltas e níveis ────────────────────────────────────────────────────────────────────────

export type CycleId = 'escala' | 'parabens';

/** As voltas do jogo, na ordem. Para ganhar outra música, basta uma nova volta aqui e em songForCycle. */
export const CYCLES: CycleId[] = ['escala', 'parabens'];

export const LEVEL_COUNT = 5;

export function clampLevel(level: number): number {
  const n = Math.round(level);
  if (!Number.isFinite(n)) return 1;
  return Math.min(LEVEL_COUNT, Math.max(1, n));
}

/** Na trilha, cada volta completa de 10 dias usa a volta seguinte do jogo: 1ª escala, 2ª música, 3ª escala... */
export function cycleIndexForLap(lap: number): number {
  const n = Math.floor(lap);
  if (!Number.isFinite(n) || n < 0) return 0;
  return n % CYCLES.length;
}

/** Aceita o nome da volta vindo da URL (?ciclo=parabens). Qualquer outra coisa vale a escala. */
export function cycleIndexFromParam(param: unknown): number {
  const value = Array.isArray(param) ? param[0] : param;
  const index = CYCLES.findIndex((c) => c === value);
  return index < 0 ? 0 : index;
}

export function songForCycle(cycle: CycleId): Song | null {
  return cycle === 'parabens' ? PARABENS : null;
}

/** Uma rodada: o que aparece, em que ordem, e como ela é apresentada. */
export interface RoundSpec {
  cycle: CycleId;
  level: number;
  /** 0 = primeira rodada do nível. */
  roundIndex: number;
  /** 'livre': estourar em qualquer ordem. 'ordem': na ordem da sequência. */
  kind: 'livre' | 'ordem';
  /** Na ordem: a sequência a seguir. No livre: as notas que aparecem (e que a demonstração mostra). */
  steps: SongNote[];
  /** Bolhas coloridas (uma cor por nota) com o nome da nota escrito. */
  colored: boolean;
  /** 'nota': cada bolha é única. 'cor': bolhas da mesma nota valem uma pela outra. */
  matchBy: 'nota' | 'cor';
  /** Duração de um tempo na demonstração, em milissegundos. */
  beatMs: number;
  chords: { chord: ChordId; atBeat: number }[];
  songTitle?: string;
  /** Qual trecho da música é este (0 = primeiro) e quantos trechos ela tem. */
  part?: { index: number; total: number };
}

export interface LevelPlan {
  cycle: CycleId;
  level: number;
  rounds: RoundSpec[];
}

const SCALE_BEAT_MS = 700;

interface ScaleLevel {
  rounds: number;
  notes: number;
  ordered: boolean;
}

const SCALE_LEVELS: ScaleLevel[] = [
  { rounds: 1, notes: 3, ordered: false },
  { rounds: 2, notes: 5, ordered: false },
  { rounds: 2, notes: 3, ordered: true },
  { rounds: 2, notes: 5, ordered: true },
  { rounds: 1, notes: 8, ordered: true },
];

function scaleRounds(level: number): RoundSpec[] {
  const def = SCALE_LEVELS[level - 1];
  return Array.from({ length: def.rounds }, (_, roundIndex) => ({
    cycle: 'escala' as const,
    level,
    roundIndex,
    kind: def.ordered ? ('ordem' as const) : ('livre' as const),
    steps: SCALE.slice(0, def.notes).map((note) => ({ note, beats: 1 })),
    colored: false,
    matchBy: 'nota' as const,
    beatMs: SCALE_BEAT_MS,
    chords: [],
  }));
}

function songRounds(song: Song, cycle: CycleId, level: number): RoundSpec[] {
  const total = song.phrases.length;
  // Níveis 1 a 4: um trecho cada. Nível 5: a música inteira, um trecho depois do outro.
  const phraseIndexes = level <= total ? [level - 1] : song.phrases.map((_, i) => i);
  return phraseIndexes.map((phraseIndex, roundIndex) => ({
    cycle,
    level,
    roundIndex,
    kind: 'ordem' as const,
    steps: song.phrases[phraseIndex].notes,
    colored: true,
    matchBy: 'cor' as const,
    beatMs: Math.round(60000 / song.bpm),
    chords: song.phrases[phraseIndex].chords,
    songTitle: song.title,
    part: { index: phraseIndex, total },
  }));
}

export function levelPlan(cycle: CycleId, level: number): LevelPlan {
  const lvl = clampLevel(level);
  const song = songForCycle(cycle);
  return { cycle, level: lvl, rounds: song ? songRounds(song, cycle, lvl) : scaleRounds(lvl) };
}

// ─── Conferir o que ela estourou ────────────────────────────────────────────────────────────

/** Identidade de uma bolha para a conferência: na música vale a cor (a nota), na escala a nota exata. */
export function bubbleKey(spec: RoundSpec, note: NoteId): string {
  return spec.matchBy === 'cor' ? NOTE_INFO[note].pitchClass : note;
}

/** A bolha estourada é a que a sequência pede agora? */
export function isExpectedBubble(spec: RoundSpec, expectedIndex: number, key: string): boolean {
  const step = spec.steps[expectedIndex];
  return !!step && bubbleKey(spec, step.note) === key;
}

// ─── A demonstração (quando cada coisa acende e toca) ───────────────────────────────────────────

export type DemoEvent =
  | { at: number; type: 'note'; index: number; note: NoteId; holdMs: number }
  | { at: number; type: 'chord'; index: number; chord: ChordId }
  | { at: number; type: 'end' };

/** Pausa antes da primeira nota: dá tempo de olhar as bolhas enfileiradas e de a fala "Escute..." terminar. */
export const DEMO_LEAD_MS = 1800;
/** Pausa depois da última nota, antes de soltar as bolhas. */
export const DEMO_TAIL_MS = 900;
/** A última nota não segura a demonstração por mais que isso (o som do xilofone já se apagou). */
const MAX_LAST_HOLD_MS = 1400;

const EVENT_ORDER = { chord: 0, note: 1, end: 2 } as const;

function sortEvents(events: DemoEvent[]): DemoEvent[] {
  return events.sort((a, b) => a.at - b.at || EVENT_ORDER[a.type] - EVENT_ORDER[b.type]);
}

/** Quando cada bolha acende (e a nota toca), quando cada acorde entra, e quando as bolhas são soltas. */
export function buildDemoTimeline(spec: RoundSpec, leadMs = DEMO_LEAD_MS, tailMs = DEMO_TAIL_MS): DemoEvent[] {
  const events: DemoEvent[] = [];
  let beat = 0;
  let lastStart = leadMs;
  let lastHold = 0;

  spec.steps.forEach((step, index) => {
    const at = Math.round(leadMs + beat * spec.beatMs);
    const holdMs = Math.round(step.beats * spec.beatMs);
    events.push({ at, type: 'note', index, note: step.note, holdMs });
    lastStart = at;
    lastHold = holdMs;
    beat += step.beats;
  });

  spec.chords.forEach((c, index) => {
    events.push({ at: Math.round(leadMs + c.atBeat * spec.beatMs), type: 'chord', index, chord: c.chord });
  });

  events.push({ at: lastStart + Math.min(lastHold, MAX_LAST_HOLD_MS) + tailMs, type: 'end' });
  return sortEvents(events);
}

/** A música inteira, do começo ao fim (usada na comemoração final). Os índices contam as notas da música toda. */
export function buildSongTimeline(song: Song, leadMs = 800): DemoEvent[] {
  const beatMs = 60000 / song.bpm;
  const events: DemoEvent[] = [];
  let beat = 0;
  let noteIndex = 0;
  let chordIndex = 0;
  let lastStart = leadMs;
  let lastHold = 0;

  song.phrases.forEach((phrase) => {
    phrase.chords.forEach((c) => {
      events.push({ at: Math.round(leadMs + (beat + c.atBeat) * beatMs), type: 'chord', index: chordIndex++, chord: c.chord });
    });
    phrase.notes.forEach((n) => {
      const at = Math.round(leadMs + beat * beatMs);
      const holdMs = Math.round(n.beats * beatMs);
      events.push({ at, type: 'note', index: noteIndex++, note: n.note, holdMs });
      lastStart = at;
      lastHold = holdMs;
      beat += n.beats;
    });
  });

  events.push({ at: lastStart + Math.min(lastHold, MAX_LAST_HOLD_MS), type: 'end' });
  return sortEvents(events);
}

// ─── Onde cada bolha fica na demonstração ───────────────────────────────────────────────────────

export interface LineUpLayout {
  /** Diâmetro das bolhas. */
  size: number;
  /** Canto superior esquerdo de cada bolha dentro da área de jogo, na ordem da sequência. */
  items: { x: number; y: number }[];
}

export interface LineUpOptions {
  maxSize?: number;
  minSize?: number;
  margin?: number;
  /** Espaço livre no alto da área (para os cartões dos acordes). */
  topReserve?: number;
  /** Folga mínima entre duas bolhas. */
  gap?: number;
}

/**
 * Enfileira as bolhas da esquerda para a direita, na ordem da sequência, cada uma na altura da sua
 * nota (as mais agudas ficam mais no alto). Assim a escala vira uma escadinha que sobe e a música
 * desenha o seu "morrinho". O maior tamanho em que nenhuma bolha encosta na outra é o escolhido.
 */
export function layoutLineUp(
  notes: NoteId[],
  area: { width: number; height: number },
  options: LineUpOptions = {},
): LineUpLayout {
  const n = notes.length;
  const margin = options.margin ?? 4;
  const gap = options.gap ?? 2;
  const minSize = options.minSize ?? 40;
  const maxSize = options.maxSize ?? (n <= 3 ? 100 : n <= 5 ? 88 : 80);
  const topReserve = options.topReserve ?? 0;

  const steps = notes.map((note) => NOTE_INFO[note].step);
  const low = Math.min(...steps);
  const range = Math.max(...steps) - low;

  const build = (size: number): LineUpLayout => {
    const dx = n > 1 ? (area.width - 2 * margin - size) / (n - 1) : 0;
    const top = margin + topReserve;
    const spanY = Math.max(0, area.height - margin - top - size);
    const dy = range > 0 ? Math.min(spanY / range, size * 1.1) : 0;
    const rise = dy * range;
    const lowestTop = top + (spanY - rise) / 2 + rise;
    return {
      size,
      items: steps.map((step, i) => ({
        x: n > 1 ? margin + i * dx : (area.width - size) / 2,
        y: lowestTop - (step - low) * dy,
      })),
    };
  };

  const separated = (layout: LineUpLayout) => {
    for (let i = 0; i < layout.items.length; i++) {
      for (let j = i + 1; j < layout.items.length; j++) {
        const d = Math.hypot(layout.items[i].x - layout.items[j].x, layout.items[i].y - layout.items[j].y);
        if (d < layout.size + gap) return false;
      }
    }
    return true;
  };

  for (let size = maxSize; size > minSize; size -= 2) {
    const layout = build(size);
    if (separated(layout)) return layout;
  }
  return build(minSize);
}
