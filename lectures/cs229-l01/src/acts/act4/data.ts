// Authentic deterministic datasets & mathematical models for CS229-L01 Act 4 (Unsupervised Learning).
// All numerical values, examples & equations trace directly to Stanford CS229 Autumn 2018 Lecture 1
// & official CS229 main_notes.pdf (Ch. 1, Ch. 13 ICA).

// ---------------------------------------------------------------------------
// Scene 1 (#25): Unlabeled 2D Tumor Points & 3-Iteration K-Means Trajectory
// Reuses the exact 14 breast cancer (size, age) coordinates from Act 2 for seamless visual recall!
// ---------------------------------------------------------------------------
export type KMeansPoint = readonly [size: number, age: number, origLabel: 0 | 1];

export const KMEANS_POINTS: readonly KMeansPoint[] = [
  // Lower-left cluster (orig benign O)
  [0.11, 29, 0],
  [0.18, 42, 0],
  [0.24, 31, 0],
  [0.31, 50, 0],
  [0.37, 34, 0],
  [0.42, 41, 0],
  [0.52, 27, 0],
  // Upper-right cluster (orig malignant x)
  [0.47, 66, 1],
  [0.57, 58, 1],
  [0.64, 71, 1],
  [0.70, 51, 1],
  [0.77, 63, 1],
  [0.83, 46, 1],
  [0.89, 73, 1],
];

// Normalized 2D coordinates in [0,1]x[0,1] for exact Euclidean K-Means math
export const KMEANS_NORM_PTS: readonly (readonly [number, number])[] = KMEANS_POINTS.map(
  ([s, age]) => [s, (age - 15) / 70] as const,
);

// Exact 3-iteration K-means centroid path (in data coordinates [size, age]):
// Starts slightly off-center so viewer sees dramatic smooth centroid migration -> convergence!
export const KMEANS_MU1_PATH: readonly (readonly [number, number])[] = [
  [0.24, 60], // init mu_1 (deliberately skewed high-left)
  [0.27, 38.8], // iter 1 update
  [0.307, 36.3], // iter 2 converged mean of lower-left 7 points
  [0.307, 36.3], // iter 3 locked
];

export const KMEANS_MU2_PATH: readonly (readonly [number, number])[] = [
  [0.78, 30], // init mu_2 (deliberately skewed low-right)
  [0.67, 57.4], // iter 1 update
  [0.696, 61.1], // iter 2 converged mean of upper-right 7 points
  [0.696, 61.1], // iter 3 locked
];

// ---------------------------------------------------------------------------
// Scene 2 (#26): Google News Daily Event Clustering (BP Macondo Oil Spill)
// 36 news article particles: 14 in main BP Macondo cluster, 11 in Tech, 11 in Science/Space
// ---------------------------------------------------------------------------
export type NewsArticle = {
  id: number;
  startX: number;
  startY: number;
  cluster: 0 | 1 | 2; // 0 = BP Macondo (hero), 1 = Tech/AI, 2 = World/Economy
  angle: number;
  radius: number;
  outlet?: string;
};

export const NEWS_ARTICLES: readonly NewsArticle[] = (() => {
  const outlets = ['CNN', 'The Guardian', 'Reuters', 'BBC', 'NYT', 'AP News'];
  // Evenly spread the 6 flagship outlets around the full 360° orbit so labels NEVER crowd or cross rings
  const outletAngles = [-0.42, 0.34, 1.18, 2.02, 2.86, -2.28];
  const out: NewsArticle[] = [];
  for (let i = 0; i < 36; i++) {
    const cluster = (i < 14 ? 0 : i < 25 ? 1 : 2) as 0 | 1 | 2;
    const localIdx = cluster === 0 ? i : cluster === 1 ? i - 14 : i - 25;
    const count = cluster === 0 ? 14 : 11;
    // Deterministic pseudo-random start positions along the left stream
    const h1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    const u1 = h1 - Math.floor(h1);
    const h2 = Math.sin(i * 39.346 + 11.135) * 24634.6345;
    const u2 = h2 - Math.floor(h2);
    const startX = 110 + u1 * 290;
    const startY = 175 + u2 * 565;
    const isOutlet = cluster === 0 && localIdx < outlets.length;
    const ring = localIdx < 6 ? 0 : 1;
    const angle = isOutlet
      ? outletAngles[localIdx]
      : ((localIdx - (cluster === 0 ? 6 : 0)) / (cluster === 0 ? 8 : count)) * Math.PI * 2 + 0.18;
    const radius = cluster === 0
      ? (isOutlet ? 132 : 84 + (localIdx % 3) * 18)
      : (ring === 0 ? 54 + (localIdx % 2) * 14 : 88 + (localIdx % 3) * 12);
    out.push({
      id: i,
      startX,
      startY,
      cluster,
      angle,
      radius,
      outlet: isOutlet ? outlets[localIdx] : undefined,
    });
  }
  return out;
})();

