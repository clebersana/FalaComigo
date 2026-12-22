import {
  BOQUINHAS_PROGRESSION,
  FLAT_SUBLEVELS,
  INITIAL_PROGRESS,
  KEY_COUNT,
  PIANO_KEYS,
  advanceProgress,
  sanitizeProgress,
} from '../data/boquinhasProgression';
import {
  consonantPoseFor,
  mouthSequenceFor,
  soundKeyFor,
  stripAccents,
  ttsTextFor,
  vowelOfSyllable,
} from '../components/mouthPoses';
import {
  ALWAYS_MODELED_FAMILIES,
  buildChallengeOrder,
  helpConfigFor,
  isAlwaysModeled,
  visibleKeys,
} from '../components/boquinhasRules';
import { BOQUINHAS_SONS } from '../components/boquinhasSons';

describe('Piano das Boquinhas — progressão', () => {
  it('tem 5 teclas, uma por vogal, com cores e notas diferentes', () => {
    expect(KEY_COUNT).toBe(5);
    expect(PIANO_KEYS.map((k) => k.vowel)).toEqual(['a', 'e', 'i', 'o', 'u']);
    expect(new Set(PIANO_KEYS.map((k) => k.color)).size).toBe(5);
    expect(new Set(PIANO_KEYS.map((k) => k.note)).size).toBe(5);
  });

  it('toda família tem 5 sílabas e a última letra de cada uma é a vogal da tecla', () => {
    expect(FLAT_SUBLEVELS.length).toBeGreaterThan(15);
    for (const { sublevel } of FLAT_SUBLEVELS) {
      expect(sublevel.syllables).toHaveLength(KEY_COUNT);
      sublevel.syllables.forEach((syllable, i) => {
        expect(vowelOfSyllable(syllable)).toBe(PIANO_KEYS[i].vowel);
      });
    }
  });

  it('começa nas vogais e não repete identificadores', () => {
    expect(FLAT_SUBLEVELS[0].sublevel.id).toBe('vogais_base');
    expect(FLAT_SUBLEVELS[0].sublevel.syllables).toEqual(['A', 'E', 'I', 'O', 'U']);
    const ids = FLAT_SUBLEVELS.map((f) => f.sublevel.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(FLAT_SUBLEVELS.map((f) => f.index)).toEqual(ids.map((_, i) => i));
  });

  it('mantém a ordem articulatória das categorias', () => {
    expect(BOQUINHAS_PROGRESSION.map((c) => c.id)).toEqual([
      'vogais', 'bilabiais', 'nasais', 'lingua_dentais', 'fricativas', 'palatais', 'erres',
    ]);
  });

  it('a ajuda diminui a cada etapa e, na terceira, entra a próxima família', () => {
    let p = INITIAL_PROGRESS;
    expect(p).toEqual({ position: 0, stage: 1 });
    p = advanceProgress(p);
    expect(p).toEqual({ position: 0, stage: 2 });
    p = advanceProgress(p);
    expect(p).toEqual({ position: 0, stage: 3 });
    p = advanceProgress(p);
    expect(p).toEqual({ position: 1, stage: 1 });
  });

  it('na última família fica repetindo a etapa 3', () => {
    const last = FLAT_SUBLEVELS.length - 1;
    expect(advanceProgress({ position: last, stage: 3 })).toEqual({ position: last, stage: 3 });
  });

  it('valores salvos inválidos voltam para o começo, sem quebrar', () => {
    expect(sanitizeProgress(null)).toEqual({ position: 0, stage: 1 });
    expect(sanitizeProgress({ position: 'x', stage: 9 })).toEqual({ position: 0, stage: 1 });
    expect(sanitizeProgress({ position: 999, stage: 2 })).toEqual({ position: FLAT_SUBLEVELS.length - 1, stage: 2 });
    expect(sanitizeProgress({ position: -4, stage: 3 })).toEqual({ position: 0, stage: 3 });
  });
});

describe('Piano das Boquinhas — poses e voz do aparelho', () => {
  it('toda família com consoante tem uma pose de partida, e as vogais puras não', () => {
    expect(consonantPoseFor('vogais_base')).toBeNull();
    for (const { sublevel } of FLAT_SUBLEVELS.slice(1)) {
      expect(consonantPoseFor(sublevel.id)).not.toBeNull();
    }
    expect(consonantPoseFor('p')).toBe('fechada');
    expect(consonantPoseFor('f')).toBe('dente_labio');
  });

  it('a sequência de uma sílaba vai da consoante para a vogal', () => {
    expect(mouthSequenceFor('vogais_base', 'a')).toEqual(['a']);
    expect(mouthSequenceFor('p', 'o')).toEqual(['fechada', 'o']);
  });

  it('letras soltas e sílabas ganham acento para a voz falar com clareza', () => {
    expect(['A', 'E', 'I', 'O', 'U'].map(ttsTextFor)).toEqual(['á', 'é', 'í', 'ó', 'ú']);
    expect(['Pa', 'Pe', 'Pi', 'Pó', 'Pu'].map(ttsTextFor)).toEqual(['pá', 'pê', 'pí', 'pó', 'pú']);
    expect(ttsTextFor('Cha')).toBe('chá');
    expect(ttsTextFor('RRo')).toBe('rrô');
    expect(ttsTextFor('Nhu')).toBe('nhú');
  });

  it('nenhuma sílaba do jogo vai para a voz sem acento (o "pu" sem acento saía "Pieu")', () => {
    for (const { sublevel } of FLAT_SUBLEVELS) {
      sublevel.syllables.forEach((label, index) => {
        const spoken = ttsTextFor(label);
        // termina em vogal acentuada, e essa vogal é a da tecla (A-E-I-O-U)
        expect(spoken).toMatch(/[áéíóúâêô]$/);
        expect(stripAccents(spoken).slice(-1)).toBe('aeiou'[index]);
        // a consoante não muda: só a vogal ganha acento
        expect(stripAccents(spoken)).toBe(stripAccents(label.toLowerCase()));
      });
    }
  });
});

describe('Piano das Boquinhas — gravações das sílabas', () => {
  // o projeto não carrega os tipos do Node, então fs e path vêm pelo jest
  const fs: any = jest.requireActual('fs');
  const path: any = jest.requireActual('path');
  const root: string = process.cwd();
  const labels = FLAT_SUBLEVELS.flatMap(({ sublevel }) => sublevel.syllables);

  it('a chave da gravação é a sílaba sem acento e em minúsculas', () => {
    expect(['A', 'Pó', 'Tó', 'Nha', 'RRu', 'Bra'].map(soundKeyFor)).toEqual(['a', 'po', 'to', 'nha', 'rru', 'bra']);
  });

  it('duas sílabas do jogo nunca dão o mesmo arquivo', () => {
    const keys = labels.map(soundKeyFor);
    expect(new Set(keys).size).toBe(new Set(labels).size);
  });

  it('toda vogal e sílaba do jogo tem a sua gravação, e o arquivo existe', () => {
    for (const label of labels) {
      const key = soundKeyFor(label);
      expect(BOQUINHAS_SONS[key]).toBeDefined();
      const file = path.join(root, 'assets', 'sounds', 'boquinhas', `${key}.mp3`);
      expect(fs.existsSync(file)).toBe(true);
      expect(fs.statSync(file).size).toBeGreaterThan(1500);
    }
  });

  it('a lista de gravações não tem som sobrando (sílaba que saiu do jogo)', () => {
    expect(Object.keys(BOQUINHAS_SONS).sort()).toEqual([...new Set(labels.map(soundKeyFor))].sort());
  });

  it('as gravações do jogo não pisam em nenhuma voz que já existe no VoiceManager', () => {
    const source: string = fs.readFileSync(path.join(root, 'components', 'VoiceManager.ts'), 'utf8');
    // chaves do mapa de vozes, escritas como  'silaba_uva': require(...)
    const existing = [...source.matchAll(/^\s*'([^']+)':\s*require\(/gm)].map((m) => m[1]);
    expect(existing.length).toBeGreaterThan(20);
    for (const key of Object.keys(BOQUINHAS_SONS)) {
      expect(existing).not.toContain(`silaba_${key}`);
    }
  });
});

describe('Piano das Boquinhas — retirada gradual da ajuda', () => {
  it('etapa 1: ajuda total, teclas entram uma a uma, ordem fixa', () => {
    const c = helpConfigFor(1);
    expect(c).toMatchObject({ revealKeysGradually: true, modelBeforeAttempt: true, showMouthCue: true, shuffleOrder: false });
    const order = buildChallengeOrder(c);
    expect(order).toEqual([0, 1, 2, 3, 4]);
    expect(visibleKeys(c, order, 0)).toEqual([true, false, false, false, false]);
    expect(visibleKeys(c, order, 2)).toEqual([true, true, true, false, false]);
    expect(visibleKeys(c, order, 4)).toEqual([true, true, true, true, true]);
  });

  it('etapa 2: todas as teclas, só a boquinha como dica (o app não fala antes)', () => {
    const c = helpConfigFor(2);
    expect(c).toMatchObject({ revealKeysGradually: false, modelBeforeAttempt: false, showMouthCue: true });
    expect(visibleKeys(c, buildChallengeOrder(c), 0)).toEqual([true, true, true, true, true]);
  });

  it('etapa 3: só letra e cor, ordem embaralhada (sem repetir tecla)', () => {
    const c = helpConfigFor(3);
    expect(c).toMatchObject({ showMouthCue: false, showMouthOnKeys: false, shuffleOrder: true });
    const order = buildChallengeOrder(c, () => 0.3);
    expect([...order].sort()).toEqual([0, 1, 2, 3, 4]);
    expect(order).not.toEqual([0, 1, 2, 3, 4]);
  });

  it('exige sons mais longos nas etapas mais avançadas', () => {
    expect(helpConfigFor(1).minVoiceMs).toBeLessThan(helpConfigFor(2).minVoiceMs);
    expect(helpConfigFor(2).minVoiceMs).toBeLessThan(helpConfigFor(3).minVoiceMs);
  });
});

describe('Piano das Boquinhas — as vogais sempre apresentam o desafio', () => {
  const VOGAIS = FLAT_SUBLEVELS[0].sublevel.id;

  it('a lista de famílias com demonstração fixa só tem famílias que existem no jogo', () => {
    const ids = FLAT_SUBLEVELS.map((f) => f.sublevel.id);
    for (const id of ALWAYS_MODELED_FAMILIES) expect(ids).toContain(id);
    expect(isAlwaysModeled(VOGAIS)).toBe(true);
  });

  it('nas vogais o app faz a boquinha e o som antes de pedir, em todas as etapas', () => {
    for (const stage of [1, 2, 3] as const) {
      expect(helpConfigFor(stage, VOGAIS).modelBeforeAttempt).toBe(true);
    }
  });

  it('nas vogais só a demonstração fica: o resto da ajuda continua saindo com as etapas', () => {
    const etapa2 = helpConfigFor(2, VOGAIS);
    expect(etapa2).toEqual({ ...helpConfigFor(2), modelBeforeAttempt: true });
    expect(etapa2).toMatchObject({ revealKeysGradually: false, showMouthOnKeys: true, highlightTarget: true });

    const etapa3 = helpConfigFor(3, VOGAIS);
    expect(etapa3).toEqual({ ...helpConfigFor(3), modelBeforeAttempt: true });
    expect(etapa3).toMatchObject({
      showMouthOnKeys: false,
      showMouthCue: false,
      highlightTarget: false,
      shuffleOrder: true,
    });
  });

  it('nas outras famílias a demonstração continua saindo na etapa 2', () => {
    const outras = FLAT_SUBLEVELS.filter((f) => f.sublevel.id !== VOGAIS);
    expect(outras.length).toBeGreaterThan(10);
    for (const family of outras) {
      expect(helpConfigFor(1, family.sublevel.id).modelBeforeAttempt).toBe(true);
      expect(helpConfigFor(2, family.sublevel.id).modelBeforeAttempt).toBe(false);
      expect(helpConfigFor(3, family.sublevel.id).modelBeforeAttempt).toBe(false);
    }
  });

  it('sem informar a família a regra é a de sempre', () => {
    expect(helpConfigFor(2).modelBeforeAttempt).toBe(false);
    expect(isAlwaysModeled(undefined)).toBe(false);
  });
});
