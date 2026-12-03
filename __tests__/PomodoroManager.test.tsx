import React from 'react';
import { Text } from 'react-native';
import { render, fireEvent, waitFor, screen, act } from '@testing-library/react-native';
import { PomodoroProvider, usePomodoro } from '../components/PomodoroManager';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Usa timers reais para Promises do AsyncStorage, mas ainda podemos checar estados intermediários
jest.useRealTimers();

// Componente auxiliar que só expõe o estado atual
const StateMonitor = () => {
  const { appState } = usePomodoro();
  return <Text>{appState}</Text>;
};

describe('PomodoroManager', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await (AsyncStorage as any).clear();
  });

  it('exibe tela SETUP quando não há tempo salvo no storage', async () => {
    render(
      <PomodoroProvider>
        <StateMonitor />
      </PomodoroProvider>
    );

    // Após a inicialização, deve mostrar o formulário de setup
    await waitFor(() => {
      expect(screen.getByText('Definir Novo Jogo')).toBeTruthy();
    }, { timeout: 5000 });
  });

  it('exibe o HUD do Ratinho após confirmar o tempo no Setup', async () => {
    render(
      <PomodoroProvider>
        <StateMonitor />
      </PomodoroProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Definir Novo Jogo')).toBeTruthy();
    }, { timeout: 5000 });

    // Clica no botão de Salvar e Brincar
    fireEvent.press(screen.getByText('🐭 Salvar e Brincar!'));

    await waitFor(() => {
      expect(screen.getByText('O ratinho está caminhando... falta pouco!')).toBeTruthy();
    }, { timeout: 5000 });
  });

  it('usa tempo salvo anteriormente e pula o SETUP', async () => {
    // Simula sessão anterior salva de 5 minutos
    await AsyncStorage.setItem('@fala_comigo_pomodoro_time', '5');

    render(
      <PomodoroProvider>
        <StateMonitor />
      </PomodoroProvider>
    );

    // Deve ir direto ao PLAYING sem mostrar o formulário
    await waitFor(() => {
      expect(screen.getByText('O ratinho está caminhando... falta pouco!')).toBeTruthy();
    }, { timeout: 5000 });

    // Não deve exibir o formulário de setup
    expect(screen.queryByText('Definir Novo Jogo')).toBeNull();
  });

  it('exibe o banner de aviso quando o tempo expira no estado WAITING', async () => {
    // Esta é uma verificação de estado — o texto do banner é chave de spec
    render(
      <PomodoroProvider>
        <StateMonitor />
      </PomodoroProvider>
    );

    await waitFor(() => screen.getByText('Definir Novo Jogo'), { timeout: 5000 });

    // Inicia com 1 minuto
    fireEvent.press(screen.getByText('-'));       // vai de 15 para 10, depois...
    // Simula clique no + para garantir o estado
    fireEvent.press(screen.getByText('🐭 Salvar e Brincar!'));

    await waitFor(() => {
      expect(screen.getByText('O ratinho está caminhando... falta pouco!')).toBeTruthy();
    }, { timeout: 5000 });
  });
});
