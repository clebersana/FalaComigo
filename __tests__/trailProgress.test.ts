import { ROUTINE_CONFIG, RoutineDay, GameId } from '../data/routineConfig';
import {
  TRAIL_START,
  TrailProgress,
  advance,
  isEarlierStart,
  jumpTo,
  normalizeProgress,
} from '../data/trailProgress';

const node = (gameId: GameId) => ({ gameId, level: 1 });

// Trilha pequena para ler os casos: 2 dias, o 1º com 2 momentos (o 2º com 2 atividades) e o 2º com 1
const MINI: RoutineDay[] = [
  {
    dayId: 'a',
    title: 'A',
    phases: [
      { id: 'a1', name: 'Manhã', description: '', location: 'casa', nodes: [node('roupas')] },
      { id: 'a2', name: 'Meio', description: '', location: 'clinica', nodes: [node('formas'), node('boquinhas')] },
    ],
  },
  {
    dayId: 'b',
    title: 'B',
    phases: [{ id: 'b1', name: 'Manhã', description: '', location: 'casa', nodes: [node('roupas')] }],
  },
];

const at = (dayIndex: number, phaseIndex: number, nodeIndex: number, extra: Partial<TrailProgress> = {}): TrailProgress => ({
  ...TRAIL_START,
  dayIndex,
  phaseIndex,
  nodeIndex,
  ...extra,
});

