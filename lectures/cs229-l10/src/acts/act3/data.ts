// Deterministic mathematical datasets & exact computational geometry for CS229-L10 Act 3 (s21..s30).
// Zero Math.random() — 100% seeded mulberry32 + exact mathematical formulas (True 3B1B v4).
import type {Point} from '../../stage';
import type {Vec3} from '../../cinema3d';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function boxMuller(rng: () => number): [number, number] {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  const r = Math.sqrt(-2 * Math.log(u1));
  const th = 2 * Math.PI * u2;
  return [r * Math.cos(th), r * Math.sin(th)];
}

// ===========================================================================
// s21 · Two Heavy Point Masses + Sparse Bridge Outliers (Slow-Tail Descent)
// ===========================================================================
export type BridgePoint = {readonly x: number; readonly y: number; readonly flipStep: number};

const rng21 = mulberry32(22921);
export const S21_LEFT_MASS: readonly Point[] = Array.from({length: 34}, () => {
  const [gx, gy] = boxMuller(rng21);
  return [272 + gx * 64, 468 + gy * 96] as Point;
});

export const S21_RIGHT_MASS: readonly Point[] = Array.from({length: 34}, () => {
  const [gx, gy] = boxMuller(rng21);
  return [798 + gx * 64, 468 + gy * 96] as Point;
});

// Four distant bridge outliers hovering across the midline that flip one-by-one
export const S21_BRIDGE: readonly BridgePoint[] = [
  {x: 504, y: 316, flipStep: 1},
  {x: 530, y: 584, flipStep: 2},
  {x: 554, y: 398, flipStep: 3},
  {x: 576, y: 512, flipStep: 4},
];

// Monotone distortion J(t) with rapid initial drop + long slow tail across 25 steps
export function s21Distortion(t: number): number {
  const rapid = 58 * Math.exp(-0.78 * t);
  const tail = 34 * Math.exp(-0.072 * t) + 12;
  return Math.max(14, rapid + tail);
}

// ===========================================================================
// s23 · High-Dimensional Hypersphere Volume Concentration (d = 2..100)
// ===========================================================================
export type UnitBallSample = {
  readonly dir: Vec3; // unit vector on S^2
  readonly u: number; // uniform in (0, 1) -> exact radius in R^d is u^(1/d)!
};

const rng23 = mulberry32(22923);
export const S23_SAMPLES: readonly UnitBallSample[] = Array.from({length: 76}, () => {
  const [x, y] = boxMuller(rng23);
  const [z] = boxMuller(rng23);
  const len = Math.hypot(x, y, z) || 1;
  const u = 0.04 + 0.94 * rng23();
  return {dir: [x / len, y / len, z / len] as Vec3, u};
});

// Exact shell fraction for shell thickness eps = 0.05: 1 - (1 - eps)^d
export function shellVolumeFraction(d: number, eps = 0.05): number {
  return 1 - Math.pow(1 - eps, d);
}

// Normalized pairwise distance density centered at 1.0 whose std scales like 1 / sqrt(2*d)
export function highDimDistDensity(r: number, d: number): number {
  const sigma = 0.28 / Math.sqrt(Math.max(1, d * 0.5));
  const z = (r - 1.0) / sigma;
  return Math.exp(-0.5 * z * z);
}

// ===========================================================================
// s24 · Uniform Noise Spray + Exact Clipped 3-Cell Voronoi Tessellation
// ===========================================================================
export const S24_BOX = {x0: 150, y0: 132, x1: 1090, y1: 792} as const;
const rng24 = mulberry32(22924);
export const S24_UNIFORM_PTS: readonly Point[] = Array.from({length: 132}, () => {
  const x = S24_BOX.x0 + 26 + rng24() * (S24_BOX.x1 - S24_BOX.x0 - 52);
  const y = S24_BOX.y0 + 26 + rng24() * (S24_BOX.y1 - S24_BOX.y0 - 52);
  return [x, y] as Point;
});

