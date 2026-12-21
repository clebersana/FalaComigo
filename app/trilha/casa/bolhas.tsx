import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions, Easing, Platform, StatusBar, useWindowDimensions } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { CameraView, useCameraPermissions } from 'expo-camera';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, RADIUS, SHADOWS } from '../../../theme/theme';
import ProgressBar from '../../../components/ProgressBar';
import { useProgression } from '../../../components/ProgressionManager';
import { isLastChallengeOfPhase } from '../../../components/phaseIncentives';

// Removido Dimensions estático do escopo global para garantir responsividade

// Definição da bolha
interface BubbleData {
  id: string;
  number: number;
  startX: string;
  speed: number;
  size: number;
  level: number;
}

export default function BolhasGameScreen() {
  const router = useRouter();
  const { level, routine } = useLocalSearchParams();
  const isRoutine = routine === '1';
  const { completeCurrentActivity } = useProgression();

  const { width, height } = useWindowDimensions();
  const [permission, requestPermission] = useCameraPermissions();

  const [currentLevel, setCurrentLevel] = useState(level ? parseInt(level as string, 10) : 1);
  const [sessionProgress, setSessionProgress] = useState(0); 

  const [bubbles, setBubbles] = useState<BubbleData[]>([]);
  // Rastreador de qual numero o usuario precisa estourar agora (para niveis 3+)
  const [expectedNumber, setExpectedNumber] = useState(1);

  const [feedbackText, setFeedbackText] = useState('Estoure as bolhas!');
  const [showFinished, setShowFinished] = useState(false);

  // Quantidade de rounds/boards por nível
  const getLevelTarget = (lvl: number) => {
    if (lvl === 1) return 1;
    if (lvl === 2) return 2;
    if (lvl === 3) return 3;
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
         Speech.speak(`Nível ${currentLevel} concluído! Vamos avançar!`, { language: 'pt-BR', rate: 0.82 });
         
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
    let numBubbles = 1;
    if (currentLevel === 2) numBubbles = 3;
    else if (currentLevel === 3) numBubbles = 3; // mas agora com ordem (1 a 3)
    else if (currentLevel === 4) numBubbles = 5; // (1 a 5) em ordem
    else if (currentLevel === 5) numBubbles = 9; // (1 a 9) em ordem

    const newBubbles: BubbleData[] = [];
    
    const segmentWidth = 80 / numBubbles;

    for (let i = 1; i <= numBubbles; i++) {
       const baseSegment = 10 + (segmentWidth * (i - 1));
       const startX = `${baseSegment + Math.random() * (segmentWidth * 0.7)}%`;
       
       newBubbles.push({
          id: `bubble_${i}_${Date.now()}`,
          number: i,
          startX,
          speed: 15000 + Math.random() * 8000 - (currentLevel * 1000), // ficam muito tranquilas e acalmam
          size: currentLevel === 5 ? 60 : (currentLevel === 1 ? 120 : 80),
          level: currentLevel,
       });
    }

    setBubbles(newBubbles);
    setExpectedNumber(1); // sempre comeca esperando a bolha 1
    
    if (currentLevel <= 2) {
       setFeedbackText('Estoure as bolhas!');
       setTimeout(() => {
          Speech.stop();
          Speech.speak('Estoure as bolhas!', { language: 'pt-BR' });
       }, 500);
    } else {
       setFeedbackText(`Estoure o número 1`);
       setTimeout(() => {
          Speech.stop();
          Speech.speak('Estoure os números na ordem certa. Comece pelo um!', { language: 'pt-BR' });
       }, 500);
    }
  };

  const handlePop = (bubble: BubbleData) => {
    const isSequentialMode = currentLevel >= 3;

    if (isSequentialMode) {
      if (bubble.number !== expectedNumber) {
        // Errou a ordem
        setFeedbackText(`Tente estourar o número ${expectedNumber} primeiro!`);
        Speech.stop();
        Speech.speak(`Toque no número ${expectedNumber}`, { language: 'pt-BR', rate: 0.85 });
        return; // não estoura
      }
      
      // Acertou a ordem
      Speech.stop();
      Speech.speak(`${bubble.number}`, { language: 'pt-BR', rate: 0.9 });
      
      setExpectedNumber(bubble.number + 1);
      if (bubbles.length > 1) {
         // Ainda restam bolhas nesta rodada. (Antes o teste comparava o número da bolha com
         // quantas restavam, e o "completou" aparecia antes da hora nos níveis 3 a 5.)
         setFeedbackText(`Muito bem! Agora o ${bubble.number + 1}`);
      } else if (isLastChallengeOfPhase(sessionProgress, getLevelTarget(currentLevel))) {
         // Última bolha da última rodada: sem o incentivo do acerto, vem o de nível concluído
         setFeedbackText(`Estourou o ${bubble.number}!`);
      } else {
         setFeedbackText(`Incrível! Você completou!`);
      }
    } else {
      // Modo Livre (Níveis 1 e 2)
      Speech.stop();
      Speech.speak(`${bubble.number}`, { language: 'pt-BR', rate: 0.9 });
    }

    // Remove a bolha (faz ela sumir do estado)
    setBubbles(prev => prev.filter(b => b.id !== bubble.id));

    // Verifica vitoria da rodada
    if (bubbles.length === 1) { // Essa era a ultima bolha
       // Rodada completa!
       
       if (isSequentialMode) {
          // Recompensa ditando a sequencia
          const maxNum = (currentLevel === 3) ? 3 : ((currentLevel === 4) ? 5 : 9);
          // let numbersStr = Array.from({length: maxNum}, (_, i) => i + 1).join(', ');
          // setTimeout(() => { Speech.speak(`Você contou até ${maxNum} parabéns!`, { language: 'pt-BR' }) }, 1500);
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
      Speech.speak("Viva! Você estourou todas as bolhas! Ganhou estrelas!", { language: 'pt-BR' });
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
        <Text style={styles.headerTitle}>Bolhas de Sabão</Text>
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
                   // pass callback if it goes off screen to respawn it so game doesnt softlock
                   onEscape={() => {
                       setBubbles(prev => {
                           const idx = prev.findIndex(x => x.id === b.id);
                           if (idx === -1) return prev;
                           const updated = [...prev];
                           const minX = 30;
                           const maxX = 70;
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
          <Text style={styles.finishedTitle}>🏆 Você Venceu! 🏆</Text>
          <Text style={styles.finishedSub}>Todas as bolhas estouraram!</Text>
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
const Bubble = ({ data, onPop, onEscape }: { data: BubbleData, onPop: () => void, onEscape: () => void }) => {
  const { height } = useWindowDimensions();
  // Começam na altura da borda inferior da tela
  const animY = useRef(new Animated.Value(height - 100)).current;
  const wiggleX = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    // Todos os níveis usam Modo Aquário (bolhas presas quicando)
    const flyAnim = Animated.loop(
       Animated.sequence([
          Animated.timing(animY, {
             toValue: 20, // margem superior 
             duration: data.speed,
             easing: Easing.inOut(Easing.sin),
             useNativeDriver: false // OBRIGATÓRIO SER FALSE PRA HITBOX DE TOQUE ACOMPANHAR A IMAGEM NO ANDROID
          }),
          Animated.timing(animY, {
             toValue: height - 150, // margem inferior
             duration: data.speed,
             easing: Easing.inOut(Easing.sin),
             useNativeDriver: false
          })
       ])
    );
    flyAnim.start();

    // Suinga na horizontal independentemente da altura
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
            <Text style={[styles.bubbleNumber, { fontSize: data.size * 0.45 }]}>{data.number}</Text>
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
    backgroundColor: 'rgba(200, 230, 255, 0.4)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.phone, // leve sombra pra dar volume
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
    color: 'rgba(25, 40, 80, 0.65)',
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

// Textura de Ladrilhos procedurais em CSS ultra leve (Grades Lineares para não crashar O RN)
const TileOverlay = () => {
    return (
       <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', opacity: 0.35 }]}>
          {Array.from({length: 25}).map((_, i) => (
              <View key={`h_${i}`} style={{ position: 'absolute', top: i * 40, width: '100%', height: 4, backgroundColor: '#FFF' }} />
          ))}
          {Array.from({length: 15}).map((_, i) => (
              <View key={`v_${i}`} style={{ position: 'absolute', left: i * 40, height: '100%', width: 4, backgroundColor: '#FFF' }} />
          ))}
       </View>
    )
}

// Cenário Vetorial Nativo (Responsivo, resolve o erro da IA gráfica)
const BathroomBackground = ({ hasCamera }: { hasCamera: boolean }) => (
  <View style={[StyleSheet.absoluteFill, { backgroundColor: '#EBF4F4' }]}>
     <TileOverlay />
     
     {/* Faixa inferior da parede */}
     <View style={{ position: 'absolute', top: '50%', width: '100%', height: '25%', backgroundColor: '#DDF0EB', opacity: 0.8 }} />
     
     {/* Chão do Banheiro */}
     <View style={{ 
         position: 'absolute', 
         top: '75%', 
         width: '100%', 
         height: '25%', 
         backgroundColor: '#EBEAE4',
         borderTopWidth: 6,
         borderColor: '#DCDACC'
     }} />

     {/* Pé da Pia (Fica por trás) */}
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

     {/* Espelho principal (Fica na parede) */}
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

     {/* Torneira Minimalista */}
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

     {/* Bancada da Pia (Fica por cima do pé e parede) */}
     <View style={{ 
         position: 'absolute', 
         top: '48%', 
         alignSelf: 'center', 
         width: 310, 
         height: 32, 
         backgroundColor: '#E3C196',
         borderRadius: 8
     }} />

     {/* Cuba / Pia Cerâmica (Frente total) */}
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
