import React from 'react';
import { View } from 'react-native';
import { render, fireEvent, screen, act } from '@testing-library/react-native';
import FormasGameScreen from '../app/trilha/casa/formas';

// Nível 2: 3 peças na bandeja e 4 buracos no tabuleiro, e a primeira peça ainda não fecha a rodada
let mockParams: Record<string, string> = { level: '2' };

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => mockParams,
}));

jest.mock('../components/ProgressionManager', () => ({
  useProgression: () => ({ completeCurrentActivity: jest.fn() }),
}));

jest.mock('../components/VoiceManager', () => ({
  playOfflineVoice: jest.fn(),
  playRandomElogio: jest.fn(() => 'Muito bem'),
  playSyllables: jest.fn(),
  stopVoice: jest.fn(),
}));

const MISS_TEXT = 'Quase! Coloque na forma certa.';
const HOLE_SIZE = 100;

// O measure() dos componentes de teste é um jest.fn() compartilhado: cada teste diz onde os buracos estão
const measure = (View as any).prototype.measure as jest.Mock;

type Spot = { x: number; y: number };

/** Faz o measure() de cada buraco responder como um aparelho de verdade: com o lugar que ele tem AGORA. */
function placeHoles(spotOf: (shape: string) => Spot) {
  measure.mockImplementation(function (this: any, callback: (...args: number[]) => void) {
    const id: string = this?.props?.testID ?? '';
    const spot = id.startsWith('buraco-') ? spotOf(id.slice('buraco-'.length)) : { x: 0, y: 0 };
    callback(0, 0, HOLE_SIZE, HOLE_SIZE, spot.x, spot.y);
  });
}

const centerOf = (spot: Spot): Spot => ({ x: spot.x + HOLE_SIZE / 2, y: spot.y + HOLE_SIZE / 2 });

const shapeOf = (testID: string) => testID.replace(/^(peca|buraco)-/, '');
const piecesOnTray = () => screen.getAllByTestId(/^peca-/).map((el) => shapeOf(el.props.testID));
const holesOnBoard = () => screen.getAllByTestId(/^buraco-/).map((el) => shapeOf(el.props.testID));

/** O dedo solta a peça em (x, y) da tela. */
async function dropPiece(shape: string, at: Spot) {
  await fireEvent(screen.getByTestId(`peca-${shape}`), 'responderRelease', {
    nativeEvent: { pageX: at.x, pageY: at.y },
  });
  await act(async () => {
    jest.advanceTimersByTime(0);
  });
}

describe('Jogo das Formas — soltar a peça no buraco', () => {
  beforeEach(() => {
    mockParams = { level: '2' };
  });

  afterEach(() => {
    measure.mockReset();
  });

  it('o jogo sorteia 3 peças e 4 buracos no nível 2 (base dos outros testes)', async () => {
    await render(<FormasGameScreen />);
    expect(piecesOnTray()).toHaveLength(3);
    expect(holesOnBoard()).toHaveLength(4);
  });

  it('aceita a peça solta no buraco onde ele está agora, mesmo que antes estivesse em outro lugar', async () => {
    await render(<FormasGameScreen />);
    const holes = holesOnBoard();
    const shape = piecesOnTray()[0];

    // O aparelho já tinha avisado uma posição antiga deste buraco (o buraco trocou de lugar depois,
    // como acontece quando as formas são sorteadas de novo na rodada seguinte)...
    await fireEvent(screen.getByTestId(`buraco-${shape}`), 'layout', {
      nativeEvent: { layout: { x: 5, y: 5, width: HOLE_SIZE, height: HOLE_SIZE } },
    });
    // ...e agora cada buraco está em um canto diferente da tela
    placeHoles((s) => ({ x: 40 + holes.indexOf(s) * 220, y: 500 }));

    await dropPiece(shape, centerOf({ x: 40 + holes.indexOf(shape) * 220, y: 500 }));

    expect(screen.queryByText(MISS_TEXT)).toBeNull();
    expect(screen.getByText(/^Muito bem! /)).toBeTruthy();
  });

  it('recusa a peça solta onde o buraco ESTAVA, porque ele não está mais lá', async () => {
    await render(<FormasGameScreen />);
    const holes = holesOnBoard();
    const shape = piecesOnTray()[0];

    const oldSpot = { x: 5, y: 5 };
    await fireEvent(screen.getByTestId(`buraco-${shape}`), 'layout', {
      nativeEvent: { layout: { x: oldSpot.x, y: oldSpot.y, width: HOLE_SIZE, height: HOLE_SIZE } },
    });
    placeHoles((s) => ({ x: 40 + holes.indexOf(s) * 220, y: 500 }));

    await dropPiece(shape, centerOf(oldSpot));

    expect(screen.getByText(MISS_TEXT)).toBeTruthy();
  });

  it('recusa a peça solta em outro buraco e aceita quando solta no buraco dela', async () => {
    await render(<FormasGameScreen />);
    const holes = holesOnBoard();
    const [shape] = piecesOnTray();
    const other = holes.find((s) => s !== shape)!;
    const spotOf = (s: string) => ({ x: 40 + holes.indexOf(s) * 220, y: 500 });
    placeHoles(spotOf);

    await dropPiece(shape, centerOf(spotOf(other)));
    expect(screen.getByText(MISS_TEXT)).toBeTruthy();

    await dropPiece(shape, centerOf(spotOf(shape)));
    expect(screen.queryByText(MISS_TEXT)).toBeNull();
    expect(screen.getByText(/^Muito bem! /)).toBeTruthy();
  });

  it('aceita a peça solta perto do buraco, na borda da tolerância', async () => {
    await render(<FormasGameScreen />);
    const holes = holesOnBoard();
    const shape = piecesOnTray()[0];
    const spot = { x: 40 + holes.indexOf(shape) * 220, y: 500 };
    placeHoles((s) => ({ x: 40 + holes.indexOf(s) * 220, y: 500 }));

    const c = centerOf(spot);
    await dropPiece(shape, { x: c.x + HOLE_SIZE * 0.5, y: c.y - HOLE_SIZE * 0.5 });

    expect(screen.queryByText(MISS_TEXT)).toBeNull();
  });

  it('se não conseguir medir o buraco, a peça volta para a bandeja em vez de travar o jogo', async () => {
    await render(<FormasGameScreen />);
    const shape = piecesOnTray()[0];
    measure.mockImplementation(() => {}); // o aviso da medida nunca chega

    await fireEvent(screen.getByTestId(`peca-${shape}`), 'responderRelease', {
      nativeEvent: { pageX: 100, pageY: 100 },
    });
    expect(screen.queryByText(MISS_TEXT)).toBeNull(); // ainda esperando a medida

    await act(async () => {
      jest.advanceTimersByTime(500);
    });

    expect(screen.getByText(MISS_TEXT)).toBeTruthy();
    expect(screen.getByTestId(`peca-${shape}`)).toBeTruthy(); // a peça continua na bandeja
  });
});