// Run deterministic Lloyd k-means (k=3) on the uniform noise to get exact converged centroids
function computeUniformKMeans3(): {
  readonly centroids: readonly Point[];
  readonly labels: readonly number[];
  readonly polygons: readonly (readonly Point[])[];
} {
  let mu: [number, number][] = [
    [355, 315],
    [880, 325],
    [610, 645],
  ];
  let labels = new Array<number>(S24_UNIFORM_PTS.length).fill(0);
  for (let iter = 0; iter < 18; iter++) {
    for (let i = 0; i < S24_UNIFORM_PTS.length; i++) {
      const [px, py] = S24_UNIFORM_PTS[i];
      let best = 0;
      let bestD = Infinity;
      for (let j = 0; j < 3; j++) {
        const d2 = (px - mu[j][0]) ** 2 + (py - mu[j][1]) ** 2;
        if (d2 < bestD) {
          bestD = d2;
          best = j;
        }
      }
      labels[i] = best;
    }
    for (let j = 0; j < 3; j++) {
      let sx = 0;
      let sy = 0;
      let cnt = 0;
      for (let i = 0; i < S24_UNIFORM_PTS.length; i++) {
        if (labels[i] === j) {
          sx += S24_UNIFORM_PTS[i][0];
          sy += S24_UNIFORM_PTS[i][1];
          cnt++;
        }
      }
      if (cnt > 0) mu[j] = [sx / cnt, sy / cnt];
    }
  }

  // Exact Sutherland-Hodgman half-plane clipping for each Voronoi cell inside S24_BOX
  const clipHalfPlane = (poly: Point[], ax: number, ay: number, bx: number, by: number): Point[] => {
    // Keep points closer to A than B: (p - M) . (B - A) <= 0
    const mx = 0.5 * (ax + bx);
    const my = 0.5 * (ay + by);
    const nx = bx - ax;
    const ny = by - ay;
    const evalFn = (p: Point) => (p[0] - mx) * nx + (p[1] - my) * ny;
    const out: Point[] = [];
    for (let i = 0; i < poly.length; i++) {
      const curr = poly[i];
      const next = poly[(i + 1) % poly.length];
      const dCurr = evalFn(curr);
      const dNext = evalFn(next);
      if (dCurr <= 0) {
        out.push(curr);
        if (dNext > 0) {
          const t = dCurr / (dCurr - dNext);
          out.push([curr[0] + t * (next[0] - curr[0]), curr[1] + t * (next[1] - curr[1])]);
        }
      } else if (dNext <= 0) {
        const t = dCurr / (dCurr - dNext);
        out.push([curr[0] + t * (next[0] - curr[0]), curr[1] + t * (next[1] - curr[1])]);
      }
    }
    return out;
  };

  const baseBox: Point[] = [
    [S24_BOX.x0, S24_BOX.y0],
    [S24_BOX.x1, S24_BOX.y0],
    [S24_BOX.x1, S24_BOX.y1],
    [S24_BOX.x0, S24_BOX.y1],
  ];
  const polygons = mu.map((c, j) => {
    let poly = baseBox.slice();
    for (let k = 0; k < 3; k++) {
      if (k !== j) poly = clipHalfPlane(poly, c[0], c[1], mu[k][0], mu[k][1]);
    }
    return poly;
  });

  return {centroids: mu, labels, polygons};
}

export const S24_KMEANS = computeUniformKMeans3();

// Uniform x-marginal histogram counts (8 bins) showing flat density with zero peaks
export const S24_HIST_BINS: readonly number[] = (() => {
  const bins = new Array<number>(8).fill(0);
  const w = S24_BOX.x1 - S24_BOX.x0;
  for (const [x] of S24_UNIFORM_PTS) {
    const idx = Math.min(7, Math.max(0, Math.floor(((x - S24_BOX.x0) / w) * 8)));
    bins[idx]++;
  }
  return bins;
})();

// ===========================================================================
// s25 · Gene Expression Homolog Heatmap & Stellar Emission Spectra
// ===========================================================================
export type GeneRow = {
  readonly family: 0 | 1 | 2;
  readonly unsortedIdx: number;
  readonly sortedIdx: number;
  readonly values: readonly number[]; // 14 conditions in [0, 1]
};

