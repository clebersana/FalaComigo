import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { render, fireEvent, screen, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TrilhaMap from '../app/trilha';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockGoToPhase = jest.fn(() => true);
const mockAcknowledgeLap = jest.fn();
let mockFocused = true;
let mockState = { dayIndex: 0, phaseIndex: 0, nodeIndex: 0, lap: 0, lapCelebrationPending: false };

jest.mock('expo-router', () => {
  const react = require('react');
  return {
    useRouter: () => ({ push: mockPush, replace: mockReplace }),
    // No app o efeito roda toda vez que a tela volta ao foco; aqui roda ao abrir
    useFocusEffect: (effect: () => void) => react.useEffect(effect, [effect]),
    useIsFocused: () => mockFocused,
  };
});

jest.mock('../components/ProgressionManager', () => ({
  useProgression: () => {
    const { ROUTINE_CONFIG } = require('../data/routineConfig');
    const day = ROUTINE_CONFIG[mockState.dayIndex];
    const phase = day.phases[mockState.phaseIndex];
    return {
      ...mockState,
      currentDay: day,
      currentPhase: phase,
      currentNode: phase.nodes[mockState.nodeIndex],
      goToPhase: mockGoToPhase,
      acknowledgeLap: mockAcknowledgeLap,
    };
  },
}));

jest.mock('../components/CelebrationParticles', () => () => null);

const setState = (state: Partial<typeof mockState>) => {
  mockState = { dayIndex: 0, phaseIndex: 0, nodeIndex: 0, lap: 0, lapCelebrationPending: false, ...state };
};

const pinIds = () =>
  screen
    .queryAllByTestId(/^ponto-/)
    .map((el) => el.props.testID as string)
    .sort();

describe('A trilha — pontos anteriores', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockFocused = true;
    setState({});
    await (AsyncStorage as any).clear();
  });

  it('no começo da trilha ainda não há ponto anterior', async () => {
    await render(<TrilhaMap />);
    expect(pinIds()).toEqual([]);
  });

  it('todos os momentos antes do atual viram ponto anterior, e só eles', async () => {
    setState({ dayIndex: 1, phaseIndex: 2 }); // Dia 2, Almoço
    await render(<TrilhaMap />);

    expect(pinIds()).toEqual(['ponto-d1_p1', 'ponto-d1_p2', 'ponto-d1_p3', 'ponto-d1_p4', 'ponto-d1_p5', 'ponto-d2_p1', 'ponto-d2_p2']);
    expect(screen.queryByTestId('ponto-d2_p3')).toBeNull(); // o momento atual
    expect(screen.queryByTestId('ponto-d2_p4')).toBeNull(); // os de depois nunca
    expect(screen.queryByTestId('ponto-d3_p1')).toBeNull();
  });

  it('no meio de um momento, recomeçar esse mesmo momento também é um ponto anterior', async () => {
    setState({ dayIndex: 0, phaseIndex: 1, nodeIndex: 1 }); // Dia 1, Meio da Manhã, 2ª atividade
    await render(<TrilhaMap />);
    expect(pinIds()).toEqual(['ponto-d1_p1', 'ponto-d1_p2']);
  });

  it('cada ponto diz para onde leva, para leitores de tela', async () => {
    setState({ dayIndex: 2, phaseIndex: 0 });
    await render(<TrilhaMap />);
    expect(screen.getByLabelText('Voltar o ratinho para Dia 1: Novas Descobertas, Almoço')).toBeTruthy();
  });

  it('tocar num ponto pede confirmação antes de mexer em qualquer coisa', async () => {
    setState({ dayIndex: 1, phaseIndex: 2 });
    await render(<TrilhaMap />);
    expect(screen.queryByText('Voltar o ratinho para cá?')).toBeNull();

    await fireEvent.press(screen.getByTestId('ponto-d1_p3'));

    expect(screen.getByText('Voltar o ratinho para cá?')).toBeTruthy();
    expect(screen.getAllByText('Dia 1: Novas Descobertas').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Almoço').length).toBeGreaterThan(0);
    expect(mockGoToPhase).not.toHaveBeenCalled();
  });

  it('"Agora não" fecha a confirmação e o ratinho não sai do lugar', async () => {
    setState({ dayIndex: 1, phaseIndex: 2 });
    await render(<TrilhaMap />);
    await fireEvent.press(screen.getByTestId('ponto-d1_p3'));

    await fireEvent.press(screen.getByTestId('voltar-cancelar'));

    expect(screen.queryByText('Voltar o ratinho para cá?')).toBeNull();
    expect(mockGoToPhase).not.toHaveBeenCalled();
  });

  it('"Voltar para cá" leva o ratinho ao dia e ao momento escolhidos', async () => {
    setState({ dayIndex: 4, phaseIndex: 3 });
    await render(<TrilhaMap />);

    await fireEvent.press(screen.getByTestId('ponto-d2_p5')); // Dia 2, Noite
    await fireEvent.press(screen.getByTestId('voltar-confirmar'));

    expect(mockGoToPhase).toHaveBeenCalledTimes(1);
    expect(mockGoToPhase).toHaveBeenCalledWith(1, 4);
    expect(screen.queryByText('Voltar o ratinho para cá?')).toBeNull();
  });

  it('tocar no ratinho continua abrindo a atividade do momento atual', async () => {
    await render(<TrilhaMap />);
    await fireEvent.press(screen.getAllByText('🐭')[0]);
    expect(mockPush).toHaveBeenCalledWith('/trilha/casa/roupas?level=1&routine=1');
  });
});

