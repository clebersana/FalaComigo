import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing, Dimensions, ImageBackground } from 'react-native';
import { useRouter } from 'expo-router';
import { renderItemSvg } from '../../../components/svgs';
import { pools, positiveOpeners } from '../../../data/pools';
import * as Speech from 'expo-speech';

// O clima possui 5 estágios conforme combinado no roadmap de regressão:
// Nível 1: Causa e Efeito (Clique solitário no Sol)
// Nível 2: Pareamento Dia/Noite
// Nível 3: Discriminação Chuva/Sol (Janela apresenta Chuva, toca na Nuvem-Chuva)
// Nível 4: Associação Uso Primária (Sol -> Oculos de Sol vs Pijama)
// Nível 5: Associação Uso Secundária (Chuva -> Guarda-chuva vs Oculos)

const { width, height } = Dimensions.get('window');

// Janela SVG de Background (O Clima acontece aqui atrás)
const WindowEnvironment = ({ weather }: { weather: 'sol' | 'lua' | 'chuva' | 'neutro' }) => {
  return (
    <View style={styles.windowFrame}>
      {/* Background do Céu */}
      <View style={[styles.sky, weather === 'lua' ? styles.skyNight : weather === 'chuva' ? styles.skyRain : weather === 'sol' ? styles.skyDay : styles.skyNeutral]}>
        {weather === 'sol' && (
          <View style={{ position: 'absolute', top: '10%', right: '15%' }}>
            {renderItemSvg('sol', 180)}
          </View>
        )}
        {weather === 'lua' && (
          <View style={{ position: 'absolute', top: '10%', right: '20%' }}>
            {renderItemSvg('lua', 140, { fill: '#FFF1A8' })}
          </View>
        )}
        {weather === 'chuva' && (
          <View style={{ position: 'absolute', top: '-10%', left: '5%' }}>
            {/* Várias nuvens de chuva para compor */}
            <View style={{ flexDirection: 'row' }}>
               {renderItemSvg('nuvem-chuva', 150)}
               <View style={{ marginLeft: -40, marginTop: 30 }}>{renderItemSvg('nuvem-chuva', 120)}</View>
               <View style={{ marginLeft: -40 }}>{renderItemSvg('nuvem-chuva', 160)}</View>
            </View>
          </View>
        )}
      </View>
      {/* Grade da Janela (Corta a visão do céu em 4 vidraças) */}
      <View style={styles.windowMullionVertical} />
      <View style={styles.windowMullionHorizontal} />
    </View>
  );
};

