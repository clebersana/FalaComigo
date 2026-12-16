import React, { useRef } from 'react';
import Svg, { ClipPath, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { MouthPose } from './mouthPoses';
import { LensMouth, lensMouth, ringMouth, toothRow } from './mouthGeometry';

/**
 * Desenho da boquinha (lábios, dentes e língua) para cada pose.
 * Só a boca, sem rosto, para a atenção ir toda para o movimento. Os lábios seguem a forma de
 * verdade: arco de cupido no de cima, o de baixo mais cheio, cantos que afinam, com um pouco
 * de luz e sombra. Área de desenho: 200 x 200 (a geometria está em mouthGeometry.ts).
 */

const C = {
  edge: '#A5344A',
  line: '#862640',
  lipDeep: '#B13C52',
  cavity: '#5A1E2F',
  toothEdge: '#D9CCC1',
  tongueEdge: '#C9596E',
  tongueLine: '#C2506A',
  air: '#7CC4E8',
};

let instances = 0;

function Gradients({ u }: { u: string }) {
  return (
    <Defs>
      <LinearGradient id={`${u}up`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#D9606F" />
        <Stop offset="1" stopColor="#B33C53" />
      </LinearGradient>
      <LinearGradient id={`${u}lo`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#E77B8B" />
        <Stop offset="0.5" stopColor="#F08E9A" />
        <Stop offset="1" stopColor="#D9566B" />
      </LinearGradient>
      <LinearGradient id={`${u}ring`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#CC5066" />
        <Stop offset="0.55" stopColor="#E87584" />
        <Stop offset="1" stopColor="#F08F9B" />
      </LinearGradient>
      <LinearGradient id={`${u}cav`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#36101B" />
        <Stop offset="0.5" stopColor="#5A1E2F" />
        <Stop offset="1" stopColor="#7A2B3E" />
      </LinearGradient>
      <LinearGradient id={`${u}th`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#EFE2D8" />
        <Stop offset="0.25" stopColor="#FFFFFF" />
        <Stop offset="1" stopColor="#FAF1E8" />
      </LinearGradient>
      <LinearGradient id={`${u}tl`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#FFFFFF" />
        <Stop offset="0.65" stopColor="#F6ECE3" />
        <Stop offset="1" stopColor="#E6D8CC" />
      </LinearGradient>
      <LinearGradient id={`${u}tg`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#F7A0AC" />
        <Stop offset="1" stopColor="#D9697D" />
      </LinearGradient>
      <RadialGradient id={`${u}gl`} cx="0.5" cy="0.5" r="0.5">
        <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.6" />
        <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
      </RadialGradient>
    </Defs>
  );
}

const Gloss = ({ u, cx, cy, rx, ry, opacity = 1 }: { u: string; cx: number; cy: number; rx: number; ry: number; opacity?: number }) => (
  <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${u}gl)`} opacity={opacity} />
);

const Air = ({ x = 150, y = 102 }: { x?: number; y?: number }) => (
  <G stroke={C.air} strokeWidth={5} strokeLinecap="round">
    <Line x1={x} y1={y - 12} x2={x + 30} y2={y - 26} />
    <Line x1={x + 4} y1={y} x2={x + 38} y2={y} />
    <Line x1={x} y1={y + 12} x2={x + 30} y2={y + 26} />
  </G>
);

interface Teeth {
  up?: string[];
  down?: string[];
}

const TeethShapes = ({ u, teeth }: { u: string; teeth: Teeth }) => (
  <>
    {(teeth.down ?? []).map((d, i) => (
      <Path key={`d${i}`} d={d} fill={`url(#${u}tl)`} stroke={C.toothEdge} strokeWidth={1.1} strokeLinejoin="round" />
    ))}
    {(teeth.up ?? []).map((d, i) => (
      <Path key={`u${i}`} d={d} fill={`url(#${u}th)`} stroke={C.toothEdge} strokeWidth={1.1} strokeLinejoin="round" />
    ))}
  </>
);

interface LensSceneProps {
  u: string;
  m: LensMouth;
  teeth?: Teeth;
  tongue?: string;
  tongueLine?: string;
  /** Dentes por cima do lábio de baixo (F, V). */
  teethOverLip?: boolean;
  /** Mostra as dobrinhas do lábio de baixo. */
  creases?: boolean;
}

function LensScene({ u, m, teeth = {}, tongue, tongueLine, teethOverLip = false, creases = true }: LensSceneProps) {
  const open = m.opening !== '';
  const clipId = `${u}clip`;
  const lowerMid = (m.innerBottomY + m.outerBottomY) / 2;
  const lowerThick = m.outerBottomY - m.innerBottomY;
  const halfLip = Math.abs(m.right.x - m.left.x) / 2;

  return (
    <>
      {open && (
        <>
          <Defs>
            <ClipPath id={clipId}>
              <Path d={m.opening} />
            </ClipPath>
          </Defs>
          <Path d={m.opening} fill={`url(#${u}cav)`} />
          <G clipPath={`url(#${clipId})`}>
            {tongue ? <Path d={tongue} fill={`url(#${u}tg)`} stroke={C.tongueEdge} strokeWidth={1.2} strokeLinejoin="round" /> : null}
            {tongueLine ? <Path d={tongueLine} fill="none" stroke={C.tongueLine} strokeWidth={2} strokeLinecap="round" opacity={0.7} /> : null}
            {!teethOverLip && <TeethShapes u={u} teeth={teeth} />}
            {/* sombra suave embaixo do lábio de cima */}
            <Path d={m.topEdge} fill="none" stroke="#2A0A14" strokeWidth={16} opacity={0.12} />
            <Path d={m.topEdge} fill="none" stroke="#2A0A14" strokeWidth={8} opacity={0.16} />
          </G>
        </>
      )}

      <Path d={m.lowerLip} fill={`url(#${u}lo)`} stroke={C.edge} strokeWidth={1.7} strokeLinejoin="round" />

      {teethOverLip && (
        <>
          <Ellipse cx={100} cy={m.innerBottomY + 5} rx={Math.min(40, halfLip * 0.6)} ry={3.2} fill="#7A2335" opacity={0.14} />
          <TeethShapes u={u} teeth={teeth} />
        </>
      )}

      <Path d={m.upperLip} fill={`url(#${u}up)`} stroke={C.edge} strokeWidth={1.7} strokeLinejoin="round" />

      {/* a linha entre os lábios e a borda de dentro do lábio de cima, um pouco mais escura */}
      <Path d={m.topEdge} fill="none" stroke={C.line} strokeWidth={open ? 1.8 : 2.6} strokeLinecap="round" strokeLinejoin="round" opacity={open ? 0.55 : 0.95} />

      {/* cantos da boca */}
      <Ellipse cx={m.left.x + 3.5} cy={m.left.y} rx={4.5} ry={2.4} fill={C.line} opacity={0.4} />
      <Ellipse cx={m.right.x - 3.5} cy={m.right.y} rx={4.5} ry={2.4} fill={C.line} opacity={0.4} />

      {/* dobrinhas e brilho do lábio de baixo */}
      {creases && lowerThick > 14 && (
        <G stroke={C.lipDeep} strokeWidth={1.1} strokeLinecap="round" opacity={0.2}>
          {[-22, -11, 0, 11, 22].map((dx) => (
            <Line key={dx} x1={100 + dx} y1={m.innerBottomY + lowerThick * 0.3} x2={100 + dx * 0.9} y2={m.innerBottomY + lowerThick * 0.62} />
          ))}
        </G>
      )}
      <Gloss u={u} cx={100} cy={lowerMid - lowerThick * 0.08} rx={Math.min(34, halfLip * 0.5)} ry={Math.max(3.5, lowerThick * 0.2)} opacity={0.9} />
      <Gloss u={u} cx={100 - halfLip * 0.34} cy={(m.outerTopY + m.innerTopY) / 2 + 3} rx={Math.min(18, halfLip * 0.3)} ry={3} opacity={0.35} />
    </>
  );
}

interface RingSceneProps {
  u: string;
  outer: string;
  opening: string;
  cx: number;
  cy: number;
  rxOut: number;
  ryOut: number;
  rxIn: number;
  ryIn: number;
  innerCy: number;
  teeth?: Teeth;
  tongue?: string;
  wrinkles: number;
  wrinkleStart?: number;
  wrinkleEnd?: number;
}

function RingScene({ u, outer, opening, cx, cy, rxOut, ryOut, rxIn, ryIn, innerCy, teeth = {}, tongue, wrinkles, wrinkleStart = 0.22, wrinkleEnd = 0.72 }: RingSceneProps) {
  const clipId = `${u}clip`;
  const lines = Array.from({ length: wrinkles }).map((_, k) => {
    const angle = (k * 2 * Math.PI) / wrinkles + Math.PI / wrinkles;
    const at = (f: number) => ({
      x: cx + (rxIn + f * (rxOut - rxIn)) * Math.cos(angle),
      y: innerCy + (ryIn + f * (ryOut - ryIn)) * Math.sin(angle),
    });
    const a = at(wrinkleStart);
    const b = at(wrinkleEnd);
    return <Line key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
  });

  return (
    <>
      <Path d={outer} fill={`url(#${u}ring)`} stroke={C.edge} strokeWidth={1.9} strokeLinejoin="round" />
      <G stroke={C.lipDeep} strokeWidth={1.5} strokeLinecap="round" opacity={0.34}>
        {lines}
      </G>
      <Defs>
        <ClipPath id={clipId}>
          <Path d={opening} />
        </ClipPath>
      </Defs>
      <Path d={opening} fill={`url(#${u}cav)`} />
      <G clipPath={`url(#${clipId})`}>
        {tongue ? <Path d={tongue} fill={`url(#${u}tg)`} stroke={C.tongueEdge} strokeWidth={1.2} strokeLinejoin="round" /> : null}
        <TeethShapes u={u} teeth={teeth} />
        <Path d={opening} fill="none" stroke="#2A0A14" strokeWidth={10} opacity={0.2} />
      </G>
      {/* borda de dentro dos lábios */}
      <Path d={opening} fill="none" stroke={C.line} strokeWidth={2.2} opacity={0.7} />
      {/* onde os lábios se encontram, nos dois lados */}
      <Path d={`M ${cx - rxIn - 1} ${innerCy} L ${cx - rxOut + (rxOut - rxIn) * 0.35} ${innerCy + 1}`} stroke={C.line} strokeWidth={1.8} strokeLinecap="round" opacity={0.5} />
      <Path d={`M ${cx + rxIn + 1} ${innerCy} L ${cx + rxOut - (rxOut - rxIn) * 0.35} ${innerCy + 1}`} stroke={C.line} strokeWidth={1.8} strokeLinecap="round" opacity={0.5} />
      <Gloss u={u} cx={cx} cy={cy + ryOut - (ryOut - ryIn) * 0.45} rx={rxOut * 0.42} ry={Math.max(3.5, (ryOut - ryIn) * 0.22)} opacity={0.9} />
      <Gloss u={u} cx={cx - rxOut * 0.42} cy={cy - ryOut * 0.62} rx={rxOut * 0.2} ry={Math.max(3, (ryOut - ryIn) * 0.14)} opacity={0.4} />
    </>
  );
}

function poseShapes(pose: MouthPose, u: string): React.ReactNode {
  switch (pose) {
    case 'a': {
      // boca bem aberta: lábios esticados em volta de uma abertura alta
      const m = lensMouth({ hw: 60, cy: 104, openUp: 50, openDown: 48, roundIn: 0.9, upTop: 70, bow: 5, lowDown: 72, roundOut: 0.85 });
      const teeth = {
        up: toothRow({ edgeY: m.innerTopY - 4, dir: 1, widths: [19, 15, 12, 9], heights: [29, 28, 25, 20] }),
        down: toothRow({ edgeY: m.innerBottomY + 4, dir: -1, widths: [14, 12, 10], heights: [16, 15, 12] }),
      };
      return (
        <LensScene
          u={u}
          m={m}
          teeth={teeth}
          tongue="M 48 178 C 48 134 72 116 100 116 C 128 116 152 134 152 178 Z"
          tongueLine="M 100 126 L 100 152"
        />
      );
    }
    case 'e': {
      // meio sorriso, boca meio aberta
      const m = lensMouth({ hw: 74, cy: 102, openUp: 24, openDown: 28, roundIn: 0.25, upTop: 44, bow: 4.5, lowDown: 56, roundOut: 0.5, peak: 0.28 });
      const teeth = {
        up: toothRow({ edgeY: m.innerTopY - 4, dir: 1, widths: [18, 15, 13, 11, 9], heights: [22, 21, 19, 17, 14] }),
        down: toothRow({ edgeY: m.innerBottomY + 4, dir: -1, widths: [14, 12, 10, 9], heights: [14, 13, 11, 9] }),
      };
      return <LensScene u={u} m={m} teeth={teeth} tongue="M 52 152 C 56 120 78 108 100 108 C 122 108 144 120 148 152 Z" tongueLine="M 100 114 L 100 128" />;
    }
    case 'i': {
      // sorriso largo, dentes juntos
      const m = lensMouth({ hw: 84, cy: 98, openUp: 10, openDown: 14, roundIn: 0, upTop: 24, bow: 4, lowDown: 34, roundOut: 0.3, peak: 0.26 });
      const teeth = {
        up: toothRow({ edgeY: 84, dir: 1, widths: [19, 17, 15, 13, 11, 9, 7], heights: [16.5], radius: 3 }),
        down: toothRow({ edgeY: 117, dir: -1, widths: [17, 15, 13, 11, 9, 7], heights: [16.5], radius: 3 }),
      };
      return <LensScene u={u} m={m} teeth={teeth} creases={false} />;
    }
    case 'o': {
      // lábios redondos, projetados para frente
      const g = { cy: 102, rxOut: 54, ryOut: 64, rxIn: 36, ryIn: 43 };
      const r = ringMouth({ ...g, bow: 4 });
      return (
        <RingScene
          u={u}
          {...g}
          cx={100}
          outer={r.outer}
          opening={r.opening}
          innerCy={r.innerCy}
          teeth={{ up: toothRow({ edgeY: 54, dir: 1, widths: [13, 10], heights: [11, 9], radius: 4 }) }}
          tongue="M 66 164 C 70 134 86 126 100 126 C 114 126 130 134 134 164 Z"
          wrinkles={14}
        />
      );
    }
    case 'u': {
      // lábios em bico, pequenos e para frente
      const g = { cy: 102, rxOut: 40, ryOut: 42, rxIn: 13, ryIn: 7.5 };
      const r = ringMouth({ ...g, bow: 3 });
      return <RingScene u={u} {...g} cx={100} outer={r.outer} opening={r.opening} innerCy={r.innerCy} wrinkles={14} wrinkleStart={0.35} wrinkleEnd={0.85} />;
    }
    case 'fechada': {
      // P, B, M: lábios juntos
      const m = lensMouth({ hw: 76, cy: 100, openUp: 0, openDown: 0, roundIn: 0, upTop: 26, bow: 5, lowDown: 36, roundOut: 0.6, peak: 0.28, sag: 5 });
      return <LensScene u={u} m={m} />;
    }
    case 'lingua': {
      // N, T, D, L, R...: língua encostando atrás dos dentes de cima
      const m = lensMouth({ hw: 68, cy: 102, openUp: 28, openDown: 32, roundIn: 0.45, upTop: 48, bow: 4, lowDown: 58, roundOut: 0.6 });
      const teeth = { up: toothRow({ edgeY: m.innerTopY - 4, dir: 1, widths: [18, 15, 13, 10], heights: [22, 21, 18, 15] }) };
      return (
        <LensScene
          u={u}
          m={m}
          teeth={teeth}
          tongue="M 44 152 C 50 124 66 104 86 96 C 94 92 106 92 114 96 C 134 104 150 124 156 152 Z"
          tongueLine="M 100 100 L 100 126"
        />
      );
    }
    case 'dente_labio': {
      // F, V: dentes de cima apoiados no lábio de baixo
      const m = lensMouth({ hw: 68, cy: 92, openUp: 22, openDown: 8, roundIn: 0.3, upTop: 46, bow: 4, lowDown: 56, roundOut: 0.65 });
      const teeth = { up: toothRow({ edgeY: m.innerTopY - 4, dir: 1, widths: [14, 13, 12, 10], heights: [33, 32, 30, 26], radius: 5 }) };
      return <LensScene u={u} m={m} teeth={teeth} teethOverLip />;
    }
    case 'sorriso': {
      // S, Z: dentes juntos, ar passando
      const m = lensMouth({ hw: 70, cy: 100, openUp: 13, openDown: 15, roundIn: 0, upTop: 30, bow: 4, lowDown: 40, roundOut: 0.35 });
      const teeth = {
        up: toothRow({ edgeY: 84, dir: 1, widths: [17, 15, 13, 11, 9, 7], heights: [17], radius: 3 }),
        down: toothRow({ edgeY: 118, dir: -1, widths: [15, 13, 11, 9, 7], heights: [17], radius: 3 }),
      };
      return (
        <>
          <G transform="translate(-14 0)">
            <LensScene u={u} m={m} teeth={teeth} creases={false} />
          </G>
          <Air x={158} y={102} />
        </>
      );
    }
    case 'bico': {
      // CH, J: lábios para frente e ar passando
      const g = { cy: 100, rxOut: 46, ryOut: 38, rxIn: 21, ryIn: 10 };
      const r = ringMouth({ ...g, bow: 3 });
      return (
        <>
          <G transform="translate(-16 0)">
            <RingScene
              u={u}
              {...g}
              cx={100}
              outer={r.outer}
              opening={r.opening}
              innerCy={r.innerCy}
              teeth={{ up: toothRow({ edgeY: 86, dir: 1, widths: [9, 8], heights: [9, 8], radius: 3 }) }}
              wrinkles={10}
            />
          </G>
          <Air x={140} y={102} />
        </>
      );
    }
    default:
      return null;
  }
}

export interface BoquinhaProps {
  pose: MouthPose;
  size?: number;
}

export const Boquinha = React.memo(function Boquinha({ pose, size = 100 }: BoquinhaProps) {
  // Cada desenho tem os seus próprios nomes de degradê e recorte: vários ficam na tela ao mesmo tempo.
  const idRef = useRef<string | null>(null);
  if (idRef.current === null) {
    instances += 1;
    idRef.current = `bq${instances}`;
  }
  const u = idRef.current;
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Gradients u={u} />
      {poseShapes(pose, u)}
    </Svg>
  );
});

export default Boquinha;

