import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, SafeAreaView, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { HandGameSvg, FingerKey } from '../../../components/HandGameSvg';
import { playOfflineVoice, playRandomElogio, playSyllables, stopVoice } from '../../../components/VoiceManager';
import CelebrationParticles from '../../../components/CelebrationParticles';
import ProgressBar from '../../../components/ProgressBar';
import { useProgression } from '../../../components/ProgressionManager';
import { HAND_GAME_PROGRESSION, PhonologicalSublevel, PhonologicalCategory } from '../../../data/handGameProgression';

const FINGER_ORDER_KEYS: FingerKey[] = ['indicador', 'medio', 'anelar', 'mindinho', 'polegar'];

export default function JogoDasMaosScreen() {
  const router = useRouter();
  const { completeCurrentActivity } = useProgression();

  // Nível fonoaudiológico selecionado (Padrão: Vogais Puras -> Nível 1)
  const [selectedCategoryIndex, setSelectedCategoryIndex] = useState<number>(0);
  const [selectedSublevelIndex, setSelectedSublevelIndex] = useState<number>(0);
  const [showLevelModal, setShowLevelModal] = useState<boolean>(false);

  const currentSublevel: PhonologicalSublevel =
    HAND_GAME_PROGRESSION[selectedCategoryIndex]?.sublevels[selectedSublevelIndex] ||
    HAND_GAME_PROGRESSION[0].sublevels[0];

  // Estados do Jogo: 'demo' (apresentação 1 a 1) ou 'challenge' (desafio interativo)
  const [gameMode, setGameMode] = useState<'demo' | 'challenge'>('demo');
  const [demoStep, setDemoStep] = useState<number>(0); // 0 a 4
  const [challengeStep, setChallengeStep] = useState<number>(0); // 0 a 4
  const [showCelebration, setShowCelebration] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string>('Preste atenção nos dedinhos!');

  // Dedos ativos na demonstração (aumentam cumulativamente de 1 a 5)
  const activeFingersDemo: FingerKey[] = FINGER_ORDER_KEYS.slice(0, demoStep + 1);
  const vowelsMapDemo: Record<FingerKey, string> = FINGER_ORDER_KEYS.slice(0, demoStep + 1).reduce((acc, finger) => {
    acc[finger] = currentSublevel.vowelsMap[finger];
    return acc;
  }, {} as Record<FingerKey, string>);

  // Na fase de desafio, todos os 5 dedos estão estendidos
  const activeFingersChallenge: FingerKey[] = FINGER_ORDER_KEYS;
  const vowelsMapChallenge: Record<FingerKey, string> = currentSublevel.vowelsMap;

  const currentTargetFinger = FINGER_ORDER_KEYS[challengeStep];
  const currentTargetValue = currentSublevel.vowelsMap[currentTargetFinger];

  // Toca o som do dedo atual na demonstração
  useEffect(() => {
    if (gameMode === 'demo') {
      const activeFinger = FINGER_ORDER_KEYS[demoStep];
      const val = currentSublevel.vowelsMap[activeFinger];
      setFeedbackMsg(`Veja o dedinho: ${val}!`);
      
      // Toca voz offline ou síntese articulatória
      if (selectedCategoryIndex === 0) {
        playOfflineVoice(`vogal_${val.toLowerCase()}`, val);
      } else {
        playSyllables(val.toLowerCase(), [val]);
      }
    }
  }, [demoStep, gameMode, currentSublevel]);

  // Ao alterar o nível
  const selectSublevel = (catIndex: number, subIndex: number) => {
    setSelectedCategoryIndex(catIndex);
    setSelectedSublevelIndex(subIndex);
    setGameMode('demo');
    setDemoStep(0);
    setChallengeStep(0);
    setShowLevelModal(false);
  };

  // Ao entrar no modo Desafio
  const startChallenge = () => {
    setGameMode('challenge');
    setChallengeStep(0);
    const targetVal = currentSublevel.vowelsMap[FINGER_ORDER_KEYS[0]];
    setFeedbackMsg(`Agora é sua vez! Toque e fale o dedinho do "${targetVal}"!`);
    playOfflineVoice('instrucao_toque_dedo', `Toque no dedinho do ${targetVal}`);
  };

  // Avança na demonstração 1 a 1
  const nextDemoStep = () => {
    if (demoStep < FINGER_ORDER_KEYS.length - 1) {
      setDemoStep(prev => prev + 1);
    } else {
      startChallenge();
    }
  };

  // Lógica ao tocar no dedo no modo Desafio
  const handleFingerPress = (finger: FingerKey, value: string) => {
    if (gameMode === 'demo') {
      if (selectedCategoryIndex === 0) {
        playOfflineVoice(`vogal_${value.toLowerCase()}`, value);
      } else {
        playSyllables(value.toLowerCase(), [value]);
      }
      return;
    }

    // Modo Desafio
    if (finger === currentTargetFinger) {
      if (challengeStep < FINGER_ORDER_KEYS.length - 1) {
        // Ainda faltam dedos: este acerto ganha o elogio
        playRandomElogio();
        setFeedbackMsg(`Muito bem! Este é o "${value}"!`);

        setTimeout(() => {
          const nextIndex = challengeStep + 1;
          setChallengeStep(nextIndex);
          const nextTargetFinger = FINGER_ORDER_KEYS[nextIndex];
          const nextTargetVal = currentSublevel.vowelsMap[nextTargetFinger];
          setFeedbackMsg(`Muito bem! Agora toque no dedinho do "${nextTargetVal}"!`);
          
          if (selectedCategoryIndex === 0) {
            playOfflineVoice(`vogal_${nextTargetVal.toLowerCase()}`, nextTargetVal);
          } else {
            playSyllables(nextTargetVal.toLowerCase(), [nextTargetVal]);
          }
        }, 1200);
      } else {
        // Completou todos os 5 dedos do nível! O último dedo não ganha o elogio do acerto:
        // só o incentivo de nível concluído (fogos, mensagem e voz).
        setShowCelebration(true);
        setFeedbackMsg(`🌟 VIVA! VOCÊ COMPLETOU O NÍVEL (${currentSublevel.name})! 🌟`);
        playOfflineVoice('maos_venceu', 'Viva! Você aprendeu os dedinhos!');

        setTimeout(() => {
          completeCurrentActivity();
          router.back();
        }, 3500);
      }
    } else {
      setFeedbackMsg(`Ops! Procure pelo dedinho do "${currentTargetValue}"!`);
      playOfflineVoice('tente_novamente', 'Tente novamente! Procure o dedinho certo!');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <CelebrationParticles active={showCelebration} />
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Top Header & Navigation */}
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>← Voltar</Text>
          </TouchableOpacity>
          <Text style={styles.titleText}>✋ Jogo das Mãos</Text>
        </View>

        {/* Botão Seletor de Nível Fonoaudiológico */}
        <TouchableOpacity style={styles.levelSelectorButton} onPress={() => setShowLevelModal(true)}>
          <Text style={styles.levelSelectorCategory}>
            {HAND_GAME_PROGRESSION[selectedCategoryIndex].icon} {HAND_GAME_PROGRESSION[selectedCategoryIndex].title}
          </Text>
          <Text style={styles.levelSelectorSub}>{currentSublevel.name} ▾ (Trocar)</Text>
        </TouchableOpacity>

        <ProgressBar current={gameMode === 'demo' ? demoStep + 1 : challengeStep + 1} total={5} />

        {/* Banner de Instrução */}
        <View style={styles.instructionBanner}>
          <Text style={styles.instructionText}>{feedbackMsg}</Text>
        </View>

        {/* Renderização da Mãozinha Interativa */}
        <View style={styles.handWrapper}>
          <HandGameSvg
            size={330}
            activeFingers={gameMode === 'demo' ? activeFingersDemo : activeFingersChallenge}
            vowelsMap={gameMode === 'demo' ? vowelsMapDemo : vowelsMapChallenge}
            highlightFinger={gameMode === 'challenge' ? currentTargetFinger : FINGER_ORDER_KEYS[demoStep]}
            onFingerPress={handleFingerPress}
          />
        </View>

        {/* Botão de Controle no Modo Demonstração */}
        {gameMode === 'demo' && (
          <TouchableOpacity style={styles.actionButton} onPress={nextDemoStep}>
            <Text style={styles.actionButtonText}>
              {demoStep < FINGER_ORDER_KEYS.length - 1 ? 'Próximo Dedo ➔' : 'Começar o Desafio! 🚀'}
            </Text>
          </TouchableOpacity>
        )}

      </ScrollView>

      {/* Modal de Seleção da Ordem Fonoaudiológica */}
      <Modal visible={showLevelModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>📚 Escolha o Nível Fonoaudiológico</Text>
            <ScrollView style={styles.modalScroll}>
              {HAND_GAME_PROGRESSION.map((category, catIdx) => (
                <View key={category.id} style={styles.categoryBlock}>
                  <Text style={styles.categoryHeader}>
                    {category.icon} {category.title}
                  </Text>
                  <Text style={styles.categoryDesc}>{category.description}</Text>
                  <View style={styles.sublevelsRow}>
                    {category.sublevels.map((sublevel, subIdx) => {
                      const isSelected = selectedCategoryIndex === catIdx && selectedSublevelIndex === subIdx;
                      return (
                        <TouchableOpacity
                          key={sublevel.id}
                          style={[styles.sublevelChip, isSelected && styles.sublevelChipSelected]}
                          onPress={() => selectSublevel(catIdx, subIdx)}
                        >
                          <Text style={[styles.sublevelChipText, isSelected && styles.sublevelChipTextSelected]}>
                            {sublevel.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))}
            </ScrollView>

            <TouchableOpacity style={styles.modalCloseButton} onPress={() => setShowLevelModal(false)}>
              <Text style={styles.modalCloseText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F0F4F8',
  },
  scrollContent: {
    padding: 16,
    alignItems: 'center',
  },
  headerRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  backButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },
  backButtonText: {
    fontWeight: '700',
    color: '#334155',
  },
  titleText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
  },
  levelSelectorButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
    width: '100%',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#EC4899',
    shadowColor: '#EC4899',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  levelSelectorCategory: {
    fontSize: 14,
    fontWeight: '800',
    color: '#BE185D',
  },
  levelSelectorSub: {
    fontSize: 16,
    fontWeight: '900',
    color: '#9D174D',
    marginTop: 2,
  },
  instructionBanner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    width: '100%',
    alignItems: 'center',
    marginVertical: 10,
    borderLeftWidth: 6,
    borderLeftColor: '#3B82F6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  instructionText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E293B',
    textAlign: 'center',
  },
  handWrapper: {
    marginVertical: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 14,
    width: '100%',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  actionButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 25,
    marginTop: 8,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    width: '100%',
    maxHeight: '85%',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 16,
    textAlign: 'center',
  },
  modalScroll: {
    width: '100%',
  },
  categoryBlock: {
    marginBottom: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  categoryHeader: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1E293B',
  },
  categoryDesc: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 10,
  },
  sublevelsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sublevelChip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },
  sublevelChipSelected: {
    backgroundColor: '#EC4899',
    borderColor: '#BE185D',
  },
  sublevelChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  sublevelChipTextSelected: {
    color: '#FFFFFF',
  },
  modalCloseButton: {
    marginTop: 16,
    backgroundColor: '#64748B',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 20,
  },
  modalCloseText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
