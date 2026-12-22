import React from 'react';
import { StyleSheet } from 'react-native';
import { render, fireEvent, screen, act } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import * as expoAudio from 'expo-audio';
import BolhasMusicais from '../app/trilha/casa/bolhas_musicais';
import { PARABENS, NOTE_INFO, NoteId, SCALE, levelPlan, songNotes } from '../data/bolhasMusicais';

let mockParams: Record<string, string> = {};
let mockLap = 0;
const mockReplace = jest.fn();
const mockDismissTo = jest.fn();
const mockCompleteCurrentActivity = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: mockReplace, dismissTo: mockDismissTo, back: jest.fn() }),
  useLocalSearchParams: () => mockParams,
}));

jest.mock('../components/ProgressionManager', () => ({
  useProgression: () => ({ completeCurrentActivity: mockCompleteCurrentActivity, lap: mockLap }),
}));

// Cada tocador criado guarda o volume, e cada arquivo de som vira o nome da nota (no Jest todo .wav seria "1")
jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ play: jest.fn(), remove: jest.fn(), volume: 1 })),
}));
jest.mock('../assets/sounds/do.wav', () => 'do');
jest.mock('../assets/sounds/re.wav', () => 're');
jest.mock('../assets/sounds/mi.wav', () => 'mi');
jest.mock('../assets/sounds/fa.wav', () => 'fa');
jest.mock('../assets/sounds/sol.wav', () => 'sol');
jest.mock('../assets/sounds/la.wav', () => 'la');
jest.mock('../assets/sounds/si.wav', () => 'si');
jest.mock('../assets/sounds/do2.wav', () => 'do2');
jest.mock('../assets/sounds/re2.wav', () => 're2');
jest.mock('../assets/sounds/mi2.wav', () => 'mi2');
jest.mock('../assets/sounds/fa2.wav', () => 'fa2');
jest.mock('../assets/sounds/sol2.wav', () => 'sol2');

const STARS_KEY = '@fala_comigo_stars';
const AREA = { width: 390, height: 600 };

const createPlayer = expoAudio.createAudioPlayer as unknown as jest.Mock;

/** Os sons tocados até agora, na ordem (cada item é o nome da nota). */
const soundsPlayed = () => createPlayer.mock.calls.map((c) => c[0] as string);
/** Os sons tocados com volume baixinho (os acordes). */
const quietSounds = () =>
  createPlayer.mock.calls
    .map((c, i) => ({ note: c[0] as string, volume: createPlayer.mock.results[i].value.volume }))
    .filter((p) => p.volume < 1)
    .map((p) => p.note);

async function advance(ms: number) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

async function openGame() {
  await render(<BolhasMusicais />);
  await act(async () => {
    fireEvent(screen.getByTestId('area-de-jogo'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, ...AREA } } });
  });
}

const banner = () => screen.getByTestId('faixa-instrucao').props.children as string;
const bubble = (i: number) => screen.getByTestId(`bolha-${i}`);
const isLit = (i: number) => !!bubble(i).props.accessibilityState?.selected;
const isDisabled = (i: number) => !!bubble(i).props.accessibilityState?.disabled;
const bubbleCount = () => screen.queryAllByTestId(/^bolha-/).length;
const hasHint = (i: number) => !!bubble(i).props.accessibilityHint;

/** Espera a demonstração terminar (as bolhas soltas) — avançando o relógio aos poucos. */
async function waitUntilReleased() {
  for (let i = 0; i < 60 && !banner().startsWith('Agora você'); i++) await advance(500);
  expect(banner().startsWith('Agora você')).toBe(true);
}

/** Estoura as bolhas de uma rodada de ordem, na ordem pedida (pelo nome da nota na bolha). */
async function popInOrder(names: string[]) {
  for (const name of names) {
    await fireEvent.press(screen.getAllByLabelText(`Bolha ${name}`)[0]);
  }
}

const namesOf = (notes: NoteId[]) => notes.map((n) => NOTE_INFO[n].name);

async function finishLastBubbleWait() {
  await advance(2600); // a pequena comemoração antes da próxima rodada
}

