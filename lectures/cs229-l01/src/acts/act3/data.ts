// Deterministic mathematical models, curves, and constellations for CS229-L01 Act 3.
import {clamp, ease, mix, type Point} from '../../stage';

// ===========================================================================
// s01 · same_algo_different_fate: 6-Month Diverging Performance Trajectories
// ===========================================================================

/** Team A (Systematic Error Diagnosis): climbs via 3 crisp diagnostic pivots from 34% -> 93%. */
export function systematicTrajectory(m: number): number {
  const t = clamp(m / 6);
  const base = 34 + 14 * t;
  const p1 = 15 * ease((m - 0.7) / 0.85);
  const p2 = 16 * ease((m - 2.15) / 0.9);
  const p3 = 14 * ease((m - 3.85) / 1.0);
  return base + p1 + p2 + p3;
}

/** Team B (Blind Trial-and-Error): oscillates around low dead-end 27%..38%, ending at 31%. */
export function blindTrajectory(m: number): number {
  const drift = 34 - 3.0 * clamp(m / 6);
  const wobble =
    4.6 * Math.sin(m * 2.55) +
    2.4 * Math.sin(m * 5.1 + 0.9) -
    1.8 * Math.cos(m * 1.45);
  return drift + wobble * ease(m / 0.55);
}

/** Three systematic diagnostic pivot months on Team A's trajectory. */
export const SYSTEMATIC_PIVOTS: readonly {month: number; label: string}[] = [
  {month: 1.12, label: '误差诊断 #1'},
  {month: 2.48, label: '特征校准 #2'},
  {month: 4.18, label: '正则化调整 #3'},
];

/** Wasted circular trial-and-error loop centers along Team B's 6-month dead end. */
export const BLIND_LOOPS: readonly {month: number; rx: number; ry: number; phase: number}[] = [
  {month: 1.35, rx: 0.24, ry: 5.5, phase: 0.2},
  {month: 2.95, rx: 0.28, ry: 6.2, phase: 1.4},
  {month: 4.65, rx: 0.26, ry: 5.8, phase: 2.6},
];

// ===========================================================================
// s03 · delete_syntax_errors_analogy: Authentic C++ Snippet & ML Curves
// ===========================================================================

export type CppLine = {
  readonly ln: number;
  readonly code: string;
  readonly hasError: boolean;
  readonly errNote?: string;
};

export const CPP_LINES: readonly CppLine[] = [
  {ln: 1, code: 'int main() {', hasError: false},
  {ln: 2, code: '  Matrix X = loadCsv("houses.csv");', hasError: false},
  {ln: 3, code: '  Vector w = initWeights(X.cols)', hasError: true, errNote: "expected ';'"},
  {ln: 4, code: '  for (int t = 0; t < 500; ++t) {', hasError: false},
  {ln: 5, code: '    Vector g = gradLoss(X, y, w)', hasError: true, errNote: "expected ';'"},
  {ln: 6, code: '    w -= 0.01 * g;', hasError: false},
  {ln: 7, code: '  }', hasError: false},
  {ln: 8, code: '  return evalScore(valX, w)', hasError: true, errNote: "expected ';'"},
  {ln: 9, code: '}', hasError: false},
];

/** First blind ML run: climbs weakly then plateaus around 51% (never works first try). */
export function mlRun1Curve(iter: number): number {
  const u = clamp(iter / 500);
  const rise = 30 + 21 * (1 - Math.exp(-5.4 * u));
  const jitter = 1.6 * Math.sin(u * 26) * ease(u / 0.15);
  return rise + jitter;
}

/** Diagnosed ML run: splits smoothly off at iter=140 and climbs cleanly to 92%. */
export function mlDiagnosedCurve(iter: number): number {
  if (iter <= 140) return mlRun1Curve(iter);
  const u = clamp((iter - 140) / 360);
  const base = mlRun1Curve(140);
  return base + (92.4 - base) * (1 - Math.exp(-3.4 * u)) / (1 - Math.exp(-3.4));
}

// ===========================================================================
// s04 · profiler_not_assembly: Flame-Bar Segments & Magic->Engineering Morph
// ===========================================================================

export type FlameSeg = {
  readonly name: string;
  readonly pct: number;
  readonly blindPct: number;
  readonly optPct: number;
  readonly isHot: boolean;
  readonly isTargetLeaf: boolean;
};

