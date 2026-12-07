// Exact verified facts, examples, and mathematical geometry data for CS229-L06 Act 1
// Primary sources: Stanford CS229 Autumn 2018 Lecture 6 [00:00:03–00:29:25] & Ma & Ng Notes §4.2.1–§4.2.2

export type SparseEntry = {
  word: string;
  index: string;
  val: 0 | 1;
  highlight?: boolean;
};

// Scene 02: 10,000-word dictionary sparse binary feature vector
export const RECAP_SPARSE_ENTRIES: readonly SparseEntry[] = [
  {word: 'a', index: '1', val: 1, highlight: true},
  {word: 'aardvark', index: '2', val: 0},
  {word: 'buy', index: '800', val: 1, highlight: true},
  {word: 'free', index: '2,410', val: 1, highlight: true},
  {word: 'offer', index: '5,120', val: 1, highlight: true},
  {word: 'zygmunt', index: '10,000', val: 0},
];

// Scene 01: Mini Laplace word-frequency bars (raw counts before +1 lift)
export const ROADMAP_RAW_COUNTS: readonly number[] = [0.78, 0.52, 0.0, 0.64, 0.36, 0.0, 0.48, 0.72];

// Scene 01: 3D SVM cluster points for miniature Optimal Margin stage
export const ROADMAP_POS_3D: readonly (readonly [number, number, number])[] = [
  [-0.92, -0.58, 0.65],
  [-0.78, 0.42, 0.80],
  [-0.62, -0.12, 0.36],
  [-0.50, 0.25, 0.50], // near margin
  [-0.50, -0.42, 0.16], // near margin
  [-0.86, 0.10, -0.22],
];

export const ROADMAP_NEG_3D: readonly (readonly [number, number, number])[] = [
  [0.92, 0.56, -0.60],
  [0.80, -0.38, -0.72],
  [0.64, 0.18, -0.28],
  [0.50, -0.20, -0.44], // near margin
  [0.50, 0.44, -0.14], // near margin
  [0.85, -0.08, 0.28],
];

// Scene 03: Product stream factor labels for NIPS (#6,017) zero-probability collapse
export type FactorNode = {
  idx: string;
  word: string;
  probText: string;
  isZero?: boolean;
};

export const NIPS_FACTOR_NODES: readonly FactorNode[] = [
  {idx: '1', word: 'a', probText: '0.72'},
  {idx: '2', word: 'aardvark', probText: '0.99'},
  {idx: '800', word: 'buy', probText: '0.84'},
  {idx: '6,017', word: 'NIPS', probText: '0', isZero: true},
  {idx: '6,200', word: 'now', probText: '0.68'},
  {idx: '10,000', word: 'zygmunt', probText: '0.99'},
];

// Scene 04: Stanford Football away losing streak (0 wins, 4 losses) from Andrew Ng's lecture
export const STANFORD_GAMES: readonly {opponent: string; result: string}[] = [
  {opponent: 'Wake Forest', result: 'L'},
  {opponent: 'Oregon State', result: 'L'},
  {opponent: 'Arizona', result: 'L'},
  {opponent: 'Caltech', result: 'L'},
];

// Scene 06: Housing living area discretization (0..1,600 sq ft)
// Skewed non-Gaussian living-area density function for 30-day sale classification
export function housingDensity(x: number): number {
  const g1 = 0.72 * Math.exp(-((x - 520) ** 2) / (2 * 210 ** 2));
  const g2 = 0.54 * Math.exp(-((x - 1020) ** 2) / (2 * 240 ** 2));
  const tail = 0.16 * Math.exp(-((x - 1420) ** 2) / (2 * 180 ** 2));
  return g1 + g2 + tail;
}

export const FOUR_BUCKETS: readonly {
  id: number;
  x0: number;
  x1: number;
  label: string;
  height: number;
}[] = [
  {id: 1, x0: 0, x1: 400, label: '< 400', height: 0.42},
  {id: 2, x0: 400, x1: 800, label: '400–800', height: 0.76},
  {id: 3, x0: 800, x1: 1200, label: '800–1,200', height: 0.62},
  {id: 4, x0: 1200, x1: 1600, label: '> 1,200', height: 0.28},
];

export const TEN_BUCKET_HEIGHTS: readonly number[] = [
  0.16, 0.42, 0.68, 0.80, 0.60, 0.56, 0.66, 0.50, 0.30, 0.16,
];

// Scene 07 & 08: Concrete spam email "Drugs, buy drugs now"
export const SPAM_TOKENS: readonly {
  text: string;
  dictIdx: number;
  dictLabel: string;
  isDuplicate?: boolean;
}[] = [
  {text: 'Drugs', dictIdx: 1600, dictLabel: '1,600'},
  {text: 'buy', dictIdx: 800, dictLabel: '800'},
  {text: 'drugs', dictIdx: 1600, dictLabel: '1,600', isDuplicate: true},
  {text: 'now', dictIdx: 6200, dictLabel: '6,200'},
];

export const DICT_RAIL_SLOTS: readonly {
  idx: number;
  idxText: string;
  word: string;
  active: boolean;
  isDrugs?: boolean;
  xFrac: number;
}[] = [
  {idx: 1, idxText: '1', word: 'a', active: false, xFrac: 0.06},
  {idx: 2, idxText: '2', word: 'aardvark', active: false, xFrac: 0.21},
  {idx: 800, idxText: '800', word: 'buy', active: true, xFrac: 0.42},
  {idx: 1600, idxText: '1,600', word: 'drugs', active: true, isDrugs: true, xFrac: 0.62},
  {idx: 6200, idxText: '6,200', word: 'now', active: true, xFrac: 0.81},
  {idx: 10000, idxText: '10,000', word: 'zygmunt', active: false, xFrac: 0.94},
];

// Scene 09: Unit octahedron vertices & faces for the glowing 3D |V|-sided die
export const OCTA_VERTS: readonly (readonly [number, number, number])[] = [
  [0, 0, 1],
  [1, 0, 0],
  [0, 1, 0],
  [-1, 0, 0],
  [0, -1, 0],
  [0, 0, -1],
];

export const OCTA_FACES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [0, 2, 3],
  [0, 3, 4],
  [0, 4, 1],
  [5, 2, 1],
  [5, 3, 2],
  [5, 4, 3],
  [5, 1, 4],
];

// Scene 10: Four word positions sharing the exact same parameter phi_{k|y}
export const SHARED_POSITIONS: readonly {
  pos: number;
  latex: string;
  sampleWord: string;
  idx: string;
}[] = [
  {pos: 1, latex: 'x_1', sampleWord: 'drugs', idx: '1,600'},
  {pos: 2, latex: 'x_2', sampleWord: 'drugs', idx: '1,600'},
  {pos: 3, latex: 'x_3', sampleWord: 'drugs', idx: '1,600'},
  {pos: 4, latex: 'x_4', sampleWord: 'drugs', idx: '1,600'},
];
