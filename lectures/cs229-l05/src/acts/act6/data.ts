// Mathematical constants, 3D prism geometry, corpus examples, and SVM margin points for Act 6 (CS229-L05).
// All facts anchored strictly to Stanford CS229 Main Notes §4.2.1–§4.2.2 (pp. 45–48) & Lecture 5.
import {type Cam3D, type Vec3} from '../../cinema3d';
import {clamp, mix, type Point, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

// ---------------------------------------------------------------------------
// 1. 3D Painter-Sorted Pillar Primitive (for 3D probability chains & simplex)
// ---------------------------------------------------------------------------

export type Pillar3D = {
  cx: number;
  cy: number;
  w: number;
  d: number;
  z0: number;
  z1: number;
  fillTop: string;
  fillFront: string;
  fillSide: string;
  line?: string;
  a: number;
  glow?: number;
  main?: boolean;
};

type Face3D = {
  pts: Point[];
  depth: number;
  fill: string;
  line?: string;
  a: number;
  glow?: number;
  main: boolean;
};

/** Collects painter-sorted visible faces of a 3D vertical rectangular prism. */
export function collectPillarFaces(cam: Cam3D, p: Pillar3D, out: Face3D[]): void {
  if (p.a <= 0.01 || p.z1 - p.z0 <= 0.004) return;
  const hx = p.w * 0.5;
  const hy = p.d * 0.5;
  const x0 = p.cx - hx;
  const x1 = p.cx + hx;
  const y0 = p.cy - hy;
  const y1 = p.cy + hy;
  const {z0, z1} = p;

  const corners: readonly Vec3[] = [
    [x0, y0, z0], // 0: bottom-front-left
    [x1, y0, z0], // 1: bottom-front-right
    [x1, y1, z0], // 2: bottom-back-right
    [x0, y1, z0], // 3: bottom-back-left
    [x0, y0, z1], // 4: top-front-left
    [x1, y0, z1], // 5: top-front-right
    [x1, y1, z1], // 6: top-back-right
    [x0, y1, z1], // 7: top-back-left
  ];

  const pr = corners.map(c => cam.project(c));
  if (pr.some(v => !v.visible || v.y > 882)) return;

  const pushFace = (idxs: readonly [number, number, number, number], fill: string, alphaScale: number) => {
    const pts: Point[] = idxs.map(i => [pr[i].x, pr[i].y]);
    const depth = (pr[idxs[0]].depth + pr[idxs[1]].depth + pr[idxs[2]].depth + pr[idxs[3]].depth) * 0.25;
    out.push({
      pts,
      depth,
      fill,
      line: p.line,
      a: clamp(p.a * alphaScale),
      glow: p.glow,
      main: p.main ?? true,
    });
  };

  // Emit all 5 non-bottom faces; painter sort draws back faces before front & top.
  pushFace([0, 1, 5, 4], p.fillFront, 0.88);
  pushFace([1, 2, 6, 5], p.fillSide, 0.72);
  pushFace([2, 3, 7, 6], p.fillFront, 0.65);
  pushFace([3, 0, 4, 7], p.fillSide, 0.82);
  pushFace([4, 5, 6, 7], p.fillTop, 1.0);
}

export function drawPillars3D(g: Stage, cam: Cam3D, pillars: readonly Pillar3D[]): void {
  const faces: Face3D[] = [];
  for (const p of pillars) {
    collectPillarFaces(cam, p, faces);
  }
  faces.sort((a, b) => b.depth - a.depth);
  for (const f of faces) {
    g.poly(f.pts, {
      fill: f.fill,
      line: f.line,
      st: 1.1,
      a: f.a,
      fillAlpha: 0.92,
      glow: f.glow,
      main: f.main,
    });
  }
}

// ---------------------------------------------------------------------------
// 2. Scene 51 & 54: Email word chain hitting unseen word #35,000 ("neurips")
// ---------------------------------------------------------------------------

export type ChainWord = {
  idx: number;
  word: string;
  pSpam: number; // relative visual height [0..1]
  pHam: number;
  unseen?: boolean;
};

export const NEURIPS_CHAIN: readonly ChainWord[] = [
  {idx: 1, word: 'a', pSpam: 0.66, pHam: 0.72},
  {idx: 1842, word: 'may', pSpam: 0.34, pHam: 0.58},
  {idx: 14210, word: 'paper', pSpam: 0.22, pHam: 0.78},
  {idx: 28104, word: 'review', pSpam: 0.28, pHam: 0.69},
  {idx: 35000, word: 'neurips', pSpam: 0.0, pHam: 0.0, unseen: true},
  {idx: 41205, word: 'submit', pSpam: 0.42, pHam: 0.64},
];

// ---------------------------------------------------------------------------
// 3. Scene 53: 6-Class Multinomial Simplex (k = 6, m = 10, two zero bins!)
// ---------------------------------------------------------------------------

export const SIMPLEX_K = 6;
export const SIMPLEX_M = 10;
export const SIMPLEX_COUNTS = [3, 0, 4, 1, 0, 2] as const;
export const SIMPLEX_LABELS = ['z=1', 'z=2', 'z=3', 'z=4', 'z=5', 'z=6'] as const;
export const SIMPLEX_COLORS = [P.cyan, P.green, P.blue, P.purple, P.gold, P.lightCyan] as const;

export function simplexProbs(smoothT: number): readonly number[] {
  const t = clamp(smoothT);
  const denom = SIMPLEX_M + t * SIMPLEX_K;
  return SIMPLEX_COUNTS.map(c => (c + t) / denom);
}

// ---------------------------------------------------------------------------
// 4. Scene 55: Multivariate Bernoulli dictionary & 5x "buy" spam email
// ---------------------------------------------------------------------------

export const VOCAB_SLOTS: readonly {idx: number; word: string; bit: number; highlight?: boolean}[] = [
  {idx: 1, word: 'a', bit: 1},
  {idx: 2, word: 'aardvark', bit: 0},
  {idx: 3, word: 'aardwolf', bit: 0},
  {idx: 2087, word: 'buy', bit: 1, highlight: true},
  {idx: 14210, word: 'paper', bit: 0},
  {idx: 35000, word: 'neurips', bit: 0},
  {idx: 39831, word: 'price', bit: 1},
  {idx: 50000, word: 'zymurgy', bit: 0},
];

export const SPAM_FIVE_BUYS = [
  {word: 'buy', isBuy: true},
  {word: 'now,', isBuy: false},
  {word: 'buy', isBuy: true},
  {word: 'cheap,', isBuy: false},
  {word: 'buy', isBuy: true},
  {word: 'buy', isBuy: true},
  {word: 'buy!', isBuy: true},
] as const;

// ---------------------------------------------------------------------------
// 5. Scene 56 & 57: Multinomial Event Model sequence & mini spam corpus
// ---------------------------------------------------------------------------

export const MULT_EMAIL_TOKENS = [
  {pos: 1, word: 'A', vocabId: 1, accent: P.gold},
  {pos: 2, word: 'NeurIPS', vocabId: 35000, accent: P.purple},
  {pos: 3, word: 'paper', vocabId: 14210, accent: P.cyan},
  {pos: 4, word: 'buy', vocabId: 2087, accent: P.green},
  {pos: 5, word: 'buy', vocabId: 2087, accent: P.green},
  {pos: 6, word: 'review', vocabId: 28104, accent: P.lightCyan},
] as const;

export const MINI_SPAM_DOCS: readonly {idx: number; len: number; tokens: readonly {w: string; hit?: boolean}[]}[] = [
  {
    idx: 1,
    len: 4,
    tokens: [{w: 'buy', hit: true}, {w: 'cheap'}, {w: 'buy', hit: true}, {w: 'now'}],
  },
  {
    idx: 2,
    len: 5,
    tokens: [{w: 'deal'}, {w: 'buy', hit: true}, {w: 'price'}, {w: 'buy', hit: true}, {w: 'free'}],
  },
  {
    idx: 3,
    len: 4,
    tokens: [{w: 'offer'}, {w: 'click'}, {w: 'buy', hit: true}, {w: 'fast'}],
  },
];

// ---------------------------------------------------------------------------
// 6. Scene 60: GDA 3D Dual Gaussians -> Maximum Margin SVM Geometry
// ---------------------------------------------------------------------------

export function gauss2D(x: number, y: number, mx: number, my: number, sx = 0.72, sy = 0.72): number {
  const dx = (x - mx) / sx;
  const dy = (y - my) / sy;
  return 1.38 * Math.exp(-0.5 * (dx * dx + dy * dy));
}

export function sigmoidCliff(x: number, y: number): number {
  // Diagonal boundary x + y = 0 separating (+1.1, +1.0) vs (-1.1, -1.0)
  const z = 1.65 * (x + y);
  return 1.12 / (1 + Math.exp(-z));
}

// Clean linearly separable 2D dataset in normalized coords [-1..1, -1..1]
// Decision hyperplane: u + v = 0; margins: u + v = +0.52 and u + v = -0.52.
export const SVM_POS_PTS: readonly {u: number; v: number; sv?: boolean}[] = [
  {u: 0.06, v: 0.46, sv: true},   // exact margin u+v = +0.52
  {u: 0.44, v: 0.08, sv: true},   // exact margin u+v = +0.52
  {u: 0.34, v: 0.56},
  {u: 0.58, v: 0.36},
  {u: 0.68, v: 0.62},
  {u: 0.18, v: 0.74},
  {u: 0.78, v: 0.22},
  {u: 0.52, v: 0.72},
  {u: 0.84, v: 0.54},
];

export const SVM_NEG_PTS: readonly {u: number; v: number; sv?: boolean}[] = [
  {u: -0.44, v: -0.08, sv: true}, // exact margin u+v = -0.52
  {u: -0.08, v: -0.44, sv: true}, // exact margin u+v = -0.52
  {u: -0.62, v: -0.24},
  {u: -0.36, v: -0.60},
  {u: -0.74, v: -0.52},
  {u: -0.22, v: -0.76},
  {u: -0.82, v: -0.18},
  {u: -0.56, v: -0.70},
  {u: -0.84, v: -0.60},
];

/** Helper to lerp a point along a 2D segment cleanly with floating-point precision. */
export function lerpPt(a: Point, b: Point, t: number): Point {
  const u = clamp(t);
  return [mix(a[0], b[0], u), mix(a[1], b[1], u)];
}
