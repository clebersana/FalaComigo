import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions, PanResponder, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, RADIUS, SHADOWS } from '../../../theme/theme';
import { pools, positiveOpeners } from '../../../data/pools';
import { renderItemSvg } from '../../../components/svgs';
import ProgressBar from '../../../components/ProgressBar';
import { useProgression } from '../../../components/ProgressionManager';
import { isLastChallengeOfPhase } from '../../../components/phaseIncentives';
import { playOfflineVoice, playRandomElogio, playSyllables, stopVoice } from '../../../components/VoiceManager';

const { width } = Dimensions.get('window');
const pool = pools.roupas;
const ALL_SHAPES = pool.itemKeys; // ['chapeu','camisa','colete','casaco','calca','luvas','meias','sapatos']

const MANNEQUIN_W = 160;
const MANNEQUIN_H = 320;
const SCALE = MANNEQUIN_W / 100;

const pieceOffsets: Record<string, { top: number; left: number; size: number; zIndex: number }> = {
  chapeu:  { top: 0, left: 0, size: 100 * SCALE, zIndex: 60 },
  camisa:  { top: 0, left: 0, size: 100 * SCALE, zIndex: 30 },
  colete:  { top: 0, left: 0, size: 100 * SCALE, zIndex: 40 },
  casaco:  { top: 0, left: 0, size: 100 * SCALE, zIndex: 50 },
  calca:   { top: 0, left: 0, size: 100 * SCALE, zIndex: 20 },
  luvas:   { top: 0, left: 0, size: 100 * SCALE, zIndex: 60 },
  meias:   { top: 0, left: 0, size: 100 * SCALE, zIndex: 10 },
  sapatos: { top: 0, left: 0, size: 100 * SCALE, zIndex: 20 },
};

// Quantas peças já existem no boneco ao iniciar cada nível (boneco "pré-vestido")
// Nível 1: boneco nu, vestir 1 peça.
// Nível 2: boneco com 1 peça, vestir 1 mais. (meta = 2)
// Nível 3: boneco com 2 peças, vestir 1 mais. (meta = 3)
// Nível 4: boneco com 3 peças, vestir 1 mais. (meta = 4)
// Nível 5: boneco com 4 peças, vestir 1 mais. (meta = 5) — ou livre até 5
// Extra: após 5 no modo livre, finaliza!
const LEVEL_GOAL: Record<number, { presetCount: number; targetPieces: number }> = {
  1: { presetCount: 0, targetPieces: 1 },
  2: { presetCount: 1, targetPieces: 1 },
  3: { presetCount: 2, targetPieces: 1 },
  4: { presetCount: 3, targetPieces: 1 },
  5: { presetCount: 4, targetPieces: 1 },
};

