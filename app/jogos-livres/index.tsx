import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS, RADIUS, SHADOWS } from '../../theme/theme';
import { renderItemSvg } from '../../components/svgs';

const JOGOS = [
  {
    key: 'frutas',
    titulo: 'Frutas',
    descricao: 'Reconheça frutas pelas cores',
    emoji: '🍎',
    cor: COLORS.cozinha,
    corDeep: COLORS.cozinhaDeep,
    corLight: COLORS.cozinhaLight,
    preview: ['maçã', 'banana', 'laranja'],
  },
  {
    key: 'vegetais',
    titulo: 'Vegetais',
    descricao: 'Reconheça vegetais pelas cores',
    emoji: '🥦',
    cor: COLORS.vegetais,
    corDeep: COLORS.vegetaisDeep,
    corLight: COLORS.vegetaisLight,
    preview: ['brócolis', 'cenoura', 'tomate'],
  },
  {
    key: 'formas',
    titulo: 'Formas',
    descricao: 'Encaixe a forma certa',
    emoji: '🎨',
    cor: COLORS.formas,
    corDeep: COLORS.formasDeep,
    corLight: COLORS.formasLight,
    preview: ['estrela', 'coracao', 'nuvem'],
  },
  {
    key: 'roupas',
    titulo: 'Roupas',
    descricao: 'Vista o personagem',
    emoji: '👕',
    cor: COLORS.roupas,
    corDeep: COLORS.roupasDeep,
    corLight: COLORS.roupasLight,
    preview: ['camisa', 'calca', 'chapeu'],
  },
  {
    key: 'bolhas',
    titulo: 'Bolhas Numéricas',
    descricao: 'Conte e estoure na ordem',
    emoji: '🫧',
    cor: COLORS.banheiro,
    corDeep: COLORS.banheiroDeep,
    corLight: COLORS.banheiroLight,
    preview: [],
  },
  {
    key: 'boquinhas',
    titulo: 'Piano das Boquinhas',
    descricao: 'Faça a boquinha e toque a tecla',
    emoji: '👄',
    cor: '#EC4899',
    corDeep: '#BE185D',
    corLight: '#FDF2F8',
    preview: [],
  },
];

export default function JogosLivres() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/')}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Jogos Livres</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.sectionLabel}>Escolha um jogo para começar!</Text>

        {JOGOS.map((jogo) => (
          <TouchableOpacity
            key={jogo.key}
            style={[styles.card, { borderColor: jogo.cor, backgroundColor: jogo.corLight }]}
            activeOpacity={0.85}
            onPress={() => router.push(`/trilha/casa/${jogo.key}`)}
          >
            <View style={[styles.cardHeader, { backgroundColor: jogo.cor }]}>
              <Text style={styles.cardEmoji}>{jogo.emoji}</Text>
              <Text style={styles.cardTitulo}>{jogo.titulo}</Text>
            </View>

            <View style={styles.cardBody}>
              <Text style={[styles.cardDescricao, { color: jogo.corDeep }]}>{jogo.descricao}</Text>

              {/* Mini preview das frutas/vegetais */}
              {jogo.preview.length > 0 && (
                <View style={styles.previewRow}>
                  {jogo.preview.map((item) => (
                    <View key={item} style={styles.previewItem}>
                      {renderItemSvg(item, 52)}
                      <Text style={styles.previewLabel}>{item}</Text>
                    </View>
                  ))}
                </View>
              )}

              <View style={[styles.btnJogar, { backgroundColor: jogo.corDeep }]}>
                <Text style={styles.btnJogarText}>Jogar agora →</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.paper,
  },
  header: {
    height: 70,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(58,53,66,0.06)',
    backgroundColor: COLORS.paper,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: COLORS.line,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.card,
  },
  backText: {
    fontSize: 22,
    fontFamily: 'Baloo2-Bold',
    color: COLORS.ink,
    marginTop: -2,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: 'Baloo2-Bold',
    color: COLORS.ink,
  },
  placeholder: {
    width: 44,
  },
  body: {
    padding: 20,
    gap: 20,
  },
  sectionLabel: {
    fontSize: 16,
    fontFamily: 'Nunito-SemiBold',
    color: COLORS.inkSoft,
    textAlign: 'center',
    marginBottom: 4,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 2.5,
    overflow: 'hidden',
    ...SHADOWS.phone,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 12,
  },
  cardEmoji: {
    fontSize: 28,
  },
  cardTitulo: {
    fontSize: 24,
    fontFamily: 'Baloo2-Bold',
    color: '#FFF',
  },
  cardBody: {
    padding: 16,
    gap: 14,
  },
  cardDescricao: {
    fontSize: 14,
    fontFamily: 'Nunito-SemiBold',
    textAlign: 'center',
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
  },
  previewItem: {
    alignItems: 'center',
    gap: 4,
  },
  previewLabel: {
    fontSize: 11,
    fontFamily: 'Nunito-SemiBold',
    color: COLORS.inkSoft,
    textTransform: 'capitalize',
  },
  btnJogar: {
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnJogarText: {
    fontSize: 16,
    fontFamily: 'Baloo2-Bold',
    color: '#FFF',
  },
});