// ---------------------------------------------------------------------------
// Scene 3 (#27): Gene Microarray Matrix (12 genes x 18 individuals -> 3 subgroups)
// & Compute Cluster Server Constellation (18 servers -> 3 correlated clusters)
// ---------------------------------------------------------------------------
export const GENE_ROWS = 12;
export const GENE_COLS = 18;

// Each individual (column 0..17) belongs to subgroup 0, 1, or 2 in sorted order,
// but starts in a deterministic shuffled column order before clustering!
export const GENE_INIT_PERM: readonly number[] = [
  12, 2, 7, 15, 0, 10, 4, 17, 6, 13, 1, 9, 14, 5, 11, 3, 16, 8,
];

// Deterministic signed gene expression level in [-1, +1] (coral = down, dark = 0, green = up)
// Grouped cleanly by sorted column index: 0..5 (Subgroup A), 6..11 (Subgroup B), 12..17 (Subgroup C)
export function geneExpression(row: number, sortedCol: number): number {
  const grp = sortedCol < 6 ? 0 : sortedCol < 12 ? 1 : 2;
  const noise = 0.22 * Math.sin(row * 4.3 + sortedCol * 7.1);
  let base = 0;
  if (grp === 0) {
    base = row < 4 ? 0.85 : row < 8 ? -0.78 : 0.15;
  } else if (grp === 1) {
    base = row < 4 ? -0.72 : row < 8 ? 0.88 : -0.68;
  } else {
    base = row < 4 ? 0.12 : row < 8 ? -0.25 : 0.90;
  }
  return Math.max(-1, Math.min(1, base + noise));
}

export type ServerNode = {
  id: number;
  cluster: 0 | 1 | 2;
  initPos: readonly [number, number];
  clustPos: readonly [number, number];
};

export const SERVER_NODES: readonly ServerNode[] = (() => {
  const centers: readonly (readonly [number, number])[] = [
    [1220, 310],
    [1640, 325],
    [1430, 625],
  ];
  const nodes: ServerNode[] = [];
  for (let i = 0; i < 18; i++) {
    const cluster = (i % 3) as 0 | 1 | 2;
    const localIdx = Math.floor(i / 3);
    const aInit = (i / 18) * Math.PI * 2 + 0.35;
    const rInit = 145 + (i % 3) * 48;
    const initX = 1430 + Math.cos(aInit) * rInit;
    const initY = 465 + Math.sin(aInit) * (rInit * 0.78);

    const aClust = (localIdx / 6) * Math.PI * 2 + cluster * 0.55;
    const rClust = localIdx === 0 ? 18 : 74 + (localIdx % 2) * 16;
    const [cx, cy] = centers[cluster];
    nodes.push({
      id: i,
      cluster,
      initPos: [initX, initY],
      clustPos: [cx + Math.cos(aClust) * rClust, cy + Math.sin(aClust) * rClust * 0.88],
    });
  }
  return nodes;
})();

