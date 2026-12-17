// Deterministic mathematical data & analytical models for Stanford CS229 L10 Act 4 (s31-s40).
// Pure English, zero runtime randomness, exact bivariate/univariate Gaussian densities.

export type Pt2 = readonly [number, number];

export type Photon = {
  x: number;
  y: number;
  source: 0 | 1; // 0 = compact quasar, 1 = extended tilted stellar disk
  arriveFrame: number; // deterministic staggered arrival frame in s31
  p1: number; // true GMM posterior p(z = 1 | x)
  kmeansWrong: boolean; // true if spherical k-means misassigns this disk photon to the quasar
};

// Seeded PRNG (mulberry32) for 100% deterministic reproducible geometry
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeGaussianPair(rand: () => number): [number, number] {
  const u1 = Math.max(1e-7, rand());
  const u2 = rand();
  const r = Math.sqrt(-2 * Math.log(u1));
  const th = 2 * Math.PI * u2;
  return [r * Math.cos(th), r * Math.sin(th)];
}

// ===========================================================================
// 1. Astronomy Photon Detector Plate (s31, s32, s33)
// Plate coordinate space: x in [-3.8, 3.8], y in [-2.3, 2.3]
// ===========================================================================
export const QUASAR_MU: Pt2 = [-1.55, 0.35];
export const QUASAR_SIGMA = 0.44;
export const QUASAR_HEIGHT = 2.45;

export const DISK_MU: Pt2 = [1.25, -0.22];
export const DISK_SIGMA_MAJOR = 1.48;
export const DISK_SIGMA_MINOR = 0.52;
export const DISK_ANGLE = 0.46; // radians (~26.4 deg tilt)
export const DISK_HEIGHT = 1.02;

export function quasarDensity(x: number, y: number): number {
  const dx = x - QUASAR_MU[0];
  const dy = y - QUASAR_MU[1];
  const q = (dx * dx + dy * dy) / (2 * QUASAR_SIGMA * QUASAR_SIGMA);
  return QUASAR_HEIGHT * Math.exp(-q);
}

export function diskDensity(x: number, y: number): number {
  const dx = x - DISK_MU[0];
  const dy = y - DISK_MU[1];
  const c = Math.cos(-DISK_ANGLE);
  const s = Math.sin(-DISK_ANGLE);
  const lx = dx * c - dy * s;
  const ly = dx * s + dy * c;
  const q =
    (lx * lx) / (2 * DISK_SIGMA_MAJOR * DISK_SIGMA_MAJOR) +
    (ly * ly) / (2 * DISK_SIGMA_MINOR * DISK_SIGMA_MINOR);
  return DISK_HEIGHT * Math.exp(-q);
}

export function gmmPlateDensity(x: number, y: number): number {
  return quasarDensity(x, y) + diskDensity(x, y);
}

export function platePosterior1(x: number, y: number): number {
  const g1 = quasarDensity(x, y);
  const g2 = diskDensity(x, y);
  const s = g1 + g2;
  return s > 1e-12 ? g1 / s : 0.5;
}

// Euclidean distance test against spherical k-means Voronoi bisector
export function isCloserToQuasar(x: number, y: number): boolean {
  const d1 = (x - QUASAR_MU[0]) ** 2 + (y - QUASAR_MU[1]) ** 2;
  const d2 = (x - DISK_MU[0]) ** 2 + (y - DISK_MU[1]) ** 2;
  return d1 < d2;
}

function buildPlatePhotons(): readonly Photon[] {
  const rand = mulberry32(229104);
  const list: Photon[] = [];
  const cosD = Math.cos(DISK_ANGLE);
  const sinD = Math.sin(DISK_ANGLE);

  // 64 tight compact quasar photons
  for (let i = 0; i < 64; i++) {
    const [z1, z2] = makeGaussianPair(rand);
    const x = Math.max(-3.4, Math.min(3.4, QUASAR_MU[0] + z1 * QUASAR_SIGMA * 0.96));
    const y = Math.max(-2.0, Math.min(2.0, QUASAR_MU[1] + z2 * QUASAR_SIGMA * 0.96));
    list.push({
      x,
      y,
      source: 0,
      arriveFrame: 1280 + Math.floor(rand() * 440),
      p1: platePosterior1(x, y),
      kmeansWrong: false,
    });
  }

  // 86 extended tilted stellar disk photons (reject out-of-bounds cleanly so zero edge stacking!)
  let diskCount = 0;
  let guard = 0;
  while (diskCount < 86 && guard < 400) {
    guard++;
    const [z1, z2] = makeGaussianPair(rand);
    const lx = z1 * DISK_SIGMA_MAJOR * 0.92;
    const ly = z2 * DISK_SIGMA_MINOR * 0.9;
    const x = DISK_MU[0] + lx * cosD - ly * sinD;
    const y = DISK_MU[1] + lx * sinD + ly * cosD;
    if (x < -3.2 || x > 3.18 || y < -1.92 || y > 1.92) continue;
    const wrong = isCloserToQuasar(x, y);
    list.push({
      x,
      y,
      source: 1,
      arriveFrame: 1280 + Math.floor(rand() * 440),
      p1: platePosterior1(x, y),
      kmeansWrong: wrong,
    });
    diskCount++;
  }

  // Deterministic exemplar photons in the western tip of the tilted disk that spherical k-means slices
  const wingPhotons: readonly Pt2[] = [
    [-0.45, -0.78],
    [-0.68, -0.92],
    [-0.32, -0.58],
    [-0.86, -1.04],
    [-0.55, -0.62],
    [-0.22, -0.44],
  ];
  for (let i = 0; i < wingPhotons.length; i++) {
    const [x, y] = wingPhotons[i];
    list.push({
      x,
      y,
      source: 1,
      arriveFrame: 1380 + i * 48,
      p1: platePosterior1(x, y),
      kmeansWrong: isCloserToQuasar(x, y),
    });
  }

  return list;
}

