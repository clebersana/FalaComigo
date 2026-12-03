import { FingerKey } from '../components/HandGameSvg';

export interface PhonologicalSublevel {
  id: string;
  name: string;
  category: string;
  vowelsMap: Record<FingerKey, string>;
  soundKeys?: Record<FingerKey, string>;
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
export const HAND_GAME_PROGRESSION: PhonologicalCategory[] = [
  {
    id: 'vogais',
    title: '1. Vogais Puras',
    description: 'Som base das vogais em cada dedinho',
    icon: '🗣️',
    sublevels: [
      {
        id: 'vogais_base',
        name: 'Vogais (A-E-I-O-U)',
        category: 'Vogais Puras',
        vowelsMap: {
          indicador: 'A',
          medio: 'E',
          anelar: 'I',
          mindinho: 'O',
          polegar: 'U',
        },
      },
    ],
  },
  {
    id: 'bilabiais',
    title: '2. Consonantes Bilabiais',
    description: 'Sons produzidos juntando os lábios (P, B, M)',
    icon: '👄',
    sublevels: [
      {
        id: 'p',
        name: 'Família do P (PA - PE - PI - PÓ - PU)',
        category: 'Bilabiais',
        vowelsMap: { indicador: 'Pa', medio: 'Pe', anelar: 'Pi', mindinho: 'Pó', polegar: 'Pu' },
      },
      {
        id: 'b',
        name: 'Família do B (BA - BE - BI - BO - BU)',
        category: 'Bilabiais',
        vowelsMap: { indicador: 'Ba', medio: 'Be', anelar: 'Bi', mindinho: 'Bo', polegar: 'Bu' },
      },
      {
        id: 'm',
        name: 'Família do M (MA - ME - MI - MO - MU)',
        category: 'Bilabiais',
        vowelsMap: { indicador: 'Ma', medio: 'Me', anelar: 'Mi', mindinho: 'Mo', polegar: 'Mu' },
      },
    ],
  },
  {
    id: 'nasais',
    title: '3. Consonantes Nasais',
    description: 'Sons ressonados pelo nariz (N, NH)',
    icon: '👃',
    sublevels: [
      {
        id: 'n',
        name: 'Família do N (NA - NE - NI - NO - NU)',
        category: 'Nasais',
        vowelsMap: { indicador: 'Na', medio: 'Ne', anelar: 'Ni', mindinho: 'No', polegar: 'Nu' },
      },
      {
        id: 'nh',
        name: 'Família do NH (NHA - NHE - NHI - NHO - NHU)',
        category: 'Nasais',
        vowelsMap: { indicador: 'Nha', medio: 'Nhe', anelar: 'Nhi', mindinho: 'Nho', polegar: 'Nhu' },
      },
    ],
  },
  {
    id: 'lingua_dentais',
    title: '4. Consonantes Língua-Dentais',
    description: 'Sons da língua nos dentes (T, D, L)',
    icon: '🦷',
    sublevels: [
      {
        id: 't',
        name: 'Família do T (TA - TE - TI - TÓ - TU)',
        category: 'Língua-Dentais',
        vowelsMap: { indicador: 'Ta', medio: 'Te', anelar: 'Ti', mindinho: 'Tó', polegar: 'Tu' },
      },
      {
        id: 'd',
        name: 'Família do D (DA - DE - DI - DO - DU)',
        category: 'Língua-Dentais',
        vowelsMap: { indicador: 'Da', medio: 'De', anelar: 'Di', mindinho: 'Do', polegar: 'Du' },
      },
      {
        id: 'l',
        name: 'Família do L (LA - LE - LI - LO - LU)',
        category: 'Língua-Dentais',
        vowelsMap: { indicador: 'La', medio: 'Le', anelar: 'Li', mindinho: 'Lo', polegar: 'Lu' },
      },
    ],
  },
  {
    id: 'fricativas',
    title: '5. Consonantes Fricativas',
    description: 'Sons de passagem de ar assoprado (F, V, S, Z)',
    icon: '💨',
    sublevels: [
      {
        id: 'f',
        name: 'Família do F (FA - FE - FI - FO - FU)',
        category: 'Fricativas',
        vowelsMap: { indicador: 'Fa', medio: 'Fe', anelar: 'Fi', mindinho: 'Fo', polegar: 'Fu' },
      },
      {
        id: 'v',
        name: 'Família do V (VA - VE - VI - VO - VU)',
        category: 'Fricativas',
        vowelsMap: { indicador: 'Va', medio: 'Ve', anelar: 'Vi', mindinho: 'Vo', polegar: 'Vu' },
      },
      {
        id: 's',
        name: 'Família do S (SA - SE - SI - SO - SU)',
        category: 'Fricativas',
        vowelsMap: { indicador: 'Sa', medio: 'Se', anelar: 'Si', mindinho: 'So', polegar: 'Su' },
      },
      {
        id: 'z',
        name: 'Família do Z (ZA - ZE - ZI - ZO - ZU)',
        category: 'Fricativas',
        vowelsMap: { indicador: 'Za', medio: 'Ze', anelar: 'Zi', mindinho: 'Zo', polegar: 'Zu' },
      },
    ],
  },
  {
    id: 'palatais',
    title: '6. Consonantes Palatais',
    description: 'Sons produzidos no céu da boca (CH/X, J/G, LH)',
    icon: '✨',
    sublevels: [
      {
        id: 'ch',
        name: 'Família do CH / X (CHA - CHE - CHI - CHO - CHU)',
        category: 'Palatais',
        vowelsMap: { indicador: 'Cha', medio: 'Che', anelar: 'Chi', mindinho: 'Cho', polegar: 'Chu' },
      },
      {
        id: 'j',
        name: 'Família do J / G (JA - JE - JI - JO - JU)',
        category: 'Palatais',
        vowelsMap: { indicador: 'Ja', medio: 'Je', anelar: 'Ji', mindinho: 'Jo', polegar: 'Ju' },
      },
      {
        id: 'lh',
        name: 'Família do LH (LHA - LHE - LHI - LHO - LHU)',
        category: 'Palatais',
        vowelsMap: { indicador: 'Lha', medio: 'Lhe', anelar: 'Lhi', mindinho: 'Lho', polegar: 'Lhu' },
      },
    ],
  },
  {
    id: 'erres',
    title: '7. Vibrantes e Tepe (Os R\'s)',
    description: 'Sons de vibração da língua e garganta (R, RR, PR, BR...)',
    icon: '🦁',
    sublevels: [
      {
        id: 'r_brando',
        name: 'Família do R Brando (RA - RE - RI - RO - RU)',
        category: 'Vibrantes (R)',
        vowelsMap: { indicador: 'Ra', medio: 'Re', anelar: 'Ri', mindinho: 'Ro', polegar: 'Ru' },
      },
      {
        id: 'rr_forte',
        name: 'Família do RR Forte (RRA - RRE - RRI - RRO - RRU)',
        category: 'Vibrantes (R)',
        vowelsMap: { indicador: 'RRa', medio: 'RRe', anelar: 'RRi', mindinho: 'RRo', polegar: 'RRu' },
      },
      {
        id: 'pr_grupo',
        name: 'Encontro PR (PRA - PRE - PRI - PRO - PRU)',
        category: 'Vibrantes (R)',
        vowelsMap: { indicador: 'Pra', medio: 'Pre', anelar: 'Pri', mindinho: 'Pro', polegar: 'Pru' },
      },
      {
        id: 'br_grupo',
        name: 'Encontro BR (BRA - BRE - BRI - BRO - BRU)',
        category: 'Vibrantes (R)',
        vowelsMap: { indicador: 'Bra', medio: 'Bre', anelar: 'Bri', mindinho: 'Bro', polegar: 'Bru' },
      },
    ],
  },
];
