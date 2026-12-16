import { VowelKey } from '../data/boquinhasProgression';

/**
 * Poses da boquinha.
 * - As 5 vogais têm a boca que o Método das Boquinhas ensina (A bem aberta, E meio sorriso,
 *   I sorriso largo, O redonda, U bico pequeno).
 * - As outras poses são o "ponto de partida" das consoantes: lábios fechados (P, B, M),
 *   língua no céu da boca (N, T, D, L, R...), dentes no lábio (F, V), dentes juntos (S, Z)
 *   e lábios em bico com ar passando (CH, J).
 */
export type MouthPose = VowelKey | 'fechada' | 'lingua' | 'dente_labio' | 'sorriso' | 'bico';

/** Pose da consoante de cada família de sons. As vogais puras não têm. */
const CONSONANT_POSE_BY_SUBLEVEL: Record<string, MouthPose> = {
  p: 'fechada',
  b: 'fechada',
  m: 'fechada',
  pr_grupo: 'fechada',
  br_grupo: 'fechada',
  n: 'lingua',
  nh: 'lingua',
  t: 'lingua',
  d: 'lingua',
  l: 'lingua',
  lh: 'lingua',
  r_brando: 'lingua',
  rr_forte: 'lingua',
  f: 'dente_labio',
  v: 'dente_labio',
  s: 'sorriso',
  z: 'sorriso',
  ch: 'bico',
  j: 'bico',
};

export function consonantPoseFor(sublevelId: string): MouthPose | null {
  return CONSONANT_POSE_BY_SUBLEVEL[sublevelId] ?? null;
}

export function stripAccents(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/**
 * Chave da gravação de uma sílaba: minúscula e sem acento ('Pó' → 'po'). É o nome do arquivo em
 * assets/sounds/boquinhas e a chave em components/boquinhasSons.ts.
 */
export function soundKeyFor(label: string): string {
  return stripAccents(label.trim().toLowerCase());
}

/** A vogal de uma sílaba é a última letra: Pa → a, Pó → o, Nhu → u. */
export function vowelOfSyllable(label: string): VowelKey {
  const last = stripAccents(label.trim().toLowerCase()).slice(-1);
  return 'aeiou'.includes(last) && last !== '' ? (last as VowelKey) : 'a';
}

/** Sequência de poses para mostrar uma sílaba: consoante (se houver) e depois a vogal. */
export function mouthSequenceFor(sublevelId: string, vowel: VowelKey): MouthPose[] {
  const consonant = consonantPoseFor(sublevelId);
  return consonant ? [consonant, vowel] : [vowel];
}

const VOWEL_TEXT: Record<VowelKey, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' };
const STRESSED: Record<string, string> = { a: 'á', e: 'ê', i: 'í', o: 'ô', u: 'ú' };

/**
 * Texto que a voz do aparelho fala.
 *
 * Toda vogal leva o acento da sílaba tônica: Pa → "pá", Pe → "pê", Pi → "pí", Pó → "pó",
 * Pu → "pú". Sem o acento, "pi" e "pu" são só duas letrinhas soltas e, em alguns aparelhos,
 * a voz não as trata como sílaba do português ("pu" saía "Pieu"). Com o acento o texto vira
 * uma sílaba de verdade e a voz fala o som, curto e firme.
 * Letras soltas (A, E, I, O, U) também levam acento, senão "a" e "e" seriam lidos como as
 * palavras "a" e "e".
 */
export function ttsTextFor(label: string): string {
  const clean = label.trim().toLowerCase();
  if (clean.length === 1) {
    return VOWEL_TEXT[vowelOfSyllable(clean)];
  }
  const last = clean.slice(-1);
  if (STRESSED[last]) {
    return clean.slice(0, -1) + STRESSED[last];
  }
  return clean;
}
