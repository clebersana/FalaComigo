import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing } from 'react-native';
import { RoutinePhase } from '../data/routineConfig';
import { SHADOWS, RADIUS, COLORS } from '../theme/theme';
import Svg, { Circle, Path, Rect, G } from 'react-native-svg';

interface Props {
  phase: RoutinePhase;
  onStart: () => void;
  offsetX?: number;
  offsetY?: number;
}

export default function PhaseIllustration({ phase, onStart, offsetX = 80, offsetY = -60 }: Props) {
  // Animação mestre, vai de 0 a 1
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Loop de animação dependendo da fase
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration: 3000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    // Sem isto, cada vez que a trilha é aberta de novo a animação da anterior continuaria rodando para sempre
    return () => loop.stop();
  }, [anim]);

  // Cores interpoladas baseadas no período
  let bgColor = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#A0D8F1', '#FFE082'] // Default (Dia lindo)
  });

  if (phase?.name === 'Manhã') {
    bgColor = anim.interpolate({
      inputRange: [0, 1],
      outputRange: ['#2C3E50', '#F39C12'] // Escuro para nascer do sol
    });
  } else if (phase?.name === 'Noite') {
    bgColor = anim.interpolate({
      inputRange: [0, 1],
      outputRange: ['#7BA4B8', '#1A252C'] // Tarde para Noite
    });
  }

  // Animação de Posição do Sol/Lua
  const astroY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [70, 20]
  });

  return (
    <View style={[styles.container, { left: offsetX, top: offsetY }]}>
      <TouchableOpacity activeOpacity={0.9} onPress={onStart} style={styles.clearBubble}>
        {/* Astro Flutuante (Sol ou Lua iluminando por trás) */}
        <Animated.View style={[
          styles.glow, 
          { 
             backgroundColor: phase?.name === 'Noite' ? '#F4F1C9' : '#FFF59D',
             opacity: anim.interpolate({ inputRange:[0, 1], outputRange:[0, 0.8] }),
             transform: [
               { translateY: astroY },
               { scale: anim.interpolate({ inputRange:[0,1], outputRange:[0.5, 1.5] }) }
             ], 
          }
        ]} />
          
        {/* O Ratinho reagindo Solto! */}
        <View style={styles.avatarContainer}>
          {phase?.name === 'Manhã' && (
            <Animated.Text style={[styles.avatar, { opacity: anim, transform: [{ scale: anim.interpolate({ inputRange:[0,1], outputRange:[0.8, 1.2]}) }]}]}>🐭</Animated.Text>
          )}
          {phase?.name === 'Noite' && (
            <Animated.Text style={[styles.avatar, { opacity: anim }]}>😴</Animated.Text>
          )}
          {phase?.name !== 'Manhã' && phase?.name !== 'Noite' && (
            <Text style={styles.avatar}>🐭</Text>
          )}
        </View>
      </TouchableOpacity>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 999,
  },
  clearBubble: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    width: 80,
    height: 80,
    borderRadius: 40,
    position: 'absolute',
    shadowColor: '#FFF59D',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 10,
  },
  avatarContainer: {
    width: '100%',
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  avatar: {
    fontSize: 50,
  }
});
