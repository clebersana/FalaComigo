/**
 * Regra dos incentivos de cada fase (pedido dos pais, para a comemoração não ficar "demais"):
 *  - cada desafio acertado ganha o incentivo do acerto (elogio falado, texto festivo e fogos);
 *  - o ÚLTIMO desafio da fase não ganha o incentivo do acerto: nele só toca o incentivo de
 *    fase concluída, que vem logo em seguida;
 *  - em fase de 1 desafio só existe o incentivo de fase concluída.
 *
 * O que NÃO entra nessa regra: a fala do nome do item (sílabas), os números e as notas dos
 * jogos de bolhas e as mensagens de erro. Isso é ensino e continua em todos os desafios.
 *
 * @param challengesDone    desafios da fase já concluídos ANTES do que acabou de ser acertado
 * @param challengesInPhase total de desafios da fase
 */
export function isLastChallengeOfPhase(challengesDone: number, challengesInPhase: number): boolean {
  return challengesDone + 1 >= challengesInPhase;
}