export const FLAME_SEGMENTS: readonly FlameSeg[] = [
  {name: 'parseCfg', pct: 3, blindPct: 2.5, optPct: 3, isHot: false, isTargetLeaf: false},
  {name: 'initBuf', pct: 4, blindPct: 4, optPct: 4, isHot: false, isTargetLeaf: false},
  {name: 'logFmt', pct: 2, blindPct: 0.5, optPct: 2, isHot: false, isTargetLeaf: true},
  {name: 'normVec', pct: 6, blindPct: 6, optPct: 6, isHot: false, isTargetLeaf: false},
  {name: 'matmulKernel', pct: 85, blindPct: 85, optPct: 17, isHot: true, isTargetLeaf: false},
];

/** 36 deterministic particles that morph from chaotic purple runes -> crystalline 6x6 grid. */
export const MAGIC_TO_GRID: readonly {chaos: Point; grid: Point; seed: number}[] = (() => {
  const out: {chaos: Point; grid: Point; seed: number}[] = [];
  const cols = 6;
  const rows = 6;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const gx = mix(1420, 1790, c / (cols - 1));
      const gy = mix(285, 655, r / (rows - 1));
      const ang = idx * 2.39996 + 0.4;
      const rad = 28 + 148 * Math.sqrt((idx + 0.5) / 36);
      const cx = 1605 + Math.cos(ang) * rad * 1.08;
      const cy = 470 + Math.sin(ang) * rad * 1.05;
      out.push({chaos: [cx, cy], grid: [gx, gy], seed: idx * 0.71});
    }
  }
  return out;
})();

// ===========================================================================
// s05 · train_loss_vs_test_error: Generalization Gap & Sample Complexity Curves
// ===========================================================================

/** Empirical training loss J(theta) vs model capacity c in [0, 1]. */
export function paperTrainLoss(c: number): number {
  const u = clamp(c);
  return 0.72 * Math.exp(-3.45 * u) + 0.035;
}

/** Expected test error L(theta) vs model capacity c in [0, 1] (classic U-curve). */
export function paperTestError(c: number): number {
  const u = clamp(c);
  const underfit = 0.74 * Math.exp(-3.2 * u);
  const overfit = 0.62 * Math.pow(Math.max(0, u - 0.34), 2.05);
  return underfit + 0.145 + overfit;
}

/** Empirical training loss J(theta) vs log sample size s in [0, 1] (50 -> 5,000). */
export function sampleTrainLoss(s: number): number {
  const u = clamp(s);
  return 0.055 + 0.155 * (1 - Math.exp(-2.8 * u));
}

/** Expected test error L(theta) vs log sample size s in [0, 1] (50 -> 5,000). */
export function sampleTestError(s: number): number {
  const u = clamp(s);
  return 0.225 + 0.54 * Math.exp(-2.85 * u);
}

// ===========================================================================
// s06 · ml_yearning_systematic_craft: Diagnostic Cycle Data
// ===========================================================================

export const ERROR_PARETO: readonly {label: string; pct: number}[] = [
  {label: '低光照模糊', pct: 48},
  {label: '标签歧义', pct: 27},
  {label: '罕见角度', pct: 16},
  {label: '其他长尾', pct: 9},
];

// ===========================================================================
// s07 · deep_learning_in_toolkit: 3D Generalization Surface & CS229 Pillars
// ===========================================================================

/**
 * 3D Empirical Training Loss Surface J(theta) over:
 *   u in [-1.2, 1.2] -> Model Capacity (low -> high)
 *   v in [-1.2, 1.2] -> Training Data Scale n (small -> massive)
 */
export function trainSurface3D(u: number, v: number): number {
  const c = clamp((u + 1.2) / 2.4);
  const d = clamp((v + 1.2) / 2.4);
  return 1.18 * Math.exp(-2.7 * c) + 0.08 + 0.18 * d * (1 - Math.exp(-2.2 * c));
}

/**
 * 3D Expected Generalization Error Surface L(theta) over Capacity (u) x Data Scale (v).
 * High capacity + small data creates a dramatic variance cliff;
 * High capacity + massive data carves out the deep low-error valley where Deep Learning shines!
 */
