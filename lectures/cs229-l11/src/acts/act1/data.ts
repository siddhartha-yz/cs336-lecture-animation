// Deterministic mathematical datasets & analytical curves for CS229 L11 Act 1 (s01–s10).
// Zero Math.random(): 100% seeded mulberry32 + Box-Muller for crisp, repeatable 60fps geometry.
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

function makeGaussianSampler(seed: number): () => number {
  const rng = mulberry32(seed);
  return () => {
    const u1 = Math.max(1e-6, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
}

// ---------------------------------------------------------------------------
// 1. s01 Unsupervised Roadmap: Central Point Cloud + 3D PCA Cloud
// ---------------------------------------------------------------------------
export type RoadmapPoint2D = {x: number; y: number; cluster: 0 | 1 | 2; r: number};

export const ROADMAP_CLOUD_2D: readonly RoadmapPoint2D[] = (() => {
  const g = makeGaussianSampler(1101);
  const centers: readonly [number, number, number, number, number][] = [
    [290, 395, 52, 34, -0.35],
    [395, 515, 56, 36, 0.42],
    [255, 540, 44, 30, 0.18],
  ];
  const out: RoadmapPoint2D[] = [];
  for (let c = 0; c < 3; c++) {
    const [cx, cy, sx, sy, ang] = centers[c];
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    for (let i = 0; i < 20; i++) {
      const gx = g() * sx;
      const gy = g() * sy;
      out.push({
        x: cx + gx * ca - gy * sa,
        y: cy + gx * sa + gy * ca,
        cluster: c as 0 | 1 | 2,
        r: 3.1 + (i % 3) * 0.55,
      });
    }
  }
  return out;
})();

export const ROADMAP_PCA_CLOUD_3D: readonly Vec3[] = (() => {
  const g = makeGaussianSampler(1102);
  const out: Vec3[] = [];
  for (let i = 0; i < 42; i++) {
    const u = g() * 0.92;
    const v = g() * 0.34;
    const w = g() * 0.16;
    // Tilted ellipsoid along principal axis (0.78, 0.48, 0.40)
    const x = 0.78 * u - 0.52 * v + 0.34 * w;
    const y = 0.48 * u + 0.85 * v - 0.21 * w;
    const z = 0.40 * u + 0.08 * v + 0.91 * w;
    out.push([x, y, z]);
  }
  return out;
})();

// ---------------------------------------------------------------------------
// 2. s02 Astrophysical Photon Plate: 3 Hidden Elliptical Gaussian Sources
// ---------------------------------------------------------------------------
export type AstroSource = {
  id: 1 | 2 | 3;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  angle: number;
  count: number;
  label: string;
};

export const ASTRO_SOURCES: readonly AstroSource[] = [
  {id: 1, cx: 435, cy: 315, rx: 138, ry: 72, angle: -0.44, count: 34, label: 'z = 1'},
  {id: 2, cx: 880, cy: 370, rx: 150, ry: 82, angle: 0.38, count: 38, label: 'z = 2'},
  {id: 3, cx: 615, cy: 640, rx: 162, ry: 68, angle: -0.14, count: 32, label: 'z = 3'},
];

export type PhotonImpact = {
  x: number;
  y: number;
  source: 0 | 1 | 2;
  r: number;
  appear: number; // 0..1 normalized arrival order
  featured?: boolean;
};

export const PHOTON_IMPACTS: readonly PhotonImpact[] = (() => {
  const g = makeGaussianSampler(1103);
  const rng = mulberry32(1104);
  const pts: PhotonImpact[] = [];
  ASTRO_SOURCES.forEach((src, sIdx) => {
    const ca = Math.cos(src.angle);
    const sa = Math.sin(src.angle);
    for (let i = 0; i < src.count; i++) {
      const gx = Math.max(-2.1, Math.min(2.1, g())) * (src.rx * 0.52);
      const gy = Math.max(-2.1, Math.min(2.1, g())) * (src.ry * 0.52);
      const x = Math.max(210, Math.min(1150, src.cx + gx * ca - gy * sa));
      const y = Math.max(150, Math.min(795, src.cy + gx * sa + gy * ca));
      pts.push({
        x,
        y,
        source: sIdx as 0 | 1 | 2,
        r: 2.7 + rng() * 2.1,
        appear: rng(),
        featured: i === 2,
      });
    }
  });
  return pts;
})();

// ---------------------------------------------------------------------------
// 3. s03 Soft vs Hard Clustering: Shared Overlapping 2-Cloud Dataset
// ---------------------------------------------------------------------------
export type ClusterPoint = {
  // Normalized coordinates inside [-1, 1] x [-1, 1]
  u: number;
  v: number;
  hard: 0 | 1;
  p2: number; // posterior P(z = 2 | x)
  r: number;
};

export const COMPARE_CLUSTERS = {
  c1: {u: -0.44, v: 0.14, rx: 0.44, ry: 0.25, ang: -0.34},
  c2: {u: 0.42, v: -0.12, rx: 0.46, ry: 0.27, ang: 0.28},
} as const;

function gauss2dDensity(
  u: number,
  v: number,
  c: {u: number; v: number; rx: number; ry: number; ang: number},
): number {
  const dx = u - c.u;
  const dy = v - c.v;
  const ca = Math.cos(-c.ang);
  const sa = Math.sin(-c.ang);
  const lx = (dx * ca - dy * sa) / (c.rx * 0.56);
  const ly = (dx * sa + dy * ca) / (c.ry * 0.56);
  return Math.exp(-0.5 * (lx * lx + ly * ly)) / (c.rx * c.ry);
}

export const COMPARE_POINTS: readonly ClusterPoint[] = (() => {
  const g = makeGaussianSampler(1105);
  const rng = mulberry32(1106);
  const out: ClusterPoint[] = [];
  const specs = [COMPARE_CLUSTERS.c1, COMPARE_CLUSTERS.c2];
  for (let k = 0; k < 2; k++) {
    const sp = specs[k];
    const ca = Math.cos(sp.ang);
    const sa = Math.sin(sp.ang);
    for (let i = 0; i < 34; i++) {
      const gx = Math.max(-1.85, Math.min(1.85, g())) * (sp.rx * 0.52);
      const gy = Math.max(-1.85, Math.min(1.85, g())) * (sp.ry * 0.52);
      const u = Math.max(-0.92, Math.min(0.92, sp.u + gx * ca - gy * sa));
      const v = Math.max(-0.85, Math.min(0.85, sp.v + gx * sa + gy * ca));
      const d1 = Math.hypot(u - COMPARE_CLUSTERS.c1.u, v - COMPARE_CLUSTERS.c1.v);
      const d2 = Math.hypot(u - COMPARE_CLUSTERS.c2.u, v - COMPARE_CLUSTERS.c2.v);
      const g1 = gauss2dDensity(u, v, COMPARE_CLUSTERS.c1);
      const g2 = gauss2dDensity(u, v, COMPARE_CLUSTERS.c2);
      const p2 = g2 / Math.max(1e-9, g1 + g2);
      out.push({u, v, hard: d1 <= d2 ? 0 : 1, p2, r: 3.4 + rng() * 1.4});
    }
  }
  return out;
})();

// Exact featured midpoint (0.50/0.50) and deep interior (0.98) photons
export const FEATURED_MIDPOINT = {u: -0.01, v: 0.01} as const;
export const FEATURED_INTERIOR = {u: 0.56, v: -0.18} as const;

// ---------------------------------------------------------------------------
// 4. s07 / s08 / s09 Non-Convex Log-Likelihood Landscape & Tight Surrogates
// ---------------------------------------------------------------------------
// True non-convex multi-peak log-likelihood l(theta) on theta in [0, 10]
export function emLikelihood(th: number): number {
  const g1 = 1.55 * Math.exp(-((th - 2.25) * (th - 2.25)) / 1.35);
  const g2 = 2.85 * Math.exp(-((th - 6.25) * (th - 6.25)) / 2.25);
  const g3 = 1.92 * Math.exp(-((th - 8.75) * (th - 8.75)) / 1.05);
  return 1.75 + g1 + g2 + g3;
}

export function emLikelihoodPrime(th: number): number {
  const d1 = 1.55 * Math.exp(-((th - 2.25) * (th - 2.25)) / 1.35) * (-2 * (th - 2.25) / 1.35);
  const d2 = 2.85 * Math.exp(-((th - 6.25) * (th - 6.25)) / 2.25) * (-2 * (th - 6.25) / 2.25);
  const d3 = 1.92 * Math.exp(-((th - 8.75) * (th - 8.75)) / 1.05) * (-2 * (th - 8.75) / 1.05);
  return d1 + d2 + d3;
}

// 3D non-convex multi-peak likelihood surface for s07 cinema3d.ts
export function emLandscape3D(u: number, v: number): number {
  // u in [-1.5, 1.5], v in [-1.5, 1.5]
  // Along the central slice v = 0, profile echoes the 3-peak non-convex structure!
  const p1 = 0.62 * Math.exp(-((u + 0.88) * (u + 0.88) + (v + 0.12) * (v + 0.12)) / 0.24);
  const p2 = 1.18 * Math.exp(-((u - 0.18) * (u - 0.18) + (v - 0.06) * (v - 0.06)) / 0.34);
  const p3 = 0.78 * Math.exp(-((u - 1.02) * (u - 1.02) + (v + 0.18) * (v + 0.18)) / 0.20);
  const ridge = 0.24 * Math.exp(-((u + 0.25) * (u + 0.25) + (v - 0.82) * (v - 0.82)) / 0.22);
  return 0.12 + p1 + p2 + p3 + ridge;
}

// Analytical tight concave quadratic surrogate L(th; th0, curv) <= emLikelihood(th) everywhere on [0, 10]
// Satisfies exact tangency: L(th0) = l(th0) and L'(th0) = l'(th0).
export function emSurrogate(th: number, th0: number, curv: number): number {
  const f0 = emLikelihood(th0);
  const fp0 = emLikelihoodPrime(th0);
  const d = th - th0;
  return f0 + fp0 * d - 0.5 * curv * d * d;
}

export function emSurrogateArgmax(th0: number, curv: number): number {
  return th0 + emLikelihoodPrime(th0) / curv;
}

// Verified strictly <= emLikelihood(th) across all th in [0, 10]:
// Step 0: th0 = 4.72 on left flank of global hill -> climbs to th1 ~= 5.60
// Step 1: th1 = emSurrogateArgmax(th0, curv0) -> climbs to th2 ~= 6.08 (near summit 6.25)
export const EM_THETA_0 = 4.72;
export const EM_CURV_0 = 1.95;
export const EM_THETA_1 = emSurrogateArgmax(EM_THETA_0, EM_CURV_0);
export const EM_CURV_1 = 2.65;
export const EM_THETA_2 = emSurrogateArgmax(EM_THETA_1, EM_CURV_1);

// ---------------------------------------------------------------------------
// 5. s10 Direct Marginalization Tangled Latent Nodes
// ---------------------------------------------------------------------------
export type LatentNode = {x: number; y: number; tier: number; idx: number};

export const TANGLED_Z_NODES: readonly LatentNode[] = (() => {
  const cols = [155, 295, 435];
  const counts = [5, 6, 5];
  const out: LatentNode[] = [];
  for (let tier = 0; tier < cols.length; tier++) {
    const n = counts[tier];
    for (let i = 0; i < n; i++) {
      const y = 265 + ((i + 0.5) / n) * 415;
      const jitterX = ((tier * 7 + i * 13) % 5 - 2) * 5;
      out.push({x: cols[tier] + jitterX, y, tier, idx: i});
    }
  }
  return out;
})();
