import { challengesInLevel, clampLevel, levelFromParam, optionCountForLevel } from '../data/frutasNiveis';

describe('níveis do Jogo das Frutas', () => {
  it('o nível 1 tem 1 desafio com 1 opção; os níveis 2 a 5 têm 5 desafios', () => {
    expect([1, 2, 3, 4, 5].map(challengesInLevel)).toEqual([1, 5, 5, 5, 5]);
  });

  it('quantas opções aparecem: 1, 2, 3, 5 e 8', () => {
    expect([1, 2, 3, 4, 5].map(optionCountForLevel)).toEqual([1, 2, 3, 5, 8]);
  });

  it('o nível que a trilha manda (?level=3) vale; sem parâmetro começa no 1', () => {
    expect(levelFromParam('3')).toBe(3);
    expect(levelFromParam('5')).toBe(5);
    expect(levelFromParam(['4'])).toBe(4);
    expect(levelFromParam(undefined)).toBe(1);
    expect(levelFromParam('')).toBe(1);
  });

  it('valor estranho nunca quebra: fica entre 1 e 5', () => {
    expect(levelFromParam('abc')).toBe(1);
    expect(levelFromParam('0')).toBe(1);
    expect(levelFromParam('-2')).toBe(1);
    expect(levelFromParam('9')).toBe(5);
    expect(levelFromParam('2.7')).toBe(2);
    expect(clampLevel(NaN)).toBe(1);
    expect(clampLevel(Infinity)).toBe(1);
  });
});
