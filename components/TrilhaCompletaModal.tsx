import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, RADIUS, SHADOWS } from '../theme/theme';
import CelebrationParticles from './CelebrationParticles';

interface Props {
  visible: boolean;
  /** Quantas voltas completas na trilha ela já deu (1 = acabou de terminar a primeira). */
  lap: number;
  /** "Vamos de novo!": o ratinho corre de volta ao começo. */
  onContinue: () => void;
}

/** A trilha chegou ao fim: comemoração e o convite para começar outra volta (a trilha nunca acaba). */
export default function TrilhaCompletaModal({ visible, lap, onContinue }: Props) {
  const sub = lap <= 1 ? 'Você chegou ao fim da trilha!' : `Você chegou ao fim da trilha de novo! Já são ${lap} voltas.`;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onContinue}>
      <View style={styles.overlay}>
        <CelebrationParticles active={visible} type="fireworks" />
        <View style={styles.card}>
          <Text style={styles.emoji}>🎉</Text>
          <Text style={styles.title}>Trilha completa!</Text>
          <Text style={styles.sub}>{sub}</Text>
          <Text style={styles.text}>O ratinho volta ao começo para uma nova aventura.</Text>
          <TouchableOpacity testID="trilha-completa-continuar" style={styles.button} onPress={onContinue} activeOpacity={0.85}>
            <Text style={styles.buttonText}>Vamos de novo!</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(58,53,66,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFF',
    borderRadius: RADIUS.lg,
    borderWidth: 3,
    borderColor: COLORS.success,
    padding: 24,
    gap: 12,
    alignItems: 'center',
    ...SHADOWS.phone,
  },
  emoji: { fontSize: 56 },
  title: {
    fontSize: 28,
    fontFamily: 'Baloo2-ExtraBold',
    color: COLORS.ink,
    textAlign: 'center',
  },
  sub: {
    fontSize: 18,
    fontFamily: 'Nunito-Bold',
    color: COLORS.cozinhaDeep,
    textAlign: 'center',
  },
  text: {
    fontSize: 16,
    fontFamily: 'Nunito-SemiBold',
    color: COLORS.inkSoft,
    textAlign: 'center',
  },
  button: {
    backgroundColor: COLORS.cozinhaDeep,
    borderRadius: RADIUS.md,
    paddingVertical: 16,
    paddingHorizontal: 28,
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: 4,
  },
  buttonText: {
    fontSize: 20,
    fontFamily: 'Baloo2-Bold',
    color: '#FFF',
  },
});
