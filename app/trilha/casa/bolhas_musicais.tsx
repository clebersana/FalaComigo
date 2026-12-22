import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, StatusBar, LayoutChangeEvent } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import * as expoAudio from 'expo-audio';
import { CameraView, useCameraPermissions } from 'expo-camera';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, RADIUS, SHADOWS } from '../../../theme/theme';
import ProgressBar from '../../../components/ProgressBar';
import BolhaMusical, { BolhaData } from '../../../components/BolhaMusical';
import CartoesDeAcordes from '../../../components/CartoesDeAcordes';
import FitaDaMusica from '../../../components/FitaDaMusica';
import { useProgression } from '../../../components/ProgressionManager';
import { isLastChallengeOfPhase } from '../../../components/phaseIncentives';
import {
  CHORDS,
  CYCLES,
  ChordId,
  DemoEvent,
  LEVEL_COUNT,
  NOTE_COLORS,
  NOTE_INFO,
  NoteColor,
  NoteId,
  PARABENS,
  RoundSpec,
  SCALE,
  SCALE_SYMBOLS,
  bubbleKey,
  buildDemoTimeline,
  buildSongTimeline,
  clampLevel,
  cycleIndexForLap,
  cycleIndexFromParam,
  isExpectedBubble,
  layoutLineUp,
  levelPlan,
  songNotes,
} from '../../../data/bolhasMusicais';

const NOTE_SOUNDS: Record<NoteId, any> = {
  do: require('../../../assets/sounds/do.wav'),
  re: require('../../../assets/sounds/re.wav'),
  mi: require('../../../assets/sounds/mi.wav'),
  fa: require('../../../assets/sounds/fa.wav'),
  sol: require('../../../assets/sounds/sol.wav'),
  la: require('../../../assets/sounds/la.wav'),
  si: require('../../../assets/sounds/si.wav'),
  do2: require('../../../assets/sounds/do2.wav'),
  re2: require('../../../assets/sounds/re2.wav'),
  mi2: require('../../../assets/sounds/mi2.wav'),
  fa2: require('../../../assets/sounds/fa2.wav'),
  sol2: require('../../../assets/sounds/sol2.wav'),
};

/** Espaço no alto da área de jogo para os cartões dos acordes. */
const CHORD_ROW_HEIGHT = 84;
/** Os acordes tocam mais baixinho que a melodia, para não cobri-la. */
const CHORD_VOLUME = 0.45;
/** Depois de estourar a última bolha, espera um pouco (a comemoração) antes da próxima rodada. */
const NEXT_ROUND_DELAY = 2500;
const NEXT_LEVEL_DELAY = 3500;
/** Quanto tempo a dica (a bolha que pulsa) fica na tela depois de um erro. */
const HINT_MS = 2800;
/** A música inteira começa um pouco depois da fala "Música linda! Você ganhou estrelas!". */
const FINALE_LEAD_MS = 3800;

function playNote(note: NoteId, volume = 1) {
  try {
    const player = expoAudio.createAudioPlayer(NOTE_SOUNDS[note]);
    if (volume !== 1) player.volume = volume;
    player.play();
    // O som do xilofone se apaga em cerca de 1 s; depois disso o tocador sai da memória
    setTimeout(() => {
      try { player.remove(); } catch (e) { }
    }, 1600);
  } catch (e) { }
}

function playChord(chord: ChordId) {
  CHORDS[chord].notes.forEach((note) => playNote(note, CHORD_VOLUME));
}

function speak(text: string, extra: { rate?: number; pitch?: number } = {}) {
  Speech.stop();
  Speech.speak(text, { language: 'pt-BR', ...extra });
}

type Phase = 'demo' | 'play';

interface RoundView {
  spec: RoundSpec;
  bubbles: BolhaData[];
  phase: Phase;
  /** Qual passo da sequência ela deve estourar agora (só nas rodadas de ordem). */
  expected: number;
  /** A bolha que acende na demonstração. */
  lit: number | null;
  /** O acorde que está tocando na demonstração. */
  litChord: number | null;
  /** Depois de um erro: a identidade das bolhas que pulsam para mostrar a certa. */
  hintKey: string | null;
}

