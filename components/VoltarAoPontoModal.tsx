import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { COLORS, RADIUS, SHADOWS } from '../theme/theme';

interface Props {
  visible: boolean;
  /** Ex.: "Dia 3: Fixando o Aprendizado" */
  dayTitle: string;
  /** Ex.: "Almoço" */
  phaseName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Confirmação para o adulto antes de levar o ratinho de volta a um ponto anterior da trilha.
 * O "Agora não" é o jeito fácil de sair: tocar sem querer em um ponto não muda nada.
 */
export default function VoltarAoPontoModal({ visible, dayTitle, phaseName, onConfirm, onCancel }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.emoji}>🐭</Text>
          <Text style={styles.title}>Voltar o ratinho para cá?</Text>

          <View style={styles.place}>
            <Text style={styles.placeDay}>{dayTitle}</Text>
            <Text style={styles.placePhase}>{phaseName}</Text>
          </View>

          <Text style={styles.text}>
            O ratinho retoma o caminho daqui, então as atividades depois deste ponto serão feitas de novo. As estrelas já
            ganhas continuam guardadas.
          </Text>

          <TouchableOpacity testID="voltar-confirmar" style={styles.primaryButton} onPress={onConfirm} activeOpacity={0.85}>
            <Text style={styles.primaryButtonText}>Voltar para cá</Text>
          </TouchableOpacity>
          <TouchableOpacity testID="voltar-cancelar" style={styles.secondaryButton} onPress={onCancel} activeOpacity={0.85}>
            <Text style={styles.secondaryButtonText}>Agora não</Text>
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
    padding: 22,
    gap: 12,
    alignItems: 'center',
    ...SHADOWS.phone,
  },
  emoji: { fontSize: 44 },
  title: {
    fontSize: 22,
    fontFamily: 'Baloo2-ExtraBold',
    color: COLORS.ink,
    textAlign: 'center',
  },
  place: {
    alignSelf: 'stretch',
    alignItems: 'center',
    backgroundColor: COLORS.paper,
    borderWidth: 2,
    borderColor: COLORS.line,
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  placeDay: {
    fontSize: 16,
    fontFamily: 'Nunito-Bold',
    color: COLORS.ink,
    textAlign: 'center',
  },
  placePhase: {
    fontSize: 20,
    fontFamily: 'Baloo2-Bold',
    color: COLORS.clinicaDeep,
    textAlign: 'center',
  },
  text: {
    fontSize: 15,
    fontFamily: 'Nunito-SemiBold',
    color: COLORS.inkSoft,
    textAlign: 'center',
    lineHeight: 21,
  },
  primaryButton: {
    backgroundColor: COLORS.clinicaDeep,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    paddingHorizontal: 28,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 18,
    fontFamily: 'Baloo2-Bold',
    color: '#FFF',
  },
  secondaryButton: {
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.line,
    backgroundColor: '#FFF',
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontFamily: 'Nunito-Bold',
    color: COLORS.ink,
  },
});