describe('A trilha — voltas', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockFocused = true;
    setState({});
    await (AsyncStorage as any).clear();
  });

  it('na primeira volta o título não fala em volta', async () => {
    await render(<TrilhaMap />);
    expect(screen.getByText(/Minha Trilha/)).toBeTruthy();
    expect(screen.queryByTestId('trilha-volta')).toBeNull();
  });

  it('a partir da segunda volta o título diz em qual ela está', async () => {
    setState({ lap: 1 });
    await render(<TrilhaMap />);
    expect(screen.getByTestId('trilha-volta').props.children).toContain('Volta 2');

    setState({ lap: 4 });
    await render(<TrilhaMap />);
    expect(screen.getAllByTestId('trilha-volta').some((el) => String(el.props.children).includes('Volta 5'))).toBe(true);
  });

  it('com a volta pendente aparece a comemoração, e "Vamos de novo!" avisa que ela foi vista', async () => {
    setState({ lap: 1, lapCelebrationPending: true });
    await render(<TrilhaMap />);

    expect(screen.getByText('Trilha completa!')).toBeTruthy();
    expect(screen.getByText('Você chegou ao fim da trilha!')).toBeTruthy();
    expect(screen.getByText('O ratinho volta ao começo para uma nova aventura.')).toBeTruthy();
    expect(mockAcknowledgeLap).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId('trilha-completa-continuar'));

    expect(mockAcknowledgeLap).toHaveBeenCalledTimes(1);
  });

  it('nas voltas seguintes a comemoração conta quantas já foram', async () => {
    setState({ lap: 3, lapCelebrationPending: true });
    await render(<TrilhaMap />);
    expect(screen.getByText('Você chegou ao fim da trilha de novo! Já são 3 voltas.')).toBeTruthy();
  });

  it('sem volta pendente não há comemoração', async () => {
    setState({ lap: 2, lapCelebrationPending: false });
    await render(<TrilhaMap />);
    expect(screen.queryByText('Trilha completa!')).toBeNull();
  });

  it('a comemoração espera a trilha estar à vista: não aparece por cima do jogo que acabou de terminar', async () => {
    mockFocused = false;
    setState({ lap: 1, lapCelebrationPending: true });
    await render(<TrilhaMap />);
    expect(screen.queryByText('Trilha completa!')).toBeNull();
  });
});

describe('A trilha — estrelas', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockFocused = true;
    setState({});
    await (AsyncStorage as any).clear();
  });

  it('mostra as estrelas guardadas', async () => {
    await AsyncStorage.setItem('@fala_comigo_stars', '35');
    await render(<TrilhaMap />);
    expect(await screen.findByText('35')).toBeTruthy();
  });
});

