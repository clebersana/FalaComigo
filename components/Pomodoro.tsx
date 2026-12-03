import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, RADIUS, SHADOWS } from '../theme/theme';

const TIPS = [
  'Quer uma pausa? Que tal beber um pouco de água? 💧',
  'Você está indo muito bem! Que tal um abraço apertado? 🤗',
  'Hora de espreguiçar! Estica os braços bem alto! 🚀',
  'Excelente esforço! Vamos respirar fundo três vezes? 🌬️',
  'Que tal bater cinco palmas bem animadas? 👏',
  'Os seus sons estão ficando ótimos! Continue assim! 🌟',
];

export default function Pomodoro() {
  const [isOpen, setIsOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60); // 15 minutos
  const [currentTip, setCurrentTip] = useState(TIPS[0]);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [stars, setStars] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          return 15 * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Carrega e refresca as estrelas a cada vez que o componente fica visível
  useEffect(() => {
    const loadStars = async () => {
      try {
        const stored = await AsyncStorage.getItem('@fala_comigo_stars');
        setStars(stored ? parseInt(stored, 10) : 0);
      } catch (e) {}
    };

    loadStars();
    const starsInterval = setInterval(loadStars, 3000); // atualiza a cada 3s
    return () => clearInterval(starsInterval);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleTip = () => {
    if (!isOpen) {
      const randomIdx = Math.floor(Math.random() * TIPS.length);
      setCurrentTip(TIPS[randomIdx]);
      setIsOpen(true);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start(() => setIsOpen(false));
    }
  };

  return (
    <View style={styles.wrapper}>
      {/* Contador de estrelas à esquerda */}
      <View style={styles.starsChip}>
        <Text style={styles.starsText}>⭐ {stars}</Text>
      </View>

      {/* Botão do Pomodoro */}
      <View style={styles.container}>
        {isOpen && (
          <Animated.View style={[styles.bubbleTip, { opacity: fadeAnim }]}>
            <Text style={styles.tipTitle}>Mascote Pomodoro 🍅</Text>
            <Text style={styles.tipText}>{currentTip}</Text>
            <Text style={styles.timerText}>Sessão: {formatTime(secondsLeft)}</Text>
          </Animated.View>
        )}
        <TouchableOpacity
          style={styles.floatingButton}
          activeOpacity={0.8}
          onPress={toggleTip}
        >
          <Text style={styles.emoji}>🍅</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 50,
    right: 16,
    zIndex: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  starsChip: {
    height: 46,
    paddingHorizontal: 12,
    borderRadius: 23,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.line,
    ...SHADOWS.card,
  },
  starsText: {
    fontSize: 15,
    fontFamily: 'Baloo2-Bold',
    color: '#B37A10',
  },
  container: {
    alignItems: 'flex-end',
  },
  floatingButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.line,
    ...SHADOWS.card,
  },
  emoji: {
    fontSize: 24,
  },
  bubbleTip: {
    backgroundColor: '#FFF',
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.line,
    padding: 12,
    marginRight: 8,
    marginBottom: 8,
    width: 220,
    ...SHADOWS.phone,
  },
  tipTitle: {
    fontSize: 14,
    fontFamily: 'Baloo2-Bold',
    color: COLORS.ink,
    marginBottom: 4,
  },
  tipText: {
    fontSize: 13,
    fontFamily: 'Nunito-SemiBold',
    color: COLORS.inkSoft,
    lineHeight: 18,
    marginBottom: 6,
  },
  timerText: {
    fontSize: 11,
    fontFamily: 'Nunito-Bold',
    color: COLORS.inkFaint,
  },
});