export function testSurface3D(u: number, v: number): number {
  const c = clamp((u + 1.2) / 2.4);
  const d = clamp((v + 1.2) / 2.4);
  const tr = trainSurface3D(u, v);
  const varianceCliff = (0.76 * Math.exp(-1.75 * d) + 0.08) * Math.pow(c, 2.05);
  const smallDataGap = 0.22 * Math.exp(-1.9 * d) * (1 - 0.45 * c);
  return tr + 0.09 + varianceCliff + smallDataGap;
}

/** Optimal capacity u*(v) minimizing testSurface3D via smooth golden-section search (zero stair-stepping!). */
export function optimalCapacityU(v: number): number {
  let a = -1.15;
  let b = 1.15;
  const phi = (Math.sqrt(5) - 1) / 2;
  let c = b - phi * (b - a);
  let d = a + phi * (b - a);
  for (let i = 0; i < 24; i++) {
    if (testSurface3D(c, v) < testSurface3D(d, v)) {
      b = d;
      d = c;
      c = b - phi * (b - a);
    } else {
      a = c;
      c = d;
      d = a + phi * (b - a);
    }
  }
  return (a + b) * 0.5;
}

// ===========================================================================
// s08 · beyond_labels_transition: Labeled Island & Unlabeled Data Nebula
// ===========================================================================

export type LabeledSample = {
  readonly x: number;
  readonly y: number;
  readonly cls: 0 | 1;
};

/** 18 structured supervised (x, y) samples on the left island (x in [145..555], y in [235..705]). */
export const LABELED_ISLAND: readonly LabeledSample[] = [
  {x: 195, y: 275, cls: 0},
  {x: 248, y: 252, cls: 0},
  {x: 218, y: 332, cls: 0},
  {x: 286, y: 304, cls: 0},
  {x: 335, y: 268, cls: 0},
  {x: 264, y: 378, cls: 0},
  {x: 324, y: 356, cls: 0},
  {x: 185, y: 405, cls: 0},
  {x: 376, y: 318, cls: 0},
  {x: 382, y: 505, cls: 1},
  {x: 438, y: 468, cls: 1},
  {x: 492, y: 498, cls: 1},
  {x: 418, y: 562, cls: 1},
  {x: 478, y: 575, cls: 1},
  {x: 528, y: 542, cls: 1},
  {x: 342, y: 618, cls: 1},
  {x: 446, y: 636, cls: 1},
  {x: 512, y: 625, cls: 1},
];

export type NebulaDot = {
  readonly x: number;
  readonly y: number;
  readonly cluster: 0 | 1 | 2 | 3;
  readonly r: number;
  readonly phase: number;
};

/** 4 organic centers in the vast right-hand unlabeled nebula (News, Genomics, Social, Web Text). */
export const NEBULA_CLUSTERS: readonly {cx: number; cy: number; rx: number; ry: number; en: string; zh: string}[] = [
  {cx: 965, cy: 315, rx: 145, ry: 92, en: 'News Stream', zh: '海量新闻'},
  {cx: 1515, cy: 315, rx: 155, ry: 95, en: 'Genomics', zh: '基因测序矩阵'},
  {cx: 1020, cy: 615, rx: 155, ry: 96, en: 'Social Graph', zh: '社交关系图'},
  {cx: 1545, cy: 615, rx: 155, ry: 96, en: 'Web Text', zh: '互联网文本'},
];

/** 88 deterministic unlabeled particles breathing inside the vast right-hand {x} cosmos. */
export const UNLABELED_NEBULA: readonly NebulaDot[] = (() => {
  const out: NebulaDot[] = [];
  for (let c = 0; c < 4; c++) {
    const cl = NEBULA_CLUSTERS[c];
    const count = 22;
    for (let i = 0; i < count; i++) {
      const k = c * 31 + i;
      const ang = k * 2.39996 + c * 0.85;
      const dist = 0.22 + 0.82 * Math.sqrt((i + 0.5) / count);
      const x = cl.cx + Math.cos(ang) * cl.rx * dist;
      const y = cl.cy + Math.sin(ang) * cl.ry * dist;
      const r = 2.6 + (k % 4) * 0.85;
      out.push({x, y, cluster: c as 0 | 1 | 2 | 3, r, phase: k * 0.43});
    }
  }
  return out;
})();
