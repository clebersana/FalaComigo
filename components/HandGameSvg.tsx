import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import Svg, { Path, Circle, Defs, LinearGradient, Stop, G, Filter } from 'react-native-svg';

export type FingerKey = 'indicador' | 'medio' | 'anelar' | 'mindinho' | 'polegar';

export interface HandGameSvgProps {
  size?: number;
  activeFingers: FingerKey[];
  vowelsMap: Record<FingerKey, string>;
  highlightFinger?: FingerKey | null;
  onFingerPress?: (finger: FingerKey, vowel: string) => void;
}

export const HandGameSvg: React.FC<HandGameSvgProps> = ({
  size = 320,
  activeFingers,
  vowelsMap,
  highlightFinger,
  onFingerPress,
}) => {
  const colors: Record<FingerKey, string> = {
    indicador: '#EF4444', // Vermelho (A)
    medio: '#F59E0B',     // Amarelo/Laranja (E)
    anelar: '#10B981',    // Verde (I)
    mindinho: '#8B5CF6',  // Roxo (O)
    polegar: '#EC4899',   // Rosa (U)
  };

  const hasPolegar = activeFingers.includes('polegar');
  const hasIndicador = activeFingers.includes('indicador');
  const hasMedio = activeFingers.includes('medio');
  const hasAnelar = activeFingers.includes('anelar');
  const hasMindinho = activeFingers.includes('mindinho');

  const skinBase = "#F7C4A0";
  const skinShadow = "#E59E75";
  const skinFold = "#C67E52";
  const skinLight = "#FFE6D3";

  // Mapeamento de coordenadas dos centros dos badges na mão
  const badgeCoords: Record<FingerKey, { cx: number; cy: number }> = {
    polegar: { cx: 48, cy: 158 },
    indicador: { cx: 124, cy: 65 },
    medio: { cx: 156, cy: 42 },
    anelar: { cx: 187, cy: 62 },
    mindinho: { cx: 221, cy: 98 },
  };

  return (
    <View style={[styles.container, { width: size, height: size * 1.15 }]}>
      <Svg viewBox="0 0 340 400" width={size} height={size * 1.15}>
        <Defs>
          <LinearGradient id="skinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={skinLight} />
            <Stop offset="50%" stopColor={skinBase} />
            <Stop offset="100%" stopColor={skinShadow} />
          </LinearGradient>
          <LinearGradient id="badgeGlow" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.35} />
            <Stop offset="100%" stopColor="#000000" stopOpacity={0.15} />
          </LinearGradient>
        </Defs>

        <G>
          {/* 1. PULSO / BASE DA MÃO */}
          <Path d="M 115 320 Q 105 365 110 400 L 220 400 Q 225 365 215 320 Z" fill="url(#skinGrad)" stroke={skinShadow} strokeWidth={3} />
          
          {/* 2. PALMA DA MÃO ANATÔMICA */}
          <Path d="M 90 235 C 72 265 92 325 115 338 L 215 338 C 238 325 258 265 240 235 C 242 195 218 185 200 188 C 185 178 145 178 130 188 C 115 185 88 195 90 235 Z" fill="url(#skinGrad)" stroke={skinShadow} strokeWidth={3.5} strokeLinejoin="round" />

          {/* 3. POLEGAR */}
          {hasPolegar ? (
            <G>
              <Path d="M 96 240 C 65 230 35 198 32 162 C 30 142 58 140 70 160 C 82 180 105 205 108 226 Z" fill="url(#skinGrad)" stroke={skinShadow} strokeWidth={3.5} strokeLinejoin="round" />
              <Path d="M 52 178 Q 62 185 68 175" fill="none" stroke={skinFold} strokeWidth={2} opacity={0.6} />
              
              <Circle cx={48} cy={158} r={23} fill={colors.polegar} stroke="#FFFFFF" strokeWidth={highlightFinger === 'polegar' ? 5 : 3.5} />
              <Circle cx={48} cy={158} r={23} fill="url(#badgeGlow)" />
            </G>
          ) : (
            <G>
              <Path d="M 96 240 C 78 230 68 210 85 200 C 100 192 110 210 108 230 Z" fill={skinShadow} stroke={skinFold} strokeWidth={3} />
              <Path d="M 80 208 Q 90 218 98 210" fill="none" stroke={skinFold} strokeWidth={2} opacity={0.7} />
            </G>
          )}

          {/* 4. DEDO INDICADOR (A) */}
          {hasIndicador ? (
            <G>
              <Path d="M 108 190 C 106 130 108 72 110 68 C 112 48 136 48 138 68 C 140 72 138 130 136 190 Z" fill="url(#skinGrad)" stroke={skinShadow} strokeWidth={3.5} strokeLinejoin="round" />
              <Path d="M 114 105 Q 123 110 132 105" fill="none" stroke={skinFold} strokeWidth={2} opacity={0.6} />
              <Path d="M 114 145 Q 123 150 132 145" fill="none" stroke={skinFold} strokeWidth={2} opacity={0.6} />

              <Circle cx={124} cy={65} r={23} fill={colors.indicador} stroke="#FFFFFF" strokeWidth={highlightFinger === 'indicador' ? 5 : 3.5} />
              <Circle cx={124} cy={65} r={23} fill="url(#badgeGlow)" />
            </G>
          ) : (
            <G>
              <Path d="M 108 190 C 106 158 138 158 136 190 Z" fill={skinShadow} stroke={skinFold} strokeWidth={3} />
            </G>
          )}

          {/* 5. DEDO MÉDIO (E) */}
          {hasMedio ? (
            <G>
              <Path d="M 140 185 C 138 120 140 48 142 42 C 144 22 168 22 170 42 C 172 48 170 120 168 185 Z" fill="url(#skinGrad)" stroke={skinShadow} strokeWidth={3.5} strokeLinejoin="round" />
              <Path d="M 146 80 Q 155 85 164 80" fill="none" stroke={skinFold} strokeWidth={2} opacity={0.6} />
              <Path d="M 146 130 Q 155 135 164 130" fill="none" stroke={skinFold} strokeWidth={2} opacity={0.6} />

              <Circle cx={156} cy={42} r={23} fill={colors.medio} stroke="#FFFFFF" strokeWidth={highlightFinger === 'medio' ? 5 : 3.5} />
              <Circle cx={156} cy={42} r={23} fill="url(#badgeGlow)" />
            </G>
          ) : (
            <G>
              <Path d="M 140 185 C 138 150 170 150 168 185 Z" fill={skinShadow} stroke={skinFold} strokeWidth={3} />
            </G>
          )}

          {/* 6. DEDO ANELAR (I) */}
          {hasAnelar ? (
            <G>
              <Path d="M 172 190 C 170 130 172 65 174 60 C 176 42 200 42 202 60 C 204 65 200 130 198 190 Z" fill="url(#skinGrad)" stroke={skinShadow} strokeWidth={3.5} strokeLinejoin="round" />
              <Path d="M 178 100 Q 187 105 194 100" fill="none" stroke={skinFold} strokeWidth={2} opacity={0.6} />
              <Path d="M 178 145 Q 187 150 194 145" fill="none" stroke={skinFold} strokeWidth={2} opacity={0.6} />

              <Circle cx={187} cy={62} r={23} fill={colors.anelar} stroke="#FFFFFF" strokeWidth={highlightFinger === 'anelar' ? 5 : 3.5} />
              <Circle cx={187} cy={62} r={23} fill="url(#badgeGlow)" />
            </G>
          ) : (
            <G>
              <Path d="M 172 190 C 170 158 200 158 198 190 Z" fill={skinShadow} stroke={skinFold} strokeWidth={3} />
            </G>
          )}

          {/* 7. DEDO MINDINHO (O) */}
          {hasMindinho ? (
            <G>
              <Path d="M 202 205 C 202 145 208 102 210 98 C 212 82 234 84 232 100 C 228 105 222 145 222 205 Z" fill="url(#skinGrad)" stroke={skinShadow} strokeWidth={3.5} strokeLinejoin="round" />
              <Path d="M 210 130 Q 218 135 224 131" fill="none" stroke={skinFold} strokeWidth={2} opacity={0.6} />

              <Circle cx={221} cy={98} r={21} fill={colors.mindinho} stroke="#FFFFFF" strokeWidth={highlightFinger === 'mindinho' ? 5 : 3.5} />
              <Circle cx={221} cy={98} r={21} fill="url(#badgeGlow)" />
            </G>
          ) : (
            <G>
              <Path d="M 202 205 C 200 174 224 174 222 205 Z" fill={skinShadow} stroke={skinFold} strokeWidth={3} />
            </G>
          )}

          {/* LINHAS DA PALMA */}
          <Path d="M 110 235 Q 150 265 200 240" fill="none" stroke={skinFold} strokeWidth={2.5} strokeLinecap="round" opacity={0.55} />
          <Path d="M 120 270 Q 160 295 210 265" fill="none" stroke={skinFold} strokeWidth={2.2} strokeLinecap="round" opacity={0.45} />
          <Path d="M 105 225 Q 125 285 150 325" fill="none" stroke={skinFold} strokeWidth={2.5} strokeLinecap="round" opacity={0.5} />
        </G>
      </Svg>

      {/* Camada de Botões Interativos por cima dos Badges para fácil toque */}
      {activeFingers.map((finger) => {
        const coord = badgeCoords[finger];
        const vowel = vowelsMap[finger] || '';
        const scale = size / 340;
        const left = (coord.cx * scale) - 24;
        const top = (coord.cy * scale) - 24;

        return (
          <TouchableOpacity
            key={finger}
            activeOpacity={0.7}
            style={[
              styles.touchBadge,
              {
                left,
                top,
                borderColor: highlightFinger === finger ? '#FFF' : 'transparent',
                borderWidth: highlightFinger === finger ? 2 : 0,
              },
            ]}
            onPress={() => onFingerPress && onFingerPress(finger, vowel)}
          >
            <Text style={styles.vowelText}>{vowel}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  touchBadge: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  vowelText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 22,
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});