describe('Bolhas Musicais — escala em ordem, com demonstração', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockParams = { level: '3', routine: '1' };
    mockLap = 0;
    await (AsyncStorage as any).clear();
  });

  it('só começa depois de medir a área de jogo', async () => {
    await render(<BolhasMusicais />);
    await advance(5000);
    expect(bubbleCount()).toBe(0);
    expect(soundsPlayed()).toEqual([]);
  });

  it('antes de pedir a ordem, as bolhas ficam paradas e acendem uma a uma, tocando Dó, Ré e Mi', async () => {
    await openGame();

    expect(banner()).toBe('Escute as notas!');
    expect(bubbleCount()).toBe(3);
    [0, 1, 2].forEach((i) => expect(isDisabled(i)).toBe(true));
    expect([0, 1, 2].map(isLit)).toEqual([false, false, false]);
    expect(soundsPlayed()).toEqual([]);

    await advance(300);
    expect(Speech.speak).toHaveBeenCalledWith('Escute as notas.', { language: 'pt-BR' });

    await advance(1500); // 1,8 s: a primeira nota
    expect([0, 1, 2].map(isLit)).toEqual([true, false, false]);
    expect(banner()).toBe('♪ Dó');
    expect(soundsPlayed()).toEqual(['do']);

    await advance(700);
    expect([0, 1, 2].map(isLit)).toEqual([false, true, false]);
    expect(banner()).toBe('♪ Ré');
    expect(soundsPlayed()).toEqual(['do', 're']);

    await advance(700);
    expect([0, 1, 2].map(isLit)).toEqual([false, false, true]);
    expect(soundsPlayed()).toEqual(['do', 're', 'mi']);
  });

  it('as bolhas acendem na ordem da escala, uma por vez, e depois são soltas', async () => {
    await openGame();
    await waitUntilReleased();

    expect(banner()).toBe('Agora você! Estoure o Dó');
    [0, 1, 2].forEach((i) => expect(isDisabled(i)).toBe(false));
    expect([0, 1, 2].map(isLit)).toEqual([false, false, false]);
    expect(Speech.speak).toHaveBeenLastCalledWith('Agora é a sua vez! Comece pelo Dó.', { language: 'pt-BR' });
    // a demonstração tocou a escala inteira da rodada, uma vez
    expect(soundsPlayed()).toEqual(['do', 're', 'mi']);
  });

  it('tocar numa bolha durante a demonstração não faz nada', async () => {
    await openGame();
    await advance(2000);
    const before = soundsPlayed();
    await fireEvent.press(bubble(2));
    expect(bubbleCount()).toBe(3);
    expect(soundsPlayed()).toEqual(before);
  });

  it('errar a ordem não estoura: diz a nota certa e a bolha certa pulsa um pouquinho', async () => {
    await openGame();
    await waitUntilReleased();
    createPlayer.mockClear();

    await fireEvent.press(screen.getByLabelText('Bolha Mi'));
    expect(banner()).toBe('Primeiro é o Dó!');
    expect(Speech.speak).toHaveBeenLastCalledWith('Dó', { language: 'pt-BR', rate: 0.85, pitch: 0.6 });
    expect(bubbleCount()).toBe(3);
    expect(soundsPlayed()).toEqual([]);
    expect([0, 1, 2].map(hasHint)).toEqual([true, false, false]);

    await advance(3000); // a dica some sozinha
    expect([0, 1, 2].map(hasHint)).toEqual([false, false, false]);
  });

  it('estourar na ordem toca a nota de cada bolha e avança até o fim das duas rodadas do nível', async () => {
    await openGame();
    await waitUntilReleased();
    createPlayer.mockClear();

    await fireEvent.press(screen.getByLabelText('Bolha Dó'));
    expect(banner()).toBe('Muito bem! Agora o Ré');
    await fireEvent.press(screen.getByLabelText('Bolha Ré'));
    expect(banner()).toBe('Muito bem! Agora o Mi');
    await fireEvent.press(screen.getByLabelText('Bolha Mi'));
    expect(banner()).toBe('Incrível! Escala completa!'); // não é a última rodada do nível
    expect(soundsPlayed()).toEqual(['do', 're', 'mi']);
    expect(bubbleCount()).toBe(0);

    await finishLastBubbleWait();
    // 2ª rodada: de novo a demonstração antes de soltar
    expect(banner()).toBe('Escute as notas!');
    expect(bubbleCount()).toBe(3);
    await waitUntilReleased();
    await popInOrder(['Dó', 'Ré', 'Mi']);
    expect(banner()).toBe('Estourou o Mi!'); // última da última rodada: o incentivo é o de nível concluído

    await finishLastBubbleWait();
    expect(screen.getByText('Você completou o nível musical!')).toBeTruthy();
    expect(await AsyncStorage.getItem(STARS_KEY)).toBe('5');

    await fireEvent.press(screen.getByText('Próxima Atividade'));
    expect(mockCompleteCurrentActivity).toHaveBeenCalledTimes(1);
    expect(mockDismissTo).toHaveBeenCalledWith('/trilha');
  });

  it('o nível 5 mostra a escala toda subindo, de Dó ao Dó agudo, antes de soltar as 8 bolhas', async () => {
    mockParams = { level: '5', routine: '1' };
    await openGame();
    expect(bubbleCount()).toBe(8);
    await waitUntilReleased();
    expect(soundsPlayed()).toEqual(SCALE);
    await popInOrder(namesOf(SCALE));
    expect(banner()).toBe('Estourou o Dó!');
    // o Dó agudo só vale no fim: o 1º Dó não pode ser estourado por ele
  });

  it('o Dó agudo não vale como o primeiro Dó', async () => {
    mockParams = { level: '5', routine: '1' };
    await openGame();
    await waitUntilReleased();
    createPlayer.mockClear();
    await fireEvent.press(bubble(7)); // o Dó agudo
    expect(banner()).toBe('Primeiro é o Dó!');
    expect(bubbleCount()).toBe(8);
    expect(soundsPlayed()).toEqual([]);
  });

  it('sair da tela no meio da demonstração para tudo: nenhuma nota toca depois', async () => {
    await openGame();
    await advance(2000);
    const count = createPlayer.mock.calls.length;
    await screen.unmount();
    await advance(10000);
    expect(createPlayer.mock.calls.length).toBe(count);
  });
});