const rng25 = mulberry32(22925);
const UNSORTED_ORDER = [4, 9, 1, 7, 11, 2, 6, 0, 10, 3, 8, 5];
export const S25_GENE_ROWS: readonly GeneRow[] = Array.from({length: 12}, (_, sortedIdx) => {
  const family = Math.floor(sortedIdx / 4) as 0 | 1 | 2;
  const values = Array.from({length: 14}, (_, c) => {
    let base = 0.22;
    if (family === 0 && c < 5) base = 0.86;
    else if (family === 1 && c >= 4 && c < 10) base = 0.84;
    else if (family === 2 && c >= 9) base = 0.88;
    return Math.max(0.08, Math.min(0.98, base + (rng25() - 0.5) * 0.24));
  });
  return {family, unsortedIdx: UNSORTED_ORDER[sortedIdx], sortedIdx, values};
});

// Three physical stellar spectral classes over normalized wavelength lambda in [0, 1]
export function starSpectrumHot(lam: number): number {
  const cont = 0.92 * Math.exp(-Math.pow((lam - 0.22) / 0.26, 2));
  const hBeta = -0.18 * Math.exp(-Math.pow((lam - 0.34) / 0.018, 2));
  const hAlpha = 0.22 * Math.exp(-Math.pow((lam - 0.64) / 0.02, 2));
  return Math.max(0.04, cont + hBeta + hAlpha);
}

export function starSpectrumSolar(lam: number): number {
  const cont = 0.84 * Math.exp(-Math.pow((lam - 0.48) / 0.27, 2));
  const naLine = -0.15 * Math.exp(-Math.pow((lam - 0.56) / 0.018, 2));
  const caLine = 0.16 * Math.exp(-Math.pow((lam - 0.38) / 0.022, 2));
  return Math.max(0.04, cont + naLine + caLine);
}

export function starSpectrumCool(lam: number): number {
  const cont = 0.88 * Math.exp(-Math.pow((lam - 0.76) / 0.25, 2));
  const tiO = -0.14 * Math.exp(-Math.pow((lam - 0.69) / 0.024, 2));
  const irLine = 0.18 * Math.exp(-Math.pow((lam - 0.85) / 0.02, 2));
  return Math.max(0.04, cont + tiO + irLine);
}

// ===========================================================================
// s26 · Four Tight Blobs in Two Neighboring Pairs (2x2 Hierarchy)
// ===========================================================================
export const S26_BLOB_CENTERS: readonly Point[] = [
  [375, 290], // Left-Top (blob 0)
  [425, 520], // Left-Bottom (blob 1)
  [855, 290], // Right-Top (blob 2)
  [905, 520], // Right-Bottom (blob 3)
];

const rng26 = mulberry32(22926);
export const S26_BLOBS: readonly (readonly Point[])[] = S26_BLOB_CENTERS.map(([cx, cy]) =>
  Array.from({length: 16}, () => {
    const [gx, gy] = boxMuller(rng26);
    return [cx + gx * 36, cy + gy * 34] as Point;
  }),
);

// Normalized J(k) preview values for k = 1, 2, 3, 4
export const S26_JK_PREVIEW: readonly (readonly [number, number])[] = [
  [1, 92],
  [2, 34],
  [3, 21],
  [4, 8],
];

// ===========================================================================
// s27 · Synchronized n = 24 Points -> k = 1, 2, 4, 8, 24 Collapse to J(n) = 0
// ===========================================================================
const rng27 = mulberry32(22927);
const S27_SEEDS: readonly Point[] = [
  [275, 300],
  [295, 595],
  [695, 295],
  [720, 600],
];

export const S27_POINTS: readonly Point[] = S27_SEEDS.flatMap(([cx, cy]) =>
  Array.from({length: 6}, () => {
    const [gx, gy] = boxMuller(rng27);
    return [
      Math.max(155, Math.min(865, cx + gx * 68)),
      Math.max(195, Math.min(725, cy + gy * 66)),
    ] as Point;
  }),
);

// Compute exact deterministic k-means solutions for k = 1..24 so left cloud & right J(k) match 100%
export type KMeansSolution = {
  readonly k: number;
  readonly centroids: readonly Point[];
  readonly assign: readonly number[];
  readonly distortion: number;
};

