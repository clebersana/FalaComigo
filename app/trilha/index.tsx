import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  StatusBar, Dimensions, Platform, Animated, Image, ScrollView
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Rect, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS, RADIUS, SHADOWS } from '../../theme/theme';
import { useProgression } from '../../components/ProgressionManager';
import PhaseIllustration from '../../components/PhaseIllustration';
import { ROUTINE_CONFIG, RoutinePhase } from '../../data/routineConfig';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const MAP_W = Math.min(SCREEN_W, 600);
const MAP_H = MAP_W;
const FIX_AVATAR_Y = SCREEN_H * 0.65;

type SliceConfig = {
  id: string;
  type: string;
  mappedTopPadding: number;
  height: number;
  cropY: number;
  avatarX: number;
  hotspot?: { x: number, y: number, w: number, h: number };
  phase?: RoutinePhase;
  isFirstOfDay?: boolean;
  dayTitle?: string;
};

// Gradiente de fusão entre recortes
const SeamFeather = ({ top }: { top: number }) => (
  <Svg height="40" width="100%" style={{ position: 'absolute', top: top - 20, zIndex: 5 }}>
    <Defs>
      <LinearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#FDF9F3" stopOpacity="0" />
        <Stop offset="0.3" stopColor="#FDF9F3" stopOpacity="0.9" />
        <Stop offset="0.7" stopColor="#FDF9F3" stopOpacity="0.9" />
        <Stop offset="1" stopColor="#FDF9F3" stopOpacity="0" />
      </LinearGradient>
    </Defs>
    <Rect x="0" y="0" width="100%" height="40" fill="url(#grad)" />
  </Svg>
);