describe('Bolhas Musicais — níveis livres (qualquer ordem vale, mas a demonstração vem antes)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockParams = { level: '1', routine: '1' };
    mockLap = 0;
    await (AsyncStorage as any).clear();
  });

  it('também começam mostrando as bolhas na ordem e tocando as notas, antes de soltá-las', async () => {
    await openGame();
    expect(banner()).toBe('Escute as notas!');
    expect(bubbleCount()).toBe(3);
    [0, 1, 2].forEach((i) => expect(isDisabled(i)).toBe(true)); // paradas na fila
    expect(soundsPlayed()).toEqual([]);

    await advance(300);
    expect(Speech.speak).toHaveBeenCalledWith('Escute as notas.', { language: 'pt-BR' });

    await advance(1500); // 1,8 s: a primeira nota
    expect([0, 1, 2].map(isLit)).toEqual([true, false, false]);
    await advance(700);
    expect([0, 1, 2].map(isLit)).toEqual([false, true, false]);
    await advance(700);
    expect([0, 1, 2].map(isLit)).toEqual([false, false, true]);
    expect(soundsPlayed()).toEqual(['do', 're', 'mi']);

    await waitUntilReleased();
    expect(banner()).toBe('Agora você! Estoure as bolhas');
    expect(Speech.speak).toHaveBeenLastCalledWith('Agora é a sua vez! Estoure as bolhas.', { language: 'pt-BR' });
    [0, 1, 2].forEach((i) => expect(isDisabled(i)).toBe(false));
  });

  it('depois de soltas valem em qualquer ordem (a ordem mostrada foi só o exemplo)', async () => {
    await openGame();
    await waitUntilReleased();
    const before = soundsPlayed().length;

    await fireEvent.press(bubble(2));
    await fireEvent.press(bubble(0));
    await fireEvent.press(bubble(1));
    expect(soundsPlayed().slice(before)).toEqual(['mi', 'do', 're']);
    expect(banner()).not.toMatch(/Primeiro é/); // sem "errou": nada de dica de ordem

    await finishLastBubbleWait();
    expect(screen.getByText('Você completou o nível musical!')).toBeTruthy();
  });

  it('o nível 2 mostra as 5 primeiras notas (Dó Ré Mi Fá Sol) em cada uma das duas rodadas', async () => {
    mockParams = { level: '2', routine: '1' };
    await openGame();
    for (let r = 0; r < 2; r++) {
      const before = soundsPlayed().length;
      await waitUntilReleased();
      expect(soundsPlayed().slice(before)).toEqual(['do', 're', 'mi', 'fa', 'sol']);
      expect(bubbleCount()).toBe(5);
      for (let i = 0; i < 5; i++) await fireEvent.press(bubble(i));
      await finishLastBubbleWait();
    }
    expect(screen.getByText('Você completou o nível musical!')).toBeTruthy();
  });
});

