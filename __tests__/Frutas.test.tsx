import React from 'react';
import { render, fireEvent, screen, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import GameScreen from '../app/trilha/casa/[jogo]';
import { pools } from '../data/pools';

let mockParams: Record<string, string> = {};
const mockReplace = jest.fn();
const mockDismissTo = jest.fn();
const mockCompleteCurrentActivity = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: mockReplace, dismissTo: mockDismissTo, back: jest.fn() }),
  useLocalSearchParams: () => mockParams,
}));

jest.mock('../components/ProgressionManager', () => ({
  useProgression: () => ({ completeCurrentActivity: mockCompleteCurrentActivity }),
}));

jest.mock('../components/VoiceManager', () => ({
  playOfflineVoice: jest.fn(),
  playRandomElogio: jest.fn(() => 'Muito bem'),
  playSyllables: jest.fn(),
  stopVoice: jest.fn(),
}));

jest.mock('../components/CelebrationParticles', () => () => null);

const STARS_KEY = '@fala_comigo_stars';
const frutas = pools.frutas;

async function advance(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

const options = () => screen.queryAllByTestId(/^opcao-/);
const optionKeys = () => options().map((o) => (o.props.testID as string).replace('opcao-', ''));

/** A cor que o cartão pede ("VERMELHA"): só uma das opções tem essa cor. */
const colorAsked = () => {
  const node = screen.getByText(/^(VERMELHA|AMARELA|ROXA|VERDE|LARANJA)$/);
  return String(node.props.children).toLowerCase();
};
const correctOption = () => {
  const color = colorAsked();
  const matches = optionKeys().filter((key) => frutas.items[key].instructionColor === color);
  expect(matches).toHaveLength(1);
  return matches[0];
};

/** Ela acerta um desafio e espera a barra andar (3,3 s). */
async function solveRound() {
  await fireEvent.press(screen.getByTestId(`opcao-${correctOption()}`));
  await advance(3400);
}

async function openGame(params: Record<string, string>) {
  mockParams = params;
  await render(<GameScreen />);
  await advance(500); // a primeira rodada começa
}

describe('Jogo das Frutas — o nível que a trilha manda', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await (AsyncStorage as any).clear();
  });

  it.each([
    [1, 1, 1],
    [2, 2, 2],
    [3, 3, 3],
    [4, 5, 5],
    [5, 7, 8], // 8 frutas no máximo; sem repetir a cor da pedida sobram 7 ou 8
  ])('na trilha com ?level=%i aparecem de %i a %i frutas', async (level, min, max) => {
    await openGame({ jogo: 'frutas', level: String(level), routine: '1' });
    expect(options().length).toBeGreaterThanOrEqual(min);
    expect(options().length).toBeLessThanOrEqual(max);
  });

  it('as outras frutas nunca têm a cor da pedida (só uma resposta certa)', async () => {
    for (const level of ['3', '4', '5']) {
      await openGame({ jogo: 'frutas', level, routine: '1' });
      expect(correctOption()).toBeTruthy();
      await screen.unmount();
    }
  });

  it('o nível 3 da trilha tem 5 desafios e, ao fim, dá 5 estrelas e segue para a próxima atividade', async () => {
    await openGame({ jogo: 'frutas', level: '3', routine: '1' });

    for (let round = 0; round < 5; round++) {
      expect(options()).toHaveLength(3);
      expect(screen.queryByText('Você conseguiu!')).toBeNull();
      await solveRound();
    }

    expect(screen.getByText('Você conseguiu!')).toBeTruthy();
    expect(await AsyncStorage.getItem(STARS_KEY)).toBe('5');
    await fireEvent.press(screen.getByText('Próxima Atividade'));
    expect(mockCompleteCurrentActivity).toHaveBeenCalledTimes(1);
    expect(mockDismissTo).toHaveBeenCalledWith('/trilha');
  });

  it('o nível 1 da trilha continua sendo uma fruta só, num desafio só', async () => {
    await openGame({ jogo: 'frutas', level: '1', routine: '1' });
    expect(options()).toHaveLength(1);
    await solveRound();
    expect(screen.getByText('Você conseguiu!')).toBeTruthy();
  });

  it('na trilha o nível não sobe sozinho dentro da mesma visita', async () => {
    await openGame({ jogo: 'frutas', level: '2', routine: '1' });
    for (let round = 0; round < 5; round++) await solveRound();
    expect(screen.getByText('Você conseguiu!')).toBeTruthy();
    expect(screen.queryByText(/Nível 2 Concluído/)).toBeNull();
  });
});

describe('Jogo das Frutas — jogo livre (Sala e Jogos Livres)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await (AsyncStorage as any).clear();
  });

  it('sem trilha começa no nível 1 e sobe sozinho: 1 fruta, depois 2, depois 3...', async () => {
    await openGame({ jogo: 'frutas' });
    expect(options()).toHaveLength(1);
    await solveRound();
    await advance(500);
    expect(screen.getByText('Nível 1 Concluído!')).toBeTruthy();
    await advance(3600);
    expect(options()).toHaveLength(2);
  });
});
