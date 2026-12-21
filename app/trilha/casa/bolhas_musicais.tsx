import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions, Easing, Platform, StatusBar, useWindowDimensions } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import * as expoAudio from 'expo-audio';
import { CameraView, useCameraPermissions } from 'expo-camera';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, RADIUS, SHADOWS } from '../../../theme/theme';
import ProgressBar from '../../../components/ProgressBar';
import { useProgression } from '../../../components/ProgressionManager';
import { isLastChallengeOfPhase } from '../../../components/phaseIncentives';

const SCALE = [
  { note: 'Dó', symbol: '♩', pitch: 0.6 },
  { note: 'Ré', symbol: '♪', pitch: 0.75 },
  { note: 'Mi', symbol: '♫', pitch: 0.9 },
  { note: 'Fá', symbol: '♬', pitch: 1.05 },
  { note: 'Sol', symbol: '♭', pitch: 1.25 },
  { note: 'Lá', symbol: '♮', pitch: 1.5 },
  { note: 'Si', symbol: '♯', pitch: 1.75 },
  { note: 'Dó\u200B', symbol: '𝄞', pitch: 2.0 },
];

const SOUNDS: Record<string, any> = {
  'Dó': require('../../../assets/sounds/do.wav'),
  'Ré': require('../../../assets/sounds/re.wav'),
  'Mi': require('../../../assets/sounds/mi.wav'),
  'Fá': require('../../../assets/sounds/fa.wav'),
  'Sol': require('../../../assets/sounds/sol.wav'),
  'Lá': require('../../../assets/sounds/la.wav'),
  'Si': require('../../../assets/sounds/si.wav'),
  'Dó\u200B': require('../../../assets/sounds/do2.wav'),
};

interface MusicalBubbleData {
  id: string;
  noteIndex: number;
  note: string;
  symbol: string;
  pitch: number;
  startX: string;
  speed: number;
  size: number;
  level: number;
}