interface Banner {
  text: string;
  /** Bolinha com a cor da nota ao lado do texto (nas rodadas coloridas). */
  dot?: NoteColor;
}

const dotFor = (spec: RoundSpec, note: NoteId): NoteColor | undefined =>
  spec.colored ? NOTE_COLORS[NOTE_INFO[note].pitchClass] : undefined;

type Area = { width: number; height: number };

/** Onde ficam as bolhas enfileiradas da demonstração. */
function lineUpFor(spec: RoundSpec, area: Area) {
  return layoutLineUp(
    spec.steps.map((s) => s.note),
    area,
    { topReserve: spec.chords.length ? CHORD_ROW_HEIGHT : 0 },
  );
}

/**
 * Reencaixa as bolhas paradas da demonstração quando a área de jogo muda de tamanho depois da rodada começar
 * (o selo da música aparece, a faixa de instrução quebra em duas linhas...). Mesmas bolhas, só outro lugar.
 */
function relayoutBubbles(spec: RoundSpec, bubbles: BolhaData[], area: Area): BolhaData[] {
  const layout = lineUpFor(spec, area);
  return bubbles.map((b) => ({ ...b, size: layout.size, left: layout.items[b.index].x, y0: layout.items[b.index].y }));
}

/** Cria as bolhas da rodada, enfileiradas para a demonstração (a ordem da fila é a da sequência). */
function makeBubbles(spec: RoundSpec, area: Area, seq: number): BolhaData[] {
  const notes = spec.steps.map((s) => s.note);
  const layout = lineUpFor(spec, area);

  return notes.map((note, i) => {
    const info = NOTE_INFO[note];
    return {
      id: `r${seq}_${i}`,
      index: i,
      note,
      key: bubbleKey(spec, note),
      label: info.name,
      symbol: SCALE_SYMBOLS[SCALE.indexOf(note)] ?? '♪',
      size: layout.size,
      left: layout.items[i].x,
      y0: layout.items[i].y,
      speed: 16000 + Math.random() * 8000 - spec.level * 1000,
      color: spec.colored ? NOTE_COLORS[info.pitchClass] : undefined,
    };
  });
}

