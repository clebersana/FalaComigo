/**
 * Geometria das boquinhas: funções puras que devolvem o "d" de cada forma (lábios, abertura,
 * dentes). Área de desenho 200 x 200, boca centrada em x = 100.
 *
 * Os lábios de verdade não são um anel de espessura igual: o de cima tem o "arco de cupido"
 * (dois picos e uma covinha no meio), o de baixo é mais cheio, e os dois afinam até quase
 * sumir nos cantos da boca. Por isso cada lábio é desenhado como uma forma de lua crescente
 * em volta da abertura, e não como duas elipses uma dentro da outra.
 */

export interface Pt {
  x: number;
  y: number;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const pt = (x: number, y: number) => `${r2(x)} ${r2(y)}`;
const cubic = (x1: number, y1: number, x2: number, y2: number, x: number, y: number) =>
  `C ${pt(x1, y1)} ${pt(x2, y2)} ${pt(x, y)}`;

const CX = 100;

/** Elipse como caminho fechado (serve para recorte e para a abertura redonda). */
export function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
  return `M ${pt(cx - rx, cy)} A ${r2(rx)} ${r2(ry)} 0 1 1 ${pt(cx + rx, cy)} A ${r2(rx)} ${r2(ry)} 0 1 1 ${pt(cx - rx, cy)} Z`;
}

// ---------------------------------------------------------------------------------------------
// Boca em "lente": cantos pontudos, lábio de cima e de baixo em lua crescente
// ---------------------------------------------------------------------------------------------

export interface LensSpec {
  /** Meia-largura: os cantos da boca ficam em x = 100 ± hw. */
  hw: number;
  /** Altura (y) dos cantos. */
  cy: number;
  /** Quanto a borda de dentro do lábio de cima sobe, no centro, acima da linha dos cantos. */
  openUp: number;
  /** Quanto a borda de dentro do lábio de baixo desce, no centro. */
  openDown: number;
  /** 0 = abertura em "folha" (cantos finos); 1 = abertura oval. */
  roundIn: number;
  /** Altura dos dois picos do arco de cupido (borda de fora do lábio de cima). */
  upTop: number;
  /** Profundidade da covinha do arco de cupido, no centro. */
  bow: number;
  /** Profundidade da borda de fora do lábio de baixo. */
  lowDown: number;
  /** 0 = contorno de fora em "folha"; 1 = contorno bem arredondado. */
  roundOut: number;
  /** Posição dos picos do arco de cupido, em fração de hw (padrão 0,3). */
  peak?: number;
  /** Só para boca fechada: quanto a linha entre os lábios desce no centro. */
  sag?: number;
}

export interface LensMouth {
  /** Lábio de cima (forma fechada). */
  upperLip: string;
  /** Lábio de baixo (forma fechada). */
  lowerLip: string;
  /** Abertura da boca (forma fechada); vazia quando a boca está fechada. */
  opening: string;
  /** Linha dos cantos até o outro canto: a borda de dentro do lábio de cima (ou a linha entre os lábios). */
  topEdge: string;
  /** Borda de dentro do lábio de baixo, do canto esquerdo ao direito. */
  bottomEdge: string;
  left: Pt;
  right: Pt;
  /** Alturas (y) no centro. */
  innerTopY: number;
  innerBottomY: number;
  outerTopY: number;
  outerDipY: number;
  outerBottomY: number;
}