export default function BolhasMusicaisScreen() {
  const router = useRouter();
  const { level, routine } = useLocalSearchParams();
  const isRoutine = routine === '1';
  const { completeCurrentActivity } = useProgression();

  const { width, height } = useWindowDimensions();
  const [permission, requestPermission] = useCameraPermissions();

  const [currentLevel, setCurrentLevel] = useState(level ? parseInt(level as string, 10) : 1);
  const [sessionProgress, setSessionProgress] = useState(0); 

  const [bubbles, setBubbles] = useState<MusicalBubbleData[]>([]);
  // Rastreador de qual nota o usuario precisa estourar agora (para niveis 3+)
  const [expectedNoteIndex, setExpectedNoteIndex] = useState(0);

  const [feedbackText, setFeedbackText] = useState('Estoure as bolhas!');
  const [showFinished, setShowFinished] = useState(false);

  const getLevelTarget = (lvl: number) => {
    if (lvl === 1) return 1;
    if (lvl === 2) return 2;
    if (lvl === 3) return 2;
    if (lvl === 4) return 2;
    return 1; // max level
  };

  useEffect(() => {
    if (!permission?.granted && permission?.canAskAgain) {
       requestPermission();
    }
  }, [permission]);

  useEffect(() => {
    const targetProgress = getLevelTarget(currentLevel);
    
    if (sessionProgress < targetProgress && sessionProgress >= 0) {
      initRound();
    } else if (sessionProgress === targetProgress) {
      if (currentLevel < 5 && !isRoutine) {
         setFeedbackText(`Nível ${currentLevel} Concluído!`);
         Speech.stop();
         Speech.speak(`Nível ${currentLevel} concluído!`, { language: 'pt-BR', rate: 0.82 });
         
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
    let numBubbles = 3; // L1
    if (currentLevel === 2) numBubbles = 5;
    else if (currentLevel === 3) numBubbles = 3; // Ordem (Dó re mi)
    else if (currentLevel === 4) numBubbles = 5; // Ordem (Dó a sol)
    else if (currentLevel === 5) numBubbles = 8; // Ordem (Escala C completa)

    const newBubbles: MusicalBubbleData[] = [];
    
    const segmentWidth = 80 / numBubbles;
    
    for (let i = 0; i < numBubbles; i++) {
       const baseSegment = 10 + (segmentWidth * i);
       // Gera posicao aleatoria dentro do proprio segmento pra nunca encavalar
       const startX = `${baseSegment + Math.random() * (segmentWidth * 0.7)}%`;
       
       newBubbles.push({
          id: `bubble_${i}_${Date.now()}`,
          noteIndex: i, // index on the scale
          note: SCALE[i].note,
          symbol: SCALE[i].symbol,
          pitch: SCALE[i].pitch,
          startX,
          speed: 16000 + Math.random() * 8000 - (currentLevel * 1000),
          size: currentLevel === 5 ? 65 : (currentLevel === 1 ? 110 : 80),
          level: currentLevel,
       });
    }

    setBubbles(newBubbles);
    setExpectedNoteIndex(0); // sempre comeca esperando Dó
    
    if (currentLevel <= 2) {
       setFeedbackText('Escute as notas!');
       setTimeout(() => {
          Speech.stop();
          Speech.speak('Estoure as bolhas musicais!', { language: 'pt-BR' });
       }, 500);
    } else {
       setFeedbackText(`Estoure o ${SCALE[0].note}`);
       setTimeout(() => {
          Speech.stop();
          Speech.speak('Toque nas notas na ordem certa. Comece pelo Dó!', { language: 'pt-BR' });
       }, 500);
    }
  };

  const playXylophone = (note: string) => {
    try {
       const player = expoAudio.createAudioPlayer(SOUNDS[note]);
       player.play();
       // Cleanup nativo super rápido após 1 seg
       setTimeout(() => player.remove(), 1000);
    } catch(e) { }
  };

  const handlePop = (bubble: MusicalBubbleData) => {
    const isSequentialMode = currentLevel >= 3;

    if (isSequentialMode) {
      if (bubble.noteIndex !== expectedNoteIndex) {
        setFeedbackText(`Primeiro é o ${SCALE[expectedNoteIndex].note}!`);
        Speech.stop();
        Speech.speak(SCALE[expectedNoteIndex].note, { language: 'pt-BR', rate: 0.85, pitch: SCALE[expectedNoteIndex].pitch });
        return; // não estoura
      }
      
      // Acertou a ordem
      Speech.stop();
      playXylophone(bubble.note);
      
      setExpectedNoteIndex(bubble.noteIndex + 1);
      if (bubbles.length > 1) {
         // Ainda restam bolhas nesta rodada. (Antes o teste comparava a posição da nota com
         // quantas bolhas restavam, e o "escala completa" aparecia antes da hora.)
         setFeedbackText(`Muito bem! Agora o ${SCALE[bubble.noteIndex + 1].note}`);
      } else if (isLastChallengeOfPhase(sessionProgress, getLevelTarget(currentLevel))) {
         // Última bolha da última rodada: sem o incentivo do acerto, vem o de nível concluído
         setFeedbackText(`Estourou o ${bubble.note}!`);
      } else {
         setFeedbackText(`Incrível! Escala completa!`);
      }
    } else {
      // Modo Livre
      Speech.stop();
      playXylophone(bubble.note);
    }

    setBubbles(prev => prev.filter(b => b.id !== bubble.id));

    if (bubbles.length === 1) { // Ultima bolha
       if (isSequentialMode) {
          // Recompensa com uma fala bacana
       }
       setTimeout(() => {
          setSessionProgress(prev => prev + 1);
       }, 2500);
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

  const tcLight = COLORS.banheiroLight;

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
             <ProgressBar current={sessionProgress} total={getLevelTarget(currentLevel)} />
             
             <View style={styles.instructionBanner}>
               <Text style={styles.instructionText}>{feedbackText}</Text>
             </View>
          </View>

          {/* Área Principal de Jogo */}
          <View style={styles.playArea}>
             <BathroomBackground hasCamera={!!permission?.granted} />
             {bubbles.map(b => (
                <Bubble
                   key={b.id}
                   data={b}
                   onPop={() => handlePop(b)}
                   onEscape={() => {
                       setBubbles(prev => {
                           const idx = prev.findIndex(x => x.id === b.id);
                           if (idx === -1) return prev;
                           const updated = [...prev];
                           const minX = 25;
                           const maxX = 75;
                           updated[idx] = { ...b, id: `${b.id}_retry`, startX: `${minX + Math.random() * (maxX - minX)}%` };
                           return updated;
                       });
                   }}
                />
             ))}
          </View>
        </View>
      ) : (
        <View style={styles.finishedContainer}>
          <Text style={styles.finishedTitle}>🏆 Muito Bem! 🏆</Text>
          <Text style={styles.finishedSub}>Você completou o nível musical!</Text>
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

// Subcomponente animado da Bolha
const Bubble = ({ data, onPop, onEscape }: { data: MusicalBubbleData, onPop: () => void, onEscape: () => void }) => {
  const { height } = useWindowDimensions();
  const animY = useRef(new Animated.Value(height - 100)).current;
  const wiggleX = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    const flyAnim = Animated.loop(
       Animated.sequence([
          Animated.timing(animY, {
             toValue: 20, 
             duration: data.speed,
             easing: Easing.inOut(Easing.sin),
             useNativeDriver: false 
          }),
          Animated.timing(animY, {
             toValue: height - 150, 
             duration: data.speed,
             easing: Easing.inOut(Easing.sin),
             useNativeDriver: false
          })
       ])
    );
    flyAnim.start();

    const swingAnim = Animated.loop(
       Animated.sequence([
          Animated.timing(wiggleX, { toValue: 15, duration: 2500, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
          Animated.timing(wiggleX, { toValue: -15, duration: 2500, easing: Easing.inOut(Easing.sin), useNativeDriver: false })
       ])
    );
    swingAnim.start();

    return () => {
       flyAnim.stop();
       swingAnim.stop();
    };
  }, [animY, wiggleX, data.speed, data.level]);

  return (
      <Animated.View 
         style={[
            styles.bubbleContainer, 
            { 
               left: data.startX as any, 
               width: data.size, 
               height: data.size, 
               borderRadius: data.size / 2,
               transform: [
                  { translateY: animY },
                  { translateX: wiggleX }
               ]
            }
         ]}
      >
         <TouchableOpacity 
            style={styles.bubbleHitbox} 
            activeOpacity={0.5} 
            onPress={onPop}
         >
            <View style={styles.bubbleGloss} />
            <Text style={[styles.bubbleNumber, { fontSize: data.size * 0.45 }]}>{data.symbol}</Text>
         </TouchableOpacity>
      </Animated.View>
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
  instructionText: {
    fontFamily: 'Baloo2-Bold',
    fontSize: 18,
    color: COLORS.ink,
    textAlign: 'center',
  },
  playArea: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  bubbleContainer: {
    position: 'absolute',
    backgroundColor: 'rgba(235, 200, 255, 0.55)', // tom levemente roxo/rosa musical
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.phone, 
  },
  bubbleGloss: {
    position: 'absolute',
    top: '15%',
    left: '20%',
    width: '30%',
    height: '25%',
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 50,
    transform: [{ rotate: '-45deg' }]
  },
  bubbleHitbox: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bubbleNumber: {
    fontFamily: 'Baloo2-Bold',
    color: 'rgba(50, 20, 80, 0.75)',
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
