import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CelebrationParticles from '../../../components/CelebrationParticles';
import ProgressBar from '../../../components/ProgressBar';
import BoquinhaStage from '../../../components/BoquinhaStage';
import PianoKey, { KeyVisual } from '../../../components/PianoKey';
import { createVoiceDetector } from '../../../components/VoiceDetector';
import { useMicLevel } from '../../../components/useMicLevel';
import { playNote, stopNote } from '../../../components/notePlayer';
import { isLastChallengeOfPhase } from '../../../components/phaseIncentives';
import { useProgression } from '../../../components/ProgressionManager';
import { playOfflineVoice, playRandomElogio, playSyllables, stopVoice } from '../../../components/VoiceManager';
import { mouthSequenceFor, soundKeyFor, ttsTextFor } from '../../../components/mouthPoses';
import { buildChallengeOrder, helpConfigFor, isAlwaysModeled, visibleKeys } from '../../../components/boquinhasRules';
import {
  BOQUINHAS_PROGRESSION,
  BoquinhasProgress,
  FLAT_SUBLEVELS,
  INITIAL_PROGRESS,
  KEY_COUNT,
  PIANO_KEYS,
  advanceProgress,
  sanitizeProgress,
} from '../../../data/boquinhasProgression';
import { COLORS, RADIUS, SHADOWS } from '../../../theme/theme';

/**
 * Piano das Boquinhas
 *
 * 5 teclas coloridas, uma por vogal. Cada tecla tem uma boquinha desenhada, uma nota e um som.
 * Ela pode tocar a tecla OU fazer o som com a própria voz (o microfone só mede o volume): nos dois
 * casos a tecla acende, toca a nota e o app fala o som. Nada de "errou": tocar outra tecla só toca
 * aquela tecla.
 *
 * A cada rodada de 5 teclas a ajuda diminui (ver boquinhasRules.ts) e, depois de 3 rodadas, entra
 * a próxima família de sons (consoantes, aos poucos).
 *
 * Incentivos (ver phaseIncentives.ts): as teclas 1 a 4 ganham elogio e fogos; a quinta ganha só
 * o incentivo de rodada concluída.
 */

type Phase = 'loading' | 'asking' | 'intro' | 'listening' | 'exploring' | 'responding' | 'celebrating' | 'finished';

const STORAGE_KEY = '@fala_comigo_boquinhas_v1';
const MIC_PREF_KEY = '@fala_comigo_boquinhas_mic_v1';
const STARS_KEY = '@fala_comigo_stars';

// Tempos (ms). Tudo calmo: nada de pressa nem de sons empilhados.
const T = {
  firstIntro: 1900, // fala de abertura, só na primeira vez da visita
  gapBeforeDemo: 450,
  demo: 2300, // boquinha + nota + som, antes de passar a ouvir
  cue: 900, // etapas 2 e 3: pausa antes de passar a ouvir
  praise: 1600, // do som da tecla até o elogio e os fogos
  nextAfterPraise: 2200,
  completion: 1800, // do som da última tecla até o "completou"
  finish: 3600,
  exploreCooldown: 1900,
  reprompt: 15000, // sem resposta: a ajuda volta uma vez
  fireworks: 1400,
};

const KEY_HEIGHT_RATIOS = [1, 0.93, 0.86, 0.79, 0.72];

const STAGE_LABELS: Record<number, string> = {
  1: 'ajuda total',
  2: 'só a boquinha',
  3: 'só a letra e a cor',
};

// Nas vogais o app sempre mostra a boquinha e faz o som antes de cada tecla (boquinhasRules.ts)
const STAGE_LABELS_MODELED: Record<number, string> = {
  1: 'ajuda total',
  2: 'todas as teclas',
  3: 'letra e cor, com o som antes',
};

function helpStageLabel(stage: number, familyId: string): string {
  return (isAlwaysModeled(familyId) ? STAGE_LABELS_MODELED : STAGE_LABELS)[stage];
}