describe('Bolhas Musicais — Parabéns pra Você (a volta da música)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockParams = { level: '1', routine: '1' };
    mockLap = 1; // 2ª volta da trilha: a música
    await (AsyncStorage as any).clear();
  });

  it('mostra os acordes e o nome do trecho, e começa tocando o primeiro acorde junto com a primeira nota', async () => {
    await openGame();
    expect(banner()).toBe('Escute a música!');
    expect(screen.getByTestId('faixa-musica').props.children.join('')).toContain('Parabéns pra Você · parte 1 de 4');
    expect(screen.getByTestId('acorde-0').props.accessibilityLabel).toBe('Acorde Dó maior');
    expect(screen.getByTestId('acorde-1').props.accessibilityLabel).toBe('Acorde Sol com sétima');
    expect(bubbleCount()).toBe(6);
    // as bolhas da música são coloridas: o nome da nota aparece na bolha
    expect(screen.getAllByText('Sol')).toHaveLength(3);

    await advance(1800);
    expect(screen.getByTestId('acorde-0').props.accessibilityState.selected).toBe(true);
    expect(screen.getByTestId('acorde-1').props.accessibilityState.selected).toBe(false);
    expect(isLit(0)).toBe(true);
    expect(quietSounds()).toEqual(['do', 'mi', 'sol']); // o acorde de Dó, baixinho
    expect(soundsPlayed().filter((s) => s === 'sol')).toHaveLength(2); // a nota (alta) e o Sol do acorde
  });

  it('toca a melodia no ritmo certo: Sol Sol (curtinhos) Lá Sol Dó e o acorde de Sol com a nota Si', async () => {
    await openGame();
    await advance(1800);
    await advance(643); // 3/4 de tempo depois
    expect(isLit(1)).toBe(true);
    expect(isLit(0)).toBe(false);
    await advance(214);
    expect(isLit(2)).toBe(true); // Lá
    await advance(857);
    expect(isLit(3)).toBe(true); // Sol
    await advance(857);
    expect(isLit(4)).toBe(true); // Dó agudo
    await advance(857);
    expect(isLit(5)).toBe(true); // Si
    expect(screen.getByTestId('acorde-1').props.accessibilityState.selected).toBe(true);
    expect(quietSounds()).toEqual(['do', 'mi', 'sol', 're', 'fa', 'sol', 'si']);
  });

  it('depois da demonstração solta as bolhas e pede na mesma ordem', async () => {
    await openGame();
    await waitUntilReleased();
    expect(banner()).toBe('Agora você! Comece pelo Sol');
    expect(screen.getByTestId('faixa-cor')).toBeTruthy();
    expect(Speech.speak).toHaveBeenLastCalledWith('Agora é a sua vez! Estoure na mesma ordem.', { language: 'pt-BR' });
    expect(screen.queryByTestId('cartoes-de-acordes')).toBeNull(); // os cartões saem
    [0, 1, 2, 3, 4, 5].forEach((i) => expect(isDisabled(i)).toBe(false));
  });

  it('bolhas da mesma cor valem uma pela outra: qualquer Sol serve para o 1º Sol', async () => {
    await openGame();
    await waitUntilReleased();
    createPlayer.mockClear();

    await fireEvent.press(bubble(3)); // o 4º passo também é Sol
    expect(soundsPlayed()).toEqual(['sol']);
    expect(banner()).toBe('Muito bem! Agora o Sol');
    expect(bubbleCount()).toBe(5);
    expect(screen.getAllByLabelText('Bolha Sol')).toHaveLength(2);
  });

  it('errar a nota mostra qual é e faz TODAS as bolhas dessa cor pulsarem', async () => {
    await openGame();
    await waitUntilReleased();
    createPlayer.mockClear();

    await fireEvent.press(bubble(2)); // um Lá, mas o primeiro é Sol
    expect(banner()).toBe('Primeiro é o Sol!');
    expect(soundsPlayed()).toEqual([]);
    expect([0, 1, 2, 3, 4, 5].map(hasHint)).toEqual([true, true, false, true, false, false]);
  });

  it('o trecho completo (6 notas) termina o nível e agradece com a nota Si', async () => {
    await openGame();
    await waitUntilReleased();
    createPlayer.mockClear();
    await popInOrder(namesOf(PARABENS.phrases[0].notes.map((n) => n.note)));
    expect(soundsPlayed()).toEqual(['sol', 'sol', 'la', 'sol', 'do2', 'si']);
    expect(banner()).toBe('Estourou o Si!');

    await finishLastBubbleWait();
    expect(screen.getByText('Você tocou a parte 1 da música!')).toBeTruthy();
    expect(screen.queryByTestId('fita-da-musica')).toBeNull();
    expect(await AsyncStorage.getItem(STARS_KEY)).toBe('5');
  });

  it('o 3º trecho tem o Sol agudo: a bolha dele é Sol (mesma cor) e toca o Sol agudo na hora certa', async () => {
    mockParams = { level: '3', routine: '1' };
    await openGame();
    expect(bubbleCount()).toBe(7);
    await waitUntilReleased();
    createPlayer.mockClear();
    await popInOrder(namesOf(PARABENS.phrases[2].notes.map((n) => n.note)));
    expect(soundsPlayed()).toEqual(['sol', 'sol', 'sol2', 'mi2', 'do2', 'si', 'la']);
  });

  it('o nível 5 é a música inteira: 4 rodadas, e no fim o colar de 25 notas toca a música toda', async () => {
    mockParams = { level: '5', routine: '1' };
    await openGame();

    for (let part = 0; part < 4; part++) {
      await waitUntilReleased();
      expect(screen.getByTestId('faixa-musica').props.children.join('')).toContain(`parte ${part + 1} de 4`);
      await popInOrder(namesOf(PARABENS.phrases[part].notes.map((n) => n.note)));
      await finishLastBubbleWait();
    }

    expect(screen.getByText('Você tocou a música inteira!')).toBeTruthy();
    expect(await AsyncStorage.getItem(STARS_KEY)).toBe('5');
    expect(screen.getByTestId('fita-da-musica')).toBeTruthy();
    expect(screen.queryAllByTestId(/^fita-\d+$/)).toHaveLength(25);

    createPlayer.mockClear();
    // O cronômetro da música começou uns 100 ms antes de esta espera (a rodada fechou no meio dos 2,6 s)
    await advance(3600);
    expect(soundsPlayed()).toEqual([]); // espera a fala "Música linda!" terminar
    await advance(300);
    expect(screen.getByTestId('fita-0').props.accessibilityState.selected).toBe(true);
    await advance(30000);
    const melody = songNotes(PARABENS) as string[];
    const loud = createPlayer.mock.calls
      .map((c, i) => ({ note: c[0] as string, volume: createPlayer.mock.results[i].value.volume }))
      .filter((p) => p.volume === 1)
      .map((p) => p.note);
    expect(loud).toEqual(melody);
    expect(screen.getByTestId('fita-24').props.accessibilityState.selected).toBe(false); // terminou: nenhuma acesa
  });
});

