// Deterministic mathematical datasets, 3D non-convex distortion landscapes,
// and exact K-Means / k-means++ geometry for CS229 L10 Act 2 (s11-s20).
import type {Vec3} from '../../cinema3d';

export type Pt2 = readonly [number, number];

// Deterministic PRNG (Mulberry32) so every cloud & sample is 100% reproducible.
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeGaussianCluster(
  seed: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  count: number,
): Pt2[] {
  const rand = mulberry32(seed);
  const pts: Pt2[] = [];
  for (let i = 0; i < count; i++) {
    const u1 = Math.max(1e-4, rand());
    const u2 = rand();
    const r = Math.min(2.1, Math.sqrt(-2 * Math.log(u1)));
    const th = 2 * Math.PI * u2;
    pts.push([cx + Math.cos(th) * r * rx, cy + Math.sin(th) * r * ry]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// s11: Wildly scattered uniform cloud + 3 ambiguous boundary points
// ---------------------------------------------------------------------------
export const S11_SCATTERED: readonly Pt2[] = (() => {
  const rand = mulberry32(1011);
  const pts: Pt2[] = [];
  for (let i = 0; i < 42; i++) {
    // Normalized in [-1, 1] x [-1, 1], keeping a clear central tug band
    let x = rand() * 2 - 1;
    const y = rand() * 1.82 - 0.91;
    if (Math.abs(x) < 0.14) x += x < 0 ? -0.15 : 0.15;
    pts.push([x, y]);
  }
  return pts;
})();

export const S11_AMBIGUOUS: readonly Pt2[] = [
  [-0.03, -0.44],
  [0.04, 0.04],
  [-0.02, 0.48],
];

// ---------------------------------------------------------------------------
// s12: 3-cluster dataset for Distortion Function J(c, mu)
// ---------------------------------------------------------------------------
export type LabeledPt = {x: number; y: number; cluster: 0 | 1 | 2};

export const S12_CLUSTERS: readonly LabeledPt[] = [
  ...makeGaussianCluster(201, -0.58, -0.34, 0.17, 0.18, 13).map(([x, y]) => ({x, y, cluster: 0 as const})),
  ...makeGaussianCluster(202, 0.56, -0.28, 0.18, 0.17, 13).map(([x, y]) => ({x, y, cluster: 1 as const})),
  ...makeGaussianCluster(203, 0.02, 0.52, 0.19, 0.16, 12).map(([x, y]) => ({x, y, cluster: 2 as const})),
];

export const S12_CENTROIDS: readonly Pt2[] = [0, 1, 2].map((c) => {
  const members = S12_CLUSTERS.filter((p) => p.cluster === c);
  const sx = members.reduce((a, p) => a + p.x, 0) / members.length;
  const sy = members.reduce((a, p) => a + p.y, 0) / members.length;
  return [sx, sy] as const;
});

// ---------------------------------------------------------------------------
// s13: Split-phase coordinate descent (2 clusters + 6 flipping boundary pts)
// ---------------------------------------------------------------------------
export type FlipPt = {x: number; y: number; initC: 0 | 1; optC: 0 | 1};

export const S13_POINTS: readonly FlipPt[] = [
  ...makeGaussianCluster(301, -0.54, 0.04, 0.21, 0.34, 11).map(([x, y]) => ({
    x,
    y,
    initC: 0 as const,
    optC: 0 as const,
  })),
  ...makeGaussianCluster(302, 0.54, -0.04, 0.21, 0.34, 11).map(([x, y]) => ({
    x,
    y,
    initC: 1 as const,
    optC: 1 as const,
  })),
  // Six points initially misassigned across the tilted boundary that flip when mu is fixed
  {x: -0.14, y: -0.42, initC: 1, optC: 0},
  {x: -0.19, y: -0.12, initC: 1, optC: 0},
  {x: -0.11, y: 0.28, initC: 1, optC: 0},
  {x: 0.15, y: -0.26, initC: 0, optC: 1},
  {x: 0.18, y: 0.12, initC: 0, optC: 1},
  {x: 0.12, y: 0.44, initC: 0, optC: 1},
];

// ---------------------------------------------------------------------------
// s14 & s15: Non-convex multi-valley 3D distortion surface
// Deeper emerald global trough at (0.85, -0.55); shallower local basin at (-0.82, 0.52)
// ---------------------------------------------------------------------------
export function distortionSurface(u: number, v: number): number {
  const bowl = 0.26 * (u * u + v * v) + 0.62;
  const localWell = -0.52 * Math.exp(-((u + 0.82) ** 2 + (v - 0.52) ** 2) / 0.42);
  const globalWell = -0.96 * Math.exp(-((u - 0.85) ** 2 + (v + 0.55) ** 2) / 0.48);
  const ridge = 0.34 * Math.exp(-((u - 0.05) ** 2 + (v + 0.02) ** 2) / 0.55);
  const ripple = 0.08 * Math.cos(1.7 * u) * Math.sin(1.4 * v);
  return Math.max(0.08, bowl + localWell + globalWell + ridge + ripple);
}

// Descent trajectory into the mid-elevation local valley (-0.82, 0.52)
export const S14_DESCENT_PATH: readonly Vec3[] = Array.from({length: 44}, (_, i) => {
  const t = i / 43;
  const u = -0.18 + (-0.82 - -0.18) * Math.pow(t, 0.85) - 0.14 * Math.sin(Math.PI * t);
  const v = 1.48 + (0.52 - 1.48) * Math.pow(t, 0.92);
  return [u, v, distortionSurface(u, v) + 0.035] as const;
});

// ---------------------------------------------------------------------------
// s16 & s18: Asymmetric 3-cluster triangle dataset (dense bottom + 2 upper)
// Shows Global Minimum (1 centroid per cloud) vs Local Trap (2 split bottom, 1 straddles top)
// ---------------------------------------------------------------------------
export const S16_DATA: readonly Pt2[] = [
  // Dense wide bottom cluster (16 pts)
  ...makeGaussianCluster(601, -0.26, -0.58, 0.14, 0.13, 8),
  ...makeGaussianCluster(602, 0.26, -0.58, 0.14, 0.13, 8),
  // Upper-left compact cluster (10 pts)
  ...makeGaussianCluster(603, -0.62, 0.48, 0.13, 0.13, 10),
  // Upper-right compact cluster (10 pts)
  ...makeGaussianCluster(604, 0.62, 0.48, 0.13, 0.13, 10),
];

function computeKMeansStep(pts: readonly Pt2[], mus: readonly Pt2[]): {
  assigns: number[];
  nextMus: Pt2[];
  J: number;
} {
  const assigns = pts.map(([x, y]) => {
    let best = 0;
    let bestD = Infinity;
    for (let j = 0; j < mus.length; j++) {
      const d = (x - mus[j][0]) ** 2 + (y - mus[j][1]) ** 2;
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    }
    return best;
  });
  const nextMus: Pt2[] = mus.map((m, j) => {
    let sx = 0;
    let sy = 0;
    let n = 0;
    for (let i = 0; i < pts.length; i++) {
      if (assigns[i] === j) {
        sx += pts[i][0];
        sy += pts[i][1];
        n++;
      }
    }
    return n > 0 ? [sx / n, sy / n] : m;
  });
  let J = 0;
  for (let i = 0; i < pts.length; i++) {
    const m = nextMus[assigns[i]];
    J += (pts[i][0] - m[0]) ** 2 + (pts[i][1] - m[1]) ** 2;
  }
  return {assigns, nextMus, J};
}

export function runKMeansTrajectory(pts: readonly Pt2[], initMus: readonly Pt2[], steps = 4) {
  const history: {mus: readonly Pt2[]; assigns: number[]; J: number}[] = [];
  let cur = initMus;
  for (let s = 0; s < steps; s++) {
    const step = computeKMeansStep(pts, cur);
    history.push({mus: step.nextMus, assigns: step.assigns, J: step.J});
    cur = step.nextMus;
  }
  return {initMus, history};
}

// Favorable init -> Global Minimum (1 centroid per cloud)
export const S16_GOOD = runKMeansTrajectory(
  S16_DATA,
  [
    [-0.08, -0.45],
    [-0.50, 0.35],
    [0.52, 0.34],
  ],
  4,
);

// Unlucky init -> Trapped Local Minimum (2 split bottom, 1 straddles two upper clouds)
export const S16_BAD = runKMeansTrajectory(
  S16_DATA,
  [
    [-0.36, -0.62],
    [0.36, -0.62],
    [0.0, 0.42],
  ],
  4,
);

// ---------------------------------------------------------------------------
// s17: 3D Basin-of-Attraction landscape + deterministic gradient streamlines
// ---------------------------------------------------------------------------
export function basinSurface(u: number, v: number): number {
  const rim = 0.20 * (u * u + v * v) + 0.66;
  const wellA = -0.78 * Math.exp(-((u + 0.95) ** 2 + (v - 0.15) ** 2) / 0.62);
  const wellB = -0.58 * Math.exp(-((u - 0.95) ** 2 + (v + 0.15) ** 2) / 0.58);
  const separatrix = 0.30 * Math.exp(-((u - 0.08 * v) ** 2) / 0.16);
  return Math.max(0.08, rim + wellA + wellB + separatrix);
}

function gradBasin(u: number, v: number): readonly [number, number] {
  const eps = 1e-3;
  const du = (basinSurface(u + eps, v) - basinSurface(u - eps, v)) / (2 * eps);
  const dv = (basinSurface(u, v + eps) - basinSurface(u, v - eps)) / (2 * eps);
  return [du, dv];
}

export function traceBasinStreamline(u0: number, v0: number, steps = 54, lr = 0.09): Vec3[] {
  const pts: Vec3[] = [];
  let u = u0;
  let v = v0;
  for (let i = 0; i <= steps; i++) {
    pts.push([u, v, basinSurface(u, v) + 0.03]);
    const [du, dv] = gradBasin(u, v);
    const norm = Math.hypot(du, dv);
    const step = norm > 0.01 ? lr / Math.max(0.6, norm) : 0;
    u = Math.max(-1.65, Math.min(1.65, u - du * step));
    v = Math.max(-1.45, Math.min(1.45, v - dv * step));
  }
  return pts;
}

export const S17_STREAMLINES_A: readonly (readonly Vec3[])[] = [
  [-0.36, -1.05],
  [-0.55, -0.70],
  [-0.35, 0.95],
  [-1.45, -0.85],
  [-1.48, 0.82],
  [-0.95, 1.15],
  [-0.92, -1.12],
].map(([u, v]) => traceBasinStreamline(u, v, 40, 0.08));

export const S17_STREAMLINES_B: readonly (readonly Vec3[])[] = [
  [0.38, 1.05],
  [0.52, 0.65],
  [0.36, -0.92],
  [1.45, 0.85],
  [1.48, -0.82],
  [0.95, -1.15],
  [0.92, 1.12],
].map(([u, v]) => traceBasinStreamline(u, v, 40, 0.08));

export const S17_INIT_A_PATH: readonly Vec3[] = traceBasinStreamline(-0.24, 0.88, 62, 0.075);
export const S17_INIT_B_PATH: readonly Vec3[] = traceBasinStreamline(0.26, 0.86, 62, 0.075);

// ---------------------------------------------------------------------------
// s18: 5 Random Restarts on asymmetric dataset (Run 3 wins global minimum!)
// ---------------------------------------------------------------------------
export const S18_RUNS = [
  {
    label: 'Run 1',
    jDisplay: '6.84',
    jNorm: 0.88,
    winner: false,
    run: runKMeansTrajectory(
      S16_DATA,
      [
        [-0.38, -0.62],
        [0.38, -0.62],
        [0.02, 0.45],
      ],
      4,
    ),
  },
  {
    label: 'Run 2',
    jDisplay: '5.12',
    jNorm: 0.66,
    winner: false,
    run: runKMeansTrajectory(
      S16_DATA,
      [
        [-0.64, 0.36],
        [-0.58, 0.62],
        [0.18, -0.24],
      ],
      4,
    ),
  },
  {
    label: 'Run 3',
    jDisplay: '1.86',
    jNorm: 0.24,
    winner: true,
    run: runKMeansTrajectory(
      S16_DATA,
      [
        [0.0, -0.52],
        [-0.55, 0.44],
        [0.56, 0.42],
      ],
      4,
    ),
  },
  {
    label: 'Run 4',
    jDisplay: '7.40',
    jNorm: 0.95,
    winner: false,
    run: runKMeansTrajectory(
      S16_DATA,
      [
        [0.58, 0.36],
        [0.64, 0.60],
        [-0.18, -0.26],
      ],
      4,
    ),
  },
  {
    label: 'Run 5',
    jDisplay: '6.84',
    jNorm: 0.88,
    winner: false,
    run: runKMeansTrajectory(
      S16_DATA,
      [
        [-0.30, -0.56],
        [0.32, -0.56],
        [-0.04, 0.48],
      ],
      4,
    ),
  },
] as const;

// ---------------------------------------------------------------------------
// s19: 4 separated clouds for k-means++ D(x)^2 seeding
// ---------------------------------------------------------------------------
export const S19_CLOUDS: readonly (Pt2 & {readonly cloud?: number})[] = [
  ...makeGaussianCluster(901, -0.68, -0.44, 0.13, 0.14, 15),
  ...makeGaussianCluster(902, -0.58, 0.46, 0.13, 0.14, 15),
  ...makeGaussianCluster(903, 0.64, -0.42, 0.14, 0.13, 15),
  ...makeGaussianCluster(904, 0.66, 0.46, 0.13, 0.14, 15),
];

// Exact chosen seed points (indices 3 -> cloud 0, 48 -> cloud 3, 21 -> cloud 1, 36 -> cloud 2)
export const S19_SEED_INDICES = [3, 48, 21, 36] as const;

export function minDistSqToSeeds(p: Pt2, seeds: readonly Pt2[]): number {
  let best = Infinity;
  for (const s of seeds) {
    const d = (p[0] - s[0]) ** 2 + (p[1] - s[1]) ** 2;
    if (d < best) best = d;
  }
  return best;
}

// ---------------------------------------------------------------------------
// s20: Concentric ring clusters (k-means slices both rings in half!)
// ---------------------------------------------------------------------------
export const S20_INNER_RING: readonly Pt2[] = Array.from({length: 24}, (_, i) => {
  const th = (i / 24) * Math.PI * 2 + 0.13;
  const r = 0.40 + ((i * 7) % 5 - 2) * 0.012;
  return [Math.cos(th) * r, Math.sin(th) * r] as const;
});

export const S20_OUTER_RING: readonly Pt2[] = Array.from({length: 40}, (_, i) => {
  const th = (i / 40) * Math.PI * 2 + 0.08;
  const r = 0.90 + ((i * 11) % 5 - 2) * 0.014;
  return [Math.cos(th) * r, Math.sin(th) * r] as const;
});
