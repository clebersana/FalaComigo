/**
 * Piano das Boquinhas — conteúdo e progressão.
 *
 * O jogo tem 5 teclas coloridas, uma por vogal (A, E, I, O, U). Cada "família de sons"
 * ocupa as 5 teclas com 5 sílabas: na primeira são só as vogais; depois entram as
 * consoantes aos poucos (P/B/M, N/NH, T/D/L, F/V/S/Z, CH/J/LH, R...), sempre na ordem
 * articulatória recomendada pela fonoaudiologia (do som mais visível para o menos visível).
 *
 * A ordem das teclas é sempre A-E-I-O-U e a última letra de cada sílaba diz qual é a vogal
 * da tecla (Pa → A, Pe → E, Pi → I, Pó → O, Pu → U). Isso é conferido em teste.
 */

export type VowelKey = 'a' | 'e' | 'i' | 'o' | 'u';

export interface PianoKeyDef {
  vowel: VowelKey;
  /** Cor fixa da tecla: nunca muda de lugar nem de cor, para ela aprender "a tecla vermelha é o A". */
  color: string;
  colorDeep: string;
  colorLight: string;
  /** Nome da cor, para as frases ("tecla vermelha"). */
  colorName: string;
  /** Nota da tecla. Escala pentatônica (Dó Ré Mi Sol Lá): qualquer combinação soa bem. */
  note: 'Dó' | 'Ré' | 'Mi' | 'Sol' | 'Lá';
}

export const PIANO_KEYS: readonly PianoKeyDef[] = [
  { vowel: 'a', color: '#E4606D', colorDeep: '#B63D4B', colorLight: '#FBE3E6', colorName: 'vermelha', note: 'Dó' },
  { vowel: 'e', color: '#F0A04B', colorDeep: '#C27A25', colorLight: '#FDEBD3', colorName: 'laranja', note: 'Ré' },
  { vowel: 'i', color: '#6FAE72', colorDeep: '#4A8650', colorLight: '#E3F1E3', colorName: 'verde', note: 'Mi' },
  { vowel: 'o', color: '#5B7FC4', colorDeep: '#3D5A9E', colorLight: '#E3EAF8', colorName: 'azul', note: 'Sol' },
  { vowel: 'u', color: '#9A82C9', colorDeep: '#6B4FA0', colorLight: '#EDE7F6', colorName: 'roxa', note: 'Lá' },
];

export const KEY_COUNT = PIANO_KEYS.length;

export interface PhonologicalSublevel {
  id: string;
  name: string;
  category: string;
  /** Uma sílaba (ou vogal) para cada tecla, na ordem A-E-I-O-U. */
  syllables: [string, string, string, string, string];
}

export interface PhonologicalCategory {
  id: string;
  title: string;
  description: string;
  icon: string;
  sublevels: PhonologicalSublevel[];
}

/**
 * Ordem Fonoaudiológica de Desenvolvimento Articulatório:
 * 1. Vogais Puras (A, E, I, O, U)
 * 2. Bilabiais (P, B, M)
 * 3. Nasais (N, NH)
 * 4. Língua-Dentais (T, D, L)
 * 5. Fricativas (F, V, S, Z)
 * 6. Palatais (CH/X, J/G, LH)
 * 7. Vibrantes/Tepe (R Brando, RR Forte, Grupos com R)
 */