describe('Bolhas Musicais — as voltas do jogo', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockParams = { level: '1', routine: '1' };
    await (AsyncStorage as any).clear();
  });

  it('na trilha: volta 0 é a escala, volta 1 é a música, volta 2 é a escala de novo', async () => {
    mockLap = 0;
    await openGame();
    expect(screen.queryByTestId('faixa-musica')).toBeNull();
    expect(bubbleCount()).toBe(3);
    await screen.unmount();

    mockLap = 1;
    await openGame();
    expect(screen.getByTestId('faixa-musica')).toBeTruthy();
    expect(bubbleCount()).toBe(6);
    await screen.unmount();

    mockLap = 2;
    await openGame();
    expect(screen.queryByTestId('faixa-musica')).toBeNull();
    expect(bubbleCount()).toBe(3);
  });

  it('no jogo livre, ?ciclo=parabens abre direto a música', async () => {
    mockParams = { ciclo: 'parabens' };
    mockLap = 0;
    await openGame();
    expect(screen.getByTestId('faixa-musica')).toBeTruthy();
    expect(bubbleCount()).toBe(6);
  });

  it('no jogo livre, depois do fim da escala o jogo recomeça com a música de verdade', async () => {
    mockParams = {};
    mockLap = 0;
    await openGame();

    // Nível 1 (livre): 1 rodada de 3 bolhas, depois da demonstração
    const popAll = async () => {
      await waitUntilReleased();
      for (const b of screen.queryAllByTestId(/^bolha-/)) await fireEvent.press(b);
    };
    await popAll();
    await finishLastBubbleWait();
    expect(banner()).toBe('Nível 1 Concluído!');
    await advance(3600);

    // Nível 2 (livre): 2 rodadas de 5 bolhas
    for (let r = 0; r < 2; r++) {
      await popAll();
      await finishLastBubbleWait();
    }
    expect(banner()).toBe('Nível 2 Concluído!');
    await advance(3600);

    // Níveis 3 e 4 (ordem): 2 rodadas cada
    for (const level of [3, 4]) {
      const names = namesOf(levelPlan('escala', level).rounds[0].steps.map((s) => s.note));
      for (let r = 0; r < 2; r++) {
        await waitUntilReleased();
        await popInOrder(names);
        await finishLastBubbleWait();
      }
      expect(banner()).toBe(`Nível ${level} Concluído!`);
      await advance(3600);
    }

    // Nível 5 (ordem): a escala inteira
    await waitUntilReleased();
    await popInOrder(namesOf(SCALE));
    await finishLastBubbleWait();
    expect(banner()).toBe('Agora uma música de verdade!');
    expect(await AsyncStorage.getItem(STARS_KEY)).toBeNull(); // as estrelas só no fim de tudo
    expect(Speech.speak).toHaveBeenLastCalledWith('Nível 5 concluído! Agora uma música de verdade!', { language: 'pt-BR', rate: 0.82 });

    await advance(4600);
    expect(screen.getByTestId('faixa-musica')).toBeTruthy();
    expect(bubbleCount()).toBe(6);

    // a música: nível 1 (1º trecho)
    await waitUntilReleased();
    await popInOrder(namesOf(PARABENS.phrases[0].notes.map((n) => n.note)));
    await finishLastBubbleWait();
    expect(banner()).toBe('Nível 1 Concluído!');
  });
});


