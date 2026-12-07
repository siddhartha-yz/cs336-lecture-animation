// Mathematical models, deterministic point clouds, exact Voronoi clipping, and vector glyphs for CS229-L04 Act 5.
import {type Point, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {drawRing} from '../../kit';

export type Vec2 = readonly [number, number];
export type ClassKey = 'tri' | 'sq' | 'circ';

export type ClassStyle = {
  readonly key: ClassKey;
  readonly color: string;
  readonly color2: string;
  readonly texSym: string;
  readonly enMail: string;
  readonly zhMail: string;
  readonly enShape: string;
  readonly zhShape: string;
};

export const CLASS_STYLES: Readonly<Record<ClassKey, ClassStyle>> = {
  tri: {
    key: 'tri',
    color: P.cyan,
    color2: P.blue,
    texSym: '\\triangle',
    enMail: 'Spam',
    zhMail: '垃圾邮件',
    enShape: 'Triangle',
    zhShape: '三角形',
  },
  sq: {
    key: 'sq',
    color: P.purple,
    color2: P.magenta,
    texSym: '\\square',
    enMail: 'Personal',
    zhMail: '个人邮件',
    enShape: 'Square',
    zhShape: '正方形',
  },
  circ: {
    key: 'circ',
    color: P.green,
    color2: P.lightCyan,
    texSym: '\\circ',
    enMail: 'Work',
    zhMail: '工作邮件',
    enShape: 'Circle',
    zhShape: '圆形',
  },
};

// Deterministic class clusters in normalized feature plane [-2.2, 2.2]^2.
export const TRI_POINTS: readonly Vec2[] = [
  [-1.55, 1.28], [-1.22, 1.56], [-1.72, 0.78], [-1.05, 1.05],
  [-1.44, 0.56], [-0.82, 1.48], [-1.62, 1.68], [-0.95, 0.68],
  [-1.30, 0.96], [-1.84, 1.22], [-0.66, 1.24], [-1.14, 0.36],
];

export const SQ_POINTS: readonly Vec2[] = [
  [1.18, 1.12], [1.56, 1.46], [0.88, 1.42], [1.68, 0.74],
  [1.26, 0.52], [0.72, 0.86], [1.46, 0.98], [1.82, 1.24],
  [1.04, 1.66], [1.42, 0.28], [0.92, 0.44], [1.74, 1.64],
];

export const CIRC_POINTS: readonly Vec2[] = [
  [-0.24, -1.08], [0.36, -1.22], [-0.68, -1.44], [0.74, -1.02],
  [0.06, -1.62], [-0.46, -0.78], [0.48, -0.74], [0.96, -1.48],
  [-0.92, -1.06], [0.18, -0.92], [-0.14, -1.42], [0.62, -1.56],
];

// Outer constellation clusters revealed on gentle zoom-out in Scene 41 ("scales to hundreds/thousands of classes").
export type OuterCluster = {
  readonly shape: 'diamond' | 'plus' | 'hex';
  readonly color: string;
  readonly pts: readonly Vec2[];
};

export const OUTER_CLUSTERS: readonly OuterCluster[] = [
  {
    shape: 'diamond',
    color: P.gold,
    pts: [[-2.58, -0.22], [-2.76, 0.24], [-2.42, 0.48], [-2.68, -0.56], [-2.36, -0.68]],
  },
  {
    shape: 'hex',
    color: P.coral,
    pts: [[2.56, -0.18], [2.72, 0.34], [2.42, -0.58], [2.78, -0.44], [2.46, 0.58]],
  },
  {
    shape: 'plus',
    color: P.pink,
    pts: [[-0.22, 2.26], [0.28, 2.34], [-0.56, 2.18], [0.58, 2.14], [0.02, 2.48]],
  },
  {
    shape: 'diamond',
    color: P.orange,
    pts: [[-2.48, -1.36], [-2.72, -1.04], [-2.56, -1.66], [2.48, -1.30], [2.70, -0.96]],
  },
];

// Exact 3-class linear parameter vectors theta_c = [w1, w2, b] on [-2.2, 2.2]^2.
// Chosen so each class owns its matching cluster cleanly and the triple junction lies near (0.0, 0.08).
export const THETA_2D: Readonly<Record<ClassKey, readonly [number, number, number]>> = {
  tri: [-1.18, 0.72, 0.14],
  sq: [1.18, 0.68, 0.12],
  circ: [0.02, -1.26, 0.14],
};

export function linearScore(theta: readonly [number, number, number], x1: number, x2: number): number {
  return theta[0] * x1 + theta[1] * x2 + theta[2];
}

// Sutherland-Hodgman half-plane clip: keep points where a*x + b*y + c >= 0.
export function clipPolyHalfPlane(
  poly: readonly Vec2[],
  a: number,
  b: number,
  c: number,
): Vec2[] {
  if (poly.length === 0) return [];
  const out: Vec2[] = [];
  const evalFn = (p: Vec2) => a * p[0] + b * p[1] + c;
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const nxt = poly[(i + 1) % poly.length];
    const dc = evalFn(cur);
    const dn = evalFn(nxt);
    if (dc >= 0) out.push(cur);
    if ((dc >= 0 && dn < 0) || (dc < 0 && dn >= 0)) {
      const t = dc / (dc - dn);
      out.push([cur[0] + t * (nxt[0] - cur[0]), cur[1] + t * (nxt[1] - cur[1])]);
    }
  }
  return out;
}

