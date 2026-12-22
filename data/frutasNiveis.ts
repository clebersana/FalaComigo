/**
 * Níveis do Jogo das Frutas (e do Jogo dos Vegetais, que usa a mesma tela).
 *
 * O nível vem da trilha (?level=3) e define duas coisas:
 *   - quantos desafios a fase tem: o nível 1 tem só 1 (a apresentação) e os níveis 2 a 5 têm 5;
 *   - quantas opções aparecem na tela em cada desafio: 1, 2, 3, 5 e 8.
 */

export const LEVEL_COUNT = 5;

const OPTIONS_BY_LEVEL = [1, 2, 3, 5, 8];

/** Mantém o nível entre 1 e 5. */
export function clampLevel(level: number): number {
  if (!Number.isFinite(level)) return 1;
  return Math.min(LEVEL_COUNT, Math.max(1, Math.trunc(level)));
}

/**
 * O nível que a trilha pede (?level=3). Sem o parâmetro, ou com um valor que não é número,
 * o jogo começa no nível 1 (é o que acontece no jogo livre).
 */
export function levelFromParam(param: unknown): number {
  const value = Array.isArray(param) ? param[0] : param;
  if (value === undefined || value === null || value === '') return 1;
  return clampLevel(parseInt(String(value), 10));
}

/** Quantos desafios (rodadas) tem a fase. */
export function challengesInLevel(level: number): number {
  return clampLevel(level) === 1 ? 1 : 5;
}

/** Quantas opções (a certa e as outras) aparecem na tela em cada desafio. */
export function optionCountForLevel(level: number): number {
  return OPTIONS_BY_LEVEL[clampLevel(level) - 1];
}
