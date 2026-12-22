import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, SHADOWS } from '../theme/theme';
import { CHORDS, ChordId, NOTE_COLORS, NOTE_INFO } from '../data/bolhasMusicais';

interface Props {
  /** Os acordes do trecho, na ordem em que tocam. */
  chords: ChordId[];
  /** Qual deles está tocando agora (acende), ou nenhum. */
  litIndex: number | null;
}

/**
 * Os acordes do trecho, mostrados no alto da tela durante a demonstração: a cifra (C, G7, F) e uma
 * bolinha colorida para cada nota do acorde (as mesmas cores das bolhas).
 */
export default function CartoesDeAcordes({ chords, litIndex }: Props) {
  return (
    <View style={styles.row} pointerEvents="none" testID="cartoes-de-acordes">
      {chords.map((id, i) => {
        const chord = CHORDS[id];
        const lit = litIndex === i;
        return (
          <View
            key={`${id}_${i}`}
            testID={`acorde-${i}`}
            accessible
            accessibilityLabel={`Acorde ${chord.name}`}
            accessibilityState={{ selected: lit }}
            style={[styles.card, lit && styles.cardLit]}
          >
            <Text style={styles.label}>{chord.label}</Text>
            <View style={styles.dots}>
              {chord.notes.map((note) => {
                const color = NOTE_COLORS[NOTE_INFO[note].pitchClass];
                return <View key={note} style={[styles.dot, { backgroundColor: color.fill, borderColor: color.border }]} />;
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    zIndex: 20,
  },
  card: {
    minWidth: 72,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderWidth: 2,
    borderColor: COLORS.line,
  },
  cardLit: {
    backgroundColor: '#FFFFFF',
    borderColor: COLORS.banheiroDeep,
    transform: [{ scale: 1.1 }],
    ...SHADOWS.card,
  },
  label: {
    fontFamily: 'Baloo2-ExtraBold',
    fontSize: 22,
    color: COLORS.ink,
    lineHeight: 26,
  },
  dots: {
    flexDirection: 'row',
    gap: 4,
    marginTop: 2,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
});