export function voronoiRegion2D(target: ClassKey, halfExtent = 2.2): Vec2[] {
  let poly: Vec2[] = [
    [-halfExtent, -halfExtent],
    [halfExtent, -halfExtent],
    [halfExtent, halfExtent],
    [-halfExtent, halfExtent],
  ];
  const t = THETA_2D[target];
  for (const other of ['tri', 'sq', 'circ'] as const) {
    if (other === target) continue;
    const o = THETA_2D[other];
    poly = clipPolyHalfPlane(poly, t[0] - o[0], t[1] - o[1], t[2] - o[2]);
  }
  return poly;
}

// Clip a line a*x + b*y + c = 0 against [-halfExtent, halfExtent]^2 -> endpoints [p0, p1] or null.
export function clipLineToSquare(
  a: number,
  b: number,
  c: number,
  halfExtent = 2.2,
): readonly [Vec2, Vec2] | null {
  const hits: Vec2[] = [];
  const addIfNew = (x: number, y: number) => {
    if (Math.abs(x) <= halfExtent + 1e-6 && Math.abs(y) <= halfExtent + 1e-6) {
      if (!hits.some(([hx, hy]) => Math.hypot(hx - x, hy - y) < 1e-4)) {
        hits.push([Math.max(-halfExtent, Math.min(halfExtent, x)), Math.max(-halfExtent, Math.min(halfExtent, y))]);
      }
    }
  };
  if (Math.abs(b) > 1e-6) {
    addIfNew(-halfExtent, -(a * -halfExtent + c) / b);
    addIfNew(halfExtent, -(a * halfExtent + c) / b);
  }
  if (Math.abs(a) > 1e-6) {
    addIfNew(-(b * -halfExtent + c) / a, -halfExtent);
    addIfNew(-(b * halfExtent + c) / a, halfExtent);
  }
  if (hits.length < 2) return null;
  return [hits[0], hits[1]];
}

