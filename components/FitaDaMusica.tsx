import React from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS } from '../theme/theme';
import { NOTE_COLORS, NOTE_INFO, NoteId } from '../data/bolhasMusicais';

interface Props {
  notes: NoteId[];
  /** A nota que está tocando agora (cresce), ou nenhuma. */
  litIndex: number | null;
  /** Quantas notas já tocaram: as que ainda vão tocar ficam mais claras. */
  played: number;
}

/** A música inteira como um colar de bolinhas coloridas, uma por nota, que acendem na ordem em que tocam. */
export default function FitaDaMusica({ notes, litIndex, played }: Props) {
  return (
    <View style={styles.row} testID="fita-da-musica" accessibilityLabel="A música inteira, nota por nota">
      {notes.map((note, i) => {
        const color = NOTE_COLORS[NOTE_INFO[note].pitchClass];
        const lit = litIndex === i;
        return (
          <View
            key={`${note}_${i}`}
            testID={`fita-${i}`}
            accessibilityState={{ selected: lit }}
            style={[
              styles.dot,
              {
                backgroundColor: color.fill,
                borderColor: lit ? COLORS.ink : color.border,
                opacity: i < played ? 1 : 0.4,
                transform: [{ scale: lit ? 1.5 : 1 }],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    maxWidth: 300,
    marginBottom: 32,
  },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
  },
});