export default function SalaDeEstarScreen() {
  const router = useRouter();
  
  const [level, setLevel] = useState<number>(1);
  const [windowWeather, setWindowWeather] = useState<'sol'|'lua'|'chuva'|'neutro'>('neutro');
  
  // Opções interativas que habitam o ActionBoard no rodapé
  const [options, setOptions] = useState<string[]>([]);
  // Usado no drag & drop se formos usar ou no clique visual
  const [correctAnswer, setCorrectAnswer] = useState<string>('');
  
  const [instruction, setInstruction] = useState('');
  const [isLocked, setIsLocked] = useState(false);

  const initLevel = (lvl: number) => {
    setIsLocked(false);
    switch (lvl) {
      case 1:
        setWindowWeather('neutro');
        setOptions(['sol']);
        setCorrectAnswer('sol');
        setInstruction('Vamos acender o Dia!');
        speakInstruction('Vamos fazer o dia! Toque no relógio do Sol.');
        break;
      case 2:
        setWindowWeather('lua');
        setOptions(['sol', 'lua']);
        setCorrectAnswer('lua');
        setInstruction('Lá fora é Noite. Toque na Noite!');
        speakInstruction('Lá fora é Noite. Toque na Noite para combinar.');
        break;
      case 3:
        setWindowWeather('chuva');
        setOptions(['sol', 'nuvem-chuva']);
        setCorrectAnswer('nuvem-chuva');
        setInstruction('Está chovendo. Onde está a chuva?');
        speakInstruction('Está chovendo. Onde está a chuva?');
        break;
      case 4:
        setWindowWeather('sol');
        setOptions(['pijama', 'oculos']);
        setCorrectAnswer('oculos');
        setInstruction('Está sol! O que nós vamos usar?');
        speakInstruction('Está sol lá fora! O que nós vamos usar no calor?');
        break;
      case 5:
        setWindowWeather('chuva');
        setOptions(['oculos', 'guarda-chuva']);
        setCorrectAnswer('guarda-chuva');
        setInstruction('Muita chuva! O que vai proteger a gente?');
        speakInstruction('Muita chuva! O que vamos usar para nos proteger?');
        break;
      default:
         // Fim
         speakInstruction("Parabéns! Você entende muito de natureza!");
         break;
    }
  };

  useEffect(() => {
    initLevel(level);
  }, [level]);

  const speakInstruction = (text: string) => {
    Speech.stop();
    Speech.speak(text, { language: 'pt-BR', rate: 0.9, pitch: 1.1 });
  };

  const handleOptionPress = (item: string) => {
    if (isLocked) return;
    if (item === correctAnswer) {
      setIsLocked(true);
      
      const opener = positiveOpeners[Math.floor(Math.random() * positiveOpeners.length)];
      Speech.speak(opener, { language: 'pt-BR', rate: 1.0 });

      // Efeitos Visuais extras caso Level 1
      if (level === 1 && item === 'sol') {
         setWindowWeather('sol');
      }

      // Reforço Fonético: Soletrando a resposta correta
      const syllables = pools.clima.items[item]?.nameSyllables || [];
      if (syllables.length > 0) {
        let delay = 1000;
        syllables.forEach((s) => {
          setTimeout(() => {
            Speech.speak(s, { language: 'pt-BR', rate: 0.6, pitch: 1.2 });
          }, delay);
          delay += 800; // time between syllables
        });

        // Próximo level só depois de terminar de falar
        setTimeout(() => {
          if (level < 5) {
            setLevel(l => l + 1);
          } else {
            router.push('/trilha'); // Fim do Jogo
          }
        }, delay + 500);
      } else {
        setTimeout(() => {
          if (level < 5) setLevel(l => l + 1);
          else router.push('/trilha');
        }, 2000);
      }
    } else {
      Speech.stop();
      Speech.speak('Tente de novo.', { language: 'pt-BR', rate: 1.0 });
    }
  };

  return (
    <View style={styles.container}>
      {/* Botão de Voltar */}
      <TouchableOpacity 
        style={styles.backButton} 
        onPress={() => { Speech.stop(); router.push('/trilha/casa'); }}
      >
        <Text style={styles.backText}>←</Text>
      </TouchableOpacity>

      <Text style={styles.instructionText}>{instruction}</Text>

      {/* PAREDE DA SALA */}
      <View style={styles.roomWall}>
         <WindowEnvironment weather={windowWeather} />
      </View>

      {/* ACTION BOARD ROLETAS */}
      <View style={styles.actionBoard}>
        {options.map((opt, index) => (
          <TouchableOpacity 
             key={index} 
             style={styles.card}
             activeOpacity={0.7}
             onPress={() => handleOptionPress(opt)}
             disabled={isLocked}
          >
             {renderItemSvg(opt, 100)}
          </TouchableOpacity>
        ))}
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EBE1D5', // Cor interna de uma Sala
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  backText: {
    fontSize: 22,
    fontFamily: 'Baloo2-Bold',
    color: '#FFF',
    marginTop: -2,
  },
  instructionText: {
    position: 'absolute',
    top: 30,
    width: '100%',
    textAlign: 'center',
    fontFamily: 'Nunito_700Bold',
    fontSize: 32,
    color: '#4A3D36',
    zIndex: 50,
    textShadowColor: 'rgba(255,255,255,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  roomWall: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 200, // Dá espaço para o ActionBoard
  },
  // Window Styles
  windowFrame: {
    width: width * 0.7,
    height: height * 0.45,
    backgroundColor: '#87CEEB',
    borderWidth: 16,
    borderColor: '#F8F4F0', // Moldura Branca de Janela
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  windowMullionVertical: {
    position: 'absolute',
    left: '50%',
    top: 0,
    bottom: 0,
    width: 12,
    backgroundColor: '#F8F4F0',
    transform: [{ translateX: -6 }],
  },
  windowMullionHorizontal: {
    position: 'absolute',
    top: '50%',
    left: 0,
    right: 0,
    height: 12,
    backgroundColor: '#F8F4F0',
    transform: [{ translateY: -6 }],
  },
  sky: {
    flex: 1,
  },
  skyDay: {
    backgroundColor: '#6FC6F9',
  },
  skyNight: {
    backgroundColor: '#0F1A2C',
  },
  skyRain: {
    backgroundColor: '#6C7E8A',
  },
  skyNeutral: {
    backgroundColor: '#E6E6E6', // Fechada ou Desligada
  },
  
  // Dashboard inferior
  actionBoard: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    height: 180,
    backgroundColor: '#FFF',
    borderRadius: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 10,
    gap: 40, // Space between cards
  },
  card: {
    width: 140,
    height: 140,
    backgroundColor: '#F7F6F2',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 4,
  }
});