// Compute the exact triple junction where theta_tri^T x = theta_sq^T x = theta_circ^T x.
export const TRIPLE_JUNCTION: Vec2 = (() => {
  const t1 = THETA_2D.tri;
  const t2 = THETA_2D.sq;
  const t3 = THETA_2D.circ;
  const a1 = t1[0] - t2[0], b1 = t1[1] - t2[1], c1 = -(t1[2] - t2[2]);
  const a2 = t1[0] - t3[0], b2 = t1[1] - t3[1], c2 = -(t1[2] - t3[2]);
  const det = a1 * b2 - a2 * b1;
  return [(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det];
})();

// Exact boundary ray from triple junction out to the square boundary along pairwise tie line (a, b) where a,b beat c.
export function pairwiseBoundaryRay(aKey: ClassKey, bKey: ClassKey, cKey: ClassKey, halfExtent = 2.2): readonly [Vec2, Vec2] {
  const ta = THETA_2D[aKey];
  const tb = THETA_2D[bKey];
  const tc = THETA_2D[cKey];
  const line = clipLineToSquare(ta[0] - tb[0], ta[1] - tb[1], ta[2] - tb[2], halfExtent);
  if (!line) return [TRIPLE_JUNCTION, TRIPLE_JUNCTION];
  const [p0, p1] = line;
  const s0 = linearScore(ta, p0[0], p0[1]) - linearScore(tc, p0[0], p0[1]);
  const end = s0 >= 0 ? p0 : p1;
  return [TRIPLE_JUNCTION, end];
}

// Exact numerical example shared across Scenes 45 & 46 (Logits -> Exp -> Softmax):
// Square = +1.9, Circle = +0.2, Triangle = -0.7 (sum = +1.4 != 1; exp = [6.69, 1.22, 0.50], Z = 8.41, phi = [0.80, 0.14, 0.06]).
export type SoftmaxSampleRow = {
  readonly key: ClassKey;
  readonly logit: number;
  readonly expVal: number;
  readonly prob: number;
  readonly logitText: string;
  readonly expText: string;
  readonly probText: string;
};

export const SOFTMAX_EXAMPLE: readonly SoftmaxSampleRow[] = [
  {
    key: 'sq',
    logit: 1.9,
    expVal: Math.exp(1.9), // 6.6859
    prob: Math.exp(1.9) / (Math.exp(1.9) + Math.exp(0.2) + Math.exp(-0.7)), // 0.7955
    logitText: '+1.9',
    expText: '6.69',
    probText: '0.80',
  },
  {
    key: 'circ',
    logit: 0.2,
    expVal: Math.exp(0.2), // 1.2214
    prob: Math.exp(0.2) / (Math.exp(1.9) + Math.exp(0.2) + Math.exp(-0.7)), // 0.1453
    logitText: '+0.2',
    expText: '1.22',
    probText: '0.14',
  },
  {
    key: 'tri',
    logit: -0.7,
    expVal: Math.exp(-0.7), // 0.4966
    prob: Math.exp(-0.7) / (Math.exp(1.9) + Math.exp(0.2) + Math.exp(-0.7)), // 0.0591
    logitText: '-0.7',
    expText: '0.50',
    probText: '0.06',
  },
];

export const SOFTMAX_LOGIT_SUM = 1.4; // 1.9 + 0.2 - 0.7 = 1.4 != 1
export const SOFTMAX_EXP_SUM = Math.exp(1.9) + Math.exp(0.2) + Math.exp(-0.7); // 8.4039

// ---------------------------------------------------------------------------
// Crisp vector geometric shape markers (zero bitmap / emoji dependencies)
// ---------------------------------------------------------------------------

export function drawTriangleGlyph(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {a = 1, fillAlpha = 0.28, st = 2.6, glow = 8, main = false}: {
    a?: number;
    fillAlpha?: number;
    st?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || r <= 0.5) return;
  const pts: Point[] = [
    [x, y - r * 1.12],
    [x + r * 1.02, y + r * 0.82],
    [x - r * 1.02, y + r * 0.82],
  ];
  g.poly(pts, {fill: color, line: color, st, a, fillAlpha, glow, main});
}

export function drawSquareGlyph(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {a = 1, fillAlpha = 0.28, st = 2.6, glow = 8, main = false}: {
    a?: number;
    fillAlpha?: number;
    st?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || r <= 0.5) return;
  const h = r * 0.92;
  const pts: Point[] = [
    [x - h, y - h],
    [x + h, y - h],
    [x + h, y + h],
    [x - h, y + h],
  ];
  g.poly(pts, {fill: color, line: color, st, a, fillAlpha, glow, main});
}

export function drawCircleGlyph(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {a = 1, fillAlpha = 0.28, st = 2.6, glow = 8, main = false}: {
    a?: number;
    fillAlpha?: number;
    st?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || r <= 0.5) return;
  if (fillAlpha > 0) {
    g.dot(x, y, r * 0.88, color, a * fillAlpha, false, 0);
  }
  drawRing(g, x, y, r * 0.94, color, {st, a, glow, main});
}

export function drawClassGlyph(
  g: Stage,
  key: ClassKey,
  x: number,
  y: number,
  r: number,
  opts: {a?: number; fillAlpha?: number; st?: number; glow?: number; main?: boolean; color?: string} = {},
): void {
  const col = opts.color ?? CLASS_STYLES[key].color;
  if (key === 'tri') drawTriangleGlyph(g, x, y, r, col, opts);
  else if (key === 'sq') drawSquareGlyph(g, x, y, r, col, opts);
  else drawCircleGlyph(g, x, y, r, col, opts);
}

export function drawOuterGlyph(
  g: Stage,
  shape: 'diamond' | 'plus' | 'hex',
  x: number,
  y: number,
  r: number,
  color: string,
  a: number,
): void {
  if (a <= 0 || r <= 0.5) return;
  if (shape === 'diamond') {
    g.poly(
      [[x, y - r], [x + r * 0.88, y], [x, y + r], [x - r * 0.88, y]],
      {fill: color, line: color, st: 2.0, a, fillAlpha: 0.22, glow: 5, main: false},
    );
  } else if (shape === 'hex') {
    const pts: Point[] = [];
    for (let i = 0; i < 6; i++) {
      const th = (i / 6) * Math.PI * 2 - Math.PI / 6;
      pts.push([x + Math.cos(th) * r, y + Math.sin(th) * r]);
    }
    g.poly(pts, {fill: color, line: color, st: 2.0, a, fillAlpha: 0.22, glow: 5, main: false});
  } else {
    g.line([x - r * 0.85, y, x + r * 0.85, y], color, 2.4, a, false, false, false, 5);
    g.line([x, y - r * 0.85, x, y + r * 0.85], color, 2.4, a, false, false, false, 5);
  }
}

// Render a glowing vertical parameter column vector with 4 crisp heat-shaded cells (zero g.glass).
export function drawParamColumn(
  g: Stage,
  cx: number,
  yTop: number,
  w: number,
  h: number,
  color: string,
  color2: string,
  {
    a = 1,
    rows = 4,
    alphas = [0.82, 0.52, 0.94, 0.66],
    glow = 8,
    dashed = false,
    main = true,
    values,
  }: {
    a?: number;
    rows?: number;
    alphas?: readonly number[];
    glow?: number;
    dashed?: boolean;
    main?: boolean;
    values?: readonly string[];
  } = {},
): void {
  if (a <= 0) return;
  const gap = 8;
  const cellH = (h - gap * (rows - 1)) / rows;
  for (let i = 0; i < rows; i++) {
    const cy = yTop + i * (cellH + gap);
    if (dashed) {
      g.rect([cx - w * 0.5, cy, w, cellH], color, 1.8, a * 0.72, main, true, 0);
    } else {
      const cellA = a * (alphas[i % alphas.length] ?? 0.75);
      g.gradRect([cx - w * 0.5, cy, w, cellH], color, color2, {
        dir: 'y',
        line: color,
        st: 1.5,
        a: cellA,
        glow: i === 0 ? glow : glow * 0.5,
        main,
      });
    }
    if (values && values[i] !== undefined) {
      g.text(values[i], cx, cy + cellH * 0.52, 22, 'number', {
        color: dashed ? P.gloss : P.white,
        a: a * (dashed ? 0.88 : 0.96),
      });
    }
  }
}