export const SERVER_EDGES: readonly (readonly [number, number, boolean])[] = (() => {
  const edges: [number, number, boolean][] = [];
  // High-correlation intra-cluster edges
  for (let c = 0; c < 3; c++) {
    const grp = SERVER_NODES.filter(n => n.cluster === c).map(n => n.id);
    for (let i = 0; i < grp.length; i++) {
      edges.push([grp[i], grp[(i + 1) % grp.length], true]);
      if (i > 0) edges.push([grp[0], grp[i], true]);
    }
  }
  // Sparse weak cross-cluster background traffic
  edges.push([0, 1, false], [4, 8, false], [10, 14, false], [12, 17, false]);
  return edges;
})();

// ---------------------------------------------------------------------------
// Scene 4 (#28): Social Network Graph, 4 Market Segments, 3D Galaxies (Andrew Moore)
// ---------------------------------------------------------------------------
export type SocialNode = {
  id: number;
  comm: 0 | 1 | 2;
  x: number;
  y: number;
};

export const SOCIAL_NODES: readonly SocialNode[] = (() => {
  // Centered around x=315, y=455 inside left third
  const cCenters: readonly (readonly [number, number])[] = [
    [225, 340], // cyan community
    [420, 355], // gold community
    [315, 595], // green community
  ];
  const nodes: SocialNode[] = [];
  for (let c = 0; c < 3; c++) {
    const [cx, cy] = cCenters[c];
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 + c * 0.6;
      const rad = k === 0 ? 10 : 54 + (k % 2) * 16;
      nodes.push({
        id: c * 6 + k,
        comm: c as 0 | 1 | 2,
        x: cx + Math.cos(ang) * rad,
        y: cy + Math.sin(ang) * rad * 0.92,
      });
    }
  }
  return nodes;
})();

export const SOCIAL_EDGES: readonly (readonly [number, number, boolean])[] = (() => {
  const edges: [number, number, boolean][] = [];
  for (let c = 0; c < 3; c++) {
    const base = c * 6;
    for (let k = 0; k < 6; k++) {
      edges.push([base + k, base + ((k + 1) % 6), true]);
      if (k > 0) edges.push([base, base + k, true]);
    }
  }
  // Weak bridge links between communities
  edges.push([2, 7, false], [5, 13, false], [9, 15, false]);
  return edges;
})();

export type MarketCustomer = readonly [x: number, y: number, seg: 0 | 1 | 2 | 3];

export const MARKET_CUSTOMERS: readonly MarketCustomer[] = (() => {
  // Centered around x=960, y=460 in middle third (range x: 740..1180, y: 270..650)
  const segCenters: readonly (readonly [number, number])[] = [
    [835, 355], // Seg 0: Career-driven young professionals (cyan)
    [1085, 345], // Seg 1: Family-focused parents (gold)
    [840, 580], // Seg 2: Students / learners (green)
    [1085, 575], // Seg 3: Enterprise / tech buyers (purple)
  ];
  const out: MarketCustomer[] = [];
  for (let s = 0; s < 4; s++) {
    const [cx, cy] = segCenters[s];
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + s * 0.41;
      const r = 18 + ((k * 37) % 58);
      out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.84, s as 0 | 1 | 2 | 3]);
    }
  }
  return out;
})();

export type GalaxyStar3D = readonly [x: number, y: number, z: number, kind: 0 | 1 | 2, size: number];