describe('Bolhas Musicais — a fila de bolhas acompanha o tamanho da área de jogo', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockParams = { level: '3', routine: '1' };
    mockLap = 1; // a volta da música: o selo e os cartões de acordes ocupam lugar na tela
    await (AsyncStorage as any).clear();
  });

  /** Onde a bolha está agora: canto de cima, tamanho (a bolha parada fica em left/translateY). */
  const box = (i: number) => {
    const style = StyleSheet.flatten(screen.getByTestId(`caixa-bolha-${i}`).props.style) as any;
    const ty = (style.transform as any[]).find((t) => 'translateY' in t).translateY as number;
    return { x: style.left as number, y: ty, size: style.width as number };
  };
  const allBoxes = () => Array.from({ length: bubbleCount() }, (_, i) => box(i));

  const resizeArea = async (height: number) => {
    await act(async () => {
      fireEvent(screen.getByTestId('area-de-jogo'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: AREA.width, height } } });
    });
  };

  it('o selo da música já aparece antes de medir a área (a área não encolhe depois da fila pronta)', async () => {
    await render(<BolhasMusicais />);
    expect(bubbleCount()).toBe(0);
    expect(screen.getByTestId('faixa-musica').props.children.join('')).toContain('Parabéns pra Você · parte 3 de 4');
  });

  it('as bolhas da fila cabem na área, sem se tocar', async () => {
    await openGame();
    const boxes = allBoxes();
    expect(boxes).toHaveLength(7);
    boxes.forEach((b) => {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.size).toBeLessThanOrEqual(AREA.width);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.y + b.size).toBeLessThanOrEqual(AREA.height);
    });
    for (let a = 0; a < boxes.length; a++) {
      for (let b = a + 1; b < boxes.length; b++) {
        const d = Math.hypot(boxes[a].x - boxes[b].x, boxes[a].y - boxes[b].y);
        expect(d).toBeGreaterThanOrEqual(boxes[a].size);
      }
    }
  });

  it('se a área encolher com as bolhas ainda paradas na fila, elas são reencaixadas dentro da nova área', async () => {
    await openGame();
    const antes = allBoxes();
    const lowestBefore = Math.max(...antes.map((b) => b.y + b.size));
    expect(lowestBefore).toBeGreaterThan(560);

    await resizeArea(520);

    const depois = allBoxes();
    expect(depois).toHaveLength(7);
    depois.forEach((b) => {
      expect(b.y + b.size).toBeLessThanOrEqual(520);
      expect(b.x + b.size).toBeLessThanOrEqual(AREA.width);
    });
    expect(Math.max(...depois.map((b) => b.y + b.size))).toBeLessThan(lowestBefore);
    // a demonstração continua do ponto onde estava, com as mesmas bolhas
    expect(bubbleCount()).toBe(7);
    await advance(1900);
    expect(isLit(0)).toBe(true);
    expect(soundsPlayed()).toContain('sol');
  });

  it('depois de soltas, mudar a área não reencaixa nada (as bolhas já estão boiando)', async () => {
    await openGame();
    await waitUntilReleased();
    const antes = allBoxes();
    await resizeArea(520);
    expect(allBoxes()).toEqual(antes);
    expect(bubbleCount()).toBe(7);
  });
});
