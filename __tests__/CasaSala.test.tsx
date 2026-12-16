import React from 'react';
import { render, fireEvent, screen, waitFor, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CasaFloorPlan from '../app/trilha/casa';

const STARS_KEY = '@fala_comigo_stars';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockReportLevelCompleted = jest.fn();
let mockFocusEffect: (() => void) | undefined;

jest.mock('expo-router', () => {
  const react = require('react');
  return {
    useRouter: () => ({ push: mockPush, replace: mockReplace, back: jest.fn() }),
    // No app, o efeito roda toda vez que a tela volta ao foco (por exemplo, com router.back()).
    // Aqui ele roda ao abrir e o teste consegue chamá-lo de novo para simular a volta.
    useFocusEffect: (effect: () => void) => {
      mockFocusEffect = effect;
      react.useEffect(effect, [effect]);
    },
  };
});

jest.mock('../components/PomodoroManager', () => ({
  usePomodoro: () => ({ reportLevelCompleted: mockReportLevelCompleted }),
}));

describe('A casa — menu da Sala', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockFocusEffect = undefined;
    await (AsyncStorage as any).clear();
  });

  it('a Sala oferece Formas, O Tempo e o Piano das Boquinhas', async () => {
    await render(<CasaFloorPlan />);
    expect(screen.queryByText('Piano das Boquinhas')).toBeNull(); // menu fechado

    await fireEvent.press(screen.getByText('Sala'));

    expect(screen.getByText('Hora de Brincar na Sala!')).toBeTruthy();
    expect(screen.getByText('Formas')).toBeTruthy();
    expect(screen.getByText('O Tempo')).toBeTruthy();
    expect(screen.getByText('Piano das Boquinhas')).toBeTruthy();
  });

  it('tocar no Piano das Boquinhas fecha o menu e abre o jogo', async () => {
    await render(<CasaFloorPlan />);
    await fireEvent.press(screen.getByText('Sala'));
    await fireEvent.press(screen.getByText('Piano das Boquinhas'));

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/trilha/casa/boquinhas');
    expect(screen.queryByText('Hora de Brincar na Sala!')).toBeNull();
  });

  it('as outras opções da Sala continuam levando aos mesmos jogos', async () => {
    await render(<CasaFloorPlan />);

    await fireEvent.press(screen.getByText('Sala'));
    await fireEvent.press(screen.getByText('Formas'));
    expect(mockPush).toHaveBeenLastCalledWith('/trilha/casa/formas');

    await fireEvent.press(screen.getByText('Sala'));
    await fireEvent.press(screen.getByText('O Tempo'));
    expect(mockPush).toHaveBeenLastCalledWith('/trilha/casa/sala');
  });

  it('mostra as estrelas guardadas ao abrir e avisa o Pomodoro', async () => {
    await AsyncStorage.setItem(STARS_KEY, '12');
    await render(<CasaFloorPlan />);

    await waitFor(() => expect(screen.getByText('12')).toBeTruthy());
    expect(mockReportLevelCompleted).toHaveBeenCalled();
  });

  it('ao voltar de um jogo (a tela não é refeita) mostra as estrelas que ela acabou de ganhar', async () => {
    await AsyncStorage.setItem(STARS_KEY, '3');
    await render(<CasaFloorPlan />);
    await waitFor(() => expect(screen.getByText('3')).toBeTruthy());

    await AsyncStorage.setItem(STARS_KEY, '8'); // o jogo deu estrelas
    await act(async () => {
      mockFocusEffect?.(); // a casa volta ao foco
    });

    await waitFor(() => expect(screen.getByText('8')).toBeTruthy());
  });
});
