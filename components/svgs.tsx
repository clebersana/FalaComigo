import React from 'react';
import Svg, { Path, Circle, Rect, Ellipse, G } from 'react-native-svg';

interface SvgProps {
  size?: number;
}

export const renderItemSvg = (
  key: string, 
  size: number = 80, 
  customProps: { fill?: string; stroke?: string; strokeWidth?: number } = {}
): React.ReactNode => {
  switch (key) {
    case 'oval':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Ellipse cx={50} cy={50} rx={45} ry={30} fill={customProps.fill || '#CCC'} />
          {customProps.stroke && <Ellipse cx={50} cy={50} rx={45} ry={30} stroke={customProps.stroke} strokeWidth={customProps.strokeWidth} fill="none" />}
        </Svg>
      );
    case 'rosto':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Circle cx={50} cy={50} r={45} fill={customProps.fill || '#CCC'} />
          <Circle cx={35} cy={40} r={5} fill="#FFF" />
          <Circle cx={65} cy={40} r={5} fill="#FFF" />
          <Path d="M30 65 Q50 85 70 65" fill="none" stroke="#FFF" strokeWidth={6} strokeLinecap="round" />
          {customProps.stroke && <Circle cx={50} cy={50} r={45} stroke={customProps.stroke} strokeWidth={customProps.strokeWidth} fill="none" />}
        </Svg>
      );
    case 'hexagono':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M25 10 L75 10 L95 50 L75 90 L25 90 L5 50 Z" fill={customProps.fill || '#CCC'} stroke={customProps.stroke || 'none'} strokeWidth={customProps.strokeWidth || 0} strokeLinejoin="round" />
        </Svg>
      );
    case 'losango':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50 5 L95 50 L50 95 L5 50 Z" fill={customProps.fill || '#CCC'} stroke={customProps.stroke || 'none'} strokeWidth={customProps.strokeWidth || 0} strokeLinejoin="round" />
        </Svg>
      );
    case 'cruz':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M35 15 L65 15 L65 35 L85 35 L85 65 L65 65 L65 85 L35 85 L35 65 L15 65 L15 35 L35 35 Z" fill={customProps.fill || '#CCC'} stroke={customProps.stroke || 'none'} strokeWidth={customProps.strokeWidth || 0} strokeLinejoin="round" />
        </Svg>
      );
    case 'lua':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M70 10 C20 10 20 90 70 90 C40 70 40 30 70 10 Z" fill={customProps.fill || '#CCC'} stroke={customProps.stroke || 'none'} strokeWidth={customProps.strokeWidth || 0} strokeLinejoin="round" />
        </Svg>
      );
    case 'gota':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50 10 C50 10 90 55 75 80 C65 95 35 95 25 80 C10 55 50 10 50 10 Z" fill={customProps.fill || '#CCC'} stroke={customProps.stroke || 'none'} strokeWidth={customProps.strokeWidth || 0} strokeLinejoin="round" />
        </Svg>
      );
    case 'flor':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M 50 35 C 75 10 95 40 65 50 C 95 60 75 90 50 65 C 25 90 5 60 35 50 C 5 40 25 10 50 35 Z" fill={customProps.fill || '#CCC'} stroke={customProps.stroke || 'none'} strokeWidth={customProps.strokeWidth || 0} strokeLinejoin="round" />
          <Circle cx={50} cy={50} r={12} fill="#FFF" opacity={0.3} />
        </Svg>
      );
    case 'seta':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50 10 L85 45 L65 45 L65 90 L35 90 L35 45 L15 45 Z" fill={customProps.fill || '#CCC'} stroke={customProps.stroke || 'none'} strokeWidth={customProps.strokeWidth || 0} strokeLinejoin="round" />
        </Svg>
      );
    // === FRUTAS ===
    case 'morango':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50,32 C31,32 17,47 15,60 C12,76 23,93 50,96 C77,93 88,76 85,60 C83,47 69,32 50,32 Z" fill="#D64545" />
          <Path d="M50,32 C64,32 76,42 81,54 C70,48 60,45 50,45 C40,45 30,48 19,54 C24,42 36,32 50,32 Z" fill="#C93A3A" opacity={0.35} />
          <G fill="#5FA858">
            <Path d="M50,33 Q45,16 50,6 Q55,16 50,33 Z" />
            <Path d="M50,33 Q45,16 50,6 Q55,16 50,33 Z" transform="rotate(38 50 33)" />
            <Path d="M50,33 Q45,16 50,6 Q55,16 50,33 Z" transform="rotate(76 50 33)" />
            <Path d="M50,33 Q45,16 50,6 Q55,16 50,33 Z" transform="rotate(-38 50 33)" />
            <Path d="M50,33 Q45,16 50,6 Q55,16 50,33 Z" transform="rotate(-76 50 33)" />
          </G>
          <G fill="#F7E6B8">
            <Ellipse cx={36} cy={52} rx={2} ry={3.2} transform="rotate(-20 36 52)" />
            <Ellipse cx={50} cy={47} rx={2} ry={3.2} />
            <Ellipse cx={64} cy={53} rx={2} ry={3.2} transform="rotate(20 64 53)" />
            <Ellipse cx={28} cy={66} rx={2} ry={3.2} transform="rotate(-25 28 66)" />
            <Ellipse cx={43} cy={64} rx={2} ry={3.2} transform="rotate(-8 43 64)" />
            <Ellipse cx={58} cy={65} rx={2} ry={3.2} transform="rotate(10 58 65)" />
            <Ellipse cx={71} cy={68} rx={2} ry={3.2} transform="rotate(25 71 68)" />
            <Ellipse cx={37} cy={79} rx={2} ry={3.2} transform="rotate(-15 37 79)" />
            <Ellipse cx={52} cy={82} rx={2} ry={3.2} />
            <Ellipse cx={65} cy={79} rx={2} ry={3.2} transform="rotate(15 65 79)" />
          </G>
        </Svg>
      );
    case 'banana':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M24,84 Q11,50 32,17 Q44,3 68,8" fill="none" stroke="#EAC54F" strokeWidth={22} strokeLinecap="round" />
          <Path d="M24,84 Q11,50 32,17 Q44,3 68,8" fill="none" stroke="#D9B23E" strokeWidth={3} strokeLinecap="round" opacity={0.55} transform="translate(-2,3)" />
          <Ellipse cx={70} cy={7} rx={5.5} ry={4.2} fill="#8A6A3E" transform="rotate(35 70 7)" />
          <Ellipse cx={21} cy={87} rx={3} ry={2.4} fill="#7A5A3A" transform="rotate(-20 21 87)" />
        </Svg>
      );
    case 'uva':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50,6 Q54,14 50,22" fill="none" stroke="#7A5A3A" strokeWidth={3} strokeLinecap="round" />
          <Path d="M50,10 Q60,4 68,10 Q62,16 50,10 Z" fill="#6FA968" />
          <G stroke="#7A5A3A" strokeWidth={1.6} fill="none" opacity={0.6}>
            <Path d="M50,20 L38,36" />
            <Path d="M50,20 L60,34" />
            <Path d="M50,20 L48,52" />
          </G>
          <G>
            <Circle cx={38} cy={38} r={11} fill="#8B6BAF" />
            <Circle cx={60} cy={36} r={11} fill="#8B6BAF" />
            <Circle cx={49} cy={53} r={11} fill="#8B6BAF" />
            <Circle cx={29} cy={60} r={11} fill="#8B6BAF" />
            <Circle cx={67} cy={58} r={11} fill="#8B6BAF" />
            <Circle cx={46} cy={76} r={11} fill="#8B6BAF" />
            <Circle cx={61} cy={76} r={10} fill="#8B6BAF" />
          </G>
          <G fill="#B79AD1" opacity={0.7}>
            <Ellipse cx={35} cy={34} rx={3} ry={2.2} />
            <Ellipse cx={57} cy={32} rx={3} ry={2.2} />
            <Ellipse cx={46} cy={49} rx={3} ry={2.2} />
            <Ellipse cx={26} cy={56} rx={3} ry={2.2} />
            <Ellipse cx={64} cy={54} rx={3} ry={2.2} />
            <Ellipse cx={43} cy={72} rx={3} ry={2.2} />
            <Ellipse cx={58} cy={72} rx={2.6} ry={2} />
          </G>
        </Svg>
      );
    case 'maca':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Circle cx={35} cy={58} r={28} fill="#D0453F" />
          <Circle cx={65} cy={58} r={28} fill="#D0453F" />
          <Rect x={47} y={14} width={6} height={16} rx={3} fill="#7A5A3A" transform="rotate(-8 50 22)" />
          <Path d="M53,20 Q64,14 72,20 Q64,24 53,20 Z" fill="#6FA968" />
          <Ellipse cx={42} cy={46} rx={6} ry={10} fill="#E8756E" opacity={0.6} />
        </Svg>
      );
    case 'pera':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Circle cx={50} cy={42} r={18} fill="#9BC46E" />
          <Circle cx={50} cy={66} r={28} fill="#9BC46E" />
          <Rect x={47} y={10} width={5} height={16} rx={2.5} fill="#7A5A3A" />
          <Path d="M52,14 Q62,8 70,14 Q62,18 52,14 Z" fill="#6FA968" />
          <Ellipse cx={40} cy={58} rx={5} ry={9} fill="#C3DE9C" opacity={0.6} />
        </Svg>
      );
    case 'laranja':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Circle cx={50} cy={55} r={32} fill="#E8923D" />
          <Rect x={47} y={16} width={5} height={12} rx={2.5} fill="#7A5A3A" />
          <Path d="M52,18 Q62,12 70,18 Q62,22 52,18 Z" fill="#6FA968" />
          <G fill="#D47F2E" opacity={0.5}>
            <Circle cx={38} cy={45} r={1.6} />
            <Circle cx={50} cy={38} r={1.6} />
            <Circle cx={62} cy={46} r={1.6} />
            <Circle cx={42} cy={60} r={1.6} />
            <Circle cx={58} cy={62} r={1.6} />
            <Circle cx={50} cy={70} r={1.6} />
          </G>
          <Ellipse cx={40} cy={45} rx={6} ry={10} fill="#F4B871" opacity={0.6} />
        </Svg>
      );
    case 'limao':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Ellipse cx={50} cy={55} rx={28} ry={32} fill="#AECB57" />
          <Ellipse cx={50} cy={20} rx={4} ry={3} fill="#7FA33E" />
          <Ellipse cx={40} cy={42} rx={6} ry={10} fill="#CBE28C" opacity={0.6} />
        </Svg>
      );
    case 'abacaxi':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Ellipse cx={50} cy={62} rx={26} ry={32} fill="#E8C24C" />
          <G stroke="#C79A34" strokeWidth={1.3} opacity={0.55}>
            <Path d="M28,45 L72,45" />
            <Path d="M25,60 L75,60" />
            <Path d="M28,78 L72,78" />
            <Path d="M40,32 L40,90" />
            <Path d="M60,32 L60,90" />
          </G>
          <G fill="#6FA968">
            <Path d="M50,30 L42,6 L50,14 L58,6 Z" />
            <Path d="M50,30 L34,10 L46,16 Z" />
            <Path d="M50,30 L66,10 L54,16 Z" />
          </G>
        </Svg>
      );

    // === VEGETAIS ===
    case 'cenoura':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50,30 L62,85 Q50,95 38,85 Z" fill="#E8923D" />
          <G stroke="#D47F2E" strokeWidth={1.2} opacity={0.5}>
            <Path d="M44,45 L46,50" />
            <Path d="M56,50 L54,55" />
            <Path d="M43,60 L45,65" />
            <Path d="M57,65 L55,70" />
          </G>
          <G stroke="#6FA968" strokeWidth={4} fill="none" strokeLinecap="round">
            <Path d="M50,30 Q45,15 38,8" />
            <Path d="M50,30 Q50,12 50,5" />
            <Path d="M50,30 Q55,15 62,8" />
          </G>
        </Svg>
      );
    case 'tomate':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Circle cx={50} cy={58} r={32} fill="#D6453D" />
          <Ellipse cx={38} cy={46} rx={7} ry={11} fill="#E67A70" opacity={0.6} />
          <G fill="#5FA858">
            <Path d="M50,28 L44,16 L50,20 L56,16 Z" />
            <Path d="M50,28 L38,20 L46,24 Z" />
            <Path d="M50,28 L62,20 L54,24 Z" />
          </G>
        </Svg>
      );
    case 'alface':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50,20 C25,20 12,40 15,60 C18,82 35,92 50,90 C65,92 82,82 85,60 C88,40 75,20 50,20 Z" fill="#8FC26B" />
          <Path d="M50,28 C32,28 22,44 24,60 C26,78 38,86 50,84 C62,86 74,78 76,60 C78,44 68,28 50,28 Z" fill="#A3D17E" />
          <G stroke="#7DAE5C" strokeWidth={1.5} fill="none" opacity={0.5}>
            <Path d="M50,32 Q45,55 50,82" />
            <Path d="M56,32 Q64,55 56,82" />
            <Path d="M44,32 Q36,55 44,82" />
          </G>
        </Svg>
      );
    case 'pepino':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M20,50 Q20,30 40,26 L70,32 Q82,36 80,50 Q82,64 70,68 L40,74 Q20,70 20,50 Z" fill="#7FAE6E" />
          <G fill="#6B9A5A" opacity={0.5}>
            <Circle cx={35} cy={42} r={1.8} />
            <Circle cx={48} cy={38} r={1.8} />
            <Circle cx={60} cy={40} r={1.8} />
            <Circle cx={40} cy={58} r={1.8} />
            <Circle cx={55} cy={60} r={1.8} />
            <Circle cx={65} cy={55} r={1.8} />
          </G>
          <Ellipse cx={38} cy={42} rx={6} ry={10} fill="#A3C98F" opacity={0.5} transform="rotate(-15 38 42)" />
        </Svg>
      );
    case 'berinjela':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50,30 C30,30 20,48 22,66 C24,86 36,94 50,94 C64,94 76,86 78,66 C80,48 70,30 50,30 Z" fill="#7B5A9E" />
          <Ellipse cx={38} cy={50} rx={7} ry={12} fill="#9B7DBC" opacity={0.6} />
          <G fill="#5FA858">
            <Path d="M50,30 L40,18 L50,23 L60,18 Z" />
            <Path d="M50,30 L34,23 L44,27 Z" />
            <Path d="M50,30 L66,23 L56,27 Z" />
          </G>
          <Rect x={47} y={16} width={5} height={10} rx={2.5} fill="#5FA858" />
        </Svg>
      );
    case 'abobora':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Circle cx={50} cy={58} r={34} fill="#E0862E" />
          <G stroke="#C06F1F" strokeWidth={2} opacity={0.5} fill="none">
            <Path d="M50,24 Q38,58 50,92" />
            <Path d="M50,24 Q62,58 50,92" />
            <Path d="M50,24 Q28,58 33,88" />
            <Path d="M50,24 Q72,58 67,88" />
          </G>
          <Rect x={46} y={14} width={8} height={12} rx={3} fill="#7A5A3A" transform="rotate(-10 50 20)" />
        </Svg>
      );
    case 'cebola':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50,26 C32,26 22,42 22,58 C22,78 34,92 50,92 C66,92 78,78 78,58 C78,42 68,26 50,26 Z" fill="#F2ECD8" />
          <G stroke="#D8CBA8" strokeWidth={1.4} opacity={0.6} fill="none">
            <Path d="M50,28 Q44,58 50,90" />
            <Path d="M50,28 Q56,58 50,90" />
          </G>
          <Path d="M50,26 L46,14 M50,26 L50,12 M50,26 L54,14" stroke="#C4A876" strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case 'brocolis':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Rect x={42} y={60} width={16} height={30} rx={6} fill="#C8D9A8" />
          <G fill="#5C9450">
            <Circle cx={50} cy={42} r={22} />
            <Circle cx={32} cy={52} r={14} />
            <Circle cx={68} cy={52} r={14} />
            <Circle cx={38} cy={30} r={12} />
            <Circle cx={62} cy={30} r={12} />
          </G>
          <G fill="#6FA968" opacity={0.6}>
            <Circle cx={45} cy={36} r={3} />
            <Circle cx={58} cy={34} r={3} />
            <Circle cx={50} cy={48} r={3} />
            <Circle cx={36} cy={48} r={3} />
            <Circle cx={64} cy={46} r={3} />
          </G>
        </Svg>
      );
    // === FORMAS (com custom props para cor) ===
    case 'circulo':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Circle cx={50} cy={50} r={40} fill={customProps?.fill || '#E5E5E5'} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} />
        </Svg>
      );
    case 'triangulo':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50,10 L92,86 L8,86 Z" fill={customProps?.fill || '#E5E5E5'} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} />
        </Svg>
      );
    case 'quadrado':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Rect x={14} y={14} width={72} height={72} rx={10} fill={customProps?.fill || '#E5E5E5'} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} />
        </Svg>
      );
    case 'retangulo':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Rect x={6} y={22} width={88} height={56} rx={10} fill={customProps?.fill || '#E5E5E5'} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} />
        </Svg>
      );
    case 'coracao':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50,93 C18,67 3,45 3,29 C3,13 20,3 33,12 C42,18 47,25 50,32 C53,25 58,18 67,12 C80,3 97,13 97,29 C97,45 82,67 50,93 Z" fill={customProps?.fill || '#E5E5E5'} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} />
        </Svg>
      );
    case 'estrela':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50,8 L60,36 L90,37 L66,55 L75,84 L50,67 L25,84 L34,55 L10,37 L40,36 Z" fill={customProps?.fill || '#E5E5E5'} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} />
        </Svg>
      );
    case 'nuvem':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M18,64 C6,64 4,46 17,42 C14,24 38,16 50,30 C56,16 80,18 83,36 C97,36 97,56 83,58 C86,66 68,68 62,61 C55,69 28,69 23,61 C18,63 18,64 18,64 Z" fill={customProps?.fill || '#E5E5E5'} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} />
        </Svg>
      );
    case 'oval':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Ellipse cx={50} cy={50} rx={40} ry={30} fill={customProps?.fill || '#E5E5E5'} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} />
        </Svg>
      );
    case 'rosto':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50,10 C68,10 80,22 80,42 C85,48 85,65 78,72 C74,85 62,92 50,92 C38,92 26,85 22,72 C15,65 15,48 20,42 C20,22 32,10 50,10 Z" fill={customProps?.fill || '#E5E5E5'} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} />
        </Svg>
      );
    // === ROUPAS ===
    case 'manequim':
      return (
        <Svg viewBox="0 0 100 200" width={size} height={size * 2}>
          {/* Orelhas */}
          <Circle cx={27} cy={45} r={5} fill="#FAD1A8" stroke="#C59B76" strokeWidth={1.5} />
          <Circle cx={73} cy={45} r={5} fill="#FAD1A8" stroke="#C59B76" strokeWidth={1.5} />
          
          {/* Cabeça */}
          <Circle cx={50} cy={42} r={23} fill="#FAD1A8" stroke="#C59B76" strokeWidth={1.5} />
          
          {/* Cabelo Base */}
          <Path d="M 27 48 C 22 25 35 15 50 15 C 65 15 78 25 73 48 C 80 40 75 18 50 16 C 25 18 20 40 27 48 Z" fill="#6B4423" />
          <Path d="M 27 43 C 25 15 40 10 50 10 C 65 10 75 15 73 43 C 65 7 35 7 27 43 Z" fill="#6B4423" />
          {/* Franjas do cabelo */}
          <Path d="M 35 18 Q 50 25 68 35 Q 60 20 45 16 Z" fill="#6B4423" />
          <Path d="M 28 35 Q 35 25 45 28 Q 35 20 28 35 Z" fill="#6B4423" />
          
          {/* Olhos e Bochechas */}
          <Circle cx={40} cy={43} r={2.5} fill="#4A2F1D" />
          <Circle cx={60} cy={43} r={2.5} fill="#4A2F1D" />
          <Ellipse cx={32} cy={48} rx={3.5} ry={2} fill="#FFA38E" opacity={0.6} />
          <Ellipse cx={68} cy={48} rx={3.5} ry={2} fill="#FFA38E" opacity={0.6} />
          
          {/* Boca (Sorriso) */}
          <Path d="M 45 52 Q 50 56 55 52" stroke="#A67B54" strokeWidth={1.5} fill="none" strokeLinecap="round" />
          
          {/* Pescoço */}
          <Rect x={44} y={63} width={12} height={10} fill="#FAD1A8" stroke="#C59B76" strokeWidth={1.5} />
          
          {/* Braços (Por trás das roupas) */}
          <Path d="M 33 72 Q 18 100 15 115 C 13 123 20 126 23 120 C 25 125 32 125 33 115 Q 30 95 38 75 Z" fill="#FAD1A8" stroke="#C59B76" strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M 67 72 Q 82 100 85 115 C 87 123 80 126 77 120 C 75 125 68 125 67 115 Q 70 95 62 75 Z" fill="#FAD1A8" stroke="#C59B76" strokeWidth={1.5} strokeLinejoin="round" />
          
          {/* Pernas */}
          <Path d="M 35 130 L 32 182 L 43 182 L 46 130 Z" fill="#FAD1A8" stroke="#C59B76" strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M 65 130 L 68 182 L 57 182 L 54 130 Z" fill="#FAD1A8" stroke="#C59B76" strokeWidth={1.5} strokeLinejoin="round" />
          
          {/* Pés Descalços */}
          <Path d="M 32 178 C 20 178 18 193 30 193 L 45 193 C 47 193 47 178 43 178 Z" fill="#FAD1A8" stroke="#C59B76" strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M 68 178 C 80 178 82 193 70 193 L 55 193 C 53 193 53 178 57 178 Z" fill="#FAD1A8" stroke="#C59B76" strokeWidth={1.5} strokeLinejoin="round" />
          
          {/* Regata (Top base) */}
          <Path d="M 32 72 Q 50 90 68 72 L 72 118 L 28 118 Z" fill="#FFFFFF" stroke="#D3D3D3" strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M 30 72 Q 50 85 70 72" fill="none" stroke="#D3D3D3" strokeWidth={1.5} />
          
          {/* Calção (Bottom base) */}
          <Path d="M 28 118 L 72 118 L 72 142 L 55 142 L 50 134 L 45 142 L 28 142 Z" fill="#FFFFFF" stroke="#D3D3D3" strokeWidth={1.5} strokeLinejoin="round" />
          <Path d="M 28 126 L 72 126" stroke="#D3D3D3" strokeWidth={1.5} opacity={0.5} />
        </Svg>
      );
    case 'chapeu':
      return (
        <Svg viewBox="0 0 100 200" width={size} height={size * 2}>
          <Path d="M25,28 C25,5 75,5 75,28 Z" fill={customProps.fill || "#DD8C8C"} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} />
          <Rect x={20} y={23} width={60} height={10} rx={4} fill={customProps.fill || "#DD8C8C"} opacity={0.8} />
          <Circle cx={50} cy={8} r={6} fill="#FFF" opacity={0.8} />
        </Svg>
      );
    case 'camisa':
      return (
        <Svg viewBox="0 0 100 200" width={size} height={size * 2}>
           <Path d="M31 72 Q 50 85 69 72 L 85 92 Q 88 97 82 102 L 69 82 L 69 122 C 69 126 31 126 31 122 L 31 82 L 18 102 Q 12 97 15 92 Z" fill={customProps.fill || "#5A9AD8"} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} strokeLinejoin="round" />
           <Path d="M40 73 Q 50 83 60 73" fill="none" stroke="#FFF" strokeWidth={2} strokeLinecap="round" opacity={0.4} />
        </Svg>
      );
    case 'colete':
      return (
        <Svg viewBox="0 0 100 200" width={size} height={size * 2}>
           <Path d="M 34 72 L 50 95 L 66 72 L 69 123 L 50 115 L 31 123 Z" fill={customProps.fill || "#765C45"} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} strokeLinejoin="round" />
           <Path d="M40 72 L 50 88 L 60 72" fill="none" stroke="#FFF" strokeWidth={2} opacity={0.3} strokeLinejoin="round" />
           <Path d="M50 95 L 50 115" stroke="#333" strokeWidth={2} opacity={0.4} strokeLinecap="round" />
           <Circle cx={50} cy={100} r={2} fill="#333" />
           <Circle cx={50} cy={110} r={2} fill="#333" />
        </Svg>
      );
    case 'casaco':
      return (
        <Svg viewBox="0 0 100 200" width={size} height={size * 2}>
           <Path d="M 30 72 Q 50 82 70 72 L 87 105 Q 90 110 82 114 L 70 90 L 70 125 C 70 128 30 128 30 125 L 30 90 L 18 114 Q 10 110 13 105 Z" fill={customProps.fill || "#9E6666"} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} strokeLinejoin="round" />
           <Path d="M44 75 L 44 125" stroke="#FFF" strokeWidth={2} opacity={0.4} strokeDasharray="4 4" />
           <Path d="M56 75 L 56 125" stroke="#FFF" strokeWidth={2} opacity={0.4} strokeDasharray="4 4" />
        </Svg>
      );
    case 'calca':
      return (
        <Svg viewBox="0 0 100 200" width={size} height={size * 2}>
          <Path d="M32,100 C50,100 50,100 68,100 L71,165 C71,170 58,170 58,165 L55,130 Q50,120 45,130 L42,165 C42,170 29,170 29,165 Z" fill={customProps.fill || "#3D6F9E"} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} strokeLinejoin="round" />
          <Path d="M40,105 Q50,110 60,105" fill="none" stroke="#FFF" strokeWidth={2} opacity={0.4} strokeLinecap="round" />
        </Svg>
      );
    case 'luvas':
      return (
        <Svg viewBox="0 0 100 200" width={size} height={size * 2}>
          {/* Luva esquerda */}
          <Path d="M15,95 C5,105 10,125 25,125 C35,125 35,110 32,100 C35,105 40,95 35,90 Z" fill={customProps.fill || "#8B5061"} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} strokeLinejoin="round" />
          <Rect x={12} y={120} width={18} height={8} rx={2} fill="#FFF" opacity={0.4} />
          {/* Luva direita */}
          <Path d="M85,95 C95,105 90,125 75,125 C65,125 65,110 68,100 C65,105 60,95 65,90 Z" fill={customProps.fill || "#8B5061"} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} strokeLinejoin="round" />
          <Rect x={70} y={120} width={18} height={8} rx={2} fill="#FFF" opacity={0.4} />
        </Svg>
      );
    case 'meias':
      return (
        <Svg viewBox="0 0 100 200" width={size} height={size * 2}>
          <Path d="M30,150 L42,150 L38,185 C38,195 20,195 18,185 Z" fill={customProps.fill || "#E5E5E5"} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} strokeLinejoin="round" />
          <Path d="M28,155 L41,155" stroke="#FFF" strokeWidth={3} opacity={0.6} />
          <Path d="M26,162 L40,162" stroke="#FFF" strokeWidth={3} opacity={0.6} />
          
          <Path d="M70,150 L58,150 L62,185 C62,195 80,195 82,185 Z" fill={customProps.fill || "#E5E5E5"} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} strokeLinejoin="round" />
          <Path d="M72,155 L59,155" stroke="#FFF" strokeWidth={3} opacity={0.6} />
          <Path d="M74,162 L60,162" stroke="#FFF" strokeWidth={3} opacity={0.6} />
        </Svg>
      );
    case 'sapatos':
      return (
        <Svg viewBox="0 0 100 200" width={size} height={size * 2}>
          {/* Sapato esquerdo */}
          <Path d="M25,170 C10,170 10,190 28,195 C43,198 48,185 45,175 C40,170 30,170 25,170 Z" fill={customProps.fill || "#C74242"} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} strokeLinejoin="round" />
          <Path d="M10,185 C14,198 38,198 43,192 C42,188 12,188 10,185 Z" fill="#FFF" opacity={0.8} />
          <Circle cx={27} cy={178} r={3} fill="#FFF" opacity={0.9} />
          
          {/* Sapato direito */}
          <Path d="M75,170 C90,170 90,190 72,195 C57,198 52,185 55,175 C60,170 70,170 75,170 Z" fill={customProps.fill || "#C74242"} stroke={customProps?.stroke || 'none'} strokeWidth={customProps?.strokeWidth || 0} strokeLinejoin="round" />
          <Path d="M90,185 C86,198 62,198 57,192 C58,188 88,188 90,185 Z" fill="#FFF" opacity={0.8} />
          <Circle cx={73} cy={178} r={3} fill="#FFF" opacity={0.9} />
        </Svg>
      );
    // === CLIMA E OBJETOS DA SALA ===
    case 'sol':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Circle cx={50} cy={50} r={28} fill="#F9D71C" />
          <Path d="M50,15 L50,6 M50,94 L50,85 M15,50 L6,50 M94,50 L85,50 M25,25 L16,16 M84,84 L75,75 M75,25 L84,16 M25,75 L16,84" stroke="#F9A01C" strokeWidth={5} strokeLinecap="round" />
        </Svg>
      );
    case 'nuvem-chuva':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M22,60 C10,60 10,42 22,40 C20,24 40,16 50,28 C56,16 80,18 82,34 C95,34 95,60 82,60 Z" fill="#8EA1B5" />
          <Path d="M30,68 L26,82 M45,72 L41,86 M60,68 L56,82 M75,72 L71,86" stroke="#509BEA" strokeWidth={4} strokeLinecap="round" opacity={0.8} />
        </Svg>
      );
    case 'guarda-chuva':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
          <Path d="M50,45 L50,85 C50,95 40,95 38,85" fill="none" stroke="#68544A" strokeWidth={5} strokeLinecap="round" />
          <Path d="M10,50 C10,12 90,12 90,50 Z" fill="#D64545" />
          <Path d="M30,50 C30,22 70,22 70,50 Z" fill="#F4D957" />
          <Path d="M43,50 C43,32 57,32 57,50 Z" fill="#3D6F9E" />
          <Path d="M50,12 L50,6" stroke="#68544A" strokeWidth={4} strokeLinecap="round" />
        </Svg>
      );
    case 'oculos':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
           <Path d="M8,48 C8,48 50,42 92,48" fill="none" stroke="#2B2B2B" strokeWidth={5} strokeLinecap="round" />
           <Path d="M25,48 C10,48 10,75 25,75 C45,75 45,48 25,48 Z" fill="#1C1C1C" stroke="#2B2B2B" strokeWidth={4} />
           <Path d="M75,48 C55,48 55,75 75,75 C90,75 90,48 75,48 Z" fill="#1C1C1C" stroke="#2B2B2B" strokeWidth={4} />
           <Path d="M12,48 L5,35 M88,48 L95,35" stroke="#2B2B2B" strokeWidth={4} strokeLinecap="round" />
           <Path d="M18,54 Q25,52 30,58" fill="none" stroke="#FFFFFF" strokeWidth={2} opacity={0.4} strokeLinecap="round" />
           <Path d="M68,54 Q75,52 80,58" fill="none" stroke="#FFFFFF" strokeWidth={2} opacity={0.4} strokeLinecap="round" />
        </Svg>
      );
    case 'pijama':
      return (
        <Svg viewBox="0 0 100 100" width={size} height={size}>
           <Path d="M30,22 L50,30 L70,22 L88,45 L78,55 L70,45 L70,88 C70,92 30,92 30,88 L30,45 L22,55 L12,45 Z" fill="#75BBE2" stroke="#4886AA" strokeWidth={2.5} strokeLinejoin="round" />
           <Path d="M40,26 L50,42 L60,26" fill="none" stroke="#4886AA" strokeWidth={3} strokeLinejoin="round" />
           <G stroke="#FFF" strokeWidth={2} opacity={0.6}>
               <Circle cx={25} cy={65} r={3} fill="#FFF" />
               <Circle cx={42} cy={75} r={3} fill="#FFF" />
               <Circle cx={58} cy={55} r={3} fill="#FFF" />
               <Circle cx={75} cy={65} r={3} fill="#FFF" />
               <Circle cx={50} cy={85} r={3} fill="#FFF" />
               <Circle cx={40} cy={50} r={2} fill="#FFF" />
           </G>
        </Svg>
      );
    default:
      return null;
  }
};
