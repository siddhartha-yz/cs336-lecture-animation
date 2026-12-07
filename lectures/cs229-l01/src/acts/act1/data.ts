// Deterministic mathematical data & geometry specifications for CS229-L01 Act 1 (True 3B1B v4 Pure-English Canvas).
// Zero LLM-invented experimental statistics; all dates/names anchored to CS229 L01 transcript & sources.md.
import type {Vec3} from '../../cinema3d';

export type IndustryBranch = {
  readonly id: string;
  readonly cue: string;
  readonly label: string;
  readonly y: number;
  readonly accent: 'cyan' | 'green' | 'lightCyan' | 'gold' | 'purple' | 'blue';
};

export const INDUSTRY_BRANCHES: readonly IndustryBranch[] = [
  {id: 'tech', cue: 'tech', label: 'Tech', y: 174, accent: 'cyan'},
  {id: 'med', cue: 'med', label: 'Healthcare', y: 282, accent: 'green'},
  {id: 'auto', cue: 'auto', label: 'Autonomous', y: 390, accent: 'lightCyan'},
  {id: 'mfg', cue: 'mfg', label: 'Manufacturing', y: 498, accent: 'gold'},
  {id: 'logi', cue: 'logi', label: 'Logistics', y: 606, accent: 'blue'},
  {id: 'hist', cue: 'histLaw', label: 'History & Law', y: 714, accent: 'purple'},
];

// Smooth exponential adoption curves for s02 (t in [0, 12] representing -12m -> -6m -> Now)
export function dataGrowthCurve(t: number): number {
  return 10 + 7.2 * Math.exp(0.205 * t);
}

export function algoGrowthCurve(t: number): number {
  return 6 + 4.4 * Math.exp(0.252 * t);
}

// Smooth Gaussian PDF for s03 Probability pillar
export function gaussianPdf(x: number, mu = 0, sigma = 1): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z);
}

// Smooth synthetic ECG waveform for Healthcare motifs in s01 & s04 (u in [0, 1])
export function ecgWave(u: number): number {
  const p = ((u % 1) + 1) % 1;
  const pWave = 0.16 * Math.exp(-Math.pow((p - 0.22) / 0.042, 2));
  const qDip = -0.18 * Math.exp(-Math.pow((p - 0.36) / 0.015, 2));
  const rSpike = 1.0 * Math.exp(-Math.pow((p - 0.40) / 0.016, 2));
  const sDip = -0.32 * Math.exp(-Math.pow((p - 0.44) / 0.017, 2));
  const tWave = 0.28 * Math.exp(-Math.pow((p - 0.64) / 0.062, 2));
  return pWave + qDip + rSpike + sDip + tWave;
}

// ---------------------------------------------------------------------------
// s05 · Arthur Samuel (1959) 3D Checkers Board & Self-Play Value Surface
// ---------------------------------------------------------------------------
export type CheckersPiece = {
  readonly row: number; // 0..7
  readonly col: number; // 0..7
  readonly side: 'coral' | 'white';
  readonly active?: boolean;
};

// Authentic mid-game checkers layout on dark squares ((row + col) % 2 === 1)
export const CHECKERS_PIECES: readonly CheckersPiece[] = [
  // White / Light-Cyan side (far half)
  {row: 0, col: 1, side: 'white'},
  {row: 0, col: 5, side: 'white'},
  {row: 1, col: 2, side: 'white'},
  {row: 1, col: 6, side: 'white'},
  {row: 2, col: 3, side: 'white'},
  {row: 3, col: 4, side: 'white', active: true},
  // Coral / Crimson side (near half)
  {row: 4, col: 3, side: 'coral', active: true},
  {row: 5, col: 2, side: 'coral'},
  {row: 5, col: 6, side: 'coral'},
  {row: 6, col: 1, side: 'coral'},
  {row: 6, col: 5, side: 'coral'},
  {row: 7, col: 4, side: 'coral'},
];

// Smooth continuous self-play evaluation topography V(u, v) over board coordinates u, v in [-1.5, 1.5]
// Returns elevation z in [0.22, 1.48], with emerald winning ridge around (+0.55, +0.42) & coral valley at (-0.68, -0.46)
export function checkersValueSurface(u: number, v: number): number {
  const winPeak1 = 0.68 * Math.exp(-((u - 0.56) ** 2 + (v - 0.42) ** 2) / 0.58);
  const winPeak2 = 0.34 * Math.exp(-((u + 0.32) ** 2 + (v - 0.72) ** 2) / 0.42);
  const loseValley = -0.44 * Math.exp(-((u + 0.68) ** 2 + (v + 0.48) ** 2) / 0.56);
  const saddleRipple = 0.08 * Math.cos(1.3 * u) * Math.sin(1.2 * v);
  return 0.72 + winPeak1 + winPeak2 + loseValley + saddleRipple;
}

// Optimal self-play policy trajectory climbing from mid-board up the winning emerald ridge
export function checkersPolicyPoint(t: number, lift = 1): Vec3 {
  const u = -0.62 + 1.24 * t + 0.22 * Math.sin(t * Math.PI * 1.4);
  const v = -0.42 + 0.88 * t - 0.16 * Math.sin(t * Math.PI * 2.0);
  const z = 0.05 + lift * (checkersValueSurface(u, v) + 0.05);
  return [u, v, z];
}

export function checkersPolicyPath(progress = 1, steps = 48, lift = 1): Vec3[] {
  const p = Math.max(0.02, Math.min(1, progress));
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    pts.push(checkersPolicyPoint((i / steps) * p, lift));
  }
  return pts;
}

// ---------------------------------------------------------------------------
// s06 · Minimalist Go Board Stones (9x9 focal fragment representing 19x19 Go)
// ---------------------------------------------------------------------------
export const GO_STONES: readonly (readonly [r: number, c: number, side: 'dark' | 'light'])[] = [
  [2, 2, 'dark'],
  [2, 6, 'light'],
  [3, 3, 'dark'],
  [3, 5, 'light'],
  [4, 4, 'dark'], // centerpiece winning move
  [4, 6, 'light'],
  [5, 3, 'light'],
  [5, 5, 'dark'],
  [6, 2, 'light'],
  [6, 6, 'dark'],
  [2, 4, 'dark'],
  [6, 4, 'light'],
];

// ---------------------------------------------------------------------------
// s08 · Five CS229 Core Modules radiating from the (E, T, P) hub
// ---------------------------------------------------------------------------
export type CourseModule = {
  readonly label: string;
  readonly y: number;
  readonly active?: boolean;
};

export const CS229_MODULES: readonly CourseModule[] = [
  {label: 'Supervised Learning', y: 175, active: true},
  {label: 'Learning Theory', y: 310},
  {label: 'Unsupervised Learning', y: 445},
  {label: 'Reinforcement Learning', y: 580},
  {label: 'Deep Learning & Advice', y: 715},
];