function solveKMeansExact(pts: readonly Point[], k: number): KMeansSolution {
  if (k >= pts.length) {
    return {
      k: pts.length,
      centroids: pts.slice(),
      assign: pts.map((_, i) => i),
      distortion: 0,
    };
  }
  // Farthest-first deterministic seeding for clean strictly monotone J(k)
  const chosen: number[] = [0];
  while (chosen.length < k) {
    let bestIdx = 0;
    let bestDist = -1;
    for (let i = 0; i < pts.length; i++) {
      let minD = Infinity;
      for (const c of chosen) {
        const d2 = (pts[i][0] - pts[c][0]) ** 2 + (pts[i][1] - pts[c][1]) ** 2;
        if (d2 < minD) minD = d2;
      }
      if (minD > bestDist) {
        bestDist = minD;
        bestIdx = i;
      }
    }
    chosen.push(bestIdx);
  }
  const mu: [number, number][] = chosen.map(i => [pts[i][0], pts[i][1]]);
  const assign = new Array<number>(pts.length).fill(0);

  for (let it = 0; it < 20; it++) {
    for (let i = 0; i < pts.length; i++) {
      let best = 0;
      let bestD = Infinity;
      for (let j = 0; j < k; j++) {
        const d2 = (pts[i][0] - mu[j][0]) ** 2 + (pts[i][1] - mu[j][1]) ** 2;
        if (d2 < bestD) {
          bestD = d2;
          best = j;
        }
      }
      assign[i] = best;
    }
    for (let j = 0; j < k; j++) {
      let sx = 0;
      let sy = 0;
      let cnt = 0;
      for (let i = 0; i < pts.length; i++) {
        if (assign[i] === j) {
          sx += pts[i][0];
          sy += pts[i][1];
          cnt++;
        }
      }
      if (cnt > 0) mu[j] = [sx / cnt, sy / cnt];
    }
  }

  let dist = 0;
  for (let i = 0; i < pts.length; i++) {
    const c = mu[assign[i]];
    dist += (pts[i][0] - c[0]) ** 2 + (pts[i][1] - c[1]) ** 2;
  }
  return {k, centroids: mu, assign, distortion: dist};
}

const rawS27Solutions = Array.from({length: 24}, (_, idx) => solveKMeansExact(S27_POINTS, idx + 1));
const maxS27Dist = rawS27Solutions[0].distortion || 1;
// Enforce exact monotonicity for display curve (numerical safeguard)
let runningMin = 100;
export const S27_SOLUTIONS: readonly KMeansSolution[] = rawS27Solutions.map((sol, idx) => {
  const norm = idx === 23 ? 0 : Math.min(runningMin, (sol.distortion / maxS27Dist) * 100);
  runningMin = norm;
  return {...sol, distortion: norm};
});

// ===========================================================================
// s28 · Miniature Domain Hypothesis Point Clouds (k=2, k=5, Multi-k)
// ===========================================================================
const rng28 = mulberry32(22928);
function makeMiniCloud(centers: readonly Point[], perCluster: number, sx: number, sy: number): readonly (readonly [number, number, number])[] {
  const out: [number, number, number][] = [];
  centers.forEach(([cx, cy], cIdx) => {
    for (let i = 0; i < perCluster; i++) {
      const [gx, gy] = boxMuller(rng28);
      out.push([cx + gx * sx, cy + gy * sy, cIdx]);
    }
  });
  return out;
}

export const S28_K2_PTS = makeMiniCloud([[1080, 205], [1305, 205]], 14, 34, 28);
export const S28_K5_PTS = makeMiniCloud(
  [[1025, 412], [1115, 488], [1195, 405], [1280, 486], [1355, 415]],
  8,
  20,
  18,
);
export const S28_MULTI_PTS = makeMiniCloud(
  [[1055, 652], [1110, 720], [1255, 652], [1310, 720]],
  9,
  22,
  16,
);

// ===========================================================================
// s29 · Interlocking Spatial Crescents & PCA Eigenvalue Spectrum
// ===========================================================================
const rng29 = mulberry32(22929);
export const S29_CRESCENT_A: readonly Point[] = Array.from({length: 34}, (_, i) => {
  const th = Math.PI * (0.06 + (0.88 * i) / 33);
  const [gx, gy] = boxMuller(rng29);
  const r = 175 + gx * 13;
  return [445 + Math.cos(th) * r, 520 - Math.sin(th) * r + gy * 9] as Point;
});

