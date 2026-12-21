import React from 'react';
import { render, fireEvent, waitFor, screen, act } from '@testing-library/react-native';
import { Text, TouchableOpacity, View } from 'react-native';
import { ProgressionProvider, useProgression } from '../components/ProgressionManager';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Desabilita fake timers neste arquivo - AsyncStorage mock usa Promises reais
jest.useRealTimers();

const TestComponent = () => {
  const { currentDay, currentPhase, currentNode, completeCurrentActivity, isLoading } = useProgression();
  
  if (isLoading) return <Text testID="loading">Carregando...</Text>;

  return (
    <View>
      <Text testID="day">{currentDay?.dayId ?? ''}</Text>
      <Text testID="phase">{currentPhase?.id ?? ''}</Text>
      <Text testID="node">{currentNode?.gameId ?? ''}</Text>
      <TouchableOpacity testID="complete" onPress={completeCurrentActivity}>
        <Text>Próximo</Text>
      </TouchableOpacity>
    </View>
  );
};

const renderWithProvider = () =>
  render(
    <ProgressionProvider>
      <TestComponent />
    </ProgressionProvider>
  );

// Deixa o teste chamar as ações do provedor direto (com argumentos) e ler o que ele devolve
let ctx: ReturnType<typeof useProgression>;
const Probe = () => {
  ctx = useProgression();
  return null;
};
const renderProbe = () =>
  render(
    <ProgressionProvider>
      <Probe />
    </ProgressionProvider>
  );

const ROUTINE_KEY = '@fala_comigo_routine_v1';
const seed = (value: object) => AsyncStorage.setItem(ROUTINE_KEY, JSON.stringify(value));
const saved = async () => JSON.parse((await AsyncStorage.getItem(ROUTINE_KEY)) as string);

