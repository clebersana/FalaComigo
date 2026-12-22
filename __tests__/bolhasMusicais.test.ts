import {
  CHORDS,
  CYCLES,
  NOTE_COLORS,
  NOTE_INFO,
  NoteId,
  PARABENS,
  SCALE,
  bubbleKey,
  buildDemoTimeline,
  buildSongTimeline,
  clampLevel,
  cycleIndexForLap,
  cycleIndexFromParam,
  isExpectedBubble,
  layoutLineUp,
  levelPlan,
  phraseBeats,
  songNotes,
} from '../data/bolhasMusicais';

describe('as notas', () => {
  it('cada nota tem nome, altura e frequência, e sobem juntas', () => {
    const ids = Object.keys(NOTE_INFO) as NoteId[];
    expect(ids).toHaveLength(12);
    const bySteps = [...ids].sort((a, b) => NOTE_INFO[a].step - NOTE_INFO[b].step);
    bySteps.forEach((id, i) => {
      expect(NOTE_INFO[id].step).toBe(i);
      expect(NOTE_INFO[id].id).toBe(id);
      if (i > 0) expect(NOTE_INFO[id].hz).toBeGreaterThan(NOTE_INFO[bySteps[i - 1]].hz);
      expect(NOTE_INFO[id].speechPitch).toBeGreaterThanOrEqual(0.5);
      expect(NOTE_INFO[id].speechPitch).toBeLessThanOrEqual(2);
    });
  });

  it('a escala vai do Dó ao Dó agudo, e as duas notas Dó têm o mesmo nome e a mesma cor', () => {
    expect(SCALE.map((n) => NOTE_INFO[n].name)).toEqual(['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si', 'Dó']);
    expect(NOTE_INFO.do2.hz / NOTE_INFO.do.hz).toBeCloseTo(2, 2);
    expect(NOTE_INFO.do.pitchClass).toBe(NOTE_INFO.do2.pitchClass);
  });

  it('as 7 cores são diferentes entre si (fundo e borda)', () => {
    const colors = Object.values(NOTE_COLORS);
    expect(colors).toHaveLength(7);
    expect(new Set(colors.map((c) => c.fill)).size).toBe(7);
    expect(new Set(colors.map((c) => c.border)).size).toBe(7);
  });

  it('o nome do Sol agudo é Sol, e o dele tem a mesma cor do Sol', () => {
    expect(NOTE_INFO.sol2.name).toBe('Sol');
    expect(NOTE_INFO.sol2.pitchClass).toBe('sol');
  });
});

describe('os acordes', () => {
  it('só usam notas que existem e cada acorde tem pelo menos 3 notas', () => {
    Object.values(CHORDS).forEach((chord) => {
      expect(chord.notes.length).toBeGreaterThanOrEqual(3);
      chord.notes.forEach((n) => expect(NOTE_INFO[n]).toBeDefined());
    });
  });

  it('C é Dó–Mi–Sol, F é Fá–Lá–Dó e G7 tem Sol, Si, Ré e Fá', () => {
    expect(CHORDS.C.notes.map((n) => NOTE_INFO[n].name)).toEqual(['Dó', 'Mi', 'Sol']);
    expect(CHORDS.F.notes.map((n) => NOTE_INFO[n].name)).toEqual(['Fá', 'Lá', 'Dó']);
    expect(CHORDS.G7.notes.map((n) => NOTE_INFO[n].name).sort()).toEqual(['Fá', 'Ré', 'Si', 'Sol']);
  });
});