async function addStars(amount: number) {
  try {
    const stored = await AsyncStorage.getItem(STARS_KEY);
    const current = stored ? parseInt(stored, 10) : 0;
    await AsyncStorage.setItem(STARS_KEY, String((Number.isFinite(current) ? current : 0) + amount));
  } catch {}
}

type StageConfig = ReturnType<typeof helpConfigFor>;

/** A ajuda que vale agora: depende da etapa e da família de sons. */
function configFor(progress: BoquinhasProgress): StageConfig {
  return helpConfigFor(progress.stage, FLAT_SUBLEVELS[progress.position].sublevel.id);
}

/** Frase enquanto espera por ela. */
// "Família do P (PA - PE - PI - PÓ - PU)" → "Família do P": o chip é pequeno e as sílabas já aparecem nas teclas.
function shortFamilyName(name: string): string {
  return name.replace(/\s*\(.*\)\s*$/, '');
}

function listeningCaption(config: StageConfig, label: string, colorName: string): string {
  if (config.modelBeforeAttempt) {
    // Sem a tecla acesa (etapa 3) a frase diz qual é a cor dela
    return config.highlightTarget ? `Agora você! Faça o ${label}` : `Agora você! Faça o ${label}. É a tecla ${colorName}.`;
  }
  if (config.showMouthCue) return `Faça a boquinha do ${label}`;
  return `Faça o ${label}! É a tecla ${colorName}.`;
}

/** Frase enquanto o app mostra o que fazer. */
function introCaption(config: StageConfig, label: string, colorName: string): string {
  return config.modelBeforeAttempt ? `Olhe a boquinha do ${label}` : listeningCaption(config, label, colorName);
}

function saveProgress(progress: BoquinhasProgress) {
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(progress)).catch(() => {});
}