describe('A trilha — o ratinho correndo', () => {
  const runner = () => StyleSheet.flatten(screen.getByTestId('trilha-ratinho-correndo').props.style);
  const onMap = () => StyleSheet.flatten(screen.getByTestId('trilha-avatar').props.style);
  const scrollCalls = () => ((ScrollView as any).prototype.scrollTo as jest.Mock).mock.calls.map((c) => c[0].y as number);
  const pass = async (ms: number) => { await act(async () => { jest.advanceTimersByTime(ms); }); };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockFocused = true;
    setState({});
    await (AsyncStorage as any).clear();
  });

  it('ao abrir a trilha no meio do caminho ele corre até o prédio de agora e então fica no mapa', async () => {
    setState({ dayIndex: 4, phaseIndex: 2 });
    await render(<TrilhaMap />);

    // Correndo: aparece o ratinho da tela e some o do mapa
    expect(runner().opacity).toBe(1);
    expect(onMap().opacity).toBe(0);

    await pass(300);
    const meio = scrollCalls();
    expect(meio.length).toBeGreaterThan(3); // o mapa vai rolando quadro a quadro

    await pass(6000);
    expect(runner().opacity).toBe(0);
    expect(onMap().opacity).toBe(1);

    const todas = scrollCalls();
    expect(todas.every((y, i) => i === 0 || y >= todas[i - 1])).toBe(true); // só desce, sem vai-e-volta
    expect(todas[todas.length - 1]).toBeGreaterThan(todas[0]);
  });

  it('ao abrir a trilha o ratinho só corre o último pedaço, não o mapa inteiro', async () => {
    setState({ dayIndex: 8, phaseIndex: 3 });
    await render(<TrilhaMap />);

    const primeira = scrollCalls()[0];
    await pass(6000);
    const ultima = scrollCalls().pop() as number;
    expect(ultima - primeira).toBeLessThanOrEqual(1100 + 1); // WELCOME_RUN
    expect(primeira).toBeGreaterThan(5000); // já começa perto do destino
  });

  it('tocar no mapa com o dedo no meio da corrida faz o ratinho chegar na hora', async () => {
    setState({ dayIndex: 4, phaseIndex: 2 });
    await render(<TrilhaMap />);
    await pass(200);
    expect(runner().opacity).toBe(1);

    await fireEvent(screen.getByTestId('trilha-mapa'), 'scrollBeginDrag');

    expect(runner().opacity).toBe(0);
    expect(onMap().opacity).toBe(1);
    const parado = (onMap().top as number);
    await pass(5000);
    expect((onMap().top as number)).toBe(parado); // ficou onde chegou
  });

  it('com a volta pendente o ratinho espera no último prédio; em "Vamos de novo!" ele corre de volta ao começo', async () => {
    setState({ dayIndex: 0, phaseIndex: 0, lap: 1, lapCelebrationPending: true });
    const { rerender } = await render(<TrilhaMap />);

    expect(runner().opacity).toBe(0); // chegou direto, sem correr
    const noFim = scrollCalls().pop() as number;
    expect(noFim).toBeGreaterThan(5000);

    setState({ dayIndex: 0, phaseIndex: 0, lap: 1, lapCelebrationPending: false });
    await rerender(<TrilhaMap />);
    expect(runner().opacity).toBe(1);

    await pass(300);
    const meio = scrollCalls().pop() as number;
    await pass(8000);
    const volta = scrollCalls().filter((y) => y <= noFim);
    expect(volta.every((y, i) => i === 0 || y <= volta[i - 1])).toBe(true); // só sobe
    expect(scrollCalls().pop() as number).toBeLessThan(200); // de volta ao Dia 1
    expect(meio).toBeLessThan(noFim);
    expect(runner().opacity).toBe(0);
    expect(onMap().opacity).toBe(1);
  });

  it('o ratinho do mapa só some quando há corrida: parado, só ele aparece', async () => {
    await render(<TrilhaMap />);
    await pass(5000);
    expect(runner().opacity).toBe(0);
    expect(onMap().opacity).toBe(1);
  });
});