describe('Parabéns pra Você (só a melodia)', () => {
  it('são 4 trechos de 6, 6, 7 e 6 notas — 25 no total', () => {
    expect(PARABENS.phrases.map((p) => p.notes.length)).toEqual([6, 6, 7, 6]);
    expect(songNotes(PARABENS)).toHaveLength(25);
  });

  it('o primeiro trecho é Sol Sol Lá Sol Dó Si e o último termina no Dó agudo', () => {
    expect(PARABENS.phrases[0].notes.map((n) => n.note)).toEqual(['sol', 'sol', 'la', 'sol', 'do2', 'si']);
    expect(PARABENS.phrases[1].notes.map((n) => n.note)).toEqual(['sol', 'sol', 'la', 'sol', 're2', 'do2']);
    expect(PARABENS.phrases[2].notes.map((n) => n.note)).toEqual(['sol', 'sol', 'sol2', 'mi2', 'do2', 'si', 'la']);
    expect(PARABENS.phrases[3].notes.map((n) => n.note)).toEqual(['fa2', 'fa2', 'mi2', 'do2', 're2', 'do2']);
  });

  it('toda a melodia fica entre o Sol e o Sol agudo (só notas brancas do xilofone)', () => {
    songNotes(PARABENS).forEach((n) => {
      expect(NOTE_INFO[n].step).toBeGreaterThanOrEqual(NOTE_INFO.sol.step);
      expect(NOTE_INFO[n].step).toBeLessThanOrEqual(NOTE_INFO.sol2.step);
    });
  });

  it('os tempos: cada trecho dura 6, 6, 6 e 7 tempos (25 no total) e começa com 3/4 + 1/4', () => {
    expect(PARABENS.phrases.map(phraseBeats)).toEqual([6, 6, 6, 7]);
    PARABENS.phrases.forEach((p) => {
      expect(p.notes[0].beats).toBe(0.75);
      expect(p.notes[1].beats).toBe(0.25);
    });
  });

  it('cada acorde entra exatamente no começo de uma nota do trecho', () => {
    PARABENS.phrases.forEach((phrase) => {
      const starts: number[] = [];
      let beat = 0;
      phrase.notes.forEach((n) => {
        starts.push(beat);
        beat += n.beats;
      });
      phrase.chords.forEach((c) => expect(starts).toContain(c.atBeat));
    });
  });

  it('os acordes se encadeiam: o fim de um trecho é o começo do próximo, e a música termina em C', () => {
    const chordsOf = PARABENS.phrases.map((p) => p.chords.map((c) => c.chord));
    expect(chordsOf).toEqual([['C', 'G7'], ['G7', 'C'], ['C', 'F'], ['F', 'C']]);
    for (let i = 0; i < chordsOf.length - 1; i++) {
      expect(chordsOf[i][chordsOf[i].length - 1]).toBe(chordsOf[i + 1][0]);
    }
  });
});

describe('as voltas do jogo', () => {
  it('a 1ª volta é a escala, a 2ª é a música, a 3ª volta à escala...', () => {
    expect(CYCLES).toEqual(['escala', 'parabens']);
    expect([0, 1, 2, 3, 4].map(cycleIndexForLap)).toEqual([0, 1, 0, 1, 0]);
  });

  it('volta inválida (negativa, NaN) vale a escala', () => {
    expect(cycleIndexForLap(-1)).toBe(0);
    expect(cycleIndexForLap(NaN)).toBe(0);
  });

  it('?ciclo=parabens escolhe a música; qualquer outra coisa, a escala', () => {
    expect(cycleIndexFromParam('parabens')).toBe(1);
    expect(cycleIndexFromParam(['parabens'])).toBe(1);
    expect(cycleIndexFromParam('escala')).toBe(0);
    expect(cycleIndexFromParam(undefined)).toBe(0);
    expect(cycleIndexFromParam('qualquer')).toBe(0);
  });

  it('o nível é sempre de 1 a 5', () => {
    expect([0, 1, 3, 5, 6, NaN, 2.6].map(clampLevel)).toEqual([1, 1, 3, 5, 5, 1, 3]);
  });
});

