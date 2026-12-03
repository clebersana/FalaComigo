import React, { useEffect, useRef } from 'react';
import { StyleSheet, Animated, Easing } from 'react-native';

interface CelebrationParticlesProps {
  active: boolean;      // Gatilho para tocar a animação
  type?: 'fireworks' | 'bubbles' | 'leaves'; // Para o futuro
}

const numParticles = 12;

export default function CelebrationParticles({ active, type = 'fireworks' }: CelebrationParticlesProps) {
  const particles = useRef(
    Array.from({ length: numParticles }).map(() => ({
      x: new Animated.Value(0),
      y: new Animated.Value(0),
      scale: new Animated.Value(0),
      opacity: new Animated.Value(0),
    }))
  ).current;

  useEffect(() => {
    if (active) {
      animateParticles();
    } else {
      // Reseta
      particles.forEach((p) => {
        p.x.setValue(0);
        p.y.setValue(0);
        p.scale.setValue(0);
        p.opacity.setValue(0);
      });
    }
  }, [active]);

  const animateParticles = () => {
    const animations = particles.map((p, index) => {
      // Distribui as partículas em círculo
      const angle = (index * (360 / numParticles)) * (Math.PI / 180);
      // Força de disparo variada para dar profundidade
      const force = 60 + Math.random() * 80;

      const destX = Math.cos(angle) * force;
      const destY = Math.sin(angle) * force;

      return Animated.parallel([
        Animated.timing(p.x, {
          toValue: destX,
          duration: 800,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(p.y, {
          toValue: destY + 30, // Gravação da gravidade suave puxando um pouco pra baixo
          duration: 800,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(p.scale, {
            toValue: 0.8 + Math.random() * 0.5,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(p.scale, {
            toValue: 0,
            duration: 600,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(p.opacity, {
            toValue: 0.6, // Opacidade reduzida para não causar sobrecarga sensorial (Low-arousal)
            duration: 100,
            useNativeDriver: true,
          }),
          Animated.timing(p.opacity, {
            toValue: 0,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
      ]);
    });

    Animated.parallel(animations).start();
  };

  // Cores calmas/pasteis para a mímica dos fogos sem exageros
  const colors = ['#F4B871', '#8B6BAF', '#C3DE9C', '#6FA968', '#E8756E'];

  return (
    <Animated.View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={styles.centerAnchor}>
        {particles.map((p, index) => {
          const color = colors[index % colors.length];

          return (
            <Animated.View
              key={index}
              style={[
                styles.particle,
                { backgroundColor: color },
                {
                  transform: [
                    { translateX: p.x },
                    { translateY: p.y },
                    { scale: p.scale },
                  ],
                  opacity: p.opacity,
                },
              ]}
            />
          );
        })}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  centerAnchor: {
    position: 'absolute',
    top: '30%',
    left: '50%',
    width: 0,
    height: 0,
  },
  particle: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: -7,
    marginLeft: -7,
  },
});
