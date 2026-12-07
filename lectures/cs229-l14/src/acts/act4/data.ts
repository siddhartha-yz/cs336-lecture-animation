// Deterministic geometry & mathematical data for CS229 L14 · Act 4 (s31..s40).
// 100% pure-English, True 3B1B v4 compliant.

export type Pt2 = readonly [number, number];
export type Pt3 = readonly [number, number, number];

// Deterministic PRNG for repeatable clusters & corpus distributions.
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// s31: B x B matrix & vector force balance
// ---------------------------------------------------------------------------
export const S31_B = 6;

// 10 distributed random negative angles & radii around the anchor in the right arena
export const S31_NEG_VECTORS: readonly {ang: number; dist: number; pull: number}[] = [
  {ang: -2.65, dist: 215, pull: 0.24},
  {ang: -2.18, dist: 238, pull: 0.22},
  {ang: -1.72, dist: 224, pull: 0.26},
  {ang: -1.24, dist: 245, pull: 0.21},
  {ang: -0.78, dist: 232, pull: 0.23},
  {ang: 0.88, dist: 236, pull: 0.25},
  {ang: 1.38, dist: 222, pull: 0.22},
  {ang: 1.85, dist: 242, pull: 0.24},
  {ang: 2.30, dist: 228, pull: 0.21},
  {ang: 2.74, dist: 218, pull: 0.25},
];

// ---------------------------------------------------------------------------
// s32: Easy negatives embedding slice (Airplane, Chair, Building)
// ---------------------------------------------------------------------------
export const S32_CLUSTERS = {
  airplane: [
    [-0.78, 0.66],
    [-0.64, 0.78],
    [-0.86, 0.50],
    [-0.58, 0.56],
    [-0.74, 0.42],
  ] as readonly Pt2[],
  chair: [
    [0.64, -0.58],
    [0.78, -0.44],
    [0.52, -0.72],
    [0.82, -0.68],
    [0.60, -0.40],
  ] as readonly Pt2[],
  building: [
    [0.58, 0.62],
    [0.74, 0.74],
    [0.82, 0.52],
    [0.48, 0.76],
    [0.68, 0.46],
  ] as readonly Pt2[],
};

// Analytic softmax exponential weight vs similarity score S_ij in [-0.2, 1.0]
export function softmaxContrib(s: number, temp = 0.24): number {
  const num = Math.exp(s / temp);
  const pos = Math.exp(0.92 / temp);
  return num / (pos + num);
}

// ---------------------------------------------------------------------------
// s33: Hard Negative Mining — 3D InfoNCE Loss Funnel (cinema3d.ts)
// ---------------------------------------------------------------------------
// u, v in [-1.4, 1.4]: radial distance from hard-negative peak in similarity space.
// Flat outer plateau (easy negatives, low gradient) -> steep glowing inner wall (hard negative).
export function lossFunnelZ(u: number, v: number): number {
  const r2 = u * u + v * v;
  // Smooth sharp funnel wall rising toward center (high similarity to anchor)
  return 1.38 * Math.exp(-r2 / 0.52) - 0.12;
}

// ---------------------------------------------------------------------------
// s34 & s35: Similarity Spectrum Candidates (28 corpus items sorted by S_ij)
// ---------------------------------------------------------------------------
export type SpectrumDot = {
  s: number; // similarity in [0.05, 0.97]
  laneY: number; // subtle deterministic vertical offset in [-1, 1]
  isTruePos: boolean;
};

export const SPECTRUM_DOTS: readonly SpectrumDot[] = (() => {
  const rng = mulberry32(2291404);
  const out: SpectrumDot[] = [];
  for (let i = 0; i < 28; i++) {
    const base = 0.05 + (i / 27) * 0.91;
    const jitter = (rng() - 0.5) * 0.016;
    const s = Math.max(0.04, Math.min(0.97, base + jitter));
    const laneY = (rng() - 0.5) * 1.65;
    out.push({s, laneY, isTruePos: s >= 0.865});
  }
  return out;
})();

// Useful signal curve over S in [0, 1] peaking in the hard-negative sweet spot [0.55, 0.80]
export function hardNegSignalCurve(s: number): number {
  const rise = Math.exp(-((s - 0.72) ** 2) / 0.055);
  return 0.08 + 0.86 * rise;
}

// False-negative collision risk climbing sharply beyond cliff S = 0.84
export function falsePosRiskCurve(s: number): number {
  return 1 / (1 + Math.exp(-(s - 0.85) * 26));
}

// ---------------------------------------------------------------------------
// s35: Cluster physics dots (True Positive cluster vs Genuine Hard Negatives)
// ---------------------------------------------------------------------------
export const S35_POS_CLUSTER: readonly Pt2[] = [
  [-68, -56],
  [-92, 22],
  [-36, 74],
  [28, -78],
  [-12, -24],
  [44, 58],
];

export const S35_HARD_NEG_CLUSTER: readonly Pt2[] = [
  [-68, -64],
  [28, -72],
  [86, -16],
  [58, 62],
  [-24, 72],
  [-78, 14],
];