describe('ProgressionManager', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    // O provedor só mostra os filhos depois de ler o que estava salvo: sem isso o teste leria o ctx do teste anterior
    ctx = undefined as unknown as ReturnType<typeof useProgression>;
    await (AsyncStorage as any).clear();
  });

  it('inicializa no Dia 1 com a primeira atividade (roupas) se o storage está vazio', async () => {
    renderWithProvider();

    await waitFor(() => expect(screen.queryByTestId('loading')).toBeNull(), { timeout: 10000 });

    expect(screen.getByTestId('day').props.children).toBe('day_1');
    expect(screen.getByTestId('phase').props.children).toBe('d1_p1');
    expect(screen.getByTestId('node').props.children).toBe('roupas');
  }, 15000);

  it('avança para o próximo minigame ao chamar completeCurrentActivity', async () => {
    renderWithProvider();

    await waitFor(() => expect(screen.queryByTestId('loading')).toBeNull(), { timeout: 10000 });

    // Fase 1, Node 0 = roupas. Pressiona "Próximo"
    fireEvent.press(screen.getByTestId('complete'));

    // Espera o estado atualizar para a fase 2 (formas)
    await waitFor(() => {
      expect(screen.getByTestId('phase').props.children).toBe('d1_p2');
    }, { timeout: 5000 });
  }, 15000);

  it('carrega estado salvo do AsyncStorage', async () => {
    // Injeta diretamente no AsyncStorage mock: Dia 1, Fase 3 (índice 2)
    await AsyncStorage.setItem('@fala_comigo_routine_v1', JSON.stringify({
      dayIndex: 0,
      phaseIndex: 2,
      nodeIndex: 0
    }));

    renderWithProvider();

    await waitFor(() => expect(screen.queryByTestId('loading')).toBeNull(), { timeout: 10000 });

    expect(screen.getByTestId('phase').props.children).toBe('d1_p3');
    expect(screen.getByTestId('node').props.children).toBe('frutas');
  }, 15000);

  it('na Hora da Terapia vêm as Formas e depois o Piano das Boquinhas, e só então o almoço', async () => {
    // Dia 1, 2º momento (a clínica)
    await AsyncStorage.setItem('@fala_comigo_routine_v1', JSON.stringify({
      dayIndex: 0,
      phaseIndex: 1,
      nodeIndex: 0
    }));

    renderWithProvider();

    await waitFor(() => expect(screen.queryByTestId('loading')).toBeNull(), { timeout: 10000 });

    expect(screen.getByTestId('phase').props.children).toBe('d1_p2');
    expect(screen.getByTestId('node').props.children).toBe('formas');

    fireEvent.press(screen.getByTestId('complete'));

    await waitFor(() => {
      // Mesmo momento, próxima atividade
      expect(screen.getByTestId('phase').props.children).toBe('d1_p2');
      expect(screen.getByTestId('node').props.children).toBe('boquinhas');
    }, { timeout: 5000 });

    fireEvent.press(screen.getByTestId('complete'));

    await waitFor(() => {
      expect(screen.getByTestId('phase').props.children).toBe('d1_p3');
      expect(screen.getByTestId('node').props.children).toBe('frutas');
    }, { timeout: 5000 });
  }, 20000);

  it('não muda de phase ao avançar node dentro da mesma phase', async () => {
    // Força a posição no Dia 10 (index 9), Fase 5 (noite), que tem 2 nodes musicais
    await AsyncStorage.setItem('@fala_comigo_routine_v1', JSON.stringify({
      dayIndex: 9,
      phaseIndex: 4,
      nodeIndex: 0
    }));

    renderWithProvider();

    await waitFor(() => expect(screen.queryByTestId('loading')).toBeNull(), { timeout: 10000 });

    expect(screen.getByTestId('phase').props.children).toBe('d10_p5');
    expect(screen.getByTestId('node').props.children).toBe('bolhas_musicais');

    fireEvent.press(screen.getByTestId('complete'));

    await waitFor(() => {
      // Ainda na Fase 5, mas no node 1 agora (segundo bolhas_musicais)
      expect(screen.getByTestId('phase').props.children).toBe('d10_p5');
      expect(screen.getByTestId('node').props.children).toBe('bolhas_musicais');
    }, { timeout: 5000 });
  }, 15000);

  it('reinicia ao Dia 1 (Loop Infinito) após o último minigame do último dia', async () => {
    // Injeta: Dia 10 (index 9), Fase 5 (index 4), último node
    await AsyncStorage.setItem('@fala_comigo_routine_v1', JSON.stringify({
      dayIndex: 9,
      phaseIndex: 4,
      nodeIndex: 1
    }));

    renderWithProvider();

    await waitFor(() => expect(screen.queryByTestId('loading')).toBeNull(), { timeout: 10000 });

    expect(screen.getByTestId('day').props.children).toBe('day_10');

    // Completa o último minigame do Dia 10
    fireEvent.press(screen.getByTestId('complete'));

    // Deve ter voltado para o Dia 1 (Loop Infinito)
    await waitFor(() => {
      expect(screen.getByTestId('day').props.children).toBe('day_1');
      expect(screen.getByTestId('phase').props.children).toBe('d1_p1');
      expect(screen.getByTestId('node').props.children).toBe('roupas');
    }, { timeout: 5000 });
  }, 15000);

  describe('voltas na trilha', () => {
    it('a primeira volta começa sem volta contada e sem comemoração pendente', async () => {
      renderProbe();
      await waitFor(() => expect(ctx).toBeDefined(), { timeout: 10000 });
      expect(ctx.lap).toBe(0);
      expect(ctx.lapCelebrationPending).toBe(false);
      expect([ctx.dayIndex, ctx.phaseIndex, ctx.nodeIndex]).toEqual([0, 0, 0]);
    }, 15000);

    it('ao terminar a última atividade ela dá a volta: Dia 1, volta 1 e comemoração pendente (e fica salvo)', async () => {
      await seed({ dayIndex: 9, phaseIndex: 4, nodeIndex: 1 });
      renderProbe();
      await waitFor(() => expect(ctx).toBeDefined(), { timeout: 10000 });

      await act(async () => {
        await ctx.completeCurrentActivity();
      });

      expect([ctx.dayIndex, ctx.phaseIndex, ctx.nodeIndex]).toEqual([0, 0, 0]);
      expect(ctx.lap).toBe(1);
      expect(ctx.lapCelebrationPending).toBe(true);
      expect(await saved()).toEqual({ dayIndex: 0, phaseIndex: 0, nodeIndex: 0, lap: 1, lapCelebrationPending: true });
    }, 15000);

    it('a comemoração pendente sobrevive ao fechar e abrir o app, e some quando é vista', async () => {
      await seed({ dayIndex: 0, phaseIndex: 0, nodeIndex: 0, lap: 2, lapCelebrationPending: true });
      renderProbe();
      await waitFor(() => expect(ctx).toBeDefined(), { timeout: 10000 });
      expect(ctx.lap).toBe(2);
      expect(ctx.lapCelebrationPending).toBe(true);

      await act(async () => {
        ctx.acknowledgeLap();
      });

      expect(ctx.lapCelebrationPending).toBe(false);
      expect(ctx.lap).toBe(2);
      expect(await saved()).toEqual({ dayIndex: 0, phaseIndex: 0, nodeIndex: 0, lap: 2, lapCelebrationPending: false });
    }, 15000);

    it('quem tinha a rotina salva no formato antigo (sem voltas) continua de onde estava', async () => {
      await seed({ dayIndex: 4, phaseIndex: 1, nodeIndex: 0 });
      renderProbe();
      await waitFor(() => expect(ctx).toBeDefined(), { timeout: 10000 });
      expect([ctx.dayIndex, ctx.phaseIndex, ctx.nodeIndex]).toEqual([4, 1, 0]);
      expect(ctx.lap).toBe(0);
      expect(ctx.lapCelebrationPending).toBe(false);
    }, 15000);

    it('duas conclusões seguidas, antes de a tela redesenhar, andam duas atividades', async () => {
      renderProbe();
      await waitFor(() => expect(ctx).toBeDefined(), { timeout: 10000 });

      await act(async () => {
        await Promise.all([ctx.completeCurrentActivity(), ctx.completeCurrentActivity()]);
      });

      // Dia 1: roupas (momento 1) -> formas e boquinhas (momento 2): duas atividades depois = boquinhas
      expect([ctx.dayIndex, ctx.phaseIndex, ctx.nodeIndex]).toEqual([0, 1, 1]);
    }, 15000);
  });

  describe('escolher um ponto anterior da trilha', () => {
    it('leva o ratinho ao começo do momento escolhido, mantém as voltas e salva', async () => {
      await seed({ dayIndex: 4, phaseIndex: 3, nodeIndex: 0, lap: 1, lapCelebrationPending: false });
      renderProbe();
      await waitFor(() => expect(ctx).toBeDefined(), { timeout: 10000 });

      let ok = false;
      await act(async () => {
        ok = ctx.goToPhase(1, 2);
      });

      expect(ok).toBe(true);
      expect(ctx.currentDay.dayId).toBe('day_2');
      expect(ctx.currentPhase.id).toBe('d2_p3');
      expect(ctx.currentNode.gameId).toBe('frutas');
      expect(ctx.lap).toBe(1);
      expect(await saved()).toEqual({ dayIndex: 1, phaseIndex: 2, nodeIndex: 0, lap: 1, lapCelebrationPending: false });
    }, 15000);

    it('depois de voltar, as atividades seguintes são feitas de novo a partir dali', async () => {
      await seed({ dayIndex: 2, phaseIndex: 0, nodeIndex: 0 });
      renderProbe();
      await waitFor(() => expect(ctx).toBeDefined(), { timeout: 10000 });

      await act(async () => {
        ctx.goToPhase(0, 1);
      });
      expect(ctx.currentPhase.id).toBe('d1_p2');
      expect(ctx.currentNode.gameId).toBe('formas');

      await act(async () => {
        await ctx.completeCurrentActivity();
      });
      expect(ctx.currentPhase.id).toBe('d1_p2');
      expect(ctx.currentNode.gameId).toBe('boquinhas');
    }, 15000);

    it('não deixa pular à frente nem "voltar" para onde já está: nada muda e nada é salvo', async () => {
      await seed({ dayIndex: 2, phaseIndex: 2, nodeIndex: 0 });
      renderProbe();
      await waitFor(() => expect(ctx).toBeDefined(), { timeout: 10000 });
      const before = await AsyncStorage.getItem(ROUTINE_KEY);

      let results: boolean[] = [];
      await act(async () => {
        results = [ctx.goToPhase(2, 3), ctx.goToPhase(5, 0), ctx.goToPhase(2, 2), ctx.goToPhase(99, 99)];
      });

      expect(results).toEqual([false, false, false, false]);
      expect([ctx.dayIndex, ctx.phaseIndex, ctx.nodeIndex]).toEqual([2, 2, 0]);
      expect(await AsyncStorage.getItem(ROUTINE_KEY)).toBe(before);
    }, 15000);
  });
});
