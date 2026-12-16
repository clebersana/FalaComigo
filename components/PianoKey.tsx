import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { PianoKeyDef } from '../data/boquinhasProgression';
import { Boquinha } from './Boquinha';
import { MouthPose } from './mouthPoses';

/**
 * - hidden: a tecla ainda não "entrou" no piano (etapa 1: elas aparecem uma a uma)
 * - dimmed: está lá, mas a atenção é da tecla da vez
 * - normal: tecla comum
 * - target: a tecla da vez (pulsa devagar)
 */
export type KeyVisual = 'hidden' | 'dimmed' | 'normal' | 'target';

interface PianoKeyProps {
  def: PianoKeyDef;
  label: string;
  /** A boquinha da vogal desta tecla. */
  pose: MouthPose;
  width: number;
  height: number;
  visual: KeyVisual;
  /** Desenho da boquinha dentro da tecla (some na etapa 3). */
  showMouth: boolean;
  /** Aumenta a cada resposta da tecla, para o brilho disparar de novo. */
  flashCount: number;
  /** De 0 a 1: o quanto da voz dela está chegando agora. Só a tecla da vez usa. */
  voiceLevel?: Animated.Value;
  onPress: () => void;
}

// Teclas que ainda não entraram aparecem só como uma sombra bem leve: mostram onde o piano vai crescer.
const VISUAL_OPACITY: Record<KeyVisual, number> = { hidden: 0.1, dimmed: 0.5, normal: 1, target: 1 };

function labelFontSize(label: string): number {
  if (label.length <= 1) return 34;
  if (label.length === 2) return 30;
  return 24;
}

export default function PianoKey({ def, label, pose, width, height, visual, showMouth, flashCount, voiceLevel, onPress }: PianoKeyProps) {
  const opacity = useRef(new Animated.Value(VISUAL_OPACITY[visual])).current;
  const appear = useRef(new Animated.Value(visual === 'hidden' ? 0.8 : 1)).current;
  const press = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const previousVisual = useRef<KeyVisual>(visual);
  // Um único nó de animação para o tamanho (nascer × toque × pulso), criado uma vez só.
  const scale = useRef(Animated.multiply(Animated.multiply(appear, press), pulse)).current;

  // A tecla aparece com um leve "pop" e muda de brilho devagar.
  useEffect(() => {
    Animated.timing(opacity, { toValue: VISUAL_OPACITY[visual], duration: 350, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    if (previousVisual.current === 'hidden' && visual !== 'hidden') {
      appear.setValue(0.8);
      Animated.spring(appear, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }).start();
    }
    previousVisual.current = visual;
  }, [visual, opacity, appear]);

  // A tecla da vez respira (sem piscar): um pulso lento de 4%.
  useEffect(() => {
    if (visual !== 'target') {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.04, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [visual, pulse]);

  // Brilho suave quando a tecla responde (toque ou voz). Só quando a contagem aumenta: uma tecla
  // que acabou de aparecer não pode "piscar" por causa de uma resposta antiga.
  const lastFlash = useRef(flashCount);
  useEffect(() => {
    if (flashCount === lastFlash.current) return;
    lastFlash.current = flashCount;
    flash.setValue(0);
    Animated.sequence([
      Animated.timing(flash, { toValue: 0.55, duration: 160, useNativeDriver: true }),
      Animated.timing(flash, { toValue: 0, duration: 800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
  }, [flashCount, flash]);

  const pressTo = (value: number) => Animated.spring(press, { toValue: value, friction: 7, tension: 160, useNativeDriver: true }).start();

  const badge = Math.max(40, width - 14);
  const fillHeight = voiceLevel
    ? voiceLevel.interpolate({ inputRange: [0, 1], outputRange: [0, height], extrapolate: 'clamp' })
    : 0;

  return (
    <Animated.View
      style={{
        width,
        height,
        opacity,
        pointerEvents: visual === 'hidden' ? 'none' : 'auto',
        transform: [{ scale }],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Tecla ${label}`}
        onPress={onPress}
        onPressIn={() => pressTo(0.95)}
        onPressOut={() => pressTo(1)}
        style={[
          styles.key,
          { backgroundColor: def.color, borderBottomColor: def.colorDeep, borderColor: visual === 'target' ? '#FFFFFF' : def.colorDeep },
          visual === 'target' && styles.targetGlow,
        ]}
      >
        {/* A voz dela enche a tecla de luz enquanto ela fala */}
        {voiceLevel && visual === 'target' && (
          <Animated.View style={[styles.voiceFill, { height: fillHeight }]} />
        )}

        {showMouth ? (
          <View style={[styles.mouthBadge, { width: badge, height: badge, borderRadius: badge / 2 }]}>
            <Boquinha pose={pose} size={badge - 8} />
          </View>
        ) : (
          <View />
        )}

        <View style={[styles.labelBadge, { borderColor: def.colorDeep }]}>
          <Text style={[styles.labelText, { color: def.colorDeep, fontSize: labelFontSize(label) }]} numberOfLines={1}>
            {label}
          </Text>
        </View>

        <Animated.View style={[styles.flash, { opacity: flash }]} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  key: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 2,
    borderBottomWidth: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    overflow: 'hidden',
  },
  targetGlow: {
    shadowColor: '#FFFFFF',
    shadowOpacity: 0.9,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  voiceFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.38)',
    pointerEvents: 'none',
  },
  mouthBadge: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelBadge: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 44,
    alignItems: 'center',
  },
  labelText: {
    fontFamily: 'Baloo2-ExtraBold',
    textAlign: 'center',
    includeFontPadding: false,
  },
  flash: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    opacity: 0,
    pointerEvents: 'none',
  },
});
