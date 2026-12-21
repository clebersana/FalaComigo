import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  StatusBar, Dimensions, Platform, Animated, Easing, Image, ScrollView
} from 'react-native';
import { useRouter, useFocusEffect, useIsFocused } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Rect, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS, RADIUS, SHADOWS } from '../../theme/theme';
import { useProgression } from '../../components/ProgressionManager';
import PhaseIllustration from '../../components/PhaseIllustration';
import VoltarAoPontoModal from '../../components/VoltarAoPontoModal';
import TrilhaCompletaModal from '../../components/TrilhaCompletaModal';
import { ROUTINE_CONFIG, RoutinePhase } from '../../data/routineConfig';
import { TrailProgress, isEarlierStart } from '../../data/trailProgress';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const MAP_W = Math.min(SCREEN_W, 600);
const MAP_H = MAP_W;
const FIX_AVATAR_Y = SCREEN_H * 0.65;
const AVATAR_SIZE = 140;
// Marcador "Voltar aqui": largura que cabe o texto numa linha só e a altura da área de toque
const PIN_W = 132;
const PIN_H = 34;
// Ao abrir a trilha o ratinho só corre o último pedaço até o prédio de agora (não o mapa inteiro desde o começo)
const WELCOME_RUN = 1100;

type SliceConfig = {
  id: string;
  type: string;
  mappedTopPadding: number;
  height: number;
  cropY: number;
  avatarX: number;
  hotspot?: { x: number, y: number, w: number, h: number };
  phase?: RoutinePhase;
  dayIndex?: number;
  phaseIndex?: number;
  isFirstOfDay?: boolean;
  dayTitle?: string;
};

type JumpTarget = { dayIndex: number; phaseIndex: number; dayTitle: string; phaseName: string };

/** Monta o mapa: um recorte da imagem para cada momento do dia, mais as estradas e a noite entre eles. */
function buildSlices(): { slices: SliceConfig[]; totalHeight: number } {
  const generated: SliceConfig[] = [];
  let cumulativeY = FIX_AVATAR_Y - 50;

  ROUTINE_CONFIG.forEach((day, dayIdx) => {
    day.phases.forEach((phase, pIdx) => {
      if (pIdx > 0) {
        const connH = MAP_H * 0.15;
        generated.push({
          id: `conn_${phase.id}`, type: 'estrada',
          cropY: MAP_H * 0.25, height: connH,
          mappedTopPadding: cumulativeY,
          avatarX: MAP_W * 0.5
        });
        cumulativeY += connH;
      }

      let cropY = 0;
      let h = MAP_H * 0.3;
      let targetX = MAP_W * 0.5;
      let hotspot: SliceConfig['hotspot'] = undefined;

      if (phase.location === 'casa') {
        cropY = MAP_H * 0.6;
        h = MAP_H * 0.4;
        targetX = MAP_W * 0.5;
        hotspot = { x: MAP_W * 0.30 - 15, y: h * 0.1, w: 100, h: 100 };
      } else if (phase.location === 'clinica') {
        cropY = MAP_H * 0.35;
        h = MAP_H * 0.35;
        targetX = MAP_W * 0.6;
        hotspot = { x: MAP_W * 0.45 - 20, y: h * 0.3, w: 100, h: 100 };
      } else if (phase.location === 'escola') {
        cropY = 0;
        h = MAP_H * 0.35;
        targetX = MAP_W * 0.4;
        hotspot = { x: MAP_W * 0.2, y: h * 0.5, w: 120, h: 100 };
      }

      generated.push({
        id: phase.id, type: phase.location,
        cropY, height: h,
        mappedTopPadding: cumulativeY,
        avatarX: targetX,
        hotspot, phase,
        dayIndex: dayIdx,
        phaseIndex: pIdx,
        isFirstOfDay: pIdx === 0,
        dayTitle: day.title
      });

      cumulativeY += h;
    });

    // Bloco Noite (sem tintColor — usa overlay View em vez de tintColor que quebra JPG no Android)
    const nightH = MAP_H * 0.3;
    generated.push({
      id: `night_${day.dayId}`, type: 'noite',
      cropY: MAP_H * 0.6,
      height: nightH, mappedTopPadding: cumulativeY,
      avatarX: MAP_W * 0.5
    });
    cumulativeY += nightH;
  });

  return { slices: generated, totalHeight: cumulativeY + 300 };
}

/** Centro do trecho do mapa onde o ratinho fica (em coordenadas do mapa). */
const centerOf = (slice: SliceConfig) => ({ x: slice.avatarX, y: slice.mappedTopPadding + slice.height / 2 });

