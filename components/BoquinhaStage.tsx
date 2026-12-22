import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Boquinha } from './Boquinha';
import { MouthPose } from './mouthPoses';

interface BoquinhaStageProps {
  /** Poses em sequência: [consoante, vogal] ou só [vogal]. */
  poses: MouthPose[];
  /** Falso na etapa 3: sem a boquinha como dica, só a letra e a cor. */
  showMouth: boolean;
  label: string;
  color: string;
  colorDeep: string;
  colorLight: string;
  /** Aumenta a cada vez que o app "faz a boquinha"; dispara o movimento. */
  talkCount: number;
  caption: string;
  /** Aviso discreto, por exemplo "🎤 Estou ouvindo você". */
  hint?: string | null;
  size: number;
}

/** O palco do jogo: a boquinha grande que se mexe, a letra e a frase da vez. */
export default function BoquinhaStage({ poses, showMouth, label, color, colorDeep, colorLight, talkCount, caption, hint, size }: BoquinhaStageProps) {
  const talk = useRef(new Animated.Value(1)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const fadeOut = useMemo(() => fade.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), [fade]);
  const posesKey = poses.join('|');

  // Desafio novo: já mostra a pose final (a vogal), que ela vai tentar imitar.
  useEffect(() => {
    fade.setValue(1);
  }, [posesKey, fade]);

  // "Faz a boquinha": a boca se mexe por cerca de um segundo e, nas sílabas, vai da consoante para a vogal.
  useEffect(() => {
    if (talkCount === 0) return;
    Animated.sequence([
      Animated.timing(talk, { toValue: 1.08, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(talk, { toValue: 0.95, duration: 200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(talk, { toValue: 1.08, duration: 200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(talk, { toValue: 0.97, duration: 200, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(talk, { toValue: 1, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
    if (posesKey.includes('|')) {
      fade.setValue(0);
      Animated.timing(fade, { toValue: 1, duration: 450, delay: 350, useNativeDriver: true }).start();
    }
  }, [talkCount]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={[styles.card, { borderColor: color }]}>
      <View style={styles.row}>
        <Animated.View
          testID={showMouth ? 'palco-com-boquinha' : 'palco-so-letra'}
          style={[
            styles.circle,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderColor: color,
              backgroundColor: showMouth ? colorLight : color,
              transform: [{ scale: talk }],
            },
          ]}
        >
          {showMouth ? (
            poses.map((pose, index) => {
              const isFinal = index === poses.length - 1;
              const opacity = poses.length === 1 ? 1 : isFinal ? fade : fadeOut;
              return (
                <Animated.View key={`${pose}-${index}`} style={[StyleSheet.absoluteFill, styles.center, { opacity }]}>
                  <Boquinha pose={pose} size={size * 0.92} />
                </Animated.View>
              );
            })
          ) : (
            <Text style={[styles.bigLetter, { fontSize: size * 0.42 }]} numberOfLines={1}>
              {label}
            </Text>
          )}
        </Animated.View>

        {showMouth && (
          <View style={styles.side}>
            <Text style={[styles.sideLabel, { color: colorDeep }]} numberOfLines={1} adjustsFontSizeToFit>
              {label}
            </Text>
          </View>
        )}
      </View>

      <Text style={styles.caption}>{caption}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : <View style={styles.hintSpace} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 3,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    shadowColor: '#3A3542',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  circle: {
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigLetter: {
    color: '#FFFFFF',
    fontFamily: 'Baloo2-ExtraBold',
    includeFontPadding: false,
  },
  side: {
    minWidth: 96,
    alignItems: 'center',
  },
  sideLabel: {
    fontSize: 64,
    lineHeight: 74,
    fontFamily: 'Baloo2-ExtraBold',
    includeFontPadding: false,
  },
  caption: {
    marginTop: 8,
    fontSize: 20,
    lineHeight: 26,
    fontFamily: 'Baloo2-Bold',
    color: '#3A3542',
    textAlign: 'center',
  },
  hint: {
    marginTop: 2,
    fontSize: 14,
    fontFamily: 'Nunito-SemiBold',
    color: '#847E8C',
    textAlign: 'center',
  },
  hintSpace: {
    height: 20,
  },
});
