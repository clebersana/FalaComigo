import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SHADOWS } from '../theme/theme';
import { NoteColor, NoteId } from '../data/bolhasMusicais';

/** Uma bolha do jogo Bolhas Musicais. */
export interface BolhaData {
  id: string;
  /** Posição na sequência da rodada (0 = a primeira a ser estourada). */
  index: number;
  /** A nota que a bolha toca (na música quem toca é a nota do passo, ver a tela). */
  note: NoteId;
  /** Identidade para conferir a ordem (ver bubbleKey em data/bolhasMusicais). */
  key: string;
  /** Nome da nota (escrito na bolha quando ela é colorida). */
  label: string;
  /** Desenho da bolha quando ela não é colorida. */
  symbol: string;
  size: number;
  /** Posição horizontal, em pixels (a bolha nasce enfileirada para a demonstração). */
  left: number;
  /** Altura inicial (topo da bolha) dentro da área de jogo. */
  y0: number;
  /** Quanto tempo leva uma subida ou descida inteira, em milissegundos. */
  speed: number;
  color?: NoteColor;
}

interface Props {
  data: BolhaData;
  /** 'demo': parada, só acende quando chega a vez dela. 'play': solta, boiando e pronta para estourar. */
  phase: 'demo' | 'play';
  /** É a vez dela na demonstração (acende e cresce um pouco). */
  lit: boolean;
  /** Dica: pulsa devagar para mostrar qual é a bolha que ela procura. */
  pulse: boolean;
  /** Altura da área de jogo, para a bolha saber até onde pode descer. */
  areaHeight: number;
  onPress: () => void;
}

const TOP_Y = 8;
const BOTTOM_GAP = 8;

export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export default function BolhaMusical({ data, phase, lit, pulse, areaHeight, onPress }: Props) {
  const animY = useRef(new Animated.Value(data.y0)).current;
  const wiggleX = useRef(new Animated.Value(0)).current;
  const litAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  // A área pode mudar de tamanho (girar a tela); a bolha em movimento não precisa recomeçar por isso
  const areaRef = useRef(areaHeight);
  areaRef.current = areaHeight;

  // Na demonstração a bolha fica parada; se a fila for reencaixada (a área mudou de tamanho), ela acompanha
  useEffect(() => {
    if (phase === 'demo') animY.setValue(data.y0);
  }, [phase, data.y0, animY]);

  // Solta a bolha: ela sobe de onde está e depois passa a boiar devagar entre o alto e o fundo da área
  useEffect(() => {
    if (phase !== 'play') return;
    const bottomY = Math.max(TOP_Y + 60, areaRef.current - data.size - BOTTOM_GAP);
    const leg = data.speed;
    const firstLeg = Math.max(900, leg * Math.min(1, Math.abs(data.y0 - TOP_Y) / Math.max(1, bottomY - TOP_Y)));
    const ease = Easing.inOut(Easing.sin);

    const fly = Animated.sequence([
      Animated.timing(animY, { toValue: TOP_Y, duration: firstLeg, easing: ease, useNativeDriver: false }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(animY, { toValue: bottomY, duration: leg, easing: ease, useNativeDriver: false }),
          Animated.timing(animY, { toValue: TOP_Y, duration: leg, easing: ease, useNativeDriver: false }),
        ]),
      ),
    ]);
    fly.start();

    const swing = Animated.loop(
      Animated.sequence([
        Animated.timing(wiggleX, { toValue: 15, duration: 2500, easing: ease, useNativeDriver: false }),
        Animated.timing(wiggleX, { toValue: -15, duration: 2500, easing: ease, useNativeDriver: false }),
      ]),
    );
    swing.start();

    return () => {
      fly.stop();
      swing.stop();
    };
  }, [phase, animY, wiggleX, data.size, data.speed, data.y0]);

  // Acende e cresce quando é a vez dela na demonstração
  useEffect(() => {
    const anim = Animated.timing(litAnim, {
      toValue: lit ? 1 : 0,
      duration: lit ? 140 : 280,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    });
    anim.start();
    return () => anim.stop();
  }, [lit, litAnim]);

  // Dica: pulsa devagar enquanto for a bolha procurada
  useEffect(() => {
    if (!pulse) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulseAnim.setValue(0);
    };
  }, [pulse, pulseAnim]);

  // Acesa: cresce 20%. Dica: pulsa até 12%. As duas coisas podem acontecer juntas.
  const scale = useMemo(
    () =>
      Animated.add(
        litAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.2] }),
        pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.12] }),
      ),
    [litAnim, pulseAnim],
  );
  const haloOpacity = useMemo(
    () =>
      Animated.add(
        litAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.9] }),
        pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.7] }),
      ).interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
    [litAnim, pulseAnim],
  );

  const { size, color } = data;
  const colored = !!color;
  const borderWidth = colored ? 3 : 2;
  const haloSize = size + 18;

  return (
    <Animated.View
      testID={`caixa-bolha-${data.index}`}
      style={[
        styles.container,
        {
          left: data.left,
          width: size,
          height: size,
          borderRadius: size / 2,
          zIndex: lit ? 5 : 1,
          backgroundColor: colored ? withAlpha(color!.fill, 0.85) : 'rgba(235, 200, 255, 0.55)',
          borderWidth,
          borderColor: colored ? color!.border : 'rgba(255,255,255,0.8)',
          transform: [{ translateY: animY }, { translateX: wiggleX }, { scale }],
        },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.halo,
          {
            width: haloSize,
            height: haloSize,
            borderRadius: haloSize / 2,
            // centrada na bolha (o filho absoluto começa por dentro da borda)
            top: -(9 + borderWidth),
            left: -(9 + borderWidth),
            opacity: haloOpacity,
          },
        ]}
      />
      <TouchableOpacity
        testID={`bolha-${data.index}`}
        style={styles.hitbox}
        activeOpacity={0.5}
        disabled={phase !== 'play'}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Bolha ${data.label}`}
        accessibilityHint={pulse ? 'É esta que estamos procurando' : undefined}
        accessibilityState={{ disabled: phase !== 'play', selected: lit }}
      >
        <View style={styles.gloss} />
        {colored ? (
          <Text style={[styles.label, { fontSize: Math.max(13, size * 0.3), color: color!.text }]}>{data.label}</Text>
        ) : (
          <Text style={[styles.symbol, { fontSize: size * 0.45 }]}>{data.symbol}</Text>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.phone,
  },
  halo: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.75)',
  },
  hitbox: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gloss: {
    position: 'absolute',
    top: '15%',
    left: '20%',
    width: '30%',
    height: '25%',
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 50,
    transform: [{ rotate: '-45deg' }],
  },
  symbol: {
    fontFamily: 'Baloo2-Bold',
    color: 'rgba(50, 20, 80, 0.75)',
  },
  label: {
    fontFamily: 'Baloo2-ExtraBold',
  },
});