export default function RoupasGameScreen() {
  const router = useRouter();
  const { routine, level } = useLocalSearchParams();
  const isRoutine = routine === '1';
  const { completeCurrentActivity } = useProgression();

  const currentLevel = level ? Math.max(1, Math.min(5, parseInt(level as string, 10))) : 1;
  const levelConfig = LEVEL_GOAL[currentLevel] ?? LEVEL_GOAL[5];

  const [placedShapes, setPlacedShapes] = useState<string[]>([]);
  const [sessionProgress, setSessionProgress] = useState(0);
  const [activeRound, setActiveRound] = useState<{shape: string; color: string}[]>([]);
  const [presetShapes, setPresetShapes] = useState<{shape: string; color: string}[]>([]);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackType, setFeedbackType] = useState<'success' | 'retry' | 'neutral'>('neutral');
  const [showFinished, setShowFinished] = useState(false);

  const panVals = useRef<{ [key: string]: Animated.ValueXY }>({}).current;
  const panResponders = useRef<{ [key: string]: any }>({}).current;
  // Peças já vestidas nesta fase (ref, porque os PanResponders guardam versões antigas do estado)
  const placedCountRef = useRef(0);

  useEffect(() => {
    initRound();
    return () => stopVoice();
  }, []);

  const initRound = () => {
    const randomColor = () =>
      (pool.colorKeys || [])[Math.floor(Math.random() * (pool.colorKeys?.length || 1))] || 'vermelho';

    // Seleciona um subconjunto para garantir que as preset + disponíveis não se repetem
    const shuffled = [...ALL_SHAPES].sort(() => Math.random() - 0.5);

    // Peças pré-vestidas (já no boneco, only visual - não arrastáveis)
    const presetKeys = shuffled.slice(0, levelConfig.presetCount);
    const presetItems = presetKeys.map(s => ({ shape: s, color: randomColor() }));
    setPresetShapes(presetItems);

    // Peças disponíveis na bandeja para arrastar
    const remaining = shuffled.slice(levelConfig.presetCount);
    const trayItems = remaining.map(s => ({ shape: s, color: randomColor() }));

    trayItems.forEach(item => {
      panVals[item.shape] = new Animated.ValueXY({ x: 0, y: 0 });
      panResponders[item.shape] = createPanResponder(item);
    });

    setActiveRound(trayItems);
    setPlacedShapes([]);
    placedCountRef.current = 0;
    setSessionProgress(0);
    setFeedbackType('neutral');

    const goal = levelConfig.presetCount + levelConfig.targetPieces;
    const msg = levelConfig.presetCount === 0
      ? 'Vista o boneco! Arraste uma roupa!'
      : `O boneco já tem ${levelConfig.presetCount} peça${levelConfig.presetCount > 1 ? 's' : ''}! Vista mais uma!`;
    setFeedbackText(msg);

    setTimeout(() => {
      playOfflineVoice('roupas_instrucao', msg);
    }, 450);
  };

  const createPanResponder = (shapeObj: { shape: string; color: string }) => {
    const { shape, color } = shapeObj;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: Animated.event(
        [null, { dx: panVals[shape].x, dy: panVals[shape].y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: (_e, gesture) => {
        const isUpwardDragging = gesture.dy < -60;
        if (isUpwardDragging) {
          handleHit(shape, color);
        } else {
          handleMiss(shape);
        }
      },
    });
  };

  const handleHit = (shape: string, color: string) => {
    const itemData = pool.items[shape];
    const gender = itemData.gender;
    const colorData = pool.colors[color];

    let colorName = colorData.m;
    if (gender === 'f') colorName = colorData.f;
    else if (gender === 'mp') colorName = colorData.mp;
    else if (gender === 'fp') colorName = colorData.fp;

    // A última peça da fase não ganha o elogio do acerto: o incentivo de fase concluída vem
    // logo depois. (Hoje cada nível tem uma peça só, então é sempre ela.)
    const isLast = isLastChallengeOfPhase(placedCountRef.current, levelConfig.targetPieces);
    placedCountRef.current += 1;

    let feedback = `${itemData.nameSyllables.join('')} ${colorName}!`;
    if (!isLast) {
      feedback = `${playRandomElogio()}! ${feedback}`;
    }

    setFeedbackType('success');
    setFeedbackText(feedback);

    // Fonoestimulação: depois do elogio, soletra a peça (sem elogio, logo em seguida)
    setTimeout(() => {
      playSyllables(shape, itemData.nameSyllables);
    }, isLast ? 400 : 1500);

    setPlacedShapes(prev => {
      const updated = [...prev, shape];
      if (updated.length >= levelConfig.targetPieces) {
        setTimeout(handleGameCompleted, 4000);
      } else {
        setTimeout(() => {
          setFeedbackType('neutral');
          const remaining = levelConfig.targetPieces - updated.length;
          setFeedbackText(`Ótimo! Falta${remaining > 1 ? 'm' : ''} ${remaining} peça${remaining > 1 ? 's' : ''}!`);
        }, 3600);
      }
      return updated;
    });
    setSessionProgress(prev => Math.min(prev + 1, levelConfig.targetPieces));
  };

  const handleMiss = (shape: string) => {
    Animated.spring(panVals[shape], {
      toValue: { x: 0, y: 0 },
      useNativeDriver: false,
    }).start();

    setFeedbackType('retry');
    setFeedbackText('Arraste até o corpo do boneco!');
    playOfflineVoice('roupas_arrastar', 'Arraste até o corpo');

    setTimeout(() => {
      setFeedbackType('neutral');
      setFeedbackText('Vista a próxima peça!');
    }, 2000);
  };

  const handleGameCompleted = async () => {
    setShowFinished(true);
    try {
      const storedStars = await AsyncStorage.getItem('@fala_comigo_stars');
      const currentStars = storedStars !== null ? parseInt(storedStars, 10) : 0;
      await AsyncStorage.setItem('@fala_comigo_stars', (currentStars + 5).toString());
      playOfflineVoice('roupas_venceu', 'Lindo! Você vestiu o boneco! Ganhou cinco estrelas!');
    } catch (e) {
      console.error('Erro:', e);
    }
  };

  const tcLight = '#F0EDDF';
  const tcDeep = '#8B6539';

  return (
    <View style={[styles.container, { backgroundColor: '#FDFCF8' }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            stopVoice();
            router.back();
          }}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          Jogo das Roupas
          {currentLevel > 1 ? ` · Nível ${currentLevel}` : ''}
        </Text>
        <View style={styles.placeholder} />
      </View>

      {!showFinished ? (
        <ScrollView contentContainerStyle={styles.gameBody} scrollEnabled={true} showsVerticalScrollIndicator={false}>
          <ProgressBar current={sessionProgress} total={levelConfig.targetPieces} />

          <View style={styles.instructionBanner}>
            <Text style={[styles.instructionText, feedbackType === 'success' && styles.instructionSuccess, feedbackType === 'retry' && styles.instructionRetry]}>
              {feedbackText}
            </Text>
          </View>

          {/* O Manequim (Dropzone) */}
          <View style={styles.mannequinStage}>
            {renderItemSvg('manequim', MANNEQUIN_W)}

            {/* Peças pré-vestidas (visuais, não arrastáveis) */}
            {presetShapes.map(s => {
              const off = pieceOffsets[s.shape];
              return (
                <View key={`preset-${s.shape}`} style={[styles.absolutePiece, { top: off.top, left: off.left, zIndex: off.zIndex, opacity: 0.7 }]}>
                  {renderItemSvg(s.shape, off.size, { fill: pool.colors[s.color].hex, stroke: '#564231', strokeWidth: 3.5 })}
                </View>
              );
            })}

            {/* Peças colocadas pelo jogador */}
            {placedShapes.map(s => {
              const roundItem = activeRound.find(a => a.shape === s);
              if (!roundItem) return null;
              const off = pieceOffsets[s];
              return (
                <View key={`placed-${s}`} style={[styles.absolutePiece, { top: off.top, left: off.left, zIndex: off.zIndex }]}>
                  {renderItemSvg(s, off.size, { fill: pool.colors[roundItem.color].hex, stroke: '#564231', strokeWidth: 3.5 })}
                </View>
              );
            })}
          </View>

          {/* Bandeja de Arrastar */}
          <View style={styles.pieceTray}>
            {activeRound.map((item) => {
              const isPlaced = placedShapes.includes(item.shape);
              if (isPlaced) return <View key={`placeholder-${item.shape}`} style={styles.piecePlaceholder} />;

              const responder = panResponders[item.shape];
              if (!responder) return null;

              return (
                <Animated.View
                  key={`piece-${item.shape}`}
                  {...responder.panHandlers}
                  style={[
                    styles.dragPiece,
                    { transform: panVals[item.shape].getTranslateTransform() }
                  ]}
                >
                  {renderItemSvg(item.shape, 70, { fill: pool.colors[item.color].hex, stroke: '#564231', strokeWidth: 3.5 })}
                </Animated.View>
              );
            })}
          </View>

        </ScrollView>
      ) : (
        <View style={styles.finishedContainer}>
          <Text style={styles.congratsEmoji}>👕</Text>
          <Text style={styles.congratsTitle}>Muito Estiloso!</Text>
          <Text style={styles.congratsSub}>O boneco está pronto para brincar!</Text>

          <View style={[styles.rewardsCard, { backgroundColor: tcLight, borderColor: tcDeep }]}>
            <Text style={[styles.starText, { color: tcDeep }]}>⭐ +5 Estrelas</Text>
          </View>

          <TouchableOpacity
            style={[styles.btnFinish, { backgroundColor: tcDeep }]}
            activeOpacity={0.85}
            onPress={() => {
              if (isRoutine) {
                completeCurrentActivity();
                router.dismissTo('/trilha');
              } else {
                router.back();
              }
            }}
          >
            <Text style={styles.btnFinishText}>{isRoutine ? 'Próxima Atividade' : 'Voltar'}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    height: 70,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(58,53,66,0.06)',
    backgroundColor: '#FFF'
  },
  backButton: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#FFF', borderWidth: 2,
    borderColor: COLORS.line, justifyContent: 'center',
    alignItems: 'center', ...SHADOWS.card,
  },
  backText: { fontSize: 22, fontFamily: 'Baloo2-Bold', color: COLORS.ink, marginTop: -2 },
  headerTitle: { fontSize: 20, fontFamily: 'Baloo2-Bold', color: COLORS.ink },
  placeholder: { width: 44 },
  gameBody: { paddingTop: 16, paddingHorizontal: 10, alignItems: 'center', paddingBottom: 40 },
  instructionBanner: {
    width: '90%', backgroundColor: '#FFF', borderRadius: RADIUS.md,
    borderWidth: 2, borderColor: COLORS.line, paddingVertical: 10,
    alignItems: 'center', marginTop: 10, marginBottom: 16, ...SHADOWS.card,
  },
  instructionText: { fontSize: 16, fontFamily: 'Baloo2-Bold', color: COLORS.ink, textAlign: 'center' },
  instructionSuccess: { color: '#4A7332' },
  instructionRetry: { color: '#B3841F' },
  mannequinStage: {
    width: 160, height: 320, position: 'relative',
    marginBottom: 20, alignItems: 'center', justifyContent: 'center',
  },
  absolutePiece: { position: 'absolute' },
  pieceTray: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center',
    alignItems: 'center', gap: 12, width: '100%', maxWidth: 500,
    backgroundColor: '#E6CD9E', padding: 16, borderRadius: RADIUS.lg,
    borderWidth: 4, borderBottomWidth: 10, borderRightWidth: 10,
    borderColor: '#C8A870', zIndex: 100, minHeight: 120,
  },
  dragPiece: { zIndex: 150, elevation: 150 },
  piecePlaceholder: { width: 70, height: 70 },
  finishedContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, gap: 16, backgroundColor: '#FFF' },
  congratsEmoji: { fontSize: 72, marginBottom: 8 },
  congratsTitle: { fontSize: 32, fontFamily: 'Baloo2-Bold', color: COLORS.ink },
  congratsSub: { fontSize: 16, fontFamily: 'Nunito-SemiBold', color: COLORS.inkSoft, textAlign: 'center', marginBottom: 16 },
  rewardsCard: { borderWidth: 2, borderRadius: RADIUS.md, paddingVertical: 12, paddingHorizontal: 24, marginBottom: 24 },
  starText: { fontSize: 22, fontFamily: 'Baloo2-Bold' },
  btnFinish: { height: 58, width: '100%', maxWidth: 260, borderRadius: RADIUS.lg, justifyContent: 'center', alignItems: 'center', ...SHADOWS.card },
  btnFinishText: { fontSize: 18, fontFamily: 'Baloo2-Bold', color: '#FFF' },
});
