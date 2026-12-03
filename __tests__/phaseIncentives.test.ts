import { isLastChallengeOfPhase } from '../components/phaseIncentives';

describe('isLastChallengeOfPhase', () => {
  it('fase de 1 desafio: o único desafio já é o último (só o incentivo de fase concluída)', () => {
    expect(isLastChallengeOfPhase(0, 1)).toBe(true);
  });

  it('fase de 5 desafios: só o quinto é o último', () => {
    const resultado = [0, 1, 2, 3, 4].map((feitos) => isLastChallengeOfPhase(feitos, 5));
    expect(resultado).toEqual([false, false, false, false, true]);
  });

  it('fase de 2 desafios: o primeiro ganha o incentivo do acerto e o segundo não', () => {
    expect(isLastChallengeOfPhase(0, 2)).toBe(false);
    expect(isLastChallengeOfPhase(1, 2)).toBe(true);
  });

  it('não quebra com valores fora do esperado', () => {
    expect(isLastChallengeOfPhase(5, 5)).toBe(true);
    expect(isLastChallengeOfPhase(0, 0)).toBe(true);
  });
});
