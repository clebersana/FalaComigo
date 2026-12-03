import React from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { COLORS, RADIUS } from '../theme/theme';

interface ProgressBarProps {
  current: number; // 0 a 5
  total?: number;  // padrão 5
}

export default function ProgressBar({ current, total = 5 }: ProgressBarProps) {
  return (
    <View style={styles.container}>
      {Array.from({ length: total }).map((_, idx) => {
        const isCompleted = idx < current;
        const isActive = idx === current;

        return (
          <View
            key={idx}
            style={[
              styles.dot,
              isCompleted && styles.dotCompleted,
              isActive && styles.dotActive,
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#FAF7F2',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.line,
  },
  dot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.line,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  dotCompleted: {
    backgroundColor: COLORS.success,
  },
  dotActive: {
    backgroundColor: '#FFF',
    borderColor: COLORS.jantar,
    transform: [{ scale: 1.15 }],
  },
});