describe('os níveis da escala', () => {
  const plan = (level: number) => levelPlan('escala', level);

  it('têm 1, 2, 2, 2 e 1 rodadas', () => {
    expect([1, 2, 3, 4, 5].map((l) => plan(l).rounds.length)).toEqual([1, 2, 2, 2, 1]);
  });

  it('os níveis 1 e 2 são livres (qualquer ordem); do 3 ao 5 pedem a ordem da escala', () => {
    expect([1, 2, 3, 4, 5].map((l) => plan(l).rounds[0].kind)).toEqual(['livre', 'livre', 'ordem', 'ordem', 'ordem']);
  });

  it('em TODOS os níveis, livres ou não, a rodada tem a sequência que a demonstração mostra, na ordem da escala', () => {
    [1, 2, 3, 4, 5].forEach((l) =>
      plan(l).rounds.forEach((r) => {
        expect(r.steps.map((s) => s.note)).toEqual(SCALE.slice(0, r.steps.length));
        const events = buildDemoTimeline(r);
        expect(events.filter((e) => e.type === 'note').map((e) => (e as { note: string }).note)).toEqual(r.steps.map((s) => s.note));
      }),
    );
  });

  it('quantas bolhas: 3, 5, 3, 5 e 8 (sempre Dó, Ré, Mi... em ordem)', () => {
    expect([1, 2, 3, 4, 5].map((l) => plan(l).rounds[0].steps.length)).toEqual([3, 5, 3, 5, 8]);
    expect(plan(5).rounds[0].steps.map((s) => s.note)).toEqual(SCALE);
    expect(plan(3).rounds[0].steps.map((s) => s.note)).toEqual(['do', 're', 'mi']);
  });

  it('na escala as bolhas não têm cor e cada uma é única (conferência pela nota exata)', () => {
    plan(5).rounds.forEach((r) => {
      expect(r.colored).toBe(false);
      expect(r.matchBy).toBe('nota');
      expect(r.chords).toEqual([]);
    });
  });

  it('nível fora de 1–5 usa o mais próximo', () => {
    expect(levelPlan('escala', 9).level).toBe(5);
    expect(levelPlan('escala', 0).level).toBe(1);
  });
});

describe('os níveis da música', () => {
  const plan = (level: number) => levelPlan('parabens', level);

  it('os níveis 1 a 4 são um trecho cada, e o 5 é a música inteira em 4 rodadas', () => {
    expect([1, 2, 3, 4, 5].map((l) => plan(l).rounds.length)).toEqual([1, 1, 1, 1, 4]);
    [0, 1, 2, 3].forEach((i) => {
      expect(plan(i + 1).rounds[0].steps).toEqual(PARABENS.phrases[i].notes);
      expect(plan(i + 1).rounds[0].part).toEqual({ index: i, total: 4 });
    });
    expect(plan(5).rounds.map((r) => r.part?.index)).toEqual([0, 1, 2, 3]);
    expect(plan(5).rounds.map((r) => r.roundIndex)).toEqual([0, 1, 2, 3]);
  });

  it('toda rodada da música pede a ordem, tem cores e acordes e confere pela cor', () => {
    [1, 2, 3, 4, 5].forEach((l) =>
      plan(l).rounds.forEach((r) => {
        expect(r.kind).toBe('ordem');
        expect(r.colored).toBe(true);
        expect(r.matchBy).toBe('cor');
        expect(r.chords).toHaveLength(2);
        expect(r.songTitle).toBe('Parabéns pra Você');
        expect(r.beatMs).toBe(857); // 70 batidas por minuto
      }),
    );
  });
});

