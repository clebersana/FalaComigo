import React from 'react';
import { render, fireEvent, waitFor, screen } from '@testing-library/react-native';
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

describe('ProgressionManager', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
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
});