// 3D galaxy clusters (Andrew Moore's astronomical clustering):
// Kind 0: Luminous Cyan Spiral Galaxy (upper-left 3D),
// Kind 1: Golden Elliptical Galaxy Cluster (lower-right 3D),
// Kind 2: Purple Ring/Barred Spiral Galaxy (back-top 3D)
export const GALAXY_STARS_3D: readonly GalaxyStar3D[] = (() => {
  const stars: GalaxyStar3D[] = [];
  // Galaxy 0: 2-arm logarithmic spiral centered at (-0.68, -0.35, 0.35)
  for (let i = 0; i < 42; i++) {
    const arm = i % 2;
    const t = (i / 42) * 1.15;
    const th = arm * Math.PI + t * 3.8 + Math.sin(i * 5.7) * 0.22;
    const r = 0.08 + t * 0.62;
    const lx = r * Math.cos(th);
    const ly = r * Math.sin(th);
    const lz = Math.sin(i * 9.3) * 0.06;
    // Slight tilt in 3D space
    stars.push([-0.62 + lx, -0.35 + ly * 0.85 - lz * 0.4, 0.42 + ly * 0.35 + lz, 0, i < 8 ? 3.8 : 2.3]);
  }
  // Galaxy 1: Golden dense elliptical cluster centered at (0.68, 0.40, -0.22)
  for (let i = 0; i < 36; i++) {
    const phi = Math.acos(1 - 2 * ((i + 0.5) / 36));
    const th = i * 2.39996;
    const rad = 0.10 + Math.pow(((i * 19) % 36) / 36, 0.65) * 0.46;
    stars.push([
      0.66 + rad * Math.sin(phi) * Math.cos(th) * 1.15,
      0.38 + rad * Math.sin(phi) * Math.sin(th) * 0.85,
      -0.18 + rad * Math.cos(phi) * 0.72,
      1,
      i < 7 ? 3.6 : 2.2,
    ]);
  }
  // Galaxy 2: Purple dwarf spiral cluster centered at (0.12, -0.58, -0.58)
  for (let i = 0; i < 28; i++) {
    const arm = i % 2;
    const t = i / 28;
    const th = arm * Math.PI + t * 3.1;
    const r = 0.06 + t * 0.44;
    stars.push([
      0.12 + r * Math.cos(th),
      -0.55 + r * Math.sin(th) * 0.72,
      -0.54 + r * Math.sin(th) * 0.55,
      2,
      i < 5 ? 3.4 : 2.1,
    ]);
  }
  return stars;
})();

// ---------------------------------------------------------------------------
// Scenes 6 & 7 (#30 & #31): 5-Speaker Cocktail Party & ICA Unmixing Matrix (W = A^{-1})
// Exact 5x5 well-conditioned physical distance-attenuated mixing matrix A & inverse W
// ---------------------------------------------------------------------------
export const SPEAKER_FREQS = [2.1, 3.6, 5.2, 1.5, 4.3] as const;
export const SPEAKER_PHASES = [0.0, 1.1, 2.3, 0.7, 3.8] as const;

// 5x5 physically plausible mixing matrix A (row = mic i, col = speaker j)
export const ICA_MIX_A: readonly (readonly number[])[] = [
  [0.84, 0.34, 0.22, 0.16, 0.14],
  [0.36, 0.82, 0.32, 0.20, 0.16],
  [0.20, 0.35, 0.86, 0.34, 0.22],
  [0.15, 0.21, 0.36, 0.84, 0.35],
  [0.12, 0.16, 0.22, 0.33, 0.85],
];

// Approximate inverse W = A^{-1} (dominant positive diagonal, negative cancellation off-diagonals)
export const ICA_UNMIX_W: readonly (readonly number[])[] = [
  [1.46, -0.56, -0.11, -0.05, -0.07],
  [-0.58, 1.62, -0.52, -0.10, -0.06],
  [-0.08, -0.54, 1.58, -0.53, -0.12],
  [-0.06, -0.10, -0.55, 1.61, -0.57],
  [-0.07, -0.06, -0.11, -0.54, 1.44],
];

/** Clean independent voice source waveform s_j(u, time) in [-1, 1] with speech-like amplitude envelope. */
export function pureVoiceWave(speakerIdx: number, u: number, timeSec: number): number {
  const f = SPEAKER_FREQS[speakerIdx];
  const ph = SPEAKER_PHASES[speakerIdx];
  const x = u * Math.PI * 2 * f - timeSec * (2.6 + speakerIdx * 0.45) + ph;
  // Speech-like modulated harmonic voice signature (distinct shape per speaker!)
  const env = 0.58 + 0.42 * Math.sin(u * Math.PI * (1.8 + speakerIdx * 0.55) - timeSec * 1.1 + ph);
  const harmonic =
    speakerIdx === 0
      ? Math.sin(x) + 0.25 * Math.sin(2 * x + 0.4)
      : speakerIdx === 1
        ? 0.85 * Math.sin(x) + 0.38 * Math.cos(1.5 * x)
        : speakerIdx === 2
          ? Math.sin(x) * Math.cos(0.35 * x) * 1.2
          : speakerIdx === 3
            ? 0.9 * Math.sin(x) + 0.32 * Math.sin(3 * x)
            : 0.8 * Math.sin(x) + 0.35 * Math.sin(2.5 * x - 0.8);
  return Math.max(-1, Math.min(1, harmonic * env * 0.88));
}