export const BOQUINHAS_PROGRESSION: PhonologicalCategory[] = [
  {
    id: 'vogais',
    title: '1. Vogais Puras',
    description: 'O som base das vogais: uma boquinha para cada tecla',
    icon: '🗣️',
    sublevels: [
      {
        id: 'vogais_base',
        name: 'Vogais (A-E-I-O-U)',
        category: 'Vogais Puras',
        syllables: ['A', 'E', 'I', 'O', 'U'],
      },
    ],
  },
  {
    id: 'bilabiais',
    title: '2. Consonantes Bilabiais',
    description: 'Sons produzidos juntando os lábios (P, B, M)',
    icon: '👄',
    sublevels: [
      { id: 'p', name: 'Família do P (PA - PE - PI - PÓ - PU)', category: 'Bilabiais', syllables: ['Pa', 'Pe', 'Pi', 'Pó', 'Pu'] },
      { id: 'b', name: 'Família do B (BA - BE - BI - BO - BU)', category: 'Bilabiais', syllables: ['Ba', 'Be', 'Bi', 'Bo', 'Bu'] },
      { id: 'm', name: 'Família do M (MA - ME - MI - MO - MU)', category: 'Bilabiais', syllables: ['Ma', 'Me', 'Mi', 'Mo', 'Mu'] },
    ],
  },
  {
    id: 'nasais',
    title: '3. Consonantes Nasais',
    description: 'Sons ressonados pelo nariz (N, NH)',
    icon: '👃',
    sublevels: [
      { id: 'n', name: 'Família do N (NA - NE - NI - NO - NU)', category: 'Nasais', syllables: ['Na', 'Ne', 'Ni', 'No', 'Nu'] },
      { id: 'nh', name: 'Família do NH (NHA - NHE - NHI - NHO - NHU)', category: 'Nasais', syllables: ['Nha', 'Nhe', 'Nhi', 'Nho', 'Nhu'] },
    ],
  },
  {
    id: 'lingua_dentais',
    title: '4. Consonantes Língua-Dentais',
    description: 'Sons da língua nos dentes (T, D, L)',
    icon: '🦷',
    sublevels: [
      { id: 't', name: 'Família do T (TA - TE - TI - TÓ - TU)', category: 'Língua-Dentais', syllables: ['Ta', 'Te', 'Ti', 'Tó', 'Tu'] },
      { id: 'd', name: 'Família do D (DA - DE - DI - DO - DU)', category: 'Língua-Dentais', syllables: ['Da', 'De', 'Di', 'Do', 'Du'] },
      { id: 'l', name: 'Família do L (LA - LE - LI - LO - LU)', category: 'Língua-Dentais', syllables: ['La', 'Le', 'Li', 'Lo', 'Lu'] },
    ],
  },
  {
    id: 'fricativas',
    title: '5. Consonantes Fricativas',
    description: 'Sons de passagem de ar assoprado (F, V, S, Z)',
    icon: '💨',
    sublevels: [
      { id: 'f', name: 'Família do F (FA - FE - FI - FO - FU)', category: 'Fricativas', syllables: ['Fa', 'Fe', 'Fi', 'Fo', 'Fu'] },
      { id: 'v', name: 'Família do V (VA - VE - VI - VO - VU)', category: 'Fricativas', syllables: ['Va', 'Ve', 'Vi', 'Vo', 'Vu'] },
      { id: 's', name: 'Família do S (SA - SE - SI - SO - SU)', category: 'Fricativas', syllables: ['Sa', 'Se', 'Si', 'So', 'Su'] },
      { id: 'z', name: 'Família do Z (ZA - ZE - ZI - ZO - ZU)', category: 'Fricativas', syllables: ['Za', 'Ze', 'Zi', 'Zo', 'Zu'] },
    ],
  },
  {
    id: 'palatais',
    title: '6. Consonantes Palatais',
    description: 'Sons produzidos no céu da boca (CH/X, J/G, LH)',
    icon: '✨',
    sublevels: [
      { id: 'ch', name: 'Família do CH / X (CHA - CHE - CHI - CHO - CHU)', category: 'Palatais', syllables: ['Cha', 'Che', 'Chi', 'Cho', 'Chu'] },
      { id: 'j', name: 'Família do J / G (JA - JE - JI - JO - JU)', category: 'Palatais', syllables: ['Ja', 'Je', 'Ji', 'Jo', 'Ju'] },
      { id: 'lh', name: 'Família do LH (LHA - LHE - LHI - LHO - LHU)', category: 'Palatais', syllables: ['Lha', 'Lhe', 'Lhi', 'Lho', 'Lhu'] },
    ],
  },
  {
    id: 'erres',
    title: "7. Vibrantes e Tepe (Os R's)",
    description: 'Sons de vibração da língua e garganta (R, RR, PR, BR...)',
    icon: '🦁',
    sublevels: [
      { id: 'r_brando', name: 'Família do R Brando (RA - RE - RI - RO - RU)', category: 'Vibrantes (R)', syllables: ['Ra', 'Re', 'Ri', 'Ro', 'Ru'] },
      { id: 'rr_forte', name: 'Família do RR Forte (RRA - RRE - RRI - RRO - RRU)', category: 'Vibrantes (R)', syllables: ['RRa', 'RRe', 'RRi', 'RRo', 'RRu'] },
      { id: 'pr_grupo', name: 'Encontro PR (PRA - PRE - PRI - PRO - PRU)', category: 'Vibrantes (R)', syllables: ['Pra', 'Pre', 'Pri', 'Pro', 'Pru'] },
      { id: 'br_grupo', name: 'Encontro BR (BRA - BRE - BRI - BRO - BRU)', category: 'Vibrantes (R)', syllables: ['Bra', 'Bre', 'Bri', 'Bro', 'Bru'] },
    ],
  },
];

// ─────────────────────────────────────────────────────────────
// Posição do jogador na progressão
// ─────────────────────────────────────────────────────────────

/** Etapas de ajuda: a cada vez que ela completa as 5 teclas, a ajuda diminui. */
export const HELP_STAGES = [1, 2, 3] as const;
export type HelpStage = (typeof HELP_STAGES)[number];

export interface FlatSublevel {
  /** Posição na lista completa (0 = vogais). */
  index: number;
  categoryIndex: number;
  sublevelIndex: number;
  category: PhonologicalCategory;
  sublevel: PhonologicalSublevel;
}

/** Todas as famílias de sons em fila, na ordem em que o jogo apresenta. */
export const FLAT_SUBLEVELS: FlatSublevel[] = [];
BOQUINHAS_PROGRESSION.forEach((category, categoryIndex) => {
  category.sublevels.forEach((sublevel, sublevelIndex) => {
    FLAT_SUBLEVELS.push({ index: FLAT_SUBLEVELS.length, categoryIndex, sublevelIndex, category, sublevel });
  });
});

export interface BoquinhasProgress {
  /** Posição em FLAT_SUBLEVELS. */
  position: number;
  stage: HelpStage;
}

export const INITIAL_PROGRESS: BoquinhasProgress = { position: 0, stage: 1 };

/** Garante que um valor salvo (ou digitado) vira uma posição válida. */
export function sanitizeProgress(raw: unknown): BoquinhasProgress {
  const value = (raw ?? {}) as Partial<BoquinhasProgress>;
  const position = Number.isInteger(value.position)
    ? Math.min(Math.max(value.position as number, 0), FLAT_SUBLEVELS.length - 1)
    : 0;
  const stage = value.stage === 2 || value.stage === 3 ? value.stage : 1;
  return { position, stage };
}

/**
 * Depois de completar as 5 teclas: a ajuda diminui (etapa 1 → 2 → 3) e, completadas as três
 * etapas, entra a próxima família de sons. Na última família o jogo fica repetindo a etapa 3.
 */
export function advanceProgress(progress: BoquinhasProgress): BoquinhasProgress {
  if (progress.stage < 3) {
    return { position: progress.position, stage: (progress.stage + 1) as HelpStage };
  }
  if (progress.position < FLAT_SUBLEVELS.length - 1) {
    return { position: progress.position + 1, stage: 1 };
  }
  return { position: progress.position, stage: 3 };
}