describe('conferir a bolha estourada', () => {
  const escala = levelPlan('escala', 5).rounds[0];
  const musica = levelPlan('parabens', 1).rounds[0];

  it('na escala vale só a nota exata: o Dó agudo não serve para o Dó', () => {
    expect(isExpectedBubble(escala, 0, bubbleKey(escala, 'do'))).toBe(true);
    expect(isExpectedBubble(escala, 0, bubbleKey(escala, 'do2'))).toBe(false);
    expect(isExpectedBubble(escala, 1, bubbleKey(escala, 're'))).toBe(true);
  });

  it('na música bolhas da mesma nota (cor) valem uma pela outra', () => {
    // 1º, 2º e 4º passos são Sol; a 3ª é Lá
    [0, 1, 3].forEach((i) => expect(isExpectedBubble(musica, i, bubbleKey(musica, 'sol'))).toBe(true));
    expect(isExpectedBubble(musica, 2, bubbleKey(musica, 'la'))).toBe(true);
    expect(isExpectedBubble(musica, 2, bubbleKey(musica, 'sol'))).toBe(false);
  });

  it('o Sol agudo vale como Sol (mesma cor) na música', () => {
    expect(bubbleKey(musica, 'sol2')).toBe(bubbleKey(musica, 'sol'));
  });

  it('passo que não existe nunca confere', () => {
    expect(isExpectedBubble(musica, 99, 'sol')).toBe(false);
  });
});

describe('a demonstração', () => {
  it('escala (Dó Ré Mi): 1,8 s de pausa, uma nota a cada 700 ms e o fim depois da última', () => {
    const events = buildDemoTimeline(levelPlan('escala', 3).rounds[0]);
    const notes = events.filter((e) => e.type === 'note');
    expect(notes.map((e) => e.at)).toEqual([1800, 2500, 3200]);
    expect(notes.map((e) => (e.type === 'note' ? e.note : null))).toEqual(['do', 're', 'mi']);
    expect(notes.map((e) => (e.type === 'note' ? e.index : null))).toEqual([0, 1, 2]);
    expect(events[events.length - 1]).toEqual({ at: 3200 + 700 + 900, type: 'end' });
    expect(events.some((e) => e.type === 'chord')).toBe(false);
  });

  it('música (1º trecho): o ritmo é o da melodia e os acordes entram nos tempos certos', () => {
    const events = buildDemoTimeline(levelPlan('parabens', 1).rounds[0]);
    const timeline = events.map((e) => [e.at, e.type, e.type === 'note' ? e.note : e.type === 'chord' ? e.chord : '']);
    expect(timeline).toEqual([
      [1800, 'chord', 'C'],
      [1800, 'note', 'sol'],
      [2443, 'note', 'sol'], // 3/4 de tempo depois: o "pra" bem curtinho
      [2657, 'note', 'la'],
      [3514, 'note', 'sol'],
      [4371, 'note', 'do2'],
      [5228, 'chord', 'G7'],
      [5228, 'note', 'si'],
      [5228 + 1400 + 900, 'end', ''], // a nota longa não segura mais que 1,4 s
    ]);
  });

  it('os eventos vêm sempre em ordem de tempo e o fim é o último', () => {
    [1, 2, 3, 4, 5].forEach((level) => {
      ['escala', 'parabens'].forEach((cycle) => {
        levelPlan(cycle as 'escala' | 'parabens', level).rounds.forEach((round) => {
          const events = buildDemoTimeline(round);
          for (let i = 1; i < events.length; i++) expect(events[i].at).toBeGreaterThanOrEqual(events[i - 1].at);
          expect(events[events.length - 1].type).toBe('end');
          expect(events.filter((e) => e.type === 'note')).toHaveLength(round.steps.length);
        });
      });
    });
  });

  it('a escala inteira (8 notas) leva uns 8 segundos de demonstração', () => {
    const events = buildDemoTimeline(levelPlan('escala', 5).rounds[0]);
    const end = events[events.length - 1].at;
    expect(end).toBeGreaterThan(7500);
    expect(end).toBeLessThan(9000);
  });
});