describe('normalizeProgress', () => {
  it('sem nada salvo (ou com lixo) começa no Dia 1, na primeira volta', () => {
    expect(normalizeProgress(undefined)).toEqual(TRAIL_START);
    expect(normalizeProgress(null)).toEqual(TRAIL_START);
    expect(normalizeProgress('abc')).toEqual(TRAIL_START);
    expect(normalizeProgress(42)).toEqual(TRAIL_START);
  });

  it('lê o formato antigo (sem voltas) como primeira volta', () => {
    expect(normalizeProgress({ dayIndex: 0, phaseIndex: 2, nodeIndex: 0 })).toEqual(at(0, 2, 0));
  });

  it('mantém as voltas e a comemoração pendente que estavam salvas', () => {
    const saved = at(0, 0, 0, { lap: 3, lapCelebrationPending: true });
    expect(normalizeProgress(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
  });

  it('corrige posições que não existem na trilha', () => {
    const last = ROUTINE_CONFIG[ROUTINE_CONFIG.length - 1];
    const lastPhase = last.phases[last.phases.length - 1];
    expect(normalizeProgress({ dayIndex: 99, phaseIndex: 99, nodeIndex: 99 })).toEqual(
      at(ROUTINE_CONFIG.length - 1, last.phases.length - 1, lastPhase.nodes.length - 1)
    );
    expect(normalizeProgress({ dayIndex: -3, phaseIndex: 'x', nodeIndex: NaN, lap: -1 })).toEqual(TRAIL_START);
  });

  it('só aceita a comemoração pendente quando ela é exatamente verdadeira', () => {
    expect(normalizeProgress({ lapCelebrationPending: 'true' }).lapCelebrationPending).toBe(false);
    expect(normalizeProgress({ lapCelebrationPending: 1 }).lapCelebrationPending).toBe(false);
    expect(normalizeProgress({ lapCelebrationPending: true }).lapCelebrationPending).toBe(true);
  });
});

describe('advance — a trilha infinita', () => {
  it('passa para a próxima atividade do mesmo momento', () => {
    expect(advance(at(0, 1, 0), MINI)).toEqual(at(0, 1, 1));
  });

  it('passa para o próximo momento do dia', () => {
    expect(advance(at(0, 0, 0), MINI)).toEqual(at(0, 1, 0));
  });

  it('passa para o próximo dia', () => {
    expect(advance(at(0, 1, 1), MINI)).toEqual(at(1, 0, 0));
  });

  it('depois da última atividade do último dia volta ao começo, conta a volta e deixa a comemoração pendente', () => {
    expect(advance(at(1, 0, 0), MINI)).toEqual(at(0, 0, 0, { lap: 1, lapCelebrationPending: true }));
  });

  it('a segunda volta soma de novo (a trilha nunca acaba)', () => {
    const afterFirstLap = advance(at(1, 0, 0), MINI);
    const lastOfSecond = at(1, 0, 0, { lap: afterFirstLap.lap });
    expect(advance(lastOfSecond, MINI)).toMatchObject({ dayIndex: 0, phaseIndex: 0, nodeIndex: 0, lap: 2, lapCelebrationPending: true });
  });

  it('seguir em frente sem ter visto a comemoração não a deixa pendente', () => {
    const justWrapped = at(0, 0, 0, { lap: 1, lapCelebrationPending: true });
    expect(advance(justWrapped, MINI)).toEqual(at(0, 1, 0, { lap: 1, lapCelebrationPending: false }));
  });

  it('na trilha de verdade: completar todas as atividades dá uma volta inteira e para no começo', () => {
    const total = ROUTINE_CONFIG.reduce((sum, day) => sum + day.phases.reduce((s, phase) => s + phase.nodes.length, 0), 0);

    let progress: TrailProgress = TRAIL_START;
    const seen = new Set<string>();
    for (let i = 0; i < total - 1; i++) {
      seen.add(`${progress.dayIndex}.${progress.phaseIndex}.${progress.nodeIndex}`);
      progress = advance(progress);
      expect(progress.lap).toBe(0);
      expect(progress.lapCelebrationPending).toBe(false);
    }
    // a última atividade ainda não fechou a volta; passou por todas as outras, uma vez cada
    expect(seen.size).toBe(total - 1);
    expect(progress).toMatchObject({ dayIndex: 9, phaseIndex: 4, nodeIndex: 1 });

    progress = advance(progress);
    expect(progress).toEqual(at(0, 0, 0, { lap: 1, lapCelebrationPending: true }));
  });
});

describe('isEarlierStart', () => {
  it('um dia anterior vem antes; um dia seguinte não', () => {
    expect(isEarlierStart({ dayIndex: 0, phaseIndex: 4 }, at(1, 0, 0))).toBe(true);
    expect(isEarlierStart({ dayIndex: 2, phaseIndex: 0 }, at(1, 4, 1))).toBe(false);
  });

  it('no mesmo dia, um momento anterior vem antes; um seguinte não', () => {
    expect(isEarlierStart({ dayIndex: 1, phaseIndex: 1 }, at(1, 2, 0))).toBe(true);
    expect(isEarlierStart({ dayIndex: 1, phaseIndex: 3 }, at(1, 2, 0))).toBe(false);
  });

  it('o momento atual só conta como anterior se já passou da sua primeira atividade', () => {
    expect(isEarlierStart({ dayIndex: 1, phaseIndex: 2 }, at(1, 2, 0))).toBe(false);
    expect(isEarlierStart({ dayIndex: 1, phaseIndex: 2 }, at(1, 2, 1))).toBe(true);
  });
});

describe('jumpTo — escolher um ponto anterior', () => {
  it('volta ao começo de um momento anterior e retoma dali, sem mexer nas voltas', () => {
    const now = at(3, 2, 0, { lap: 2 });
    expect(jumpTo(now, { dayIndex: 1, phaseIndex: 4 })).toEqual(at(1, 4, 0, { lap: 2 }));
  });

  it('volta ao Dia 1 de qualquer lugar', () => {
    expect(jumpTo(at(9, 4, 1), { dayIndex: 0, phaseIndex: 0 })).toEqual(at(0, 0, 0));
  });

  it('no meio de um momento, dá para recomeçar esse mesmo momento', () => {
    expect(jumpTo(at(0, 1, 1), { dayIndex: 0, phaseIndex: 1 }, MINI)).toEqual(at(0, 1, 0));
  });

  it('não deixa pular à frente nem ficar no mesmo lugar', () => {
    expect(jumpTo(at(0, 1, 0), { dayIndex: 1, phaseIndex: 0 }, MINI)).toBeNull();
    expect(jumpTo(at(0, 1, 0), { dayIndex: 0, phaseIndex: 1 }, MINI)).toBeNull();
    expect(jumpTo(TRAIL_START, { dayIndex: 0, phaseIndex: 0 }, MINI)).toBeNull();
  });

  it('não aceita um ponto que não existe', () => {
    expect(jumpTo(at(1, 0, 0), { dayIndex: 5, phaseIndex: 0 }, MINI)).toBeNull();
    expect(jumpTo(at(1, 0, 0), { dayIndex: 0, phaseIndex: 9 }, MINI)).toBeNull();
    expect(jumpTo(at(1, 0, 0), { dayIndex: -1, phaseIndex: 0 }, MINI)).toBeNull();
  });

  it('ao voltar, a comemoração que ainda estava pendente deixa de ser pendente', () => {
    const stale = at(1, 0, 0, { lap: 1, lapCelebrationPending: true });
    expect(jumpTo(stale, { dayIndex: 0, phaseIndex: 1 }, MINI)).toEqual(at(0, 1, 0, { lap: 1, lapCelebrationPending: false }));
  });
});