export const PLATE_PHOTONS: readonly Photon[] = buildPlatePhotons();

// Exemplar single photon highlighted in s31 when introducing coordinates (x, y)
export const S31_EXEMPLAR: Pt2 = [0.78, -0.48];

// ===========================================================================
// 2. Soft Assignment Overlap Corridor (s33)
// Coordinate space: x in [-3.4, 3.4], y in [-2.0, 2.0]
// ===========================================================================
export const S33_MU1: Pt2 = [-1.42, 0.18];
export const S33_MU2: Pt2 = [1.28, -0.14];
export const S33_BORDER_PT: Pt2 = [-0.28, -0.02]; // Clean 0.60 / 0.40 ambiguous photon

export type OverlapPhoton = {
  x: number;
  y: number;
  p1: number; // soft responsibility for source 1 (cyan)
};

function buildOverlapPhotons(): readonly OverlapPhoton[] {
  const rand = mulberry32(229330);
  const pts: OverlapPhoton[] = [];
  const cosD = Math.cos(0.42);
  const sinD = Math.sin(0.42);

  // Core source 1 photons (p1 ~ 0.96..1.00)
  for (let i = 0; i < 36; i++) {
    const [z1, z2] = makeGaussianPair(rand);
    const x = S33_MU1[0] + z1 * 0.48;
    const y = S33_MU1[1] + z2 * 0.46;
    if (x > -3.1 && x < 3.1 && y > -1.75 && y < 1.75) {
      pts.push({x, y, p1: 0.99});
    }
  }

  // Core source 2 photons (p1 ~ 0.00..0.04)
  for (let i = 0; i < 42; i++) {
    const [z1, z2] = makeGaussianPair(rand);
    const lx = z1 * 1.18;
    const ly = z2 * 0.54;
    const x = S33_MU2[0] + lx * cosD - ly * sinD;
    const y = S33_MU2[1] + lx * sinD + ly * cosD;
    if (x > 0.18 && x < 3.1 && y > -1.75 && y < 1.75) {
      pts.push({x, y, p1: 0.01});
    }
  }

  // Overlap corridor photons with genuine intermediate posteriors (kept clear of 0.60/0.40 bar)
  const corridor: readonly [number, number, number][] = [
    [-0.64, 0.54, 0.78],
    [-0.56, -0.52, 0.68],
    [-0.08, 0.48, 0.51],
    [0.24, -0.34, 0.36],
    [0.28, 0.22, 0.27],
    [-0.72, -0.14, 0.84],
    [0.44, -0.66, 0.32],
    [0.38, -0.46, 0.22],
  ];
  for (const [x, y, p1] of corridor) {
    pts.push({x, y, p1});
  }
  return pts;
}

export const S33_PHOTONS: readonly OverlapPhoton[] = buildOverlapPhotons();

// ===========================================================================
// 3. Three Multivariate Gaussian Covariance Geometries (s34)
// ===========================================================================
export function gaussianSphericalZ(u: number, v: number): number {
  const s = 0.62;
  return 1.52 * Math.exp(-(u * u + v * v) / (2 * s * s));
}

export function gaussianDiagonalZ(u: number, v: number): number {
  const sx = 1.02;
  const sy = 0.46;
  return 1.48 * Math.exp(-(u * u) / (2 * sx * sx) - (v * v) / (2 * sy * sy));
}

export const FULL_COV_THETA = 0.58; // ~33.2 deg rotation
export function gaussianFullZ(u: number, v: number): number {
  const c = Math.cos(-FULL_COV_THETA);
  const s = Math.sin(-FULL_COV_THETA);
  const lu = u * c - v * s;
  const lv = u * s + v * c;
  const sx = 1.08;
  const sy = 0.42;
  return 1.48 * Math.exp(-(lu * lu) / (2 * sx * sx) - (lv * lv) / (2 * sy * sy));
}