export function lensMouth(s: LensSpec): LensMouth {
  const hw = s.hw;
  const dx = 2 * hw;
  const L: Pt = { x: CX - hw, y: s.cy };
  const R: Pt = { x: CX + hw, y: s.cy };
  const closed = s.openUp + s.openDown < 0.5;
  const offIn = 0.3 * dx * (1 - s.roundIn);
  const hUp = s.openUp / 0.75;
  const hDown = s.openDown / 0.75;

  let topLR: string;
  let topRL: string;
  let botLR: string;
  let innerTopY: number;
  let innerBottomY: number;

  if (closed) {
    const sag = s.sag ?? 5;
    const a = L.x + 0.25 * dx;
    const b = CX - 0.14 * hw;
    const c = CX + 0.14 * hw;
    const d = R.x - 0.25 * dx;
    topLR = `${cubic(a, s.cy + 0.2 * sag, b, s.cy + sag, CX, s.cy + sag)} ${cubic(c, s.cy + sag, d, s.cy + 0.2 * sag, R.x, R.y)}`;
    topRL = `${cubic(d, s.cy + 0.2 * sag, c, s.cy + sag, CX, s.cy + sag)} ${cubic(b, s.cy + sag, a, s.cy + 0.2 * sag, L.x, L.y)}`;
    botLR = topLR;
    innerTopY = s.cy + sag;
    innerBottomY = s.cy + sag;
  } else {
    topLR = cubic(L.x + offIn, s.cy - hUp, R.x - offIn, s.cy - hUp, R.x, R.y);
    topRL = cubic(R.x - offIn, s.cy - hUp, L.x + offIn, s.cy - hUp, L.x, L.y);
    botLR = cubic(L.x + offIn, s.cy + hDown, R.x - offIn, s.cy + hDown, R.x, R.y);
    innerTopY = s.cy - s.openUp;
    innerBottomY = s.cy + s.openDown;
  }

  // Borda de fora do lábio de cima, com o arco de cupido.
  const pk = (s.peak ?? 0.3) * hw;
  const yPeak = s.cy - s.upTop;
  const yDip = yPeak + s.bow;
  const ro = s.roundOut;
  const pxL = CX - pk;
  const pxR = CX + pk;
  const shoulderY = s.cy - s.upTop * (0.12 + 0.55 * ro);
  const slackL = (1 - ro) * 0.34 * (pxL - L.x);
  const slackR = (1 - ro) * 0.34 * (R.x - pxR);
  const outerUpperLR = [
    cubic(L.x + slackL, shoulderY, pxL - 0.45 * (pxL - L.x), yPeak, pxL, yPeak),
    cubic(pxL + 0.4 * pk, yPeak, CX - 0.32 * pk, yDip, CX, yDip),
    cubic(CX + 0.32 * pk, yDip, pxR - 0.4 * pk, yPeak, pxR, yPeak),
    cubic(pxR + 0.45 * (R.x - pxR), yPeak, R.x - slackR, shoulderY, R.x, R.y),
  ].join(' ');

  // Borda de fora do lábio de baixo.
  const hLow = s.lowDown / 0.75;
  const offOut = 0.3 * dx * (1 - ro);
  const outerLowerRL = cubic(R.x - offOut, s.cy + hLow, L.x + offOut, s.cy + hLow, L.x, L.y);

  const upperLip = `M ${pt(L.x, L.y)} ${outerUpperLR} ${topRL} Z`;
  const lowerLip = `M ${pt(L.x, L.y)} ${botLR} ${outerLowerRL} Z`;
  const opening = closed
    ? ''
    : `M ${pt(L.x, L.y)} ${topLR} ${cubic(R.x - offIn, s.cy + hDown, L.x + offIn, s.cy + hDown, L.x, L.y)} Z`;

  return {
    upperLip,
    lowerLip,
    opening,
    topEdge: `M ${pt(L.x, L.y)} ${topLR}`,
    bottomEdge: `M ${pt(L.x, L.y)} ${botLR}`,
    left: L,
    right: R,
    innerTopY,
    innerBottomY,
    outerTopY: yPeak,
    outerDipY: yDip,
    outerBottomY: s.cy + s.lowDown,
  };
}

// ---------------------------------------------------------------------------------------------
// Lábios em "anel" (O, U, bico): lábios projetados para frente, de espessura parecida em volta
// ---------------------------------------------------------------------------------------------