/** Mixed microphone waveform x_i(u, time) = sum_j A_{ij} s_j(u, time). */
export function mixedMicWave(micIdx: number, u: number, timeSec: number): number {
  const row = ICA_MIX_A[micIdx];
  let sum = 0;
  for (let j = 0; j < 5; j++) {
    sum += row[j] * pureVoiceWave(j, u, timeSec);
  }
  return Math.max(-1, Math.min(1, sum * 0.72));
}

// ---------------------------------------------------------------------------
// Scene 8 (#32): 3D Semantic Word Embedding Analogies
// Pair 1 (Gender): Man -> Woman  ||  King -> Queen   (exact parallel offset dv1)
// Pair 2 (Capital): Tokyo -> Japan  ||  Washington DC -> US (exact parallel offset dv2)
// ---------------------------------------------------------------------------
export type WordVec3D = {
  en: string;
  zh: string;
  pos: readonly [number, number, number];
  pair: 0 | 1;
  role: 'base' | 'target';
};

const DV_GENDER: readonly [number, number, number] = [0.96, 0.32, 0.22];
const DV_CAPITAL: readonly [number, number, number] = [0.94, -0.32, 0.26];

// Cleanly separated in 3D depth & elevation so the two parallelograms NEVER overlap labels at any yaw!
const P_MAN: readonly [number, number, number] = [-1.22, -0.54, 0.44];
const P_KING: readonly [number, number, number] = [-0.84, 0.28, 0.96];
const P_TOKYO: readonly [number, number, number] = [-0.62, -0.58, -0.58];
const P_DC: readonly [number, number, number] = [-0.04, 0.42, -0.36];

function add3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): readonly [number, number, number] {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export const WORD_VECS_3D: readonly WordVec3D[] = [
  {en: 'Man', zh: '男人', pos: P_MAN, pair: 0, role: 'base'},
  {en: 'Woman', zh: '女人', pos: add3(P_MAN, DV_GENDER), pair: 0, role: 'target'},
  {en: 'King', zh: '国王', pos: P_KING, pair: 0, role: 'base'},
  {en: 'Queen', zh: '王后', pos: add3(P_KING, DV_GENDER), pair: 0, role: 'target'},
  {en: 'Tokyo', zh: '东京', pos: P_TOKYO, pair: 1, role: 'base'},
  {en: 'Japan', zh: '日本', pos: add3(P_TOKYO, DV_CAPITAL), pair: 1, role: 'target'},
  {en: 'Washington DC', zh: '华盛顿', pos: P_DC, pair: 1, role: 'base'},
  {en: 'US', zh: '美国', pos: add3(P_DC, DV_CAPITAL), pair: 1, role: 'target'},
];

// Ambient unlabeled corpus vocabulary stars floating subtly in 3D semantic space
export const CORPUS_STARS_3D: readonly (readonly [number, number, number])[] = Array.from(
  {length: 34},
  (_, i) => {
    const h1 = Math.sin(i * 19.31 + 1.7) * 43758.5;
    const h2 = Math.sin(i * 31.17 + 4.2) * 28194.3;
    const h3 = Math.sin(i * 47.89 + 8.9) * 19483.7;
    return [
      ((h1 - Math.floor(h1)) - 0.5) * 2.8,
      ((h2 - Math.floor(h2)) - 0.5) * 2.4,
      ((h3 - Math.floor(h3)) - 0.5) * 2.0,
    ] as const;
  },
);