export const S29_CRESCENT_B: readonly Point[] = Array.from({length: 34}, (_, i) => {
  const th = Math.PI * (0.06 + (0.88 * i) / 33);
  const [gx, gy] = boxMuller(rng29);
  const r = 175 + gx * 13;
  return [565 - Math.cos(th) * r, 465 + Math.sin(th) * r + gy * 9] as Point;
});

export const S29_EIGENVALUES: readonly number[] = [0.54, 0.26, 0.10, 0.05, 0.03, 0.02];

// ===========================================================================
// s30 · K-Means Rigid Voronoi -> Anisotropic Tilted Gaussian Mixture Model
// ===========================================================================
export type GmmPoint = {
  readonly x: number;
  readonly y: number;
  readonly hardCluster: 0 | 1; // nearest centroid under Euclidean k-means
  readonly softP1: number;     // exact Gaussian posterior p(z=1 | x)
};

// Component 1: compact slightly tilted cyan Gaussian centered at (685, 420)
// Component 2: elongated diagonally tilted coral Gaussian centered at (1145, 470)
export const S30_MU1: Point = [685, 420];
export const S30_MU2: Point = [1145, 470];

// Exact 2D Gaussian PDF for arbitrary rotated ellipse (rx, ry, angle)
function rotatedGaussian(x: number, y: number, cx: number, cy: number, rx: number, ry: number, angle: number): number {
  const dx = x - cx;
  const dy = y - cy;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const u = (dx * ca + dy * sa) / rx;
  const v = (-dx * sa + dy * ca) / ry;
  return (1 / (2 * Math.PI * rx * ry)) * Math.exp(-0.5 * (u * u + v * v));
}

export const S30_COMP1 = {cx: 685, cy: 420, rx: 132, ry: 88, angle: -0.24, phi: 0.48} as const;
export const S30_COMP2 = {cx: 1145, cy: 470, rx: 240, ry: 96, angle: 0.38, phi: 0.52} as const;

export function s30Posterior1(x: number, y: number): number {
  const p1 = S30_COMP1.phi * rotatedGaussian(x, y, S30_COMP1.cx, S30_COMP1.cy, S30_COMP1.rx, S30_COMP1.ry, S30_COMP1.angle);
  const p2 = S30_COMP2.phi * rotatedGaussian(x, y, S30_COMP2.cx, S30_COMP2.cy, S30_COMP2.rx, S30_COMP2.ry, S30_COMP2.angle);
  return p1 / (p1 + p2 + 1e-18);
}

const rng30 = mulberry32(22930);
export const S30_POINTS: readonly GmmPoint[] = (() => {
  const pts: GmmPoint[] = [];
  const sampleComp = (c: typeof S30_COMP1 | typeof S30_COMP2, count: number) => {
    const ca = Math.cos(c.angle);
    const sa = Math.sin(c.angle);
    for (let i = 0; i < count; i++) {
      const [u, v] = boxMuller(rng30);
      const lx = Math.max(-2.0, Math.min(2.0, u)) * c.rx;
      const ly = Math.max(-2.0, Math.min(2.0, v)) * c.ry;
      const x = Math.max(200, Math.min(1720, c.cx + lx * ca - ly * sa));
      const y = Math.max(205, Math.min(710, c.cy + lx * sa + ly * ca));
      const d1 = (x - S30_MU1[0]) ** 2 + (y - S30_MU1[1]) ** 2;
      const d2 = (x - S30_MU2[0]) ** 2 + (y - S30_MU2[1]) ** 2;
      pts.push({x, y, hardCluster: d1 <= d2 ? 0 : 1, softP1: s30Posterior1(x, y)});
    }
  };
  sampleComp(S30_COMP1, 44);
  sampleComp(S30_COMP2, 48);
  return pts;
})();

// Highlighted ambiguous boundary point sitting just left of the Voronoi midline inside the overlap zone
export const S30_PROBE_PT: Point = [894, 434];
export const S30_PROBE_P1 = Math.round(s30Posterior1(S30_PROBE_PT[0], S30_PROBE_PT[1]) * 100);