export default function BoquinhasScreen() {
  const router = useRouter();
  // Aberto pela trilha (?routine=1): uma rodada completa vale como a atividade do momento e a
  // trilha segue para a próxima. Aberto pela Sala ou pelos Jogos Livres: jogo livre, como sempre.
  // O "level" que a trilha manda não é usado: o jogo guarda sozinho em que família e etapa ela está.
  const { routine } = useLocalSearchParams();
  const isRoutine = routine === '1';
  const { completeCurrentActivity } = useProgression();
  const { width, height } = useWindowDimensions();
  const mic = useMicLevel();
  const { start: micStart, stop: micStop, checkPermission, requestPermission } = mic;

  // ── O que aparece na tela ──────────────────────────────────────────────────
  const [progress, setProgress] = useState<BoquinhasProgress>(INITIAL_PROGRESS);
  const [order, setOrder] = useState<number[]>([0, 1, 2, 3, 4]);
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [done, setDone] = useState(0);
  const [phase, setPhase] = useState<Phase>('loading');
  const [caption, setCaption] = useState('Vamos fazer as boquinhas!');
  const [stageKey, setStageKey] = useState(0);
  const [talkCount, setTalkCount] = useState(0);
  const [flashes, setFlashes] = useState<number[]>(() => PIANO_KEYS.map(() => 0));
  const [revealed, setRevealed] = useState(false); // etapa 3: a boquinha aparece depois do acerto
  const [forceCue, setForceCue] = useState(false); // sem resposta por um tempo: a dica volta
  const [showFireworks, setShowFireworks] = useState(false);
  const [micWanted, setMicWanted] = useState(false);
  const [micCardOpen, setMicCardOpen] = useState(false);
  const [micIssue, setMicIssue] = useState<string | null>(null);
  const [levelModalOpen, setLevelModalOpen] = useState(false);

  // ── O que os temporizadores precisam ler sem "ficar velho" ─────────────────
  const phaseRef = useRef<Phase>('loading');
  const progressRef = useRef<BoquinhasProgress>(INITIAL_PROGRESS);
  const orderRef = useRef<number[]>([0, 1, 2, 3, 4]);
  const challengeRef = useRef(0);
  const wrongTouchesRef = useRef(0);
  const repromptsRef = useRef(0);
  const instructedRef = useRef(false);
  const micWantedRef = useRef(false);
  const micToken = useRef(0);
  const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const fireworksTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voiceLevel = useRef(new Animated.Value(0)).current;

  const go = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => clearTimeout(id));
    timers.current.clear();
  }, []);

  const sparkle = useCallback(() => {
    if (fireworksTimer.current) clearTimeout(fireworksTimer.current);
    setShowFireworks(true);
    fireworksTimer.current = setTimeout(() => setShowFireworks(false), T.fireworks);
  }, []);

  // ── Microfone: só mede o volume da voz ─────────────────────────────────────
  const stopMic = useCallback(() => {
    micToken.current += 1; // uma abertura que ainda estava a caminho vira inválida
    micStop();
    voiceLevel.stopAnimation();
    voiceLevel.setValue(0);
  }, [micStop, voiceLevel]);

  const startMic = useCallback(async () => {
    if (!micWantedRef.current || phaseRef.current !== 'listening') return;
    const token = ++micToken.current;
    const config = configFor(progressRef.current);
    const detector = createVoiceDetector({ minVoiceMs: config.minVoiceMs });

    const ok = await micStart((levelDb, nowMs) => {
      if (token !== micToken.current || phaseRef.current !== 'listening') return;
      const frame = detector.push(levelDb, nowMs);
      Animated.timing(voiceLevel, { toValue: frame.level, duration: 90, useNativeDriver: false }).start();
      if (frame.triggered) succeed();
    });

    if (token !== micToken.current) {
      micStop(); // enquanto abria, a rodada seguiu em frente
      return;
    }
    if (!ok) {
      micWantedRef.current = false;
      setMicWanted(false);
      setMicIssue('Não consegui abrir o microfone agora. O jogo segue só com o toque.');
    }
  }, [micStart, micStop, voiceLevel]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Um desafio (uma tecla da vez) ──────────────────────────────────────────

  /** O app faz a boquinha, toca a nota e fala o som. */
  const demonstrate = useCallback(
    (keyIdx: number) => {
      const label = FLAT_SUBLEVELS[progressRef.current.position].sublevel.syllables[keyIdx];
      setStageKey(keyIdx);
      setTalkCount((n) => n + 1);
      stopVoice();
      stopNote();
      playNote(PIANO_KEYS[keyIdx].note);
      later(() => playSyllables(soundKeyFor(label), [ttsTextFor(label)]), 250);
    },
    [later]
  );

  /** A tecla responde: acende, toca a nota e fala o som (usado no acerto e ao explorar). */
  const respond = useCallback(
    (keyIdx: number) => {
      demonstrate(keyIdx);
      setFlashes((prev) => prev.map((count, i) => (i === keyIdx ? count + 1 : count)));
    },
    [demonstrate]
  );

  const beginListening = useCallback(() => {
    const { position } = progressRef.current;
    const target = orderRef.current[challengeRef.current];
    const label = FLAT_SUBLEVELS[position].sublevel.syllables[target];
    setStageKey(target); // depois de explorar outra tecla, o palco volta para a tecla da vez
    setCaption(listeningCaption(configFor(progressRef.current), label, PIANO_KEYS[target].colorName));
    go('listening');
    startMic();
    later(onListenTimeout, T.reprompt);
  }, [go, later, startMic]); // eslint-disable-line react-hooks/exhaustive-deps

  const onListenTimeout = useCallback(() => {
    if (phaseRef.current !== 'listening') return;
    repromptsRef.current += 1;
    setForceCue(true); // a dica volta, mesmo nas etapas com menos ajuda
    if (repromptsRef.current > 1) return; // depois da primeira ajuda só a tecla continua pulsando
    stopMic();
    go('intro');
    const target = orderRef.current[challengeRef.current];
    setCaption(`Olhe a boquinha do ${FLAT_SUBLEVELS[progressRef.current.position].sublevel.syllables[target]}`);
    demonstrate(target);
    later(beginListening, T.demo);
  }, [beginListening, demonstrate, go, later, stopMic]);

  const beginChallenge = useCallback(
    (index: number, first: boolean) => {
      clearTimers();
      stopMic();
      challengeRef.current = index;
      setChallengeIndex(index);
      wrongTouchesRef.current = 0;
      repromptsRef.current = 0;
      setRevealed(false);
      setForceCue(false);

      const { position } = progressRef.current;
      const config = configFor(progressRef.current);
      const keyIdx = orderRef.current[index];
      const label = FLAT_SUBLEVELS[position].sublevel.syllables[keyIdx];
      setStageKey(keyIdx);
      go('intro');

      let delay = config.modelBeforeAttempt ? T.gapBeforeDemo : T.cue;
      if (first && !instructedRef.current) {
        instructedRef.current = true;
        playOfflineVoice('boquinhas_instrucao', 'Vamos fazer as boquinhas!');
        delay = T.firstIntro;
      }

      setCaption(introCaption(config, label, PIANO_KEYS[keyIdx].colorName));
      if (config.modelBeforeAttempt) {
        later(() => demonstrate(keyIdx), delay);
        later(beginListening, delay + T.demo);
      } else {
        later(beginListening, delay);
      }
    },
    [beginListening, clearTimers, demonstrate, go, later, stopMic]
  );

  const startRun = useCallback(
    (next: BoquinhasProgress) => {
      clearTimers();
      stopMic();
      stopVoice();
      stopNote();
      progressRef.current = next;
      setProgress(next);
      const newOrder = buildChallengeOrder(configFor(next));
      orderRef.current = newOrder;
      setOrder(newOrder);
      setDone(0);
      setShowFireworks(false);
      beginChallenge(0, true);
    },
    [beginChallenge, clearTimers, stopMic]
  );

  /** Fim da rodada: só o incentivo de rodada concluída (a quinta tecla não ganha o do acerto). */
  const completeRun = useCallback(() => {
    go('celebrating');
    setShowFireworks(true);
    setCaption('🌟 Viva! Você completou! 🌟');
    playOfflineVoice('boquinhas_venceu', 'Viva! Você completou!');
    saveProgress(advanceProgress(progressRef.current));
    addStars(5);
    later(() => {
      setShowFireworks(false);
      go('finished');
    }, T.finish);
  }, [go, later]);

  const succeed = useCallback(
    () => {
      const current = phaseRef.current;
      if (current !== 'listening' && current !== 'intro' && current !== 'exploring') return;
      clearTimers();
      stopMic();
      go('responding');

      const index = challengeRef.current;
      const keyIdx = orderRef.current[index];
      const label = FLAT_SUBLEVELS[progressRef.current.position].sublevel.syllables[keyIdx];
      setRevealed(true);
      setDone(index + 1);
      respond(keyIdx);
      setCaption(`Você fez o ${label}!`);

      if (isLastChallengeOfPhase(index, KEY_COUNT)) {
        later(completeRun, T.completion);
      } else {
        later(() => {
          sparkle();
          const praise = playRandomElogio();
          setCaption(`${praise}! Você fez o ${label}!`);
        }, T.praise);
        later(() => beginChallenge(index + 1, false), T.praise + T.nextAfterPraise);
      }
    },
    [beginChallenge, clearTimers, completeRun, go, later, respond, sparkle, stopMic]
  );

  const handleKeyPress = useCallback(
    (keyIdx: number) => {
      const current = phaseRef.current;
      if (current !== 'listening' && current !== 'intro' && current !== 'exploring') return;

      const target = orderRef.current[challengeRef.current];
      if (keyIdx === target) {
        succeed();
        return;
      }

      // Outra tecla: toca aquela tecla, sem elogio e sem "errou". Depois a tecla da vez volta a chamar.
      clearTimers();
      stopMic();
      go('exploring');
      wrongTouchesRef.current += 1;
      respond(keyIdx);
      const { position } = progressRef.current;
      const syllables = FLAT_SUBLEVELS[position].sublevel.syllables;
      setCaption(`Esse é o ${syllables[keyIdx]}. Vamos fazer o ${syllables[target]}?`);

      if (wrongTouchesRef.current >= 2) {
        wrongTouchesRef.current = 0;
        setForceCue(true);
        later(() => {
          go('intro');
          setCaption(`Olhe a boquinha do ${syllables[target]}`);
          demonstrate(target);
          later(beginListening, T.demo);
        }, T.exploreCooldown);
      } else {
        later(beginListening, T.exploreCooldown);
      }
    },
    [beginListening, clearTimers, demonstrate, go, later, respond, stopMic, succeed]
  );

  // ── Entrada na tela: carrega onde ela parou e decide sobre o microfone ─────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let saved = INITIAL_PROGRESS;
      let pref: 'on' | 'off' | null = null;
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) saved = sanitizeProgress(JSON.parse(raw));
        const storedPref = await AsyncStorage.getItem(MIC_PREF_KEY);
        pref = storedPref === 'on' || storedPref === 'off' ? storedPref : null;
      } catch {}
      const permission = await checkPermission();
      if (cancelled) return;

      progressRef.current = saved;
      setProgress(saved);
      const wantsMic = pref === 'on' && permission !== 'blocked' && permission !== 'unavailable';
      micWantedRef.current = wantsMic;
      setMicWanted(wantsMic);

      if (pref === null && permission !== 'unavailable') {
        go('asking');
        setMicCardOpen(true); // primeira vez: o adulto decide se liga o microfone
      } else {
        startRun(saved);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Ao sair da tela (ou do app) o microfone fecha e os sons param.
  useEffect(() => {
    const timerSet = timers.current;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        stopMic();
        stopVoice();
        stopNote();
      } else if (phaseRef.current === 'listening') {
        startMic();
      }
    });
    return () => {
      subscription.remove();
      timerSet.forEach((id) => clearTimeout(id));
      timerSet.clear();
      if (fireworksTimer.current) clearTimeout(fireworksTimer.current);
      stopMic();
      stopVoice();
      stopNote();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Microfone: escolhas do adulto ──────────────────────────────────────────
  const setMicPreference = (on: boolean) => {
    AsyncStorage.setItem(MIC_PREF_KEY, on ? 'on' : 'off').catch(() => {});
    micWantedRef.current = on;
    setMicWanted(on);
  };

  const continueAfterMicCard = () => {
    setMicCardOpen(false);
    if (phaseRef.current === 'asking') {
      startRun(progressRef.current);
    } else if (phaseRef.current === 'listening') {
      startMic();
    }
  };

  const enableMic = async () => {
    const result = await requestPermission();
    if (result === 'granted') {
      setMicIssue(null);
      setMicPreference(true);
      continueAfterMicCard();
    } else {
      setMicPreference(false);
      setMicIssue(
        result === 'unavailable'
          ? 'Este aparelho ou navegador não deixa usar o microfone aqui. O jogo segue só com o toque.'
          : 'O microfone está bloqueado. Para liberar, abra as configurações e permita o microfone para o Fala Comigo.'
      );
    }
  };

  const skipMic = () => {
    setMicIssue(null);
    setMicPreference(false);
    continueAfterMicCard();
  };

  const toggleMic = () => {
    if (micWanted) {
      stopMic();
      setMicPreference(false);
    } else {
      setMicIssue(null);
      setMicCardOpen(true);
    }
  };

  const chooseSublevel = (position: number) => {
    const next: BoquinhasProgress = { position, stage: 1 };
    saveProgress(next);
    setLevelModalOpen(false);
    startRun(next);
  };

  const stopEverything = () => {
    clearTimers();
    stopMic();
    stopVoice();
    stopNote();
  };

  /** Rotina: a rodada acabou, a atividade conta e a trilha segue para a próxima. */
  const nextActivity = () => {
    stopEverything();
    completeCurrentActivity();
    router.dismissTo('/trilha');
  };

  const leave = () => {
    // Quem sai pela seta depois de concluir a rodada na rotina também terminou a atividade; sem isso
    // a trilha a faria repetir (o progresso e as estrelas da rodada já estão salvos).
    if (isRoutine && (phaseRef.current === 'celebrating' || phaseRef.current === 'finished')) {
      nextActivity();
      return;
    }
    stopEverything();
    // Volta para onde ela estava: a trilha, a Sala da casa ou a lista de Jogos Livres. Se a página
    // foi aberta direto (sem histórico), vai para a trilha (rotina) ou para a casa.
    if (router.canGoBack()) router.back();
    else router.replace(isRoutine ? '/trilha' : '/trilha/casa');
  };

  // ── Visual ─────────────────────────────────────────────────────────────────
  const flat = FLAT_SUBLEVELS[progress.position];
  const sublevel = flat.sublevel;
  const config = configFor(progress);
  const targetKey = order[challengeIndex];
  const stageDef = PIANO_KEYS[stageKey];
  const stageLabel = sublevel.syllables[stageKey];
  const stagePoses = mouthSequenceFor(sublevel.id, stageDef.vowel);
  // Na demonstração (o app faz o som antes de pedir) a boquinha aparece mesmo nas etapas sem dica
  const demonstrating = config.modelBeforeAttempt && phase === 'intro';
  const showStageMouth = config.showMouthCue || revealed || forceCue || phase === 'exploring' || demonstrating;
  const visible = visibleKeys(config, order, challengeIndex);
  const resting = phase === 'responding' || phase === 'celebrating' || phase === 'finished';

  const keyVisual = (index: number): KeyVisual => {
    if (!visible[index]) return 'hidden';
    if (resting) return 'normal';
    if (config.highlightTarget || forceCue) return index === targetKey ? 'target' : 'dimmed';
    return 'normal';
  };

  const sidePadding = 16;
  const gap = 8;
  const rowWidth = Math.min(width, 520) - sidePadding * 2;
  const keyWidth = Math.floor((rowWidth - gap * (KEY_COUNT - 1)) / KEY_COUNT);
  const maxKeyHeight = Math.max(200, Math.min(300, height - 660));
  const circleSize = Math.min(150, Math.floor(width * 0.36));

  const next = advanceProgress(progress);
  const nextIsNewFamily = next.position !== progress.position;
  const listeningHint = phase === 'listening' && micWanted && mic.isListening ? '🎤 Estou ouvindo você' : null;

  return (
    <View style={styles.container}>
      <CelebrationParticles active={showFireworks} type="fireworks" />

      {/* Cabeçalho */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={leave} accessibilityLabel="Voltar">
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Piano das Boquinhas</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {phase !== 'finished' ? (
          <>
            <ProgressBar current={done} total={KEY_COUNT} />

            <BoquinhaStage
              poses={stagePoses}
              showMouth={showStageMouth}
              label={stageLabel}
              color={stageDef.color}
              colorDeep={stageDef.colorDeep}
              colorLight={stageDef.colorLight}
              talkCount={talkCount}
              caption={caption}
              hint={listeningHint}
              size={circleSize}
            />

            {/* As teclas: cor fixa, altura de xilofone */}
            <View style={[styles.keysRow, { width: rowWidth, height: maxKeyHeight, gap }]}>
              {PIANO_KEYS.map((def, index) => (
                <PianoKey
                  key={def.vowel}
                  def={def}
                  label={sublevel.syllables[index]}
                  pose={def.vowel}
                  width={keyWidth}
                  height={Math.round(maxKeyHeight * KEY_HEIGHT_RATIOS[index])}
                  visual={keyVisual(index)}
                  showMouth={config.showMouthOnKeys}
                  flashCount={flashes[index]}
                  voiceLevel={index === targetKey ? voiceLevel : undefined}
                  onPress={() => handleKeyPress(index)}
                />
              ))}
            </View>
          </>
        ) : (
          <View style={styles.finishedCard}>
            <Text style={styles.finishedTitle}>🌟 Rodada concluída!</Text>
            {isRoutine ? (
              <>
                <Text style={styles.finishedText}>⭐ +5 Estrelas</Text>
                <TouchableOpacity style={styles.primaryButton} onPress={nextActivity}>
                  <Text style={styles.primaryButtonText}>Próxima Atividade</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.finishedText}>
                  {nextIsNewFamily
                    ? `Próxima: ${FLAT_SUBLEVELS[next.position].sublevel.name}`
                    : `Próxima: etapa ${next.stage} de 3 (${helpStageLabel(next.stage, FLAT_SUBLEVELS[next.position].sublevel.id)})`}
                </Text>
                <TouchableOpacity style={styles.primaryButton} onPress={() => startRun(next)}>
                  <Text style={styles.primaryButtonText}>Continuar ▶</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.secondaryButton} onPress={leave}>
                  <Text style={styles.secondaryButtonText}>Voltar para os jogos</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {/* Controles do adulto: ficam embaixo, longe da atenção dela */}
        <View style={styles.controlsRow}>
          <TouchableOpacity style={styles.levelChip} onPress={() => setLevelModalOpen(true)} accessibilityLabel="Escolher a família de sons">
            <Text style={styles.levelChipCategory} numberOfLines={1}>
              {flat.category.icon} {flat.category.title}
            </Text>
            <Text style={styles.levelChipName} numberOfLines={1}>
              {shortFamilyName(sublevel.name)} · etapa {progress.stage} de 3 ▾
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.micButton, micWanted && styles.micButtonOn]}
            onPress={toggleMic}
            accessibilityLabel={micWanted ? 'Desligar o microfone' : 'Ligar o microfone'}
          >
            <Text style={styles.micButtonText}>{micWanted ? '🎤' : '🔇'}</Text>
          </TouchableOpacity>
        </View>

        {micIssue && !micCardOpen && <Text style={styles.issueNote}>{micIssue}</Text>}
      </ScrollView>

      {/* Microfone: explicação e permissão (para o adulto) */}
      <Modal visible={micCardOpen} transparent animationType="fade" onRequestClose={skipMic}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>🎤 Acender as teclas com a voz dela?</Text>
            <Text style={styles.modalText}>
              O microfone só mede o volume da voz para a tecla acender quando ela fizer um som. Nada é gravado nem
              enviado. Se preferir, ela joga só no toque.
            </Text>
            {micIssue && <Text style={styles.modalIssue}>{micIssue}</Text>}
            {micIssue && Platform.OS !== 'web' && (
              <TouchableOpacity style={styles.secondaryButton} onPress={() => Linking.openSettings()}>
                <Text style={styles.secondaryButtonText}>Abrir as configurações</Text>
              </TouchableOpacity>
            )}
            {!micIssue && (
              <TouchableOpacity style={styles.primaryButton} onPress={enableMic}>
                <Text style={styles.primaryButtonText}>Ligar o microfone</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.secondaryButton} onPress={skipMic}>
              <Text style={styles.secondaryButtonText}>{micIssue ? 'Continuar sem microfone' : 'Agora não'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Escolha da família de sons (para o adulto ou a fonoaudióloga) */}
      <Modal visible={levelModalOpen} transparent animationType="slide" onRequestClose={() => setLevelModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, styles.levelModalCard]}>
            <Text style={styles.modalTitle}>📚 Escolha a família de sons</Text>
            <Text style={styles.modalText}>
              Cada família tem 3 etapas: 1) ajuda total, 2) só a boquinha, 3) só a letra e a cor. Nas vogais o app sempre
              mostra a boquinha e faz o som antes de cada tecla. Depois da etapa 3 entra a próxima família.
            </Text>
            <ScrollView style={styles.levelScroll}>
              {BOQUINHAS_PROGRESSION.map((category) => (
                <View key={category.id} style={styles.categoryBlock}>
                  <Text style={styles.categoryHeader}>
                    {category.icon} {category.title}
                  </Text>
                  <Text style={styles.categoryDesc}>{category.description}</Text>
                  <View style={styles.chipRow}>
                    {category.sublevels.map((item) => {
                      const position = FLAT_SUBLEVELS.findIndex((f) => f.sublevel.id === item.id);
                      const selected = position === progress.position;
                      return (
                        <TouchableOpacity
                          key={item.id}
                          style={[styles.chip, selected && styles.chipSelected]}
                          onPress={() => chooseSublevel(position)}
                        >
                          <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{item.name}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => setLevelModalOpen(false)}>
              <Text style={styles.secondaryButtonText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.paper,
  },
  header: {
    height: 70,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(58,53,66,0.06)',
    backgroundColor: COLORS.paper,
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
  // Espaço do botão de menu do Pomodoro, que fica por cima neste canto
  placeholder: {
    width: 44,
  },
  body: {
    padding: 16,
    // O aviso do ratinho do Pomodoro fica por cima do topo de todas as telas: este espaço mantém a
    // barra de progresso e a boquinha à vista. Pode sair quando o aviso deixar de sobrepor o conteúdo.
    paddingTop: 96,
    paddingBottom: 32,
    alignItems: 'center',
    gap: 12,
  },
  controlsRow: {
    width: '100%',
    maxWidth: 520,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  levelChip: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.clinica,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  levelChipCategory: {
    fontSize: 13,
    fontFamily: 'Nunito-Bold',
    color: COLORS.clinicaDeep,
  },
  levelChipName: {
    fontSize: 14,
    fontFamily: 'Baloo2-Bold',
    color: COLORS.ink,
  },
  micButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micButtonOn: {
    borderColor: COLORS.success,
    backgroundColor: COLORS.successLight,
  },
  micButtonText: {
    fontSize: 24,
  },
  issueNote: {
    width: '100%',
    maxWidth: 520,
    fontSize: 13.5,
    fontFamily: 'Nunito-SemiBold',
    color: COLORS.estarDeep,
    textAlign: 'center',
  },
  keysRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginTop: 4,
  },
  finishedCard: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: '#FFF',
    borderRadius: RADIUS.lg,
    borderWidth: 3,
    borderColor: COLORS.success,
    padding: 24,
    alignItems: 'center',
    gap: 14,
    ...SHADOWS.card,
  },
  finishedTitle: {
    fontSize: 26,
    fontFamily: 'Baloo2-ExtraBold',
    color: COLORS.ink,
    textAlign: 'center',
  },
  finishedText: {
    fontSize: 16,
    fontFamily: 'Nunito-SemiBold',
    color: COLORS.inkSoft,
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: COLORS.clinicaDeep,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 18,
    fontFamily: 'Baloo2-Bold',
    color: '#FFF',
  },
  secondaryButton: {
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.line,
    backgroundColor: '#FFF',
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontFamily: 'Nunito-Bold',
    color: COLORS.ink,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(58,53,66,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFF',
    borderRadius: RADIUS.lg,
    padding: 22,
    gap: 12,
  },
  levelModalCard: {
    maxHeight: '88%',
  },
  modalTitle: {
    fontSize: 21,
    fontFamily: 'Baloo2-ExtraBold',
    color: COLORS.ink,
    textAlign: 'center',
  },
  modalText: {
    fontSize: 14.5,
    lineHeight: 20,
    fontFamily: 'Nunito-SemiBold',
    color: COLORS.inkSoft,
    textAlign: 'center',
  },
  modalIssue: {
    fontSize: 14,
    lineHeight: 19,
    fontFamily: 'Nunito-Bold',
    color: COLORS.estarDeep,
    textAlign: 'center',
  },
  levelScroll: {
    flexGrow: 0,
  },
  categoryBlock: {
    backgroundColor: COLORS.paper,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: COLORS.line,
  },
  categoryHeader: {
    fontSize: 15,
    fontFamily: 'Baloo2-Bold',
    color: COLORS.ink,
  },
  categoryDesc: {
    fontSize: 12.5,
    fontFamily: 'Nunito-SemiBold',
    color: COLORS.inkSoft,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: '#FFF',
    borderRadius: RADIUS.sm,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  chipSelected: {
    backgroundColor: COLORS.clinica,
    borderColor: COLORS.clinicaDeep,
  },
  chipText: {
    fontSize: 13,
    fontFamily: 'Nunito-Bold',
    color: COLORS.ink,
  },
  chipTextSelected: {
    color: '#FFF',
  },
});
