import { ellipsePath, lensMouth, ringMouth, toothRow } from '../components/mouthGeometry';

/** Todos os números de um caminho SVG ("M 10 20 C ..."): pares x y, y, etc. Aqui só há M, L, C, Q, A e Z. */
function numbersOf(d: string): number[] {
  return (d.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
}

/** Pares (x, y) dos comandos M, L, C e Q (nenhum deles tem flags nem raios). */
function pointsOf(d: string): { x: number; y: number }[] {
  const nums = numbersOf(d);
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) pts.push({ x: nums[i], y: nums[i + 1] });
  return pts;
}

describe('lensMouth (lábios em lua crescente)', () => {
  const open = lensMouth({ hw: 60, cy: 104, openUp: 50, openDown: 48, roundIn: 0.9, upTop: 70, bow: 5, lowDown: 72, roundOut: 0.85 });
  const closed = lensMouth({ hw: 76, cy: 100, openUp: 0, openDown: 0, roundIn: 0, upTop: 26, bow: 5, lowDown: 36, roundOut: 0.6, sag: 5 });

  it('gera formas fechadas e sem NaN', () => {
    for (const m of [open, closed]) {
      for (const d of [m.upperLip, m.lowerLip, m.topEdge, m.bottomEdge]) {
        expect(d.startsWith('M ')).toBe(true);
        expect(d).not.toMatch(/NaN|undefined|Infinity/);
      }
      expect(m.upperLip.trim().endsWith('Z')).toBe(true);
      expect(m.lowerLip.trim().endsWith('Z')).toBe(true);
    }
  });

  it('boca aberta tem abertura; boca fechada não tem', () => {
    expect(open.opening.startsWith('M ')).toBe(true);
    expect(open.opening.trim().endsWith('Z')).toBe(true);
    expect(closed.opening).toBe('');
  });

  it('os cantos ficam à mesma altura e simétricos em torno do centro', () => {
    for (const m of [open, closed]) {
      expect(m.left.y).toBe(m.right.y);
      expect(100 - m.left.x).toBeCloseTo(m.right.x - 100, 5);
    }
    expect(open.left.x).toBe(40);
    expect(open.right.x).toBe(160);
  });

  it('nenhum ponto do lábio passa da largura dos cantos de forma desproporcional', () => {
    // Os lábios podem abaulavar um pouco além dos cantos nas bocas redondas (controle de curva),
    // mas nunca mais do que a própria meia-largura.
    for (const d of [open.upperLip, open.lowerLip, closed.upperLip, closed.lowerLip]) {
      for (const p of pointsOf(d)) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(200);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(200);
      }
    }
  });

  it('o lábio de cima tem o arco de cupido: a covinha do meio fica abaixo dos picos', () => {
    expect(open.outerDipY).toBeGreaterThan(open.outerTopY);
    expect(closed.outerDipY).toBeGreaterThan(closed.outerTopY);
  });

  it('a borda de dentro fica entre os contornos de fora', () => {
    expect(open.outerTopY).toBeLessThan(open.innerTopY);
    expect(open.innerTopY).toBeLessThan(open.innerBottomY);
    expect(open.innerBottomY).toBeLessThan(open.outerBottomY);
  });

  it('o lábio de baixo é mais cheio que o de cima (no centro)', () => {
    const upperThickness = open.innerTopY - open.outerDipY;
    const lowerThickness = open.outerBottomY - open.innerBottomY;
    expect(lowerThickness).toBeGreaterThan(upperThickness);
  });
});

describe('ringMouth (lábios para frente)', () => {
  const ring = ringMouth({ cy: 102, rxOut: 54, ryOut: 64, rxIn: 36, ryIn: 43, bow: 4 });

  it('gera o contorno de fora fechado e sem NaN', () => {
    expect(ring.outer.startsWith('M ')).toBe(true);
    expect(ring.outer.trim().endsWith('Z')).toBe(true);
    expect(ring.outer).not.toMatch(/NaN|undefined|Infinity/);
  });

  it('o contorno cabe na área de desenho e é simétrico', () => {
    const xs = pointsOf(ring.outer).map((p) => p.x);
    expect(Math.min(...xs)).toBeCloseTo(100 - 54, 1);
    expect(Math.max(...xs)).toBeCloseTo(100 + 54, 1);
  });

  it('a abertura é uma elipse dentro do contorno', () => {
    expect(ring.opening).toBe(ellipsePath(100, 102, 36, 43));
    expect(ring.opening).not.toMatch(/NaN/);
  });
});

describe('toothRow (dentes)', () => {
  it('gera um dente para cada lado a cada largura', () => {
    const row = toothRow({ edgeY: 54, dir: 1, widths: [19, 15, 12, 9], heights: [29, 28, 25, 20] });
    expect(row).toHaveLength(8);
    for (const d of row) {
      expect(d.startsWith('M ')).toBe(true);
      expect(d.trim().endsWith('Z')).toBe(true);
      expect(d).not.toMatch(/NaN|undefined/);
    }
  });

  it('a fileira é simétrica em torno do centro', () => {
    for (const dir of [1, -1] as const) {
      const row = toothRow({ edgeY: 100, dir, widths: [17, 15, 13], heights: [16], radius: 3 });
      const xs = row.flatMap((d) => pointsOf(d).map((p) => p.x));
      expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(100, 1);
    }
  });

  it('dentes de cima crescem para baixo e os de baixo, para cima', () => {
    const up = toothRow({ edgeY: 60, dir: 1, widths: [14], heights: [30] });
    const down = toothRow({ edgeY: 140, dir: -1, widths: [14], heights: [30] });
    const upYs = up.flatMap((d) => pointsOf(d).map((p) => p.y));
    const downYs = down.flatMap((d) => pointsOf(d).map((p) => p.y));
    expect(Math.min(...upYs)).toBeCloseTo(60, 1);
    expect(Math.max(...upYs)).toBeCloseTo(90, 1);
    expect(Math.max(...downYs)).toBeCloseTo(140, 1);
    expect(Math.min(...downYs)).toBeCloseTo(110, 1);
  });

  it('usa a última altura quando a lista de alturas é mais curta', () => {
    const row = toothRow({ edgeY: 80, dir: 1, widths: [10, 10, 10], heights: [12] });
    expect(row).toHaveLength(6);
    const ys = row.flatMap((d) => pointsOf(d).map((p) => p.y));
    expect(Math.max(...ys)).toBeCloseTo(92, 1);
  });
});
