import React from 'react';
import { render, fireEvent, screen, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BoquinhasScreen from '../app/trilha/casa/boquinhas';
import { FLAT_SUBLEVELS } from '../data/boquinhasProgression';

let mockParams: Record<string, string> = {};
const mockReplace = jest.fn();
const mockDismissTo = jest.fn();
const mockBack = jest.fn();
let mockCanGoBack = true;
const mockCompleteCurrentActivity = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: mockReplace,
    dismissTo: mockDismissTo,
    back: mockBack,
    canGoBack: () => mockCanGoBack,
  }),
  useLocalSearchParams: () => mockParams,
}));

jest.mock('../components/ProgressionManager', () => ({
  useProgression: () => ({ completeCurrentActivity: mockCompleteCurrentActivity }),
}));

// Sem microfone neste aparelho de teste: o jogo segue só com o toque e não pergunta nada
jest.mock('../components/useMicLevel', () => ({
  useMicLevel: () => ({
    permission: 'unavailable',
    isListening: false,
    checkPermission: async () => 'unavailable',
    requestPermission: async () => 'unavailable',
    start: async () => false,
    stop: () => {},
  }),
}));

jest.mock('../components/notePlayer', () => ({ playNote: jest.fn(), stopNote: jest.fn() }));

jest.mock('../components/VoiceManager', () => ({
  playOfflineVoice: jest.fn(),
  playRandomElogio: jest.fn(() => 'Muito bem'),
  playSyllables: jest.fn(),
  stopVoice: jest.fn(),
}));

jest.mock('../components/CelebrationParticles', () => () => null);

// A ordem das teclas é sorteada; aqui ela é sempre a 1ª, 2ª, 3ª, 4ª e 5ª tecla
jest.mock('../components/boquinhasRules', () => ({
  ...jest.requireActual('../components/boquinhasRules'),
  buildChallengeOrder: () => [0, 1, 2, 3, 4],
}));

const KEY_LABELS = FLAT_SUBLEVELS[0].sublevel.syllables;

async function advance(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

/** Ela acerta as 5 teclas da rodada e espera a comemoração terminar. */
async function playWholeRun() {
  await act(async () => {}); // o jogo lê o progresso salvo e começa a rodada
  for (let i = 0; i < KEY_LABELS.length; i++) {
    await fireEvent.press(screen.getByLabelText(`Tecla ${KEY_LABELS[i]}`));
    if (i < KEY_LABELS.length - 1) {
      await advance(3800); // elogio e passagem para a próxima tecla
    }
  }
  await advance(1800); // "Viva! Você completou!"
  await advance(3600); // fim da comemoração: aparece o cartão da rodada concluída
}

describe('Piano das Boquinhas — aberto pela trilha (rotina)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockParams = { level: '1', routine: '1' };
    mockCanGoBack = true;
    await (AsyncStorage as any).clear();
  });

  it('ao concluir a rodada só oferece "Próxima Atividade", que conclui a atividade e volta para a trilha', async () => {
    await render(<BoquinhasScreen />);
    await playWholeRun();

    expect(screen.getByText('🌟 Rodada concluída!')).toBeTruthy();
    expect(screen.getByText('Próxima Atividade')).toBeTruthy();
    expect(screen.queryByText('Continuar ▶')).toBeNull();
    expect(screen.queryByText('Voltar para os jogos')).toBeNull();
    expect(mockCompleteCurrentActivity).not.toHaveBeenCalled(); // ainda não: falta ela tocar no botão

    await fireEvent.press(screen.getByText('Próxima Atividade'));

    expect(mockCompleteCurrentActivity).toHaveBeenCalledTimes(1);
    // volta para a trilha que já está aberta por baixo do jogo, sem empilhar outra
    expect(mockDismissTo).toHaveBeenCalledWith('/trilha');
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('a seta de voltar, depois de concluir a rodada, também conclui a atividade (ela não precisa repetir)', async () => {
    await render(<BoquinhasScreen />);
    await playWholeRun();

    await fireEvent.press(screen.getByLabelText('Voltar'));

    expect(mockCompleteCurrentActivity).toHaveBeenCalledTimes(1);
    expect(mockDismissTo).toHaveBeenCalledWith('/trilha');
    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('a seta de voltar no meio da rodada volta para a trilha SEM concluir a atividade', async () => {
    await render(<BoquinhasScreen />);
    await act(async () => {});
    await fireEvent.press(screen.getByLabelText(`Tecla ${KEY_LABELS[0]}`));
    await advance(3800); // está na 2ª tecla da rodada

    await fireEvent.press(screen.getByLabelText('Voltar'));

    expect(mockCompleteCurrentActivity).not.toHaveBeenCalled();
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
    expect(mockDismissTo).not.toHaveBeenCalled();
  });

  it('sem histórico de navegação, a seta no meio da rodada leva para a trilha', async () => {
    mockCanGoBack = false;
    await render(<BoquinhasScreen />);
    await act(async () => {});

    await fireEvent.press(screen.getByLabelText('Voltar'));

    expect(mockReplace).toHaveBeenCalledWith('/trilha');
    expect(mockCompleteCurrentActivity).not.toHaveBeenCalled();
  });
});

describe('Piano das Boquinhas — jogo livre (Sala ou Jogos Livres)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockParams = {};
    mockCanGoBack = true;
    await (AsyncStorage as any).clear();
  });

  it('ao concluir a rodada continua oferecendo "Continuar" e "Voltar para os jogos", sem mexer na trilha', async () => {
    await render(<BoquinhasScreen />);
    await playWholeRun();

    expect(screen.getByText('Continuar ▶')).toBeTruthy();
    expect(screen.getByText('Voltar para os jogos')).toBeTruthy();
    expect(screen.queryByText('Próxima Atividade')).toBeNull();

    await fireEvent.press(screen.getByText('Voltar para os jogos'));

    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockCompleteCurrentActivity).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('sem histórico de navegação, a seta leva para a casa', async () => {
    mockCanGoBack = false;
    await render(<BoquinhasScreen />);
    await act(async () => {});

    await fireEvent.press(screen.getByLabelText('Voltar'));

    expect(mockReplace).toHaveBeenCalledWith('/trilha/casa');
  });
});
