import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions, PanResponder, Platform, StatusBar, ScrollView, findNodeHandle } from 'react-native';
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
const pool = pools.formas;
const ALL_SHAPES = pool.itemKeys;

/**
 * Quantidade de peças exibidas na BANDEJA por nível.
 * O board sempre exibe todos os buracos, mas a bandeja
 * exibe apenas as peças que o desafio solicita.
 */
const LEVEL_PIECES: Record<number, number> = {
  1: 1,
  2: 3,
  3: 5,
  4: 9,
  5: 16,
};

export default function FormasGameScreen() {
  const router = useRouter();
  const { level, routine } = useLocalSearchParams();
  const isRoutine = routine === '1';
  const { completeCurrentActivity } = useProgression();

  const [currentLevel, setCurrentLevel] = useState(level ? parseInt(level as string, 10) : 1);
  const [sessionProgress, setSessionProgress] = useState(0);

  // boardHoles: todas as silhuetas exibidas no tabuleiro (fixas por nível)
  const [boardHoles, setBoardHoles] = useState<string[]>([]);
  // activeRound: apenas as peças da bandeja (subconjunto dos buracos)
  const [activeRound, setActiveRound] = useState<{shape: string; color: string}[]>([]);
  const [placedShapes, setPlacedShapes] = useState<string[]>([]);

  const [feedbackText, setFeedbackText] = useState('Mova a forma até o lugar certo!');
  const [feedbackType, setFeedbackType] = useState<'success' | 'retry' | 'neutral'>('neutral');
  const [showFinished, setShowFinished] = useState(false);

  // Refs de layout dos buracos (coordenadas RELATIVAS ao board)
  const holeRefs = useRef<{ [key: string]: View | null }>({});
  // Layout relativo de cada buraco dentro do tabuleiro
  const holeRelLayouts = useRef<{ [key: string]: { x: number; y: number; width: number; height: number } }>({});
  // Posição absoluta da borda superior-esquerda do board na tela
  const boardAbsPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const boardRef = useRef<View | null>(null);

  // Ref MUTABLE para o round ativo — corrige stale closure nos PanResponders
  const activeRoundRef = useRef<{ shape: string; color: string }[]>([]);
  // Quantas peças já foram encaixadas nesta rodada (ref pelo mesmo motivo: closures antigas)
  const placedCountRef = useRef(0);

  const panVals = useRef<{ [key: string]: Animated.ValueXY }>({}).current;
  const panResponders = useRef<{ [key: string]: any }>({}).current;
  const shakeAnimation = useRef(new Animated.Value(0)).current;

  const getLevelTarget = (lvl: number) => {
    if (lvl === 1) return 1;
    if (lvl === 2) return 2;
    if (lvl === 3) return 4;
    if (lvl === 4) return 2;
    return 1;
  };

  const getBoardHoleCount = (lvl: number) => {
    if (lvl <= 2) return 4;
    if (lvl === 3) return 9;
    if (lvl === 4) return 9;
    return 16;
  };

  useEffect(() => {
    return () => stopVoice();
  }, []);

  useEffect(() => {
    const targetProgress = getLevelTarget(currentLevel);
    if (sessionProgress < targetProgress && sessionProgress >= 0) {
      initRound();
    } else if (sessionProgress === targetProgress) {
      if (currentLevel < 5 && !isRoutine) {
        setFeedbackType('success');
        setFeedbackText(`Nível ${currentLevel} Concluído!`);
        playOfflineVoice('formas_venceu', `Nível ${currentLevel} concluído! Vamos avançar!`);
        setTimeout(() => {
          setCurrentLevel(prev => prev + 1);
          setSessionProgress(0);
        }, 3500);
      } else {
        handleGameCompleted();
      }
    }
  }, [sessionProgress, currentLevel]);

  const initRound = () => {
    // Buracos no tabuleiro: número fixo por nível
    const holeCount = getBoardHoleCount(currentLevel);
    const shuffledAll = [...ALL_SHAPES].sort(() => Math.random() - 0.5);
    const holes = shuffledAll.slice(0, Math.min(holeCount, ALL_SHAPES.length));
    setBoardHoles(holes);

    // Peças da bandeja: subconjunto dos buracos
    const numPieces = Math.min(LEVEL_PIECES[currentLevel] ?? 1, holes.length);
    // Seleciona as primeiras N do embaralhado (garantido que estão nos buracos)
    const trayShapes = holes.slice(0, numPieces);

    const generated: { shape: string; color: string }[] = trayShapes.map(shapeKey => ({
      shape: shapeKey,
      color: (pool.colorKeys || [])[Math.floor(Math.random() * (pool.colorKeys?.length || 1))] || 'vermelho'
    }));

    // Embaralha a ordem das peças da bandeja
    const shuffledTray = [...generated].sort(() => Math.random() - 0.5);

    Object.keys(panVals).forEach(k => delete panVals[k]);
    Object.keys(panResponders).forEach(k => delete panResponders[k]);
    // Não zeramos boardAbsPos: o board não muda de posição na tela entre rodadas.
    // Também não zeramos holeRelLayouts: um buraco que continua no mesmo lugar na rodada seguinte
    // não dispara onLayout de novo, e sem a medida guardada a peça dele nunca encaixava (a criança
    // ficava presa na rodada). Se o buraco mudar de lugar, o onLayout atualiza a medida.

    shuffledTray.forEach(item => {
      panVals[item.shape] = new Animated.ValueXY({ x: 0, y: 0 });
      panResponders[item.shape] = createPanResponder(item);
    });

    // Actualiza o ref mutable ANTES de qualquer setState
    activeRoundRef.current = shuffledTray;
    placedCountRef.current = 0;

    setActiveRound(shuffledTray);
    setPlacedShapes([]);
    setFeedbackType('neutral');
    setFeedbackText('Mova a forma até o lugar certo!');

    setTimeout(() => {
      playOfflineVoice('formas_instrucao', 'Mova a forma até o lugar certo');
    }, 450);

    // Re-mede a posição absoluta do board após o React terminar de renderizar
    // Delay de 250ms garante que o layout está estabilizado mesmo após re-renders
    setTimeout(() => {
      if (boardRef.current) {
        (boardRef.current as any).measure(
          (_fx: number, _fy: number, _fw: number, _fh: number, px: number, py: number) => {
            if (px !== 0 || py !== 0) {
              boardAbsPos.current = { x: px, y: py };
            }
          }
        );
      }
    }, 250);
  };

  const initShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 0, duration: 50, useNativeDriver: true })
    ]).start();
  };

  /**
   * Verifica se o ponto (dropX, dropY) em coordenadas de TELA cai
   * dentro do buraco de `shape`. Usa:
   *   boardAbsPos (pageX/Y da borda do board, medido no onLayout com measure())
   *   + holeRelLayouts (offset relativo dentro do board, do onLayout simples)
   */
  const isDropOnCorrectHole = (
    shape: string,
    dropX: number,
    dropY: number
  ): boolean => {
    const rel = holeRelLayouts.current[shape];
    if (!rel) return false;

    const absX = boardAbsPos.current.x + rel.x;
    const absY = boardAbsPos.current.y + rel.y;

    const centerX = absX + rel.width / 2;
    const centerY = absY + rel.height / 2;
    const tolX = rel.width * 0.55;
    const tolY = rel.height * 0.55;

    return Math.abs(dropX - centerX) < tolX && Math.abs(dropY - centerY) < tolY;
  };

  const createPanResponder = (shapeObj: { shape: string; color: string }) => {
    const { shape, color } = shapeObj;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: Animated.event(
        [null, { dx: panVals[shape].x, dy: panVals[shape].y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: (e, gesture) => {
        // moveX e moveY são as coordenadas absolutas de tela onde o dedo foi solto
        const dropX = e.nativeEvent.pageX;
        const dropY = e.nativeEvent.pageY;

        if (isDropOnCorrectHole(shape, dropX, dropY)) {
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
    const colorName = gender === 'f' ? colorData.f : colorData.m;

    // A peça que fecha a última rodada da fase não ganha o elogio do acerto: o incentivo de
    // fase concluída vem logo depois. Nas outras peças tudo segue como antes.
    placedCountRef.current += 1;
    const closesRound = placedCountRef.current >= activeRoundRef.current.length;
    const isLast = closesRound && isLastChallengeOfPhase(sessionProgress, getLevelTarget(currentLevel));

    // O nome vem das sílabas, que já têm acento e inicial maiúscula (ex.: "Círculo")
    let feedback = `${itemData.nameSyllables.join('')} ${colorName}!`;
    if (!isLast) {
      feedback = `${playRandomElogio()}! ${feedback}`;
    }

    setFeedbackType('success');
    setFeedbackText(feedback);

    // Sem elogio antes, o nome da peça começa logo
    setTimeout(() => {
      playSyllables(shape, itemData.nameSyllables);
    }, isLast ? 400 : 1500);

    setPlacedShapes(prev => {
      const updated = [...prev, shape];
      // USA O REF para evitar stale closure (activeRound ainda pode ser [] na closure antiga)
      if (updated.length >= activeRoundRef.current.length) {
        setFeedbackType('success');
        // "Perfeito!" fecha a rodada; na última da fase quem fecha é o incentivo de fase concluída
        if (!isLast) setFeedbackText('Perfeito!');
        setTimeout(() => {
          setSessionProgress(prevP => prevP + 1);
        }, 3000);
      } else {
        setTimeout(() => {
          setFeedbackType('neutral');
          setFeedbackText(`Mova a próxima forma!`);
        }, 3200);
      }
      return updated;
    });
  };

  const handleMiss = (shape: string) => {
    initShake();
    Animated.spring(panVals[shape], {
      toValue: { x: 0, y: 0 },
      useNativeDriver: false,
    }).start();

    setFeedbackType('retry');
    setFeedbackText('Quase! Coloque na forma certa.');
    playOfflineVoice('formas_tente_novamente', 'Vamos tentar de novo');

    setTimeout(() => {
      setFeedbackType('neutral');
      setFeedbackText('Mova a forma até o lugar certo!');
    }, 2000);
  };

  const handleGameCompleted = async () => {
    setShowFinished(true);
    try {
      const storedStars = await AsyncStorage.getItem('@fala_comigo_stars');
      const currentStars = storedStars !== null ? parseInt(storedStars, 10) : 0;
      await AsyncStorage.setItem('@fala_comigo_stars', (currentStars + 5).toString());
      playOfflineVoice('formas_venceu', 'Viva! Você completou o desafio das formas! Ganhou cinco estrelas!');
    } catch (e) {
      console.error('Erro ao guardar estrelas:', e);
    }
  };

  const tc = COLORS.formas;
  const tcLight = COLORS.formasLight;
  const tcDeep = COLORS.formasDeep;

  const getHoleSize = () => {
    const n = boardHoles.length;
    if (n > 9) return '20%';
    if (n > 4) return '28%';
    if (n > 1) return '40%';
    return '50%';
  };

  return (
    <View style={[styles.container, { backgroundColor: tcLight }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => {
            stopVoice();
            router.replace('/jogos-livres');
          }}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Jogo das Formas</Text>
        <View style={styles.placeholder} />
      </View>

      {!showFinished ? (
        <ScrollView contentContainerStyle={styles.gameBody} scrollEnabled={true} showsVerticalScrollIndicator={false}>
          <ProgressBar current={sessionProgress} total={getLevelTarget(currentLevel)} />

          <View style={styles.instructionBanner}>
            <Text style={[styles.instructionText, feedbackType === 'success' && styles.instructionSuccess, feedbackType === 'retry' && styles.instructionRetry]}>
              {feedbackText}
            </Text>
          </View>

          {/* Bandeja de peças (apenas as N do desafio) */}
          <View style={styles.stage}>
            {activeRound.map((item) => {
              const isPlaced = placedShapes.includes(item.shape);
              if (isPlaced) return <View key={`placeholder-${item.shape}`} style={styles.piecePlaceholder} />;

              const responder = panResponders[item.shape];

              return (
                <Animated.View
                  key={`piece-${item.shape}`}
                  {...responder.panHandlers}
                  style={[
                    styles.dragPiece,
                    activeRound.length > 9 ? { margin: 4 } : { margin: 8 },
                    { transform: panVals[item.shape].getTranslateTransform() }
                  ]}
                >
                  {renderItemSvg(item.shape, 70, { fill: pool.colors[item.color].hex, stroke: '#564231', strokeWidth: 3.5 })}
                </Animated.View>
              );
            })}
          </View>

          {/* Wrapper simples para measure() confíável (Animated.View não suporta measure() na Web) */}
          <View
            ref={boardRef}
            onLayout={() => {
              // Mede posição absoluta do board imediatamente após layout
              setTimeout(() => {
                if (boardRef.current) {
                  (boardRef.current as any).measure(
                    (_fx: number, _fy: number, _fw: number, _fh: number, px: number, py: number) => {
                      if (px !== 0 || py !== 0) {
                        boardAbsPos.current = { x: px, y: py };
                      }
                    }
                  );
                }
              }, 50);
            }}
          >
          <Animated.View
            style={[styles.board, { transform: [{ translateX: shakeAnimation }] }]}
          >
            {boardHoles.map(s => {
              const roundItem = activeRound.find(a => a.shape === s);
              // Só ilumina buras que têm peça correspondente na bandeja
              const customOutline = roundItem
                ? { stroke: pool.colors[roundItem.color].hex, strokeWidth: 8, fill: '#8B6539' }
                : { fill: '#8B6539', opacity: 0.4 }; // Buracos sem peça ficam apagados

              const isPlaced = placedShapes.includes(s);
              const placedFill = isPlaced && roundItem
                ? { fill: pool.colors[roundItem.color].hex }
                : customOutline;

              const holeSize = getHoleSize();

              return (
                <View
                  key={`hole-${s}`}
                  ref={ref => { holeRefs.current[s] = ref; }}
                  style={[styles.hole, { width: holeSize, height: holeSize }]}
                  onLayout={(e) => {
                    // Armazena posição RELATIVA ao board (sem measure assíncrono)
                    const { x, y, width: w, height: h } = e.nativeEvent.layout;
                    holeRelLayouts.current[s] = { x, y, width: w, height: h };
                  }}
                >
                  {renderItemSvg(s, 80, isPlaced ? placedFill : customOutline)}
                </View>
              );
            })}
          </Animated.View>
          </View>

        </ScrollView>
      ) : (
        <View style={styles.finishedContainer}>
          <Text style={styles.congratsEmoji}>🏆</Text>
          <Text style={styles.congratsTitle}>Você conseguiu!</Text>
          <Text style={styles.congratsSub}>Completou o desafio das formas!</Text>

          <View style={[styles.rewardsCard, { backgroundColor: tcLight, borderColor: tc }]}>
            <Text style={[styles.starText, { color: tcDeep }]}>⭐ +5 Estrelas</Text>
          </View>

          <TouchableOpacity
            style={[styles.btnFinish, { backgroundColor: tcDeep }]}
            activeOpacity={0.85}
            onPress={() => {
              if (isRoutine) {
                completeCurrentActivity();
                router.replace('/trilha');
              } else {
                router.replace('/jogos-livres');
              }
            }}
          >
            <Text style={styles.btnFinishText}>{isRoutine ? 'Próxima Atividade' : 'Voltar para o Menu'}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    height: 70, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: 20,
    borderBottomWidth: 1.5, borderBottomColor: 'rgba(58,53,66,0.06)',
  },
  backButton: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF',
    borderWidth: 2, borderColor: COLORS.line, justifyContent: 'center',
    alignItems: 'center', ...SHADOWS.card,
  },
  backText: { fontSize: 22, fontFamily: 'Baloo2-Bold', color: COLORS.ink, marginTop: -2 },
  headerTitle: { fontSize: 22, fontFamily: 'Baloo2-Bold', color: COLORS.ink },
  placeholder: { width: 44 },
  gameBody: { paddingTop: 16, paddingHorizontal: 10, alignItems: 'center', paddingBottom: 40 },
  instructionBanner: {
    width: '90%', backgroundColor: '#FFF', borderRadius: RADIUS.md, borderWidth: 2,
    borderColor: COLORS.line, paddingVertical: 10, alignItems: 'center',
    marginTop: 10, marginBottom: 8, ...SHADOWS.card,
  },
  instructionText: { fontSize: 16, fontFamily: 'Baloo2-Bold', color: COLORS.ink, textAlign: 'center' },
  instructionSuccess: { color: '#4A7332' },
  instructionRetry: { color: '#B3841F' },
  board: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center',
    gap: '3%' as any, width: '100%', maxWidth: 500,
    backgroundColor: '#E6CD9E', padding: 16, borderRadius: RADIUS.lg,
    borderWidth: 4, borderBottomWidth: 10, borderRightWidth: 10,
    borderColor: '#C8A870', zIndex: 1,
  },
  hole: {
    aspectRatio: 1, justifyContent: 'center', alignItems: 'center',
  },
  stage: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center',
    padding: 10, backgroundColor: '#fff', borderRadius: RADIUS.lg,
    minHeight: 120, shadowColor: SHADOWS.card.shadowColor,
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 6,
    elevation: 3, zIndex: 10, marginBottom: 20,
  },
  dragPiece: {
    margin: 8, borderRadius: RADIUS.md, zIndex: 150, elevation: 150,
  },
  piecePlaceholder: { width: 72, height: 72 },
  finishedContainer: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 24, gap: 16, backgroundColor: '#FFF',
  },
  congratsEmoji: { fontSize: 72, marginBottom: 8 },
  congratsTitle: { fontSize: 32, fontFamily: 'Baloo2-Bold', color: COLORS.ink },
  congratsSub: { fontSize: 16, fontFamily: 'Nunito-SemiBold', color: COLORS.inkSoft, textAlign: 'center', marginBottom: 16 },
  rewardsCard: { borderWidth: 2, borderRadius: RADIUS.md, paddingVertical: 12, paddingHorizontal: 24, marginBottom: 24 },
  starText: { fontSize: 22, fontFamily: 'Baloo2-Bold' },
  btnFinish: { height: 58, width: '100%', maxWidth: 260, borderRadius: RADIUS.lg, justifyContent: 'center', alignItems: 'center', ...SHADOWS.card },
  btnFinishText: { fontSize: 18, fontFamily: 'Baloo2-Bold', color: '#FFF' },
});