export default function TrilhaMap() {
  const router = useRouter();
  const [stars, setStars] = useState(0);

  const { currentPhase, currentNode, currentDay } = useProgression();

  const [slices, setSlices] = useState<SliceConfig[]>([]);
  const totalHeight = useRef(0);

  // Avatar: posição é calculada e aplicada diretamente (sem misturar useNativeDriver)
  const avatarTop = useRef(new Animated.Value(FIX_AVATAR_Y - 70)).current;
  const avatarLeft = useRef(new Animated.Value(MAP_W / 2 - 70)).current;
  const avatarWiggle = useRef(new Animated.Value(0)).current;

  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    AsyncStorage.getItem('@fala_comigo_stars').then((v) => {
      if (v) setStars(parseInt(v, 10));
    });

    const generated: SliceConfig[] = [];
    let cumulativeY = FIX_AVATAR_Y - 50;

    ROUTINE_CONFIG.forEach((day) => {
      day.phases.forEach((phase, pIdx) => {
        if (pIdx > 0) {
          const connH = MAP_H * 0.15;
          generated.push({
            id: `conn_${phase.id}`, type: 'estrada',
            cropY: MAP_H * 0.25, height: connH,
            mappedTopPadding: cumulativeY,
            avatarX: MAP_W * 0.5
          });
          cumulativeY += connH;
        }

        let cropY = 0;
        let h = MAP_H * 0.3;
        let targetX = MAP_W * 0.5;
        let hotspot: SliceConfig['hotspot'] = undefined;

        if (phase.location === 'casa') {
          cropY = MAP_H * 0.6;
          h = MAP_H * 0.4;
          targetX = MAP_W * 0.5;
          hotspot = { x: MAP_W * 0.30 - 15, y: h * 0.1, w: 100, h: 100 };
        } else if (phase.location === 'clinica') {
          cropY = MAP_H * 0.35;
          h = MAP_H * 0.35;
          targetX = MAP_W * 0.6;
          hotspot = { x: MAP_W * 0.45 - 20, y: h * 0.3, w: 100, h: 100 };
        } else if (phase.location === 'escola') {
          cropY = 0;
          h = MAP_H * 0.35;
          targetX = MAP_W * 0.4;
          hotspot = { x: MAP_W * 0.2, y: h * 0.5, w: 120, h: 100 };
        }

        generated.push({
          id: phase.id, type: phase.location,
          cropY, height: h,
          mappedTopPadding: cumulativeY,
          avatarX: targetX,
          hotspot, phase,
          isFirstOfDay: pIdx === 0,
          dayTitle: day.title
        });

        cumulativeY += h;
      });

      // Bloco Noite (sem tintColor — usa overlay View em vez de tintColor que quebra JPG no Android)
      const nightH = MAP_H * 0.3;
      generated.push({
        id: `night_${day.dayId}`, type: 'noite',
        cropY: MAP_H * 0.6,
        height: nightH, mappedTopPadding: cumulativeY,
        avatarX: MAP_W * 0.5
      });
      cumulativeY += nightH;
    });

    totalHeight.current = cumulativeY + 300;
    setSlices(generated);
  }, []);

  useEffect(() => {
    if (slices.length === 0) return;

    let activeIndex = slices.findIndex(s => s.phase?.id === currentPhase?.id);
    if (activeIndex < 0) {
      activeIndex = slices.findIndex(s => s.type === 'noite' && s.id.includes(currentDay?.dayId || ''));
    }
    if (activeIndex < 0) activeIndex = 0;

    const activeSlice = slices[activeIndex];
    const sliceCenterY = activeSlice.mappedTopPadding + (activeSlice.height / 2);
    const targetScroll = Math.max(0, sliceCenterY - FIX_AVATAR_Y);

    // Scroll do papiro
    scrollRef.current?.scrollTo({ y: targetScroll, animated: true });

    // Anima Avatar — usa useNativeDriver:false para AMBAS as propriedades (top e left são layout)
    Animated.parallel([
      Animated.spring(avatarTop, {
        toValue: sliceCenterY - 70,
        useNativeDriver: false,
        friction: 8,
        tension: 10
      }),
      Animated.spring(avatarLeft, {
        toValue: activeSlice.avatarX - 70,
        useNativeDriver: false,
        friction: 12,
        tension: 12
      })
    ]).start();

    // Animação wiggle separada — sem transform em Animated.View, só o emoji para compatibilidade
    const wiggleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(avatarWiggle, { toValue: 1, duration: 150, useNativeDriver: false }),
        Animated.timing(avatarWiggle, { toValue: -1, duration: 300, useNativeDriver: false }),
        Animated.timing(avatarWiggle, { toValue: 0, duration: 150, useNativeDriver: false }),
      ])
    );
    wiggleLoop.start();
    setTimeout(() => wiggleLoop.stop(), 2500);
  }, [currentPhase, currentDay, slices]);

  const handleStartGameClick = (phase: RoutinePhase) => {
    if (currentPhase && phase.id === currentPhase.id && currentNode) {
      router.push(`/trilha/casa/${currentNode.gameId}?level=${currentNode.level}&routine=1` as any);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.replace('/')}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Minha Trilha</Text>
        <View style={styles.starBadge}>
          <Text style={styles.starEmoji}>⭐</Text>
          <Text style={styles.starCount}>{stars}</Text>
        </View>
      </View>

      <View style={styles.viewport}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FDF9F3' }]} />

        {/* ScrollView simples (não Animated.ScrollView) — mais estável no Android */}
        <ScrollView
          ref={scrollRef}
          style={styles.mapContainer}
          contentContainerStyle={{ height: totalHeight.current }}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
        >
          {slices.map((slice, i) => (
            <View key={slice.id}>
              {i > 0 && <SeamFeather top={slice.mappedTopPadding} />}

              {/* O Recorte de Imagem (sem tintColor — usa View overlay no lugar) */}
              <View style={{
                position: 'absolute',
                top: slice.mappedTopPadding,
                width: MAP_W,
                height: slice.height,
                overflow: 'hidden'
              }}>
                <Image
                  source={require('../../assets/mapa_trilha.jpg')}
                  style={{
                    position: 'absolute',
                    top: -slice.cropY,
                    width: MAP_W,
                    height: MAP_H
                  }}
                  resizeMode="cover"
                />
                {/* Overlay escuro para Noite — evita tintColor que quebra em Android com JPG */}
                {slice.type === 'noite' && (
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(20,35,50,0.65)' }]} />
                )}
              </View>

              {/* Banner de Dia */}
              {slice.isFirstOfDay && (
                <View style={[styles.dayLabelBanner, { top: slice.mappedTopPadding - 30 }]}>
                  <Text style={styles.dayLabelBannerText}>{slice.dayTitle}</Text>
                </View>
              )}

              {/* Hotspot clicável somente sobre o prédio atual */}
              {slice.phase && slice.hotspot && currentPhase?.id === slice.phase.id && (
                <TouchableOpacity
                  style={{
                    position: 'absolute',
                    top: slice.mappedTopPadding + slice.hotspot.y,
                    left: slice.hotspot.x,
                    width: slice.hotspot.w,
                    height: slice.hotspot.h,
                    zIndex: 30,
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    borderRadius: 20
                  }}
                  onPress={() => handleStartGameClick(slice.phase as RoutinePhase)}
                />
              )}
            </View>
          ))}

          {/* Avatar — posicionado via top/left animados (useNativeDriver:false consistente) */}
          <Animated.View
            style={[styles.avatarLayer, { top: avatarTop, left: avatarLeft }]}
            pointerEvents="box-none"
          >
            <PhaseIllustration
              phase={currentPhase as any}
              onStart={() => currentPhase ? handleStartGameClick(currentPhase as any) : undefined}
              offsetX={0}
              offsetY={0}
            />
          </Animated.View>

        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FDF9F3' },
  header: {
    width: '100%',
    height: 70,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0,
    backgroundColor: 'rgba(255,255,255,0.95)',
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
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF',
    borderWidth: 2, borderColor: COLORS.line, justifyContent: 'center', alignItems: 'center',
    ...SHADOWS.card,
  },
  backText: { fontSize: 22, fontFamily: 'Baloo2-Bold', color: COLORS.ink, marginTop: -2 },
  headerTitle: { fontSize: 22, fontFamily: 'Baloo2-Bold', color: COLORS.ink },
  starBadge: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF',
    borderRadius: RADIUS.sm, borderWidth: 2, borderColor: COLORS.jantar,
    paddingHorizontal: 12, paddingVertical: 5, gap: 6, ...SHADOWS.card,
  },
  starEmoji: { fontSize: 18 },
  starCount: { fontSize: 16, fontFamily: 'Baloo2-Bold', color: COLORS.ink, lineHeight: 20 },
  viewport: {
    flex: 1, overflow: 'hidden', alignItems: 'center', width: '100%'
  },
  mapContainer: {
    flex: 1, width: '100%', maxWidth: 600
  },
  dayLabelBanner: {
    position: 'absolute',
    left: '50%',
    marginLeft: -120,
    width: 240,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingVertical: 12,
    borderRadius: 20,
    zIndex: 20,
    ...SHADOWS.card,
  },
  dayLabelBannerText: {
    fontFamily: 'Baloo2-Bold',
    fontSize: 24,
    color: COLORS.ink,
    letterSpacing: 1.2,
  },
  avatarLayer: {
    position: 'absolute',
    width: 140,
    height: 140,
    zIndex: 999,
  }
});