export interface RingSpec {
  cx?: number;
  cy: number;
  /** Meia-largura e meia-altura do contorno de fora. */
  rxOut: number;
  ryOut: number;
  /** Meia-largura e meia-altura da abertura. */
  rxIn: number;
  ryIn: number;
  /** Centro (y) da abertura, se for diferente do centro dos lábios. */
  inCy?: number;
  /** Covinha do arco de cupido, no topo. */
  bow: number;
  peak?: number;
}

export interface RingMouth {
  outer: string;
  opening: string;
  center: Pt;
  innerCy: number;
}

export function ringMouth(s: RingSpec): RingMouth {
  const cx = s.cx ?? CX;
  const a = s.rxOut;
  const b = s.ryOut;
  const pk = (s.peak ?? 0.28) * a;
  const yTop = s.cy - b;
  const yDip = yTop + s.bow;
  const k = 0.56;
  const outer = [
    `M ${pt(cx - a, s.cy)}`,
    cubic(cx - a, s.cy - k * b, cx - pk - 0.5 * (a - pk), yTop, cx - pk, yTop),
    cubic(cx - pk + 0.4 * pk, yTop, cx - 0.32 * pk, yDip, cx, yDip),
    cubic(cx + 0.32 * pk, yDip, cx + pk - 0.4 * pk, yTop, cx + pk, yTop),
    cubic(cx + pk + 0.5 * (a - pk), yTop, cx + a, s.cy - k * b, cx + a, s.cy),
    cubic(cx + a, s.cy + k * b, cx + k * a, s.cy + b, cx, s.cy + b),
    cubic(cx - k * a, s.cy + b, cx - a, s.cy + k * b, cx - a, s.cy),
    'Z',
  ].join(' ');
  const innerCy = s.inCy ?? s.cy;
  return { outer, opening: ellipsePath(cx, innerCy, s.rxIn, s.ryIn), center: { x: cx, y: s.cy }, innerCy };
}

// ---------------------------------------------------------------------------------------------
// Dentes: uma fileira de dentes individuais, do centro para as pontas
// ---------------------------------------------------------------------------------------------

export interface ToothRowSpec {
  /** Linha (y) onde os dentes "nascem": fica escondida debaixo do lábio. */
  edgeY: number;
  /** 1 = dentes de cima (crescem para baixo); -1 = dentes de baixo (crescem para cima). */
  dir: 1 | -1;
  /** Larguras e alturas, do centro para fora (cada uma vale para os dois lados). */
  widths: number[];
  heights: number[];
  gap?: number;
  radius?: number;
  cx?: number;
}

function toothPath(x: number, y: number, w: number, h: number, r: number, dir: 1 | -1): string {
  if (dir === 1) {
    return `M ${pt(x, y)} L ${pt(x, y + h - r)} Q ${pt(x, y + h)} ${pt(x + r, y + h)} L ${pt(x + w - r, y + h)} Q ${pt(x + w, y + h)} ${pt(x + w, y + h - r)} L ${pt(x + w, y)} Z`;
  }
  return `M ${pt(x, y)} L ${pt(x, y - h + r)} Q ${pt(x, y - h)} ${pt(x + r, y - h)} L ${pt(x + w - r, y - h)} Q ${pt(x + w, y - h)} ${pt(x + w, y - h + r)} L ${pt(x + w, y)} Z`;
}

export function toothRow(o: ToothRowSpec): string[] {
  const cx = o.cx ?? CX;
  const gap = o.gap ?? 1.4;
  const out: string[] = [];
  let off = gap / 2;
  for (let i = 0; i < o.widths.length; i += 1) {
    const w = o.widths[i];
    const h = o.heights[Math.min(i, o.heights.length - 1)];
    const r = Math.max(0, Math.min(o.radius ?? 5, w / 2 - 0.5, h / 2));
    out.push(toothPath(cx + off, o.edgeY, w, h, r, o.dir));
    out.push(toothPath(cx - off - w, o.edgeY, w, h, r, o.dir));
    off += w + gap;
  }
  return out;
}