// Gradiente de fusão entre recortes
const SeamFeather = ({ top }: { top: number }) => (
  <Svg height="40" width="100%" style={{ position: 'absolute', top: top - 20, zIndex: 5 }}>
    <Defs>
      <LinearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#FDF9F3" stopOpacity="0" />
        <Stop offset="0.3" stopColor="#FDF9F3" stopOpacity="0.9" />
        <Stop offset="0.7" stopColor="#FDF9F3" stopOpacity="0.9" />
        <Stop offset="1" stopColor="#FDF9F3" stopOpacity="0" />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="100%" height="40" fill="url(#grad)" />
  </Svg>
);

export default function TrilhaMap() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const [stars, setStars] = useState(0);
  const [jumpTarget, setJumpTarget] = useState<JumpTarget | null>(null);

  const {
    currentPhase, currentNode,
    dayIndex, phaseIndex, nodeIndex, lap, lapCelebrationPending,
    goToPhase, acknowledgeLap,
  } = useProgression();

  const { slices, totalHeight } = useMemo(buildSlices, []);

  // Avatar: posição é calculada e aplicada diretamente (sem misturar useNativeDriver)
  const startCenter = centerOf(slices[0]);
  const avatarTop = useRef(new Animated.Value(startCenter.y - AVATAR_SIZE / 2)).current;
  const avatarLeft = useRef(new Animated.Value(startCenter.x - AVATAR_SIZE / 2)).current;
  const avatarOpacity = useRef(new Animated.Value(1)).current;

  // Enquanto corre, o ratinho vira uma camada fixa da tela (fora do mapa) e a paisagem passa por baixo.
  // Rolar o mapa e mover o ratinho dentro dele são dois comandos separados, que podem chegar em quadros
  // diferentes; na camada fixa não há nada para ficar para trás.
  const runnerTop = useRef(new Animated.Value(0)).current;
  const runnerLeft = useRef(new Animated.Value(0)).current;
  const runnerOpacity = useRef(new Animated.Value(0)).current;
  const runnerBob = useRef(new Animated.Value(0)).current;
  const bobRef = useRef<Animated.CompositeAnimation | null>(null);
  // Altura visível do mapa: o último ponto até onde ele consegue rolar
  const viewportH = useRef<number | null>(null);

  const scrollRef = useRef<ScrollView>(null);
  // Onde o ratinho está agora (centro, em coordenadas do mapa) e em que trecho ele terminou de chegar.
  // Como a tela da trilha é uma só (os jogos voltam para ela), isso lembra de onde ele parte quando anda.
  const posRef = useRef<{ x: number; y: number } | null>(null);
  const shownIndexRef = useRef<number | null>(null);
  const stopRunRef = useRef<(() => void) | null>(null);

  // O trecho do mapa onde o ratinho deve estar, segundo a progressão
  const activeIndex = useMemo(() => {
    const index = slices.findIndex((s) => s.phase?.id === currentPhase.id);
    return index < 0 ? 0 : index;
  }, [slices, currentPhase.id]);

  // O último prédio do mapa: onde o ratinho espera a comemoração da volta completa
  const lastPhaseIndex = useMemo(() => {
    for (let i = slices.length - 1; i >= 0; i--) if (slices[i].phase) return i;
    return 0;
  }, [slices]);

  const position = useMemo<TrailProgress>(
    () => ({ dayIndex, phaseIndex, nodeIndex, lap, lapCelebrationPending }),
    [dayIndex, phaseIndex, nodeIndex, lap, lapCelebrationPending]
  );

  // Marcadores "Voltar aqui": só nos pontos anteriores ao momento atual
  const earlierSlices = useMemo(
    () => slices.filter((s) =>
      s.phase && s.dayIndex !== undefined && s.phaseIndex !== undefined &&
      isEarlierStart({ dayIndex: s.dayIndex, phaseIndex: s.phaseIndex }, position)
    ),
    [slices, position]
  );

  const placeAvatar = useCallback((center: { x: number; y: number }) => {
    posRef.current = center;
    avatarTop.setValue(center.y - AVATAR_SIZE / 2);
    avatarLeft.setValue(center.x - AVATAR_SIZE / 2);
  }, [avatarTop, avatarLeft]);

  /** Quanto o mapa rola para o ratinho (em y) ficar na altura fixa da tela, respeitando o começo e o fim do mapa. */
  const scrollFor = useCallback((y: number) => {
    const farthest = viewportH.current == null ? Infinity : Math.max(0, totalHeight - viewportH.current);
    return Math.max(0, Math.min(farthest, y - FIX_AVATAR_Y));
  }, [totalHeight]);

  const stopRun = useCallback(() => {
    stopRunRef.current?.();
  }, []);

  /** Liga/desliga o ratinho que corre (camada fixa) no lugar do ratinho do mapa. */
  const showRunner = useCallback((on: boolean) => {
    runnerOpacity.setValue(on ? 1 : 0);
    avatarOpacity.setValue(on ? 0 : 1);
    bobRef.current?.stop();
    bobRef.current = null;
    runnerBob.setValue(0);
    if (on) {
      // Um quiquezinho leve de passos enquanto corre
      bobRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(runnerBob, { toValue: -6, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: false }),
          Animated.timing(runnerBob, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: false }),
        ])
      );
      bobRef.current.start();
    }
  }, [runnerOpacity, avatarOpacity, runnerBob]);

  /**
   * O ratinho corre até um trecho do mapa. O mapa rola junto, então ele fica na mesma altura da
   * tela enquanto a paisagem passa. Quanto mais longe, mais tempo leva (até ~4 s, sempre suave):
   * é o que mostra o ratinho voltando ao começo ou a um ponto anterior.
   */
  const runTo = useCallback((index: number, options: { instant?: boolean; welcome?: boolean } = {}) => {
    const target = slices[index];
    if (!target) return;
    stopRun();

    const end = centerOf(target);
    let start = posRef.current ?? centerOf(slices[0]);
    if (options.welcome && end.y - start.y > WELCOME_RUN) start = { x: end.x, y: end.y - WELCOME_RUN };
    const arrive = () => {
      placeAvatar(end);
      scrollRef.current?.scrollTo({ y: scrollFor(end.y), animated: false });
      showRunner(false);
      shownIndexRef.current = index;
    };

    const distance = Math.abs(end.y - start.y);
    if (options.instant || distance < 4) {
      arrive();
      return;
    }

    // Um quadro da corrida: o mapa rola, o ratinho do mapa acompanha e o da tela fica onde o mapa o deixaria
    const frame = (progressValue: number) => {
      const here = {
        x: start.x + (end.x - start.x) * progressValue,
        y: start.y + (end.y - start.y) * progressValue,
      };
      const scroll = scrollFor(here.y);
      placeAvatar(here);
      scrollRef.current?.scrollTo({ y: scroll, animated: false });
      runnerLeft.setValue(here.x - AVATAR_SIZE / 2);
      runnerTop.setValue(here.y - AVATAR_SIZE / 2 - scroll);
    };

    showRunner(true);
    frame(0);
    const progress = new Animated.Value(0);
    const listenerId = progress.addListener(({ value }) => frame(value));
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: Math.min(4200, 900 + Math.sqrt(distance) * 32),
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: false,
    });
    stopRunRef.current = () => {
      animation.stop();
      progress.removeListener(listenerId);
      showRunner(false);
      stopRunRef.current = null;
    };
    animation.start(({ finished }) => {
      progress.removeListener(listenerId);
      if (finished) {
        stopRunRef.current = null;
        arrive();
      }
    });
  }, [slices, stopRun, placeAvatar, scrollFor, showRunner, runnerLeft, runnerTop]);

  // Quem rola o mapa com o dedo no meio da corrida assume o controle: o ratinho chega na hora ao destino
  const handleScrollBeginDrag = () => {
    if (!stopRunRef.current) return;
    stopRun();
    placeAvatar(centerOf(slices[activeIndex]));
    shownIndexRef.current = activeIndex;
  };

  // Ao voltar de um jogo: as estrelas novas
  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem('@fala_comigo_stars').then((v) => {
        if (v) setStars(parseInt(v, 10));
      });
    }, [])
  );

  // O ratinho anda quando a progressão muda: para a próxima atividade, de volta ao começo depois da
  // comemoração, ou para um ponto anterior que o adulto escolheu. Só anda com a tela à vista.
  useFocusEffect(
    useCallback(() => {
      if (lapCelebrationPending) {
        // Fica onde terminou (no último prédio) enquanto a comemoração aparece; a volta ao começo vem em "Vamos de novo!"
        if (shownIndexRef.current === null) runTo(lastPhaseIndex, { instant: true });
        return undefined;
      }
      if (shownIndexRef.current !== activeIndex) runTo(activeIndex, { welcome: shownIndexRef.current === null });
      return stopRun;
    }, [activeIndex, lastPhaseIndex, lapCelebrationPending, runTo, stopRun])
  );

  useEffect(() => stopRun, [stopRun]);

  const handleStartGameClick = (phase: RoutinePhase) => {
    if (currentPhase && phase.id === currentPhase.id && currentNode) {
      router.push(`/trilha/casa/${currentNode.gameId}?level=${currentNode.level}&routine=1` as any);
    }
  };

  const confirmJump = () => {
    if (jumpTarget) goToPhase(jumpTarget.dayIndex, jumpTarget.phaseIndex);
    setJumpTarget(null);
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/')}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Minha Trilha
          {lap > 0 && <Text testID="trilha-volta" style={styles.headerLap}>{`  ·  Volta ${lap + 1}`}</Text>}
        </Text>
        <View style={styles.starBadge}>
          <Text style={styles.starEmoji}>⭐</Text>
          <Text style={styles.starCount}>{stars}</Text>
        </View>
      </View>

      <View style={styles.viewport}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FDF9F3' }]} />

        <View
          style={styles.mapContainer}
          onLayout={(e) => { viewportH.current = e.nativeEvent.layout.height; }}
        >
        {/* ScrollView simples (não Animated.ScrollView) — mais estável no Android */}
        <ScrollView
          ref={scrollRef}
          testID="trilha-mapa"
          style={styles.mapScroll}
          contentContainerStyle={{ height: totalHeight }}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScrollBeginDrag={handleScrollBeginDrag}
        >
          {slices.map((slice, i) => (
            <View key={slice.id}>
              {i > 0 && <SeamFeather top={slice.mappedTopPadding} />}

              {/* O Recorte de Imagem (sem tintColor — usa View overlay no lugar) */}
              <View style={{
                position: 'absolute',
                top: slice.mappedTopPadding,
                width: MAP_W,
                height: slice.height,
                overflow: 'hidden'
              }}>
                <Image
                  source={require('../../assets/mapa_trilha.jpg')}
                  style={{
                    position: 'absolute',
                    top: -slice.cropY,
                    width: MAP_W,
                    height: MAP_H
                  }}
                  resizeMode="cover"
                />
                {/* Overlay escuro para Noite — evita tintColor que quebra em Android com JPG */}
                {slice.type === 'noite' && (
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(20,35,50,0.65)' }]} />
                )}
              </View>

              {/* Banner de Dia */}
              {slice.isFirstOfDay && (
                <View style={[styles.dayLabelBanner, { top: slice.mappedTopPadding - 30 }]}>
                  <Text style={styles.dayLabelBannerText}>{slice.dayTitle}</Text>
                </View>
              )}

              {/* Hotspot clicável somente sobre o prédio atual */}
              {slice.phase && slice.hotspot && currentPhase?.id === slice.phase.id && (
                <TouchableOpacity
                  style={{
                    position: 'absolute',
                    top: slice.mappedTopPadding + slice.hotspot.y,
                    left: slice.hotspot.x,
                    width: slice.hotspot.w,
                    height: slice.hotspot.h,
                    zIndex: 30,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    borderRadius: 20
                  }}
                  onPress={() => handleStartGameClick(slice.phase as RoutinePhase)}
                />
              )}

            </View>
          ))}

          {/* Pontos anteriores: o adulto toca para o ratinho voltar e retomar o caminho dali. Ficam direto no
              conteúdo do mapa (e não dentro de cada trecho, que não tem altura) para o toque chegar no Android. */}
          {earlierSlices.map((slice) => {
            // O marcador fica logo abaixo de onde o ratinho ficaria; no momento atual, abaixo do ratinho
            // (senão o toque cairia nele e abriria a atividade em vez de pedir para voltar)
            const spot = centerOf(slice);
            const isCurrent = slice.dayIndex === dayIndex && slice.phaseIndex === phaseIndex;
            return (
              <TouchableOpacity
                key={`ponto-${slice.id}`}
                testID={`ponto-${slice.id}`}
                accessibilityRole="button"
                accessibilityLabel={`Voltar o ratinho para ${slice.dayTitle}, ${slice.phase?.name}`}
                activeOpacity={0.8}
                style={{
                  position: 'absolute',
                  top: spot.y + (isCurrent ? AVATAR_SIZE / 2 + 2 : 30),
                  left: spot.x - PIN_W / 2,
                  width: PIN_W,
                  height: PIN_H,
                  zIndex: 30,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onPress={() => setJumpTarget({
                  dayIndex: slice.dayIndex as number,
                  phaseIndex: slice.phaseIndex as number,
                  dayTitle: slice.dayTitle ?? '',
                  phaseName: slice.phase?.name ?? '',
                })}
              >
                <View style={styles.pinBadge}>
                  <Text style={styles.pinIcon}>↩</Text>
                  <Text style={styles.pinText}>Voltar aqui</Text>
                </View>
              </TouchableOpacity>
            );
          })}

          {/* Avatar — posicionado via top/left animados (useNativeDriver:false consistente) */}
          <Animated.View
            testID="trilha-avatar"
            style={[styles.avatarLayer, { top: avatarTop, left: avatarLeft, opacity: avatarOpacity }]}
            pointerEvents="box-none"
          >
            <PhaseIllustration
              phase={currentPhase as any}
              onStart={() => currentPhase ? handleStartGameClick(currentPhase as any) : undefined}
              offsetX={0}
              offsetY={0}
            />
          </Animated.View>

        </ScrollView>

        {/* O ratinho correndo: camada fixa da tela, só aparece enquanto ele corre */}
        <Animated.View
          testID="trilha-ratinho-correndo"
          pointerEvents="none"
          style={[styles.avatarLayer, styles.runnerLayer, { top: runnerTop, left: runnerLeft, opacity: runnerOpacity }]}
        >
          <View style={styles.runnerGlow} />
          <Animated.Text style={[styles.runnerMouse, { transform: [{ translateY: runnerBob }] }]}>🐭</Animated.Text>
        </Animated.View>
        </View>
      </View>

      <VoltarAoPontoModal
        visible={jumpTarget !== null}
        dayTitle={jumpTarget?.dayTitle ?? ''}
        phaseName={jumpTarget?.phaseName ?? ''}
        onConfirm={confirmJump}
        onCancel={() => setJumpTarget(null)}
      />

      {/* A trilha deu a volta: só aparece com esta tela à vista (a comemoração chega quando o último jogo termina) */}
      <TrilhaCompletaModal
        visible={lapCelebrationPending && isFocused}
        lap={lap}
        onContinue={acknowledgeLap}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FDF9F3' },
  header: {
    width: '100%',
    height: 70,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0,
    backgroundColor: 'rgba(255,255,255,0.95)',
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
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF',
    borderWidth: 2, borderColor: COLORS.line, justifyContent: 'center', alignItems: 'center',
    ...SHADOWS.card,
  },
  backText: { fontSize: 22, fontFamily: 'Baloo2-Bold', color: COLORS.ink, marginTop: -2 },
  headerTitle: { flexShrink: 1, fontSize: 22, fontFamily: 'Baloo2-Bold', color: COLORS.ink },
  headerLap: { fontSize: 15, fontFamily: 'Nunito-Bold', color: COLORS.clinicaDeep },
  starBadge: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF',
    borderRadius: RADIUS.sm, borderWidth: 2, borderColor: COLORS.jantar,
    paddingHorizontal: 12, paddingVertical: 5, gap: 6, ...SHADOWS.card,
  },
  starEmoji: { fontSize: 18 },
  starCount: { fontSize: 16, fontFamily: 'Baloo2-Bold', color: COLORS.ink, lineHeight: 20 },
  viewport: {
    flex: 1, overflow: 'hidden', alignItems: 'center', width: '100%'
  },
  mapContainer: {
    flex: 1, width: '100%', maxWidth: 600
  },
  mapScroll: { flex: 1 },
  dayLabelBanner: {
    position: 'absolute',
    left: '50%',
    marginLeft: -120,
    width: 240,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingVertical: 12,
    borderRadius: 20,
    zIndex: 20,
    ...SHADOWS.card,
  },
  dayLabelBannerText: {
    fontFamily: 'Baloo2-Bold',
    fontSize: 24,
    color: COLORS.ink,
    letterSpacing: 1.2,
  },
  pinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    paddingHorizontal: 10,
    paddingVertical: 6,
    ...SHADOWS.card,
  },
  pinIcon: { fontSize: 15, fontFamily: 'Baloo2-Bold', color: COLORS.clinicaDeep, marginTop: -1 },
  pinText: { fontSize: 12, fontFamily: 'Nunito-Bold', color: COLORS.ink },
  avatarLayer: {
    position: 'absolute',
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    zIndex: 999,
  },
  runnerLayer: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  runnerGlow: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFF59D',
    opacity: 0.55,
  },
  runnerMouse: { fontSize: 50 },
});
