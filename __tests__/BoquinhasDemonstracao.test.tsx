import React from 'react';
import { render, fireEvent, screen, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BoquinhasScreen from '../app/trilha/casa/boquinhas';
import { FLAT_SUBLEVELS, PIANO_KEYS } from '../data/boquinhasProgression';
import { soundKeyFor } from '../components/mouthPoses';
import { playNote } from '../components/notePlayer';
import { playSyllables } from '../components/VoiceManager';

const STORAGE_KEY = '@fala_comigo_boquinhas_v1';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), dismissTo: jest.fn(), back: jest.fn(), canGoBack: () => true }),
  useLocalSearchParams: () => ({}),
}));

jest.mock('../components/ProgressionManager', () => ({
  useProgression: () => ({ completeCurrentActivity: jest.fn() }),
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

// A ordem das teclas é sorteada na etapa 3; aqui ela é sempre a 1ª, 2ª, 3ª, 4ª e 5ª tecla
jest.mock('../components/boquinhasRules', () => ({
  ...jest.requireActual('../components/boquinhasRules'),
  buildChallengeOrder: () => [0, 1, 2, 3, 4],
}));

const VOGAIS = 0;
const FAMILIA_P = 1;
const LABELS = (position: number) => FLAT_SUBLEVELS[position].sublevel.syllables;

async function advance(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

async function openGameAt(position: number, stage: 1 | 2 | 3) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ position, stage }));
  await render(<BoquinhasScreen />);
  await act(async () => {}); // lê o progresso salvo e começa a rodada
}

const caption = (text: string) => screen.queryByText(text);
const showsMouth = () => screen.queryByTestId('palco-com-boquinha') !== null;

// Tempos do jogo: a abertura da visita (1,9 s) vem antes da primeira demonstração
const FIRST_DEMO_AT = 1900;
const GAP_BEFORE_DEMO = 450;
const DEMO = 2300;

describe('Piano das Boquinhas — o app apresenta o desafio antes de pedir (vogais, nas 3 etapas)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await (AsyncStorage as any).clear();
  });

  it.each([1, 2, 3] as const)('etapa %i: mostra a boquinha, toca a nota e fala o A antes de pedir', async (stage) => {
    await openGameAt(VOGAIS, stage);

    // Logo de saída: a frase já diz para olhar a boquinha e ela aparece no palco; ainda não tocou nada
    expect(caption('Olhe a boquinha do A')).toBeTruthy();
    expect(showsMouth()).toBe(true);
    expect(playNote).not.toHaveBeenCalled();

    await advance(FIRST_DEMO_AT);
    expect(playNote).toHaveBeenCalledTimes(1);
    expect(playNote).toHaveBeenCalledWith(PIANO_KEYS[0].note);
    await advance(300); // a voz entra um instante depois da nota
    expect(playSyllables).toHaveBeenCalledTimes(1);
    expect((playSyllables as jest.Mock).mock.calls[0][0]).toBe('a');

    // Só depois da demonstração é a vez dela
    expect(caption('Agora você! Faça o A')).toBeNull();
    await advance(DEMO);
    expect(caption('Olhe a boquinha do A')).toBeNull();
    const listening = stage === 3 ? 'Agora você! Faça o A. É a tecla vermelha.' : 'Agora você! Faça o A';
    expect(caption(listening)).toBeTruthy();
  });

  it('a boquinha da demonstração some na etapa 3 quando é a vez dela (só letra e cor); nas outras etapas fica', async () => {
    for (const stage of [1, 2, 3] as const) {
      await openGameAt(VOGAIS, stage);
      await advance(FIRST_DEMO_AT + DEMO);
      expect(showsMouth()).toBe(stage !== 3);
      await screen.unmount();
      jest.clearAllMocks();
    }
  });

  it('na etapa 3 só há a letra na vez dela: nenhuma boquinha nas teclas', async () => {
    await openGameAt(VOGAIS, 3);
    await advance(FIRST_DEMO_AT + DEMO);
    expect(screen.queryByTestId('palco-so-letra')).toBeTruthy();
    expect(screen.queryByTestId('palco-com-boquinha')).toBeNull();
  });

  it.each([1, 2, 3] as const)('etapa %i: cada uma das 5 teclas é apresentada antes de ser pedida', async (stage) => {
    await openGameAt(VOGAIS, stage);
    const labels = LABELS(VOGAIS);
    let wait = FIRST_DEMO_AT;

    for (let i = 0; i < labels.length; i++) {
      // A tecla da vez começa pela apresentação: a frase e a boquinha já estão na tela
      expect(caption(`Olhe a boquinha do ${labels[i]}`)).toBeTruthy();
      expect(showsMouth()).toBe(true);
      jest.clearAllMocks(); // os sons da tecla anterior não contam

      await advance(wait);
      expect(playNote).toHaveBeenCalledTimes(1);
      expect(playNote).toHaveBeenCalledWith(PIANO_KEYS[i].note);
      await advance(300); // a voz entra um instante depois da nota
      expect(playSyllables).toHaveBeenCalledTimes(1);
      expect((playSyllables as jest.Mock).mock.calls[0][0]).toBe(soundKeyFor(labels[i]));

      await advance(DEMO);
      expect(caption(`Olhe a boquinha do ${labels[i]}`)).toBeNull(); // agora é a vez dela

      await fireEvent.press(screen.getByLabelText(`Tecla ${labels[i]}`));
      if (i === labels.length - 1) break;
      await advance(3800); // a tecla responde, vem o elogio e começa a apresentação da próxima
      wait = GAP_BEFORE_DEMO;
    }
  });

  it('se ela não responde, a demonstração volta uma vez (também na etapa 3)', async () => {
    await openGameAt(VOGAIS, 3);
    await advance(FIRST_DEMO_AT + DEMO); // vez dela
    jest.clearAllMocks();
    await advance(15000); // sem resposta por um tempo
    expect(caption('Olhe a boquinha do A')).toBeTruthy();
    expect(playNote).toHaveBeenCalledWith(PIANO_KEYS[0].note);
    expect(showsMouth()).toBe(true);
  });
});

describe('Piano das Boquinhas — nas outras famílias a demonstração continua saindo com as etapas', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await (AsyncStorage as any).clear();
  });

  it('família do P, etapa 1: apresenta o desafio (nota + som), como antes', async () => {
    await openGameAt(FAMILIA_P, 1);
    expect(caption('Olhe a boquinha do Pa')).toBeTruthy();
    await advance(FIRST_DEMO_AT + 300);
    expect(playNote).toHaveBeenCalledWith(PIANO_KEYS[0].note);
    expect((playSyllables as jest.Mock).mock.calls[0][0]).toBe('pa');
  });

  it.each([2, 3] as const)('família do P, etapa %i: o app não toca antes; espera por ela', async (stage) => {
    await openGameAt(FAMILIA_P, stage);
    await advance(5000);
    expect(playNote).not.toHaveBeenCalled();
    expect(playSyllables).not.toHaveBeenCalled();
    expect(caption('Olhe a boquinha do Pa')).toBeNull();
  });
});
