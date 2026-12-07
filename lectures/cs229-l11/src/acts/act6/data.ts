// Procedural mathematical datasets for Stanford CS229 L11 · Act 6 (PCA Applications, Eigenfaces & Unification).
// 100% deterministic seeded generation (zero Math.random(), zero CJK, zero raw hex colors).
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

function gaussian(rng: () => number): number {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// ---------------------------------------------------------------------------
// s51: 50-dimensional automobile feature vector + 2D compressed fleet scatter
// ---------------------------------------------------------------------------
export const AUTO_FEATURE_50: readonly number[] = (() => {
  const rng = mulberry32(229511);
  return Array.from({length: 50}, (_, i) => {
    const wave = 0.52 + 0.34 * Math.sin(i * 0.37 + 0.4) * Math.cos(i * 0.14);
    const jitter = (rng() - 0.5) * 0.28;
    return Math.max(0.12, Math.min(0.96, wave + jitter));
  });
})();

export type FleetDot = {
  x: number;
  y: number;
  cluster: 0 | 1 | 2 | 3; // 0: SUVs, 1: Sedans, 2: Hybrids, 3: Outliers
  delay: number;
};

export const AUTO_FLEET_2D: readonly FleetDot[] = (() => {
  const rng = mulberry32(229512);
  const out: FleetDot[] = [];
  const centers: readonly [number, number, number, number][] = [
    [-2.15, 1.55, 0.56, 0.44], // SUVs
    [0.35, -1.25, 0.62, 0.42], // Sedans
    [2.35, 1.15, 0.50, 0.46],  // Hybrids
  ];
  for (let c = 0; c < 3; c++) {
    const [cx, cy, sx, sy] = centers[c];
    for (let i = 0; i < 16; i++) {
      const gx = gaussian(rng);
      const gy = gaussian(rng);
      const x = Math.max(-3.6, Math.min(3.6, cx + gx * sx + gy * 0.16));
      const y = Math.max(-2.7, Math.min(2.7, cy + gy * sy - gx * 0.12));
      out.push({x, y, cluster: c as 0 | 1 | 2, delay: (c * 16 + i) / 48});
    }
  }
  const outliers: readonly [number, number][] = [
    [-3.15, -2.05],
    [3.18, -1.85],
    [-0.15, 2.38],
  ];
  outliers.forEach(([x, y], i) => out.push({x, y, cluster: 3, delay: 0.88 + i * 0.04}));
  return out;
})();

// ---------------------------------------------------------------------------
// s52: Supervised preprocessing, VC complexity & covariance eigengap
// ---------------------------------------------------------------------------
export type LabeledPt2D = {x: number; y: number; cls: 0 | 1};
export type LabeledPt3D = {p: Vec3; cls: 0 | 1};

export const PREPROC_CLOUD_3D: readonly LabeledPt3D[] = (() => {
  const rng = mulberry32(229521);
  const out: LabeledPt3D[] = [];
  for (let i = 0; i < 28; i++) {
    const cls: 0 | 1 = i < 14 ? 0 : 1;
    const sgn = cls === 0 ? -1 : 1;
    const u = sgn * (0.48 + rng() * 0.55);
    const v = (rng() - 0.5) * 1.45;
    const w = (rng() - 0.5) * 1.15;
    out.push({p: [u, v, w], cls});
  }
  return out;
})();

export const SCARCE_TRAIN_PTS: readonly LabeledPt2D[] = [
  {x: 0.12, y: 0.28, cls: 0},
  {x: 0.22, y: 0.62, cls: 0},
  {x: 0.34, y: 0.40, cls: 0},
  {x: 0.44, y: 0.72, cls: 0},
  {x: 0.28, y: 0.18, cls: 0},
  {x: 0.56, y: 0.22, cls: 1},
  {x: 0.66, y: 0.58, cls: 1},
  {x: 0.76, y: 0.34, cls: 1},
  {x: 0.84, y: 0.76, cls: 1},
  {x: 0.68, y: 0.82, cls: 1},
];

export const EIGENGAP_SPECTRUM: readonly number[] = [0.95, 0.78, 0.61, 0.16, 0.12, 0.10, 0.08, 0.06];

// ---------------------------------------------------------------------------
// s53: Helicopter pilot survey (2D) + 3D signal manifold with isotropic noise
// ---------------------------------------------------------------------------
export const PILOT_SURVEY_2D: readonly [number, number][] = (() => {
  const rng = mulberry32(229531);
  const out: [number, number][] = [];
  for (let i = 0; i < 24; i++) {
    const s = -2.4 + (4.8 * i) / 23 + (rng() - 0.5) * 0.16;
    const perp = gaussian(rng) * 0.44;
    const x = s * 0.74 - perp * 0.67;
    const y = s * 0.67 + perp * 0.74;
    out.push([Math.max(-2.7, Math.min(2.7, x)), Math.max(-2.7, Math.min(2.7, y))]);
  }
  return out;
})();

export type SignalPoint3D = {
  clean: Vec3;
  noisy: Vec3;
};

export const SIGNAL_MANIFOLD_3D: readonly SignalPoint3D[] = (() => {
  const rng = mulberry32(229532);
  const out: SignalPoint3D[] = [];
  for (let i = 0; i < 44; i++) {
    const u = -1.65 + (3.3 * i) / 43;
    const v = 0.78 * Math.sin(u * 1.75) + 0.18 * Math.cos(u * 3.1);
    // Clean signal lies strictly on the tilted 2D subspace plane z = 0.22*u - 0.14*v
    const cleanZ = 0.22 * u - 0.14 * v;
    const nPerp = gaussian(rng) * 0.52;
    const nTangU = gaussian(rng) * 0.08;
    const nTangV = gaussian(rng) * 0.08;
    // Plane normal proportional to (-0.22, 0.14, 1.0)
    const inv = 1 / Math.hypot(-0.22, 0.14, 1);
    const nx = -0.22 * inv;
    const ny = 0.14 * inv;
    const nz = 1.0 * inv;
    out.push({
      clean: [u, v, cleanZ],
      noisy: [u + nTangU + nPerp * nx, v + nTangV + nPerp * ny, cleanZ + nPerp * nz],
    });
  }
  return out;
})();

// ---------------------------------------------------------------------------
// s54 & s55: Procedural Eigenfaces luminance grids (16x16 & 12x12) + 3D eigenspace
// ---------------------------------------------------------------------------
function evalMeanFace(u: number, v: number): number {
  // Normalized face coords: u in [-1, 1] (left..right), v in [-1, 1] (top..bottom)
  const headR = Math.hypot(u / 0.74, (v + 0.04) / 0.88);
  const headMask = Math.max(0, 1 - Math.pow(headR, 3.6));
  const brow = 0.18 * Math.exp(-Math.pow((v + 0.24) / 0.14, 2) - Math.pow(u / 0.52, 2));
  const leftEye = -0.44 * Math.exp(-Math.pow((u + 0.25) / 0.13, 2) - Math.pow((v + 0.12) / 0.09, 2));
  const rightEye = -0.44 * Math.exp(-Math.pow((u - 0.25) / 0.13, 2) - Math.pow((v + 0.12) / 0.09, 2));
  const nose = 0.24 * Math.exp(-Math.pow(u / 0.11, 2) - Math.pow((v - 0.08) / 0.26, 2));
  const cheeks =
    0.16 * Math.exp(-Math.pow((u + 0.36) / 0.22, 2) - Math.pow((v - 0.14) / 0.22, 2)) +
    0.16 * Math.exp(-Math.pow((u - 0.36) / 0.22, 2) - Math.pow((v - 0.14) / 0.22, 2));
  const mouth = -0.32 * Math.exp(-Math.pow(u / 0.22, 2) - Math.pow((v - 0.42) / 0.075, 2));
  const hair = -0.30 * Math.exp(-Math.pow((v + 0.72) / 0.20, 2) - Math.pow(u / 0.72, 2));
  const raw = headMask * (0.64 + brow + leftEye + rightEye + nose + cheeks + mouth + hair);
  return Math.max(0.05, Math.min(0.95, raw));
}

function evalEigenMode(mode: 0 | 1 | 2 | 3, u: number, v: number): number {
  const headR = Math.hypot(u / 0.76, (v + 0.04) / 0.88);
  const env = Math.max(0, 1 - Math.pow(headR, 3.2));
  if (mode === 0) {
    // u_1: Global left-to-right illumination mode
    return env * (u * 1.12);
  }
  if (mode === 1) {
    // u_2: Eye spacing & brow contrast mode
    const outerEyes =
      Math.exp(-Math.pow((u + 0.34) / 0.16, 2) - Math.pow((v + 0.14) / 0.13, 2)) +
      Math.exp(-Math.pow((u - 0.34) / 0.16, 2) - Math.pow((v + 0.14) / 0.13, 2));
    const innerBridge = Math.exp(-Math.pow(u / 0.18, 2) - Math.pow((v + 0.10) / 0.22, 2));
    const cheekShadow = 0.45 * Math.exp(-Math.pow((v - 0.26) / 0.22, 2) - Math.pow(u / 0.42, 2));
    return env * (1.25 * innerBridge - 1.15 * outerEyes + cheekShadow);
  }
  if (mode === 2) {
    // u_3: Jaw width & cheek silhouette mode
    const jaw = Math.exp(-Math.pow((v - 0.46) / 0.24, 2)) * (Math.abs(u) * 1.65 - 0.55);
    const forehead = -0.55 * Math.exp(-Math.pow((v + 0.46) / 0.22, 2));
    return env * (jaw + forehead);
  }
  // u_4: Top-down lighting & nose-mouth relief
  const noseMouth =
    0.75 * Math.exp(-Math.pow(u / 0.16, 2) - Math.pow((v - 0.05) / 0.22, 2)) -
    0.70 * Math.exp(-Math.pow(u / 0.26, 2) - Math.pow((v - 0.44) / 0.11, 2));
  return env * (-0.58 * v + noseMouth);
}

export function buildPortraitGrid(size: number, weights: readonly [number, number, number, number]): number[][] {
  const grid: number[][] = [];
  for (let r = 0; r < size; r++) {
    const v = ((r + 0.5) / size) * 2 - 1;
    const row: number[] = [];
    for (let c = 0; c < size; c++) {
      const u = ((c + 0.5) / size) * 2 - 1;
      let val = evalMeanFace(u, v);
      val += weights[0] * evalEigenMode(0, u, v);
      val += weights[1] * evalEigenMode(1, u, v);
      val += weights[2] * evalEigenMode(2, u, v);
      val += weights[3] * evalEigenMode(3, u, v);
      row.push(Math.max(0.05, Math.min(0.96, val)));
    }
    grid.push(row);
  }
  return grid;
}

export function buildEigenModeGrid(size: number, mode: 0 | 1 | 2 | 3): number[][] {
  const grid: number[][] = [];
  for (let r = 0; r < size; r++) {
    const v = ((r + 0.5) / size) * 2 - 1;
    const row: number[] = [];
    for (let c = 0; c < size; c++) {
      const u = ((c + 0.5) / size) * 2 - 1;
      row.push(Math.max(-1, Math.min(1, evalEigenMode(mode, u, v))));
    }
    grid.push(row);
  }
  return grid;
}

export const PORTRAIT_16 = buildPortraitGrid(16, [0.22, 0.18, -0.14, 0.16]);
export const MEAN_FACE_16 = buildPortraitGrid(16, [0, 0, 0, 0]);
export const EIGENFACES_12: readonly number[][][] = [
  buildEigenModeGrid(12, 0),
  buildEigenModeGrid(12, 1),
  buildEigenModeGrid(12, 2),
  buildEigenModeGrid(12, 3),
];
export const TARGET_PORTRAIT_14 = buildPortraitGrid(14, [0.26, -0.22, 0.18, 0.20]);
export const TARGET_NOISE_14: readonly (readonly number[])[] = (() => {
  const rng = mulberry32(229551);
  return Array.from({length: 14}, () => Array.from({length: 14}, () => (rng() - 0.5) * 0.42));
})();

export type EigenspaceNode = {
  p: Vec3;
  role: 'gallery' | 'query' | 'match' | 'far';
};

export const EIGENSPACE_NODES_3D: readonly EigenspaceNode[] = (() => {
  const rng = mulberry32(229552);
  const out: EigenspaceNode[] = [
    {p: [0.62, 0.48, 0.52], role: 'query'},
    {p: [0.88, 0.64, 0.40], role: 'match'},
    {p: [-0.96, -0.78, -0.46], role: 'far'},
  ];
  for (let i = 0; i < 22; i++) {
    const x = (rng() - 0.5) * 2.4;
    const y = (rng() - 0.5) * 2.1;
    const z = (rng() - 0.5) * 1.5;
    // Keep clear of query/match pair so caliper is unmistakably clean
    if (Math.hypot(x - 0.75, y - 0.56, z - 0.46) < 0.65) continue;
    out.push({p: [x, y, z], role: 'gallery'});
  }
  return out;
})();

// ---------------------------------------------------------------------------
// s56: EM Gaussian clusters (2D) vs PCA elongated linear subspace ribbon (3D)
// ---------------------------------------------------------------------------
export type ClusterPt = {x: number; y: number; k: 0 | 1 | 2};
export const EM_CLOUDS_2D: readonly ClusterPt[] = (() => {
  const rng = mulberry32(229561);
  const out: ClusterPt[] = [];
  const specs: readonly [number, number, number, number, number][] = [
    [325, 445, 76, 44, -0.35],
    [610, 410, 68, 40, 0.48],
    [475, 615, 82, 42, 0.14],
  ];
  specs.forEach(([cx, cy, rx, ry, ang], k) => {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    for (let i = 0; i < 16; i++) {
      const lx = gaussian(rng) * rx * 0.56;
      const ly = gaussian(rng) * ry * 0.56;
      out.push({
        x: cx + lx * ca - ly * sa,
        y: cy + lx * sa + ly * ca,
        k: k as 0 | 1 | 2,
      });
    }
  });
  return out;
})();

export const PCA_RIBBON_3D: readonly Vec3[] = (() => {
  const rng = mulberry32(229562);
  const out: Vec3[] = [];
  for (let i = 0; i < 38; i++) {
    const u = gaussian(rng) * 0.92;
    const v = gaussian(rng) * 0.54;
    const z = 0.24 * u - 0.16 * v + gaussian(rng) * 0.055;
    out.push([
      Math.max(-1.6, Math.min(1.6, u)),
      Math.max(-1.2, Math.min(1.2, v)),
      z,
    ]);
  }
  return out;
})();

// ---------------------------------------------------------------------------
// s58: Multi-start EM landscape + PCA imputation matrix
// ---------------------------------------------------------------------------
export function bumpyLogLik(x: number): number {
  return (
    0.26 +
    0.34 * Math.exp(-Math.pow((x - 0.22) / 0.12, 2)) +
    0.66 * Math.exp(-Math.pow((x - 0.54) / 0.14, 2)) +
    0.42 * Math.exp(-Math.pow((x - 0.82) / 0.11, 2))
  );
}

export const CHECKLIST_EIGENGAP: readonly number[] = [0.94, 0.76, 0.58, 0.15, 0.11, 0.08, 0.06];

// ---------------------------------------------------------------------------
// s59: 3D Frontier Generative Manifold trajectories (noise -> data manifold)
// ---------------------------------------------------------------------------
export type DiffusionPath3D = {
  start: Vec3;
  end: Vec3;
  midOffset: Vec3;
};

export const DIFFUSION_PATHS_3D: readonly DiffusionPath3D[] = (() => {
  const rng = mulberry32(229591);
  const out: DiffusionPath3D[] = [];
  for (let i = 0; i < 16; i++) {
    const th = (i / 16) * Math.PI * 2;
    const rad = 0.95 + 0.16 * Math.cos(th * 2);
    const ex = Math.cos(th) * rad;
    const ey = Math.sin(th) * rad * 0.72;
    const ez = 0.32 * Math.sin(th * 2);
    const sx = ex * 1.55 + gaussian(rng) * 0.42;
    const sy = ey * 1.55 + gaussian(rng) * 0.42;
    const sz = ez + 0.85 + rng() * 0.55;
    out.push({
      start: [sx, sy, sz],
      end: [ex, ey, ez],
      midOffset: [(rng() - 0.5) * 0.35, (rng() - 0.5) * 0.35, 0.18],
    });
  }
  return out;
})();

// ---------------------------------------------------------------------------
// s60: ICA cocktail-party non-orthogonal scatter & source waveforms
// ---------------------------------------------------------------------------
export const ICA_SCATTER_2D: readonly [number, number][] = (() => {
  const rng = mulberry32(229601);
  const out: [number, number][] = [];
  // Two independent uniform/super-Gaussian sources s1, s2 mixed by oblique A
  // a1 = (0.94, 0.34), a2 = (0.30, 0.95) -> angle ~52 deg (non-orthogonal!)
  for (let i = 0; i < 42; i++) {
    const s1 = (rng() * 2 - 1) * 1.15;
    const s2 = (rng() * 2 - 1) * 1.15;
    const x1 = 0.94 * s1 + 0.30 * s2;
    const x2 = 0.34 * s1 + 0.95 * s2;
    out.push([x1, x2]);
  }
  return out;
})();

export function sourceWave1(t: number): number {
  return 0.62 * Math.sin(t * 7.2) + 0.28 * Math.sin(t * 15.8 + 0.6) + 0.15 * Math.cos(t * 3.4);
}

export function sourceWave2(t: number): number {
  return 0.54 * Math.cos(t * 10.5 - 0.4) + 0.34 * Math.sin(t * 21.0) - 0.18 * Math.sin(t * 4.9);
}