// ===========================================================================
// 4. Modeling Assumptions & Empty Source Collapse (s35)
// ===========================================================================
export const S35_MU1: Pt2 = [-1.45, 0.42]; // dominant quasar (phi_1 = 0.72)
export const S35_MU2: Pt2 = [1.35, -0.52]; // faint companion star (phi_2 = 0.28)
export const S35_MU3: Pt2 = [1.52, 1.15];  // hypothesized empty source (phi_3 -> 0)

function buildS35Points(): {c1: readonly Pt2[]; c2: readonly Pt2[]} {
  const rand = mulberry32(229350);
  const c1: Pt2[] = [];
  const c2: Pt2[] = [];
  for (let i = 0; i < 54; i++) {
    const [z1, z2] = makeGaussianPair(rand);
    c1.push([
      Math.max(-3.1, Math.min(0.4, S35_MU1[0] + z1 * 0.54)),
      Math.max(-1.6, Math.min(1.8, S35_MU1[1] + z2 * 0.44)),
    ]);
  }
  const c = Math.cos(0.35);
  const s = Math.sin(0.35);
  for (let i = 0; i < 21; i++) {
    const [z1, z2] = makeGaussianPair(rand);
    const lx = z1 * 0.64;
    const ly = z2 * 0.34;
    c2.push([
      Math.max(-0.2, Math.min(3.1, S35_MU2[0] + lx * c - ly * s)),
      Math.max(-1.7, Math.min(0.7, S35_MU2[1] + lx * s + ly * c)),
    ]);
  }
  return {c1, c2};
}

export const S35_CLUSTERS = buildS35Points();

// ===========================================================================
// 5. 1D Forward Generative Model & Oracle GDA Contrast (s36, s38)
// Real line x in [-4.5, 4.5]
// ===========================================================================
export const MU1_1D = -1.72;
export const SIG1_1D = 0.72;
export const MU2_1D = 1.62;
export const SIG2_1D = 1.04;

export function normalPdf1D(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return (1 / (sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
}

export type Sample1D = {
  x: number;
  z: 0 | 1; // 0 = source 1 (cyan), 1 = source 2 (coral)
  dropStart: number; // deterministic frame in s36 when sample drops from bell curve
  curveY: number; // height on its parent bell curve
};

function buildSamples1D(): readonly Sample1D[] {
  // 28 deterministic samples (20 from source 1 ~71%, 8 from source 2 ~29%) matching 0.7 / 0.3 coin
  const raw: readonly [number, 0 | 1][] = [
    [-2.85, 0], [-2.52, 0], [-2.31, 0], [-2.14, 0], [-1.98, 0],
    [-1.86, 0], [-1.74, 0], [-1.62, 0], [-1.51, 0], [-1.39, 0],
    [-1.24, 0], [-1.08, 0], [-0.88, 0], [-0.64, 0], [-2.42, 0],
    [-1.92, 0], [-1.67, 0], [-1.45, 0], [-1.15, 0], [-0.75, 0],
    [0.28, 1], [0.76, 1], [1.14, 1], [1.48, 1], [1.82, 1],
    [2.24, 1], [2.68, 1], [3.12, 1],
  ];

  // Interleave deterministically so drops alternate realistically across bells
  const order = [
    6, 23, 3, 10, 21, 7, 15, 25, 1, 12,
    24, 8, 4, 22, 16, 11, 26, 2, 18, 9,
    20, 5, 17, 13, 27, 0, 14, 19,
  ];

  return order.map((idx, step) => {
    const [x, z] = raw[idx];
    const mu = z === 0 ? MU1_1D : MU2_1D;
    const sig = z === 0 ? SIG1_1D : SIG2_1D;
    const w = z === 0 ? 0.7 : 0.3;
    return {
      x,
      z,
      dropStart: 2210 + step * 11, // last dot starts at 2507, lands smoothly by 2555!
      curveY: w * normalPdf1D(x, mu, sig),
    };
  });
}

export const SAMPLES_1D: readonly Sample1D[] = buildSamples1D();

// Exact empirical means and standard deviations for the oracle GDA pass in s38
function computeEmpirical1D(zTarget: 0 | 1): {mu: number; sig: number; phi: number} {
  const xs = SAMPLES_1D.filter((s) => s.z === zTarget).map((s) => s.x);
  const mu = xs.reduce((a, v) => a + v, 0) / xs.length;
  const variance = xs.reduce((a, v) => a + (v - mu) ** 2, 0) / xs.length;
  return {mu, sig: Math.sqrt(variance), phi: xs.length / SAMPLES_1D.length};
}

export const GDA_FIT_1 = computeEmpirical1D(0);
export const GDA_FIT_2 = computeEmpirical1D(1);