describe('a música inteira (comemoração final)', () => {
  const events = buildSongTimeline(PARABENS);
  const notes = events.filter((e) => e.type === 'note');

  it('toca as 25 notas na ordem e numera de 0 a 24', () => {
    expect(notes).toHaveLength(25);
    expect(notes.map((e) => (e.type === 'note' ? e.index : -1))).toEqual(Array.from({ length: 25 }, (_, i) => i));
    expect(notes.map((e) => (e.type === 'note' ? e.note : null))).toEqual(songNotes(PARABENS));
  });

  it('os 8 acordes entram junto com as notas dos tempos 0 e 4 de cada trecho', () => {
    const chords = events.filter((e) => e.type === 'chord');
    expect(chords.map((e) => (e.type === 'chord' ? e.chord : null))).toEqual(['C', 'G7', 'G7', 'C', 'C', 'F', 'F', 'C']);
  });

  it('dura 25 tempos: a última nota entra no tempo 22', () => {
    const beatMs = 60000 / 70;
    const last = notes[notes.length - 1];
    expect(last.at).toBeCloseTo(800 + 22 * beatMs, -1);
    for (let i = 1; i < events.length; i++) expect(events[i].at).toBeGreaterThanOrEqual(events[i - 1].at);
  });
});

describe('enfileirar as bolhas na demonstração', () => {
  const areas = [
    { width: 320, height: 520 },
    { width: 360, height: 560 },
    { width: 390, height: 620 },
    { width: 412, height: 700 },
    { width: 480, height: 600 },
    { width: 768, height: 900 },
  ];

  const everyRound = [1, 2, 3, 4, 5].flatMap((level) =>
    (['escala', 'parabens'] as const).flatMap((cycle) => levelPlan(cycle, level).rounds),
  );

  it('nenhuma bolha encosta em outra nem sai da área, em nenhum nível e em nenhum tamanho de tela', () => {
    everyRound.forEach((round) => {
      areas.forEach((area) => {
        const topReserve = round.chords.length ? 84 : 0;
        const layout = layoutLineUp(round.steps.map((s) => s.note), area, { topReserve });
        layout.items.forEach((a, i) => {
          expect(a.x).toBeGreaterThanOrEqual(0);
          expect(a.y).toBeGreaterThanOrEqual(topReserve);
          expect(a.x + layout.size).toBeLessThanOrEqual(area.width);
          expect(a.y + layout.size).toBeLessThanOrEqual(area.height);
          layout.items.slice(i + 1).forEach((b) => {
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(layout.size + 2);
          });
        });
      });
    });
  });

  it('em celular comum (360 a 412 de largura) as bolhas ficam com pelo menos 48 de diâmetro', () => {
    everyRound.forEach((round) => {
      areas.filter((a) => a.width >= 360 && a.width <= 412).forEach((area) => {
        const layout = layoutLineUp(round.steps.map((s) => s.note), area, { topReserve: round.chords.length ? 84 : 0 });
        expect(layout.size).toBeGreaterThanOrEqual(48);
      });
    });
  });

  it('vão da esquerda para a direita na ordem da sequência', () => {
    const round = levelPlan('escala', 5).rounds[0];
    const layout = layoutLineUp(round.steps.map((s) => s.note), areas[2]);
    for (let i = 1; i < layout.items.length; i++) expect(layout.items[i].x).toBeGreaterThan(layout.items[i - 1].x);
  });

  it('a escala sobe: cada nota mais aguda fica mais alto na tela', () => {
    const layout = layoutLineUp(SCALE, areas[2]);
    for (let i = 1; i < layout.items.length; i++) expect(layout.items[i].y).toBeLessThan(layout.items[i - 1].y);
  });

  it('notas repetidas ficam na mesma altura e uma só bolha fica no meio', () => {
    const layout = layoutLineUp(['sol', 'sol', 'la'], areas[2]);
    expect(layout.items[0].y).toBe(layout.items[1].y);
    expect(layout.items[2].y).toBeLessThan(layout.items[0].y);
    const single = layoutLineUp(['sol'], areas[2]);
    expect(single.items[0].x).toBeCloseTo((areas[2].width - single.size) / 2, 5);
  });
});