// ---------------------------------------------------------------------------
// s36: 26 dim random easy negatives (left) vs 6 vivid mined hard negatives (right)
// ---------------------------------------------------------------------------
export const S36_RANDOM_DOTS: readonly {x: number; y: number; r: number}[] = (() => {
  const rng = mulberry32(2291436);
  const out: {x: number; y: number; r: number}[] = [];
  for (let i = 0; i < 26; i++) {
    const ang = (i / 26) * Math.PI * 2 + (rng() - 0.5) * 0.22;
    const rad = 115 + rng() * 145;
    out.push({
      x: Math.cos(ang) * rad * 1.12,
      y: Math.sin(ang) * rad * 0.82,
      r: 4.5 + rng() * 2.4,
    });
  }
  return out;
})();

export const S36_HARD_RING: readonly {ang: number; rad: number}[] = [
  {ang: -Math.PI * 0.82, rad: 122},
  {ang: -Math.PI * 0.45, rad: 118},
  {ang: -Math.PI * 0.08, rad: 126},
  {ang: Math.PI * 0.28, rad: 120},
  {ang: Math.PI * 0.65, rad: 124},
  {ang: Math.PI * 0.96, rad: 116},
];

// ---------------------------------------------------------------------------
// s37: Mixed vs Same-Source 6x6 similarity matrix values
// ---------------------------------------------------------------------------
export const S37_MIXED_SIM: readonly (readonly number[])[] = [
  [0.96, 0.58, 0.54, 0.07, 0.05, 0.09],
  [0.58, 0.95, 0.61, 0.06, 0.08, 0.04],
  [0.54, 0.61, 0.97, 0.09, 0.06, 0.07],
  [0.07, 0.06, 0.09, 0.95, 0.11, 0.08],
  [0.05, 0.08, 0.06, 0.11, 0.96, 0.10],
  [0.09, 0.04, 0.07, 0.08, 0.10, 0.94],
];

export const S37_SAME_SIM: readonly (readonly number[])[] = [
  [0.96, 0.72, 0.68, 0.74, 0.65, 0.70],
  [0.72, 0.95, 0.76, 0.69, 0.71, 0.66],
  [0.68, 0.76, 0.97, 0.73, 0.67, 0.75],
  [0.74, 0.69, 0.73, 0.95, 0.78, 0.69],
  [0.65, 0.71, 0.67, 0.78, 0.96, 0.72],
  [0.70, 0.66, 0.75, 0.69, 0.72, 0.94],
];

// ---------------------------------------------------------------------------
// s38: Code streams & loss curves (Mixed vs Same-Repo)
// ---------------------------------------------------------------------------
export const S38_CODE_STREAMS = [
  {lang: 'Java', snippet: 'public class Sort { ... }', token: '{ }'},
  {lang: 'C++', snippet: 'template<typename T> vec', token: 'std::'},
  {lang: 'Python', snippet: 'def merge_sort(arr):', token: 'def'},
] as const;

export const S38_REPO_FILES = [
  'auth.py',
  'cache.py',
  'index.py',
  'rank.py',
] as const;

// Mixed-language loss drops trivially to near 0 in a few steps
export function mixedCodeLoss(step: number): number {
  return 0.04 + 2.35 * Math.exp(-step * 6.5);
}

// Same-repo loss stays genuinely challenging and descends steadily
export function sameRepoLoss(step: number): number {
  return 0.56 + 1.82 * Math.exp(-step * 1.75);
}

// ---------------------------------------------------------------------------
// s39: Multimodal CLIP 4x4 alignment & 3D shared Euclidean space vectors
// ---------------------------------------------------------------------------
export type ModalityConcept = {
  id: 'cat' | 'dog' | 'plane' | 'house';
  caption: string;
  // Separate initial 3D coordinates before alignment (vision hemisphere vs text hemisphere)
  imgStart: Pt3;
  txtStart: Pt3;
  // Converged shared 3D point on the unit hypersphere
  shared: Pt3;
};

export const S39_CONCEPTS: readonly ModalityConcept[] = [
  {
    id: 'cat',
    caption: '"cat"',
    imgStart: [-1.05, 0.62, 0.78],
    txtStart: [0.92, -0.58, 0.74],
    shared: [0.82, 0.42, 0.76],
  },
  {
    id: 'dog',
    caption: '"dog"',
    imgStart: [-0.95, 0.18, 0.32],
    txtStart: [0.85, -0.18, 0.18],
    shared: [0.56, 0.78, 0.34],
  },
  {
    id: 'plane',
    caption: '"jet"',
    imgStart: [-0.72, -0.82, 0.58],
    txtStart: [0.76, 0.66, -0.42],
    shared: [-0.78, -0.52, 0.62],
  },
  {
    id: 'house',
    caption: '"home"',
    imgStart: [-0.66, -0.26, -0.72],
    txtStart: [0.58, 0.54, -0.78],
    shared: [-0.42, 0.72, -0.68],
  },
];

// ---------------------------------------------------------------------------
// s40: Pure text document pairs
// ---------------------------------------------------------------------------
export const S40_DOCS = [
  {title: 'Doc 1 Title', body: 'Doc 1 Body'},
  {title: 'Doc 2 Title', body: 'Doc 2 Body'},
  {title: 'Doc 3 Title', body: 'Doc 3 Body'},
] as const;
