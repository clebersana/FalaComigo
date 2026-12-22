import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated, Dimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, RADIUS, SHADOWS } from '../../../theme/theme';
import { pools, positiveOpeners } from '../../../data/pools';
import { renderItemSvg } from '../../../components/svgs';
import ProgressBar from '../../../components/ProgressBar';
import CelebrationParticles from '../../../components/CelebrationParticles';
import { useProgression } from '../../../components/ProgressionManager';
import { playOfflineVoice, playRandomElogio, playSyllables, stopVoice } from '../../../components/VoiceManager';
import { isLastChallengeOfPhase } from '../../../components/phaseIncentives';
import { challengesInLevel, levelFromParam, optionCountForLevel } from '../../../data/frutasNiveis';

const { width } = Dimensions.get('window');

// Quantos desafios tem cada fase (nível): o nível 1 tem só 1 e os níveis 2 a 5 têm 5.
const getLevelTarget = challengesInLevel;

export default function GameScreen() {
  const router = useRouter();
  const { jogo, level: levelParam, routine } = useLocalSearchParams();
  const isRoutine = routine === '1';
  const { completeCurrentActivity } = useProgression();
  
  // Garante um jogo válido, caso contrário usa frutas
  const gameKey = (jogo === 'vegetais' ? 'vegetais' : 'frutas') as 'frutas' | 'vegetais';
  const pool = pools[gameKey];

  // Estados principais do Jogo
  const [sessionProgress, setSessionProgress] = useState(0); // 0 a 5
  // Aberto pela trilha (?level=3) começa no nível do dia; aberto pela Sala ou pelos Jogos Livres, no 1
  const [currentLevel, setCurrentLevel] = useState(() => levelFromParam(levelParam)); // 1 a 5
  const [correctKey, setCorrectKey] = useState('');
  const [options, setOptions] = useState<string[]>([]);
  const [wrongClicked, setWrongClicked] = useState<string[]>([]);
  
  // Feedback e Overlay
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackType, setFeedbackType] = useState<'success' | 'retry' | null>(null);
  const [showFinished, setShowFinished] = useState(false);
  // Acerto do último desafio da fase: só confirma, sem festa (a festa é a de fase concluída)
  const [quietSuccess, setQuietSuccess] = useState(false);

  // Animações
  const shakeAnimation = useRef(new Animated.Value(0)).current;
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const spinAnimation = useRef(new Animated.Value(0)).current;
  const jumpAnimation = useRef(new Animated.Value(0)).current;

  // Estado da Comemoração escolhida (Visual/Animação)
  const [celebrationType, setCelebrationType] = useState<number>(0);
  const [showParticles, setShowParticles] = useState<boolean>(false);

  // Inicia ou avança a rodada
  useEffect(() => {
    // Nível 1: 1 rodada. Níveis 2+: 5 rodadas.
    const targetProgress = getLevelTarget(currentLevel);
    
    if (sessionProgress < targetProgress && sessionProgress >= 0) {
      initRound();
    } else if (sessionProgress === targetProgress) {
      if (currentLevel < 5 && !isRoutine) {
         setQuietSuccess(false); // aqui sim: o incentivo de fase concluída, com a comemoração
         setFeedbackType('success');
         setFeedbackText(`Nível ${currentLevel} Concluído!`);
         Speech.stop();
         Speech.speak(`Nível ${currentLevel} concluído! Vamos avançar!`, { language: 'pt-BR', rate: 0.82 });
         
         // Avança o nível e zera o progresso (para -1 temporário para evitar trigger duplo)
         setTimeout(() => {
             setCurrentLevel(prev => prev + 1);
             setSessionProgress(0);
         }, 3500);
      } else {
         handleGameCompleted();
      }
    }
  }, [sessionProgress, currentLevel]);

  // Função para inicializar cada rodada
  const initRound = () => {
    setFeedbackText('');
    setFeedbackType(null);
    setQuietSuccess(false);
    setWrongClicked([]);
    setShowParticles(false);
    
    // Reseta as animações de acerto
    pulseAnimation.setValue(1);
    spinAnimation.setValue(0);
    jumpAnimation.setValue(0);

    // Escolhe uma chave certa aleatória do pool do jogo
    const keys = pool.itemKeys;
    const correct = keys[Math.floor(Math.random() * keys.length)];
    setCorrectKey(correct);

    // Quantas opções aparecem depende do nível (1, 2, 3, 5 e 8)
    const numDistractors = optionCountForLevel(currentLevel) - 1;
    
    // Pegar a cor instrucional do alvo para evitar ambiguidade (Frutas/Vegetais avisam a cor)
    const targetColor = pool.items[correct]?.instructionColor;

    // Seleciona distratores aleatórios
    const distractors: string[] = [];
    // Tenta forçar a busca sem loop infinito caso o pool seja pequeno (Fallback limitando o grid no Nível 5 caso necessário)
    let attempts = 0;
    while (distractors.length < numDistractors && attempts < 100) {
      const randomKey = keys[Math.floor(Math.random() * keys.length)];
      const randomData = pool.items[randomKey];
      
      const isUnique = randomKey !== correct && !distractors.includes(randomKey);
      const isNotSameColor = randomData?.instructionColor !== targetColor;
      
      if (isUnique && isNotSameColor) {
        distractors.push(randomKey);
      }
      attempts++;
    }

    // Mistura a correta com os distratores
    let shuffled = [correct, ...distractors];
    // Embaralha array
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    
    setOptions(shuffled);

    // Executa a instrução por áudio com um pequeno delay após a tela carregar
    const itemData = pool.items[correct];
    const instruction = `${pool.promptPrefix} ${itemData.instructionColor}!`;
    
    // Pequeno delay para a transição de tela
    setTimeout(() => {
      speakInstruction(instruction);
    }, 450);
  };

  const speakInstruction = (text: string) => {
    Speech.stop();
    // Taxa de fala de 0.82 (um pouco mais pausada para crianças com atraso fala/autismo)
    Speech.speak(text, { language: 'pt-BR', rate: 0.82 });
  };

  const speakSyllables = (syllables: string[]) => {
    playSyllables(correctKey, syllables);
  };

  // Dispara a fala de instrução atual repetidas vezes
  const repeatInstruction = () => {
    const itemData = pool.items[correctKey];
    if (itemData) {
      const instruction = `${pool.promptPrefix} ${itemData.instructionColor}!`;
      speakInstruction(instruction);
    }
  };

  // Animação de erro (Tremedeira)
  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 0, duration: 50, useNativeDriver: true })
    ]).start();
  };

  // Animações Variadas de Acerto
  const triggerCelebration = () => {
    const randomCeleb = Math.floor(Math.random() * 3); // 0, 1 ou 2
    setCelebrationType(randomCeleb);
    setShowParticles(true);

    if (randomCeleb === 0) {
      // Pulsação Forte (Mola)
      Animated.sequence([
        Animated.timing(pulseAnimation, { toValue: 1.3, duration: 250, useNativeDriver: true }),
        Animated.spring(pulseAnimation, { toValue: 1, friction: 3, tension: 40, useNativeDriver: true })
      ]).start();
    } else if (randomCeleb === 1) {
      // Giro Feliz 
      Animated.sequence([
        Animated.timing(spinAnimation, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.timing(spinAnimation, { toValue: 0, duration: 400, useNativeDriver: true })
      ]).start();
    } else {
      // Pulinho Feliz
      Animated.sequence([
        Animated.timing(jumpAnimation, { toValue: -20, duration: 200, useNativeDriver: true }),
        Animated.spring(jumpAnimation, { toValue: 0, friction: 4, tension: 50, useNativeDriver: true }),
        Animated.timing(jumpAnimation, { toValue: -10, duration: 150, useNativeDriver: true }),
        Animated.spring(jumpAnimation, { toValue: 0, friction: 4, tension: 50, useNativeDriver: true })
      ]).start();
    }
  };

  // Trata o toque do usuário
  const handleItemPress = (key: string) => {
    if (feedbackType === 'success' || showFinished) return;

    const itemData = pool.items[correctKey];

    if (key === correctKey) {
      // ACERTO
      // O último desafio da fase não ganha o incentivo do acerto (elogio falado, texto festivo,
      // fogos e dancinha do cartão): quem comemora é o incentivo de fase concluída, logo depois.
      const isLast = isLastChallengeOfPhase(sessionProgress, getLevelTarget(currentLevel));
      // Nome como se escreve, com acento ("maçã", "limão"); a chave interna vem sem acento
      const itemName = itemData.nameSyllables.join('').toLowerCase();

      if (isLast) {
        setQuietSuccess(true);
        setFeedbackText(`É o/a ${itemName}`);
      } else {
        triggerCelebration();

        const positiveWord = playRandomElogio();
      
        const funEmojis = ['✨', '🎉', '🌟', '🏆', '💖', '🎈'];
        const randomEmoji = funEmojis[Math.floor(Math.random() * funEmojis.length)];
        setFeedbackText(`${positiveWord}! É o/a ${itemName} ${randomEmoji}`);
      }
      
      setFeedbackType('success');

      // Fala o nome do item / sílabas: 1,2 s depois, para o elogio terminar. No último desafio
      // não há elogio, então o nome começa logo (0,4 s) e tem mais tempo antes da fase concluída.
      setTimeout(() => {
        speakSyllables(itemData.nameSyllables);
      }, isLast ? 400 : 1200);

      // Avança a barra de progresso após 3 segundos
      setTimeout(() => {
        setSessionProgress(prev => prev + 1);
      }, 3300);

    } else {
      // ERRO (Gentil, sem punição)
      triggerShake();
      setWrongClicked(prev => [...prev, key]);
      
      const retryText = `Esse não é. Que tal tentar mais uma vez?`;
      setFeedbackText('Tente novamente!');
      setFeedbackType('retry');
      
      speakInstruction(retryText);
    }
  };

  // Salva estrelas ao completar
  const handleGameCompleted = async () => {
    setShowFinished(true);
    try {
      const storedStars = await AsyncStorage.getItem('@fala_comigo_stars');
      const currentStars = storedStars !== null ? parseInt(storedStars, 10) : 0;
      await AsyncStorage.setItem('@fala_comigo_stars', (currentStars + 5).toString());
      
      playOfflineVoice('frutas_venceu', "Viva! Você conseguiu completar todos os desafios! Ganhou cinco estrelas!");
    } catch (e) {
      console.error('Erro ao guardar estrelas:', e);
    }
  };

  const getThemeColor = () => {
    return gameKey === 'frutas' ? COLORS.cozinha : COLORS.vegetais;
  };

  const getThemeLightColor = () => {
    return gameKey === 'frutas' ? COLORS.cozinhaLight : COLORS.vegetaisLight;
  };

  const getThemeDeepColor = () => {
    return gameKey === 'frutas' ? COLORS.cozinhaDeep : COLORS.vegetaisDeep;
  };

  return (
    <View style={[styles.container, { backgroundColor: getThemeLightColor() }]}>
      
      {/* BACKGROUND PARTICLES SYSTEM */}
      <CelebrationParticles active={showParticles} type="fireworks" />

      {/* Top Header */}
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
        <Text style={styles.headerTitle}>
          {gameKey === 'frutas' ? 'Jogo das Frutas' : 'Jogo dos Vegetais'}
        </Text>
        <View style={styles.placeholder} />
      </View>

      {!showFinished ? (
        <ScrollView contentContainerStyle={styles.gameBody} scrollEnabled={false}>
          
          {/* Progresso (Somente mostra quando não finalizado, exibe as 5 estrelas ou 1) */}
          {!showFinished && currentLevel <= 5 && (
             // Usamos o targetProgress calculado com base no level (1 ou 5)
            <ProgressBar current={sessionProgress} total={getLevelTarget(currentLevel)} />
          )} 
          
          {/* Card da Instrução Parlante */}

          <TouchableOpacity 
            style={styles.promptCard} 
            activeOpacity={0.8}
            onPress={repeatInstruction}
          >
            <View style={styles.speakerRow}>
              <Text style={styles.speakerEmoji}>🔊</Text>
              <Text style={styles.promptText}>
                {pool.promptPrefix}{' '}
                <Text style={[styles.promptHighlight, { color: getThemeDeepColor() }]}>
                  {pool.items[correctKey]?.instructionColor?.toUpperCase() || ''}
                </Text>!
              </Text>
            </View>
            <Text style={styles.promptHelperText}>Toque no cartão para ouvir de novo</Text>
          </TouchableOpacity>

          {/* Cartões das Opções */}
          <View style={[styles.cardsContainer, options.length > 3 && styles.cardsContainerDense]}>
            {options.map((shape) => {
              const isCorrect = shape === correctKey;
              const isWrong = wrongClicked.includes(shape);
              const isDense = options.length >= 5;
              const itemSize = isDense ? 70 : 100;
              const itemPadding = isDense ? 10 : 20;

              // Calcula Interpolação para Giro (se celeb == 1)
              const spinDeg = spinAnimation.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', '360deg']
              });

              return (
                <TouchableOpacity
                  key={shape}
                  testID={`opcao-${shape}`}
                  activeOpacity={0.8}
                  onPress={() => handleItemPress(shape)}
                  disabled={feedbackType === 'success' || showFinished || isWrong}
                  style={[
                    styles.card,
                    isDense && styles.cardSmall,
                    { padding: itemPadding },
                    isCorrect && feedbackType === 'success' && { borderColor: '#4A7332', backgroundColor: '#F0F7EB' },
                    isWrong && styles.cardWrong
                  ]}
                >
                  {/* Container de Animação de Erros e Acertos */}
                  <Animated.View style={[{ 
                    transform: [
                      { translateX: isWrong ? shakeAnimation : 0 },
                      { scale: (isCorrect && feedbackType === 'success' && celebrationType === 0) ? pulseAnimation : 1 },
                      { rotate: (isCorrect && feedbackType === 'success' && celebrationType === 1) ? spinDeg : '0deg' },
                      { translateY: (isCorrect && feedbackType === 'success' && celebrationType === 2) ? jumpAnimation : 0 }
                    ] 
                  }]}>
                    {renderItemSvg(shape, itemSize)}
                  </Animated.View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Painel de Feedback Positivo / Orientação */}
          <View style={styles.feedbackPanel}>
            {feedbackType === 'success' && (
              <View style={[styles.feedbackBox, styles.successBox]}>
                {!quietSuccess && <Text style={styles.feedbackEmoji}>🎉</Text>}
                <Text style={styles.feedbackMessage}>{feedbackText}</Text>
              </View>
            )}
            {feedbackType === 'retry' && (
              <View style={[styles.feedbackBox, styles.retryBox]}>
                <Text style={styles.feedbackEmoji}>💡</Text>
                <Text style={styles.feedbackMessage}>{feedbackText}</Text>
              </View>
            )}
          </View>

        </ScrollView>
      ) : (
        /* Tela de Sucesso Final (Celebrando 5 Estrelas) */
        <View style={styles.finishedContainer}>
          <Text style={styles.congratsEmoji}>🏆</Text>
          <Text style={styles.congratsTitle}>Você conseguiu!</Text>
          <Text style={styles.congratsSub}>Completou todos os desafios na cozinha!</Text>
          
          <View style={styles.rewardsCard}>
            <Text style={styles.starText}>⭐ +5 Estrelas</Text>
          </View>

          <TouchableOpacity 
            style={[styles.btnFinish, { backgroundColor: getThemeDeepColor() }]}
            activeOpacity={0.85}
            onPress={() => {
              if (isRoutine) {
                completeCurrentActivity();
                router.dismissTo('/trilha');
              } else {
                router.replace('/trilha/casa');
              }
            }}
          >
            <Text style={styles.btnFinishText}>{isRoutine ? "Próxima Atividade" : "Voltar para o Mapa"}</Text>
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
    height: 70,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(58,53,66,0.06)',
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
  placeholder: {
    width: 44,
  },
  gameBody: {
    flex: 1,
    paddingTop: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 32,
  },
  promptCard: {
    width: '100%',
    backgroundColor: '#FFF',
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.line,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    ...SHADOWS.card,
  },
  speakerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  speakerEmoji: {
    fontSize: 22,
  },
  promptText: {
    fontSize: 18,
    fontFamily: 'Baloo2-Bold',
    color: COLORS.ink,
  },
  promptHighlight: {
    fontFamily: 'Baloo2-ExtraBold',
    textDecorationLine: 'underline',
  },
  promptHelperText: {
    fontSize: 11,
    fontFamily: 'Nunito-SemiBold',
    color: COLORS.inkFaint,
    marginTop: 4,
  },
  cardsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 30,
    marginTop: 20,
    width: '100%',
    maxWidth: 900,
  },
  cardsContainerDense: {
    gap: 15,
  },
  card: {
    width: 140,
    height: 140,
    backgroundColor: '#FFF',
    borderRadius: RADIUS.lg,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.card,
    borderWidth: 2,
    borderColor: COLORS.line,
  },
  cardSmall: {
    width: 100,
    height: 100,
    borderRadius: RADIUS.md,
  },
  cardWrong: {
    backgroundColor: '#F3ECE4',
    borderColor: COLORS.line,
  },
  cardCorrect: {
    borderWidth: 4,
    backgroundColor: '#FFF',
  },
  cardLabel: {
    fontSize: 18,
    fontFamily: 'Baloo2-Bold',
    color: COLORS.ink,
    textTransform: 'capitalize',
  },
  feedbackPanel: {
    height: 70,
    width: '100%',
    justifyContent: 'center',
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 2,
    paddingVertical: 10,
    paddingHorizontal: 16,
    gap: 10,
    justifyContent: 'center',
  },
  successBox: {
    backgroundColor: COLORS.successLight,
    borderColor: COLORS.success,
  },
  retryBox: {
    backgroundColor: COLORS.retryLight,
    borderColor: COLORS.retry,
  },
  feedbackEmoji: {
    fontSize: 22,
  },
  feedbackMessage: {
    fontSize: 15,
    fontFamily: 'Nunito-Bold',
    color: COLORS.ink,
  },
  finishedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 16,
    backgroundColor: '#FFF',
  },
  congratsEmoji: {
    fontSize: 72,
    marginBottom: 8,
  },
  congratsTitle: {
    fontSize: 32,
    fontFamily: 'Baloo2-Bold',
    color: COLORS.ink,
  },
  congratsSub: {
    fontSize: 16,
    fontFamily: 'Nunito-SemiBold',
    color: COLORS.inkSoft,
    textAlign: 'center',
    marginBottom: 16,
  },
  rewardsCard: {
    backgroundColor: COLORS.jantarLight,
    borderWidth: 2,
    borderColor: COLORS.jantar,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  starText: {
    fontSize: 22,
    fontFamily: 'Baloo2-Bold',
    color: COLORS.jantarDeep,
  },
  btnFinish: {
    height: 58,
    width: '100%',
    maxWidth: 260,
    borderRadius: RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.card,
  },
  btnFinishText: {
    fontSize: 18,
    fontFamily: 'Baloo2-Bold',
    color: '#FFF',
  },
});