export default function BolhasMusicaisScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const isRoutine = first(params.routine) === '1';
  const levelParam = first(params.level);
  const { completeCurrentActivity, lap } = useProgression();

  const [permission, requestPermission] = useCameraPermissions();

  // Em que volta do jogo (escala, música...), em que nível e em que rodada ela está.
  // Na trilha, cada volta completa dos 10 dias usa a volta seguinte do jogo.
  const [pos, setPos] = useState(() => ({
    cycleIndex: isRoutine ? cycleIndexForLap(lap) : cycleIndexFromParam(params.ciclo),
    level: levelParam ? clampLevel(parseInt(levelParam, 10)) : 1,
    round: 0,
  }));
  const cycle = CYCLES[pos.cycleIndex];
  const isSong = cycle !== 'escala';
  const plan = useMemo(() => levelPlan(cycle, pos.level), [cycle, pos.level]);
  const target = plan.rounds.length;

  // A área de jogo é medida na tela; a rodada só começa depois, para enfileirar as bolhas no tamanho certo
  const areaRef = useRef({ width: 0, height: 0 });
  const [measured, setMeasured] = useState(false);
  const [areaHeight, setAreaHeight] = useState(0);

  // A rodada vive numa ref (sempre o valor mais novo, mesmo com dois toques seguidos) e é espelhada no estado
  const roundRef = useRef<RoundView | null>(null);
  const [round, setRound] = useState<RoundView | null>(null);
  const roundSeq = useRef(0);

  const [banner, setBanner] = useState<Banner>({ text: 'Estoure as bolhas!' });
  const [showFinished, setShowFinished] = useState(false);
  const [finale, setFinale] = useState<{ lit: number | null; played: number }>({ lit: null, played: 0 });

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const commitRound = (next: RoundView) => {
    roundRef.current = next;
    setRound(next);
  };
  const patchRound = (patch: Partial<RoundView> | ((current: RoundView) => Partial<RoundView>)) => {
    const current = roundRef.current;
    if (!current) return;
    commitRound({ ...current, ...(typeof patch === 'function' ? patch(current) : patch) });
  };

  useEffect(() => {
    if (!permission?.granted && permission?.canAskAgain) {
      requestPermission();
    }
  }, [permission]);

  // Ao sair da tela, a voz para
  useEffect(() => () => { Speech.stop(); }, []);

  // O motor do jogo: começa a rodada, ou fecha o nível quando as rodadas acabam
  useEffect(() => {
    if (!measured) return;
    if (pos.round < target) {
      startRound(plan.rounds[pos.round]);
    } else {
      levelDone();
    }
    return clearTimers;
  }, [measured, pos.cycleIndex, pos.level, pos.round]);

  // A música inteira, tocada como recompensa depois do último nível da música
  const isFinaleLevel = isSong && pos.level === LEVEL_COUNT;
  useEffect(() => {
    if (!showFinished || !isFinaleLevel) return;
    const handles = buildSongTimeline(PARABENS, FINALE_LEAD_MS).map((ev) =>
      setTimeout(() => {
        if (ev.type === 'note') {
          playNote(ev.note);
          setFinale({ lit: ev.index, played: ev.index + 1 });
        } else if (ev.type === 'chord') {
          playChord(ev.chord);
        } else {
          setFinale((f) => ({ ...f, lit: null }));
        }
      }, ev.at),
    );
    return () => handles.forEach(clearTimeout);
  }, [showFinished, isFinaleLevel]);

  const showBanner = (text: string, dot?: NoteColor) => setBanner({ text, dot });

  const startRound = (spec: RoundSpec) => {
    const bubbles = makeBubbles(spec, areaRef.current, ++roundSeq.current);
    commitRound({ spec, bubbles, phase: 'demo', expected: 0, lit: null, litChord: null, hintKey: null });

    // Toda rodada começa assim: as bolhas enfileiradas acendem uma a uma, cada uma tocando a sua nota
    showBanner(spec.colored ? 'Escute a música!' : 'Escute as notas!');
    later(() => speak(spec.colored ? 'Escute a música.' : 'Escute as notas.'), 300);
    buildDemoTimeline(spec).forEach((ev) => later(() => runDemoEvent(spec, ev), ev.at));
  };

  const runDemoEvent = (spec: RoundSpec, ev: DemoEvent) => {
    if (ev.type === 'note') {
      patchRound({ lit: ev.index });
      playNote(ev.note);
      showBanner(`♪ ${NOTE_INFO[ev.note].name}`, dotFor(spec, ev.note));
      // Apaga logo em seguida, para as notas repetidas piscarem uma de cada vez
      later(
        () => patchRound((r) => (r.lit === ev.index ? { lit: null } : {})),
        Math.min(Math.round(ev.holdMs * 0.8), 500),
      );
    } else if (ev.type === 'chord') {
      patchRound({ litChord: ev.index });
      playChord(ev.chord);
    } else {
      // Fim da demonstração: as bolhas são soltas
      patchRound({ phase: 'play', lit: null, litChord: null });
      if (spec.kind === 'livre') {
        // Níveis livres: a ordem mostrada foi o exemplo, mas ela pode estourar como quiser
        showBanner('Agora você! Estoure as bolhas');
        speak('Agora é a sua vez! Estoure as bolhas.');
        return;
      }
      const firstNote = spec.steps[0].note;
      const firstName = NOTE_INFO[firstNote].name;
      showBanner(
        spec.colored ? `Agora você! Comece pelo ${firstName}` : `Agora você! Estoure o ${firstName}`,
        dotFor(spec, firstNote),
      );
      speak(spec.colored ? 'Agora é a sua vez! Estoure na mesma ordem.' : `Agora é a sua vez! Comece pelo ${firstName}.`);
    }
  };

  /** As rodadas do nível acabaram. */
  const levelDone = () => {
    if (!isRoutine && pos.level < LEVEL_COUNT) {
      showBanner(`Nível ${pos.level} Concluído!`);
      speak(`Nível ${pos.level} concluído!`, { rate: 0.82 });
      later(() => setPos((p) => ({ ...p, level: p.level + 1, round: 0 })), NEXT_LEVEL_DELAY);
    } else if (!isRoutine && pos.cycleIndex < CYCLES.length - 1) {
      // Chegou ao fim da escala: recomeça os níveis com uma música de verdade
      showBanner('Agora uma música de verdade!');
      speak(`Nível ${pos.level} concluído! Agora uma música de verdade!`, { rate: 0.82 });
      later(() => setPos((p) => ({ cycleIndex: p.cycleIndex + 1, level: 1, round: 0 })), NEXT_LEVEL_DELAY + 1000);
    } else {
      handleGameCompleted();
    }
  };

  const handlePop = (bubble: BolhaData) => {
    const r = roundRef.current;
    if (!r || r.phase !== 'play') return;
    const { spec } = r;
    const remaining = r.bubbles.filter((b) => b.id !== bubble.id);

    if (spec.kind === 'ordem') {
      const step = spec.steps[r.expected];
      if (!step) return;
      const info = NOTE_INFO[step.note];

      if (!isExpectedBubble(spec, r.expected, bubble.key)) {
        // Não estoura: diz qual é a nota e faz a bolha certa pulsar um pouquinho
        const hintKey = bubbleKey(spec, step.note);
        showBanner(`Primeiro é o ${info.name}!`, dotFor(spec, step.note));
        speak(info.name, { rate: 0.85, pitch: info.speechPitch });
        patchRound({ hintKey });
        later(() => patchRound((cur) => (cur.hintKey === hintKey ? { hintKey: null } : {})), HINT_MS);
        return;
      }

      // Acertou a ordem: toca a nota que a música pede nesse ponto
      Speech.stop();
      playNote(step.note);
      const expected = r.expected + 1;
      if (remaining.length > 0) {
        const nextNote = spec.steps[expected].note;
        showBanner(`Muito bem! Agora o ${NOTE_INFO[nextNote].name}`, dotFor(spec, nextNote));
      } else if (isLastChallengeOfPhase(pos.round, target)) {
        // Última bolha da última rodada: sem o incentivo do acerto, vem o de nível concluído
        showBanner(`Estourou o ${info.name}!`);
      } else {
        showBanner(isSong ? 'Incrível! Trecho completo!' : 'Incrível! Escala completa!');
      }
      patchRound({ bubbles: remaining, expected, hintKey: null });
    } else {
      // Livre: qualquer bolha, na ordem que ela quiser
      Speech.stop();
      playNote(bubble.note);
      patchRound({ bubbles: remaining });
    }

    if (remaining.length === 0) {
      later(() => setPos((p) => ({ ...p, round: p.round + 1 })), NEXT_ROUND_DELAY);
    }
  };

  const handleGameCompleted = async () => {
    setShowFinished(true);
    try {
      const stored = await AsyncStorage.getItem('@fala_comigo_stars');
      const currentStars = stored ? parseInt(stored, 10) : 0;
      await AsyncStorage.setItem('@fala_comigo_stars', (currentStars + 5).toString());
      Speech.stop();
      Speech.speak("Música linda! Você ganhou estrelas!", { language: 'pt-BR' });
    } catch (e) {
      console.error(e);
    }
  };

  const onAreaLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (w <= 0 || h <= 0) return;
    const before = areaRef.current;
    areaRef.current = { width: w, height: h };
    setAreaHeight(h);
    setMeasured(true);

    // Se a área mudou com as bolhas ainda paradas na fila, elas são reencaixadas no novo tamanho
    const current = roundRef.current;
    if (current && current.phase === 'demo' && (before.width !== w || before.height !== h)) {
      patchRound({ bubbles: relayoutBubbles(current.spec, current.bubbles, areaRef.current) });
    }
  };

  const tcLight = COLORS.banheiroLight;

  // O selo da música já aparece quando o nível abre (antes da primeira rodada): assim a área de jogo não
  // encolhe depois de medida e a fila de bolhas já nasce no tamanho certo.
  const chipSpec = isSong ? (round && round.spec.cycle === cycle ? round.spec : plan.rounds[Math.min(pos.round, target - 1)]) : null;

  const finishedText = !isSong
    ? 'Você completou o nível musical!'
    : isFinaleLevel
      ? 'Você tocou a música inteira!'
      : `Você tocou a parte ${pos.level} da música!`;

  return (
    <View style={[styles.container, { backgroundColor: tcLight }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            Speech.stop();
            router.replace('/trilha/casa');
          }}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Bolhas Musicais</Text>
        <View style={styles.placeholder} />
      </View>

      {!showFinished ? (
        <View style={styles.gameBody}>
          <View style={styles.topHUD}>
            <ProgressBar current={pos.round} total={target} />

            <View style={styles.instructionBanner}>
              <View style={styles.bannerRow}>
                {banner.dot && (
                  <View
                    testID="faixa-cor"
                    style={[styles.bannerDot, { backgroundColor: banner.dot.fill, borderColor: banner.dot.border }]}
                  />
                )}
                <Text testID="faixa-instrucao" style={styles.instructionText}>{banner.text}</Text>
              </View>
            </View>

            {chipSpec?.songTitle && chipSpec.part && (
              <View style={styles.songChip}>
                <Text testID="faixa-musica" style={styles.songChipText}>
                  🎂 {chipSpec.songTitle} · parte {chipSpec.part.index + 1} de {chipSpec.part.total}
                </Text>
              </View>
            )}
          </View>

          {/* Área Principal de Jogo */}
          <View style={styles.playArea} testID="area-de-jogo" onLayout={onAreaLayout}>
            <BathroomBackground hasCamera={!!permission?.granted} />
            {round?.bubbles.map((b) => (
              <BolhaMusical
                key={b.id}
                data={b}
                phase={round.phase}
                lit={round.lit === b.index}
                pulse={round.hintKey === b.key}
                areaHeight={areaHeight}
                onPress={() => handlePop(b)}
              />
            ))}
            {round && round.phase === 'demo' && round.spec.chords.length > 0 && (
              <CartoesDeAcordes chords={round.spec.chords.map((c) => c.chord)} litIndex={round.litChord} />
            )}
          </View>
        </View>
      ) : (
        <View style={styles.finishedContainer}>
          <Text style={styles.finishedTitle}>🏆 Muito Bem! 🏆</Text>
          <Text style={styles.finishedSub}>{finishedText}</Text>
          {isFinaleLevel && <FitaDaMusica notes={songNotes(PARABENS)} litIndex={finale.lit} played={finale.played} />}
          <TouchableOpacity style={styles.menuBtn} onPress={() => {
              if (isRoutine) {
                 completeCurrentActivity();
                 router.dismissTo('/trilha');
              } else {
                 router.replace('/trilha/casa');
              }
          }}>
            <Text style={styles.menuBtnText}>{isRoutine ? "Próxima Atividade" : "Voltar para o Mapa"}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    width: '100%',
    height: 70,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0,
    backgroundColor: 'rgba(255,255,255,1)',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(58,53,66,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 10,
    ...SHADOWS.card,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: COLORS.line,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.card,
  },
  backText: {
    fontSize: 22,
    fontFamily: 'Baloo2-Bold',
    color: COLORS.ink,
    marginTop: -2,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: 'Baloo2-Bold',
    color: COLORS.ink,
  },
  placeholder: { width: 44 },
  gameBody: {
    flex: 1,
  },
  topHUD: {
    padding: 20,
    paddingBottom: 0,
    zIndex: 2,
  },
  instructionBanner: {
    backgroundColor: '#FFF',
    padding: 12,
    borderRadius: RADIUS.md,
    marginTop: 15,
    borderWidth: 2,
    borderColor: COLORS.banheiro,
    alignItems: 'center',
    ...SHADOWS.card,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  bannerDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 3,
  },
  instructionText: {
    fontFamily: 'Baloo2-Bold',
    fontSize: 18,
    color: COLORS.ink,
    textAlign: 'center',
  },
  songChip: {
    alignSelf: 'center',
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 14,
    borderRadius: RADIUS.lg,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1.5,
    borderColor: COLORS.line,
  },
  songChipText: {
    fontFamily: 'Baloo2-Bold',
    fontSize: 14,
    color: COLORS.inkSoft,
  },
  playArea: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  finishedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  finishedTitle: {
    fontFamily: 'Baloo2-ExtraBold',
    fontSize: 32,
    color: COLORS.jantar,
    marginBottom: 10,
    textAlign: 'center',
  },
  finishedSub: {
    fontFamily: 'Baloo2-Bold',
    fontSize: 20,
    color: COLORS.ink,
    marginBottom: 40,
    textAlign: 'center',
  },
  menuBtn: {
    backgroundColor: COLORS.banheiro,
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: '#FFF',
    ...SHADOWS.card,
  },
  menuBtnText: {
    fontFamily: 'Baloo2-ExtraBold',
    fontSize: 20,
    color: '#FFF',
  },
});

const TileOverlay = () => {
    return (
       <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', opacity: 0.35 }]}>
          {Array.from({length: 25}).map((_, i) => (
              <View key={`hm_${i}`} style={{ position: 'absolute', top: i * 40, width: '100%', height: 4, backgroundColor: '#FFF' }} />
          ))}
          {Array.from({length: 15}).map((_, i) => (
              <View key={`vm_${i}`} style={{ position: 'absolute', left: i * 40, height: '100%', width: 4, backgroundColor: '#FFF' }} />
          ))}
       </View>
    )
}

const BathroomBackground = ({ hasCamera }: { hasCamera: boolean }) => (
  <View style={[StyleSheet.absoluteFill, { backgroundColor: '#F0E6F0' }]}>
     <TileOverlay />
     
     <View style={{ position: 'absolute', top: '50%', width: '100%', height: '25%', backgroundColor: '#E9D6E9', opacity: 0.8 }} />
     
     <View style={{ 
         position: 'absolute', 
         top: '75%', 
         width: '100%', 
         height: '25%', 
         backgroundColor: '#EBEAE4',
         borderTopWidth: 6,
         borderColor: '#DCDACC'
     }} />

     <View style={{ 
         position: 'absolute', 
         top: '50%', 
         alignSelf: 'center', 
         width: 140, 
         bottom: 0, 
         backgroundColor: '#C59A6F',
         borderTopLeftRadius: 6,
         borderTopRightRadius: 6
     }} />

     <View style={{ 
         position: 'absolute', 
         top: '6%', 
         alignSelf: 'center', 
         width: 204, 
         height: 204, 
         borderRadius: 102, 
         borderWidth: 8, 
         borderColor: '#D4A373', 
         backgroundColor: '#F7FCFF',
         overflow: 'hidden'
     }}>
        {hasCamera && <CameraView style={StyleSheet.absoluteFill} facing="front" />}
     </View>

     <View style={{ 
         position: 'absolute', 
         top: '40%',
         alignSelf: 'center', 
         width: 14, 
         height: 45, 
         backgroundColor: '#AFBCC2',
         borderTopLeftRadius: 7,
         borderTopRightRadius: 7
     }} />

     <View style={{ 
         position: 'absolute', 
         top: '48%', 
         alignSelf: 'center', 
         width: 310, 
         height: 32, 
         backgroundColor: '#E3C196',
         borderRadius: 8
     }} />

     <View style={{ 
         position: 'absolute', 
         top: '49%', 
         alignSelf: 'center', 
         width: 150, 
         height: 60, 
         backgroundColor: '#FFFFFF',
         borderBottomLeftRadius: 60,
         borderBottomRightRadius: 60,
         borderWidth: 2,
         borderColor: '#EDEDED'
     }} />
  </View>
);
