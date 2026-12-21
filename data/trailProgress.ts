import { ROUTINE_CONFIG, RoutineDay } from './routineConfig';

/**
 * Onde o ratinho está na trilha e quantas voltas completas ele já deu.
 *
 * A trilha é infinita: depois da última atividade do último dia ele volta ao começo (Dia 1) e
 * uma nova volta começa. As estrelas e o que a criança aprendeu não mudam com isso; só a posição.
 */
export interface TrailProgress {
  dayIndex: number;
  phaseIndex: number;
  nodeIndex: number;
  /** Voltas completas já dadas na trilha (0 = ainda na primeira volta). */
  lap: number;
  /** A volta acabou de fechar e a comemoração ainda não foi mostrada. */
  lapCelebrationPending: boolean;
}

/** Um ponto da trilha: o começo de um momento do dia (Manhã, Almoço...) de um dia. */
export interface TrailPoint {
  dayIndex: number;
  phaseIndex: number;
}

export const TRAIL_START: TrailProgress = {
  dayIndex: 0,
  phaseIndex: 0,
  nodeIndex: 0,
  lap: 0,
  lapCelebrationPending: false,
};

function toCount(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

/**
 * Aceita o que estiver salvo (inclusive o formato antigo, sem voltas, ou um valor estragado) e
 * devolve sempre uma posição que existe na trilha.
 */
export function normalizeProgress(raw: unknown, days: RoutineDay[] = ROUTINE_CONFIG): TrailProgress {
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const dayIndex = Math.min(toCount(data.dayIndex), days.length - 1);
  const day = days[dayIndex];
  const phaseIndex = Math.min(toCount(data.phaseIndex), day.phases.length - 1);
  const nodeIndex = Math.min(toCount(data.nodeIndex), day.phases[phaseIndex].nodes.length - 1);
  return {
    dayIndex,
    phaseIndex,
    nodeIndex,
    lap: toCount(data.lap),
    lapCelebrationPending: data.lapCelebrationPending === true,
  };
}

/**
 * A atividade atual foi concluída: o ratinho vai para a próxima. Depois da última atividade do
 * último dia ele volta ao começo, conta uma volta e deixa a comemoração pendente.
 */
export function advance(progress: TrailProgress, days: RoutineDay[] = ROUTINE_CONFIG): TrailProgress {
  const current = normalizeProgress(progress, days);
  const day = days[current.dayIndex];
  const phase = day.phases[current.phaseIndex];
  const next = { ...current, lapCelebrationPending: false };

  if (current.nodeIndex + 1 < phase.nodes.length) {
    return { ...next, nodeIndex: current.nodeIndex + 1 };
  }
  if (current.phaseIndex + 1 < day.phases.length) {
    return { ...next, phaseIndex: current.phaseIndex + 1, nodeIndex: 0 };
  }
  if (current.dayIndex + 1 < days.length) {
    return { ...next, dayIndex: current.dayIndex + 1, phaseIndex: 0, nodeIndex: 0 };
  }
  return {
    dayIndex: 0,
    phaseIndex: 0,
    nodeIndex: 0,
    lap: current.lap + 1,
    lapCelebrationPending: true,
  };
}

/**
 * O começo desse momento vem antes de onde o ratinho está agora? (Só dá para voltar, nunca para
 * pular à frente.) No momento atual só conta se ela já passou da primeira atividade dele.
 */
export function isEarlierStart(point: TrailPoint, current: TrailProgress): boolean {
  if (point.dayIndex !== current.dayIndex) return point.dayIndex < current.dayIndex;
  if (point.phaseIndex !== current.phaseIndex) return point.phaseIndex < current.phaseIndex;
  return current.nodeIndex > 0;
}

/**
 * Leva o ratinho de volta ao começo de um momento anterior, que ele retoma dali. Devolve null se o
 * ponto não existe ou não é anterior. As voltas e as estrelas ficam como estão.
 */
export function jumpTo(
  progress: TrailProgress,
  point: TrailPoint,
  days: RoutineDay[] = ROUTINE_CONFIG
): TrailProgress | null {
  const current = normalizeProgress(progress, days);
  const exists = !!days[point.dayIndex]?.phases[point.phaseIndex];
  if (!exists || !isEarlierStart(point, current)) return null;
  return {
    ...current,
    dayIndex: point.dayIndex,
    phaseIndex: point.phaseIndex,
    nodeIndex: 0,
    lapCelebrationPending: false,
  };
}
