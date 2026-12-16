import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  StatusBar, ImageBackground, Platform, Modal
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback } from 'react';
import { COLORS, RADIUS, SHADOWS } from '../../../theme/theme';
import { usePomodoro } from '../../../components/PomodoroManager';

const ROOMS = [
  {
    key: 'quarto',
    label: 'Quarto',
    emoji: '🛏️',
    cor: COLORS.quarto,
    top: '42%',
    left: '42%',
    enabled: true,
    route: 'MENU_QUARTO',
  },
  {
    key: 'banheiro',
    label: 'Banheiro',
    emoji: '🛁',
    cor: COLORS.banheiro,
    top: '44%',
    left: '60%',
    enabled: true,
    route: 'MENU_BANHEIRO',
  },
  {
    key: 'sala',
    label: 'Sala',
    emoji: '🛋️',
    cor: COLORS.estar,
    top: '70%',
    left: '40%',
    enabled: true,
    route: 'MENU_SALA',
  },
  {
    key: 'cozinha',
    label: 'Cozinha',
    emoji: '🍳',
    cor: COLORS.cozinha,
    top: '75%',
    left: '64%',
    enabled: true,
    route: 'MENU_COZINHA',
  },
];

export default function CasaFloorPlan() {
  const router = useRouter();
  const [stars, setStars] = useState(0);
  const [showKitchenMenu, setShowKitchenMenu] = useState(false);
  const [showQuartoMenu, setShowQuartoMenu] = useState(false);
  const [showBanheiroMenu, setShowBanheiroMenu] = useState(false);
  const [showSalaMenu, setShowSalaMenu] = useState(false);

  const { reportLevelCompleted } = usePomodoro();

  useFocusEffect(
    useCallback(() => {
      reportLevelCompleted();
      // Quem volta de um jogo (router.back) encontra esta tela como a deixou: lê as estrelas de novo
      // a cada vez que ela volta ao foco, para mostrar as que acabou de ganhar.
      AsyncStorage.getItem('@fala_comigo_stars').then((v) => {
        if (v) setStars(parseInt(v, 10));
      });
    }, [reportLevelCompleted])
  );

  const handleRoomPress = (roomRoute: string | null) => {
    if (!roomRoute) return;
    if (roomRoute === 'MENU_COZINHA') {
      setShowKitchenMenu(true);
    } else if (roomRoute === 'MENU_QUARTO') {
      setShowQuartoMenu(true);
    } else if (roomRoute === 'MENU_BANHEIRO') {
      setShowBanheiroMenu(true);
    } else if (roomRoute === 'MENU_SALA') {
      setShowSalaMenu(true);
    } else {
      router.push(roomRoute as any);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* ─── Header fixo ─── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/trilha')}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>A Casa</Text>
        <View style={styles.starBadge}>
          <Text style={styles.starEmoji}>⭐</Text>
          <Text style={styles.starCount}>{stars}</Text>
        </View>
      </View>

      {/* ─── Planta Baixa Interativa ─── */}
      <View style={styles.mapContainer}>
        <ImageBackground
          source={require('../../../assets/casa_planta.jpg')}
          style={styles.map}
          resizeMode="cover"
        >
          {ROOMS.map((room) => (
            <View
              key={room.key}
              style={[
                styles.hotspotContainer,
                { top: room.top as any, left: room.left as any },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.hotspot,
                  !room.enabled && styles.hotspotLocked,
                ]}
                activeOpacity={room.enabled ? 0.8 : 1}
                disabled={!room.enabled}
                onPress={() => handleRoomPress(room.route)}
              >
                <View style={[styles.hotspotBubble, { backgroundColor: room.enabled ? room.cor : '#9E9789' }]}>
                  <Text style={styles.hotspotEmoji}>{room.emoji}</Text>
                </View>
                <View style={[styles.hotspotLabel, { backgroundColor: room.enabled ? room.cor : '#9E9789' }]}>
                  <Text style={styles.hotspotLabelText}>{room.label}</Text>
                  {!room.enabled && <Text style={styles.lockIcon}>🔒</Text>}
                </View>
              </TouchableOpacity>
            </View>
          ))}
        </ImageBackground>
      </View>

      {/* ─── Menu Suspenso da Cozinha ─── */}
      <Modal
        visible={showKitchenMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowKitchenMenu(false)}
      >
        <View style={styles.overlay}>
          <TouchableOpacity 
            style={StyleSheet.absoluteFill} 
            activeOpacity={1} 
            onPress={() => setShowKitchenMenu(false)} 
          />
          
          <View style={styles.menuContainer}>
            <Text style={styles.menuTitle}>O que vamos jogar na cozinha?</Text>
            
            <View style={styles.menuOptionsRow}>
              
              <TouchableOpacity 
                style={[styles.gameOption, { borderColor: COLORS.quarto }]}
                activeOpacity={0.7}
                onPress={() => {
                  setShowKitchenMenu(false);
                  router.push('/trilha/casa/frutas');
                }}
              >
                <Text style={styles.gameOptionEmoji}>🍎</Text>
                <Text style={styles.gameOptionText}>As Frutas</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.gameOption, { borderColor: COLORS.vegetais }]}
                activeOpacity={0.7}
                onPress={() => {
                  setShowKitchenMenu(false);
                  router.push('/trilha/casa/vegetais');
                }}
              >
                <Text style={styles.gameOptionEmoji}>🥕</Text>
                <Text style={styles.gameOptionText}>Os Vegetais</Text>
              </TouchableOpacity>

            </View>

            <TouchableOpacity style={styles.closeMenuBtn} onPress={() => setShowKitchenMenu(false)}>
              <Text style={styles.closeMenuText}>Voltar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ─── Menu Suspenso do Quarto ─── */}
      <Modal
        visible={showQuartoMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowQuartoMenu(false)}
      >
        <View style={styles.overlay}>
          <TouchableOpacity 
            style={StyleSheet.absoluteFill} 
            activeOpacity={1} 
            onPress={() => setShowQuartoMenu(false)} 
          />
          
          <View style={styles.menuContainer}>
            <Text style={styles.menuTitle}>Bom dia! O que vamos fazer?</Text>
            
            <View style={styles.menuOptionsRow}>
              
              <TouchableOpacity 
                style={[styles.gameOption, { borderColor: COLORS.banheiro, paddingHorizontal: 30 }]}
                activeOpacity={0.7}
                onPress={() => {
                  setShowQuartoMenu(false);
                  router.push('/trilha/casa/roupas');
                }}
              >
                <Text style={styles.gameOptionEmoji}>👕</Text>
                <Text style={styles.gameOptionText}>Me Vestir</Text>
              </TouchableOpacity>

              {/* Botão de Dormir bloqueado para demonstração */}
              <View style={[styles.gameOption, { borderColor: '#CCC', opacity: 0.6, paddingHorizontal: 30 }]}>
                 <Text style={styles.gameOptionEmoji}>💤</Text>
                 <Text style={[styles.gameOptionText, { color: '#888' }]}>Dormir  <Text style={styles.lockIconMini}>🔒</Text></Text>
              </View>

            </View>

            <TouchableOpacity style={styles.closeMenuBtn} onPress={() => setShowQuartoMenu(false)}>
              <Text style={styles.closeMenuText}>Voltar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ─── Menu Suspenso do Banheiro ─── */}
      <Modal
        visible={showBanheiroMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowBanheiroMenu(false)}
      >
        <View style={styles.overlay}>
          <TouchableOpacity 
            style={StyleSheet.absoluteFill} 
            activeOpacity={1} 
            onPress={() => setShowBanheiroMenu(false)} 
          />
          
          <View style={styles.menuContainer}>
            <Text style={styles.menuTitle}>Um pouco de água...</Text>
            
            <View style={styles.menuOptionsRow}>
              
              <TouchableOpacity 
                style={[styles.gameOption, { borderColor: COLORS.banheiro, paddingHorizontal: 10 }]}
                activeOpacity={0.7}
                onPress={() => {
                  setShowBanheiroMenu(false);
                  router.push('/trilha/casa/bolhas');
                }}
              >
                <Text style={styles.gameOptionEmoji}>🫧</Text>
                <Text style={styles.gameOptionText}>Matemática</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.gameOption, { borderColor: COLORS.banheiro, paddingHorizontal: 10 }]}
                activeOpacity={0.7}
                onPress={() => {
                  setShowBanheiroMenu(false);
                  router.push('/trilha/casa/bolhas_musicais');
                }}
              >
                <Text style={styles.gameOptionEmoji}>🎵</Text>
                <Text style={styles.gameOptionText}>Música</Text>
              </TouchableOpacity>

            </View>

            <TouchableOpacity style={styles.closeMenuBtn} onPress={() => setShowBanheiroMenu(false)}>
              <Text style={styles.closeMenuText}>Voltar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ─── Menu Suspenso da Sala ─── */}
      <Modal
        visible={showSalaMenu}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSalaMenu(false)}
      >
        <View style={styles.overlay}>
          <TouchableOpacity 
            style={StyleSheet.absoluteFill} 
            activeOpacity={1} 
            onPress={() => setShowSalaMenu(false)} 
          />
          
          <View style={styles.menuContainer}>
            <Text style={styles.menuTitle}>Hora de Brincar na Sala!</Text>
            
            <View style={styles.menuOptionsRow}>
              
              <TouchableOpacity 
                style={[styles.gameOption, { borderColor: COLORS.estar }]}
                activeOpacity={0.7}
                onPress={() => {
                  setShowSalaMenu(false);
                  router.push('/trilha/casa/formas');
                }}
              >
                <Text style={styles.gameOptionEmoji}>🔶</Text>
                <Text style={styles.gameOptionText}>Formas</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.gameOption, { borderColor: COLORS.estar }]}
                activeOpacity={0.7}
                onPress={() => {
                  setShowSalaMenu(false);
                  router.push('/trilha/casa/sala');
                }}
              >
                <Text style={styles.gameOptionEmoji}>☀️</Text>
                <Text style={styles.gameOptionText}>O Tempo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.gameOption, { borderColor: COLORS.estar }]}
                activeOpacity={0.7}
                onPress={() => {
                  setShowSalaMenu(false);
                  router.push('/trilha/casa/boquinhas');
                }}
              >
                <Text style={styles.gameOptionEmoji}>👄</Text>
                <Text style={styles.gameOptionText}>Piano das Boquinhas</Text>
              </TouchableOpacity>

            </View>

            <TouchableOpacity style={styles.closeMenuBtn} onPress={() => setShowSalaMenu(false)}>
              <Text style={styles.closeMenuText}>Voltar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    width: '100%',
    height: 70,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0,
    backgroundColor: 'rgba(255,255,255,1)',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(58,53,66,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 10,
    ...SHADOWS.card,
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
  starBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: RADIUS.sm,
    borderWidth: 2,
    borderColor: COLORS.jantar,
    paddingHorizontal: 12,
    paddingVertical: 5,
    gap: 6,
    ...SHADOWS.card,
  },
  starEmoji: { fontSize: 18 },
  starCount: {
    fontSize: 16,
    fontFamily: 'Baloo2-Bold',
    color: COLORS.ink,
    lineHeight: 20,
  },
  mapContainer: {
    width: '100%',
    maxWidth: 600,
    aspectRatio: 1,
    justifyContent: 'center',
  },
  map: {
    flex: 1,
    width: '100%',
    position: 'relative',
  },
  hotspotContainer: {
    position: 'absolute',
    marginLeft: -52, 
    marginTop: -42,
  },
  hotspot: {
    alignItems: 'center',
    width: 104,
  },
  hotspotLocked: {
    opacity: 0.65,
  },
  hotspotBubble: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFF',
    ...SHADOWS.phone,
  },
  hotspotEmoji: { fontSize: 30 },
  hotspotLabel: {
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    ...SHADOWS.card,
  },
  hotspotLabelText: {
    fontSize: 12,
    fontFamily: 'Baloo2-Bold',
    color: '#FFF',
  },
  lockIcon: { fontSize: 10 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.85)', // translucent watermark vibe
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContainer: {
    padding: 30,
    alignItems: 'center',
  },
  menuTitle: {
    fontFamily: 'Baloo2-Bold',
    fontSize: 24,
    color: COLORS.ink,
    marginBottom: 30,
    textAlign: 'center',
  },
  menuOptionsRow: {
    flexDirection: 'row',
    // Três cartões (130 cada) não cabem lado a lado num celular em pé: os que sobram descem para a
    // linha de baixo, centralizados. Com dois cartões, ou em tela larga, nada muda.
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 20,
  },
  gameOption: {
    width: 130,
    height: 150,
    backgroundColor: '#FFF',
    borderRadius: RADIUS.md,
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
    ...SHADOWS.card,
  },
  gameOptionEmoji: {
    fontSize: 50,
    marginBottom: 10,
  },
  gameOptionText: {
    fontFamily: 'Baloo2-Bold',
    fontSize: 18,
    color: COLORS.ink,
    textAlign: 'center',
  },
  lockIconMini: {
    fontSize: 12,
  },
  closeMenuBtn: {
    marginTop: 40,
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderRadius: RADIUS.md,
    ...SHADOWS.card,
  },
  closeMenuText: {
    fontFamily: 'Baloo2-SemiBold',
    fontSize: 18,
    color: COLORS.ink,
  }
});
