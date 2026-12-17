// Deterministic mathematical data & analytical models for Stanford CS229 L08 Act 6 (s51-s60).
// Pure math only (zero Math.random(), zero runtime side effects, 100% deterministic at 60fps).
import type {Vec3} from '../../cinema3d';
import {clamp, ease, mix} from '../../stage';

// ---------------------------------------------------------------------------
// s52 · Concentric entangled 2D point cloud -> linearly separable learned phi_beta(x)
// ---------------------------------------------------------------------------
export type FeaturePoint = {
  readonly cls: 0 | 1; // 0 = inner cyan O, 1 = outer coral X
  readonly rawX: number; // normalized [-1, 1]
  readonly rawY: number;
  readonly kernelX: number; // fixed phi(x) coordinates (moderately separated)
  readonly kernelY: number;
  readonly learnedX: number; // jointly learned phi_beta(x) coordinates (cleanly separable)
  readonly learnedY: number;
};

export const FEATURE_POINTS: readonly FeaturePoint[] = (() => {
  const pts: FeaturePoint[] = [];
  // 10 inner ring (class 0)
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + 0.18;
    const rad = 0.30 + 0.08 * Math.sin(i * 2.3);
    const rx = Math.cos(ang) * rad;
    const ry = Math.sin(ang) * rad;
    pts.push({
      cls: 0,
      rawX: rx,
      rawY: ry,
      kernelX: -0.42 + rx * 0.65,
      kernelY: -0.18 + ry * 0.72 + 0.12 * Math.cos(i * 1.7),
      learnedX: -0.58 + 0.22 * Math.cos(ang),
      learnedY: 0.05 + 0.38 * Math.sin(ang),
    });
  }
  // 12 outer ring (class 1)
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + 0.11;
    const rad = 0.78 + 0.09 * Math.cos(i * 1.9);
    const rx = Math.cos(ang) * rad;
    const ry = Math.sin(ang) * rad;
    pts.push({
      cls: 1,
      rawX: rx,
      rawY: ry,
      kernelX: 0.34 + 0.36 * Math.cos(ang * 1.4),
      kernelY: 0.12 + 0.56 * Math.sin(ang),
      learnedX: 0.56 + 0.24 * Math.cos(ang),
      learnedY: -0.04 + 0.42 * Math.sin(ang),
    });
  }
  return pts;
})();

// ---------------------------------------------------------------------------
// s53 · GELU curve for mini activation plot inside Modern Block
// ---------------------------------------------------------------------------
export function gelu(x: number): number {
  const c = Math.sqrt(2 / Math.PI);
  return 0.5 * x * (1 + Math.tanh(c * (x + 0.044715 * x * x * x)));
}

// ---------------------------------------------------------------------------
// s54 · Deterministic 8x8 Dense Matrix weights (m^2 = 64 unique entries)
// ---------------------------------------------------------------------------
export const DENSE_8X8: readonly (readonly number[])[] = Array.from({length: 8}, (_, r) =>
  Array.from({length: 8}, (_, c) => {
    const v = 0.5 + 0.46 * Math.sin(r * 2.17 + c * 3.41 + 0.5) * Math.cos(r * 1.13 - c * 0.91);
    return clamp(v);
  }),
);

// ---------------------------------------------------------------------------
// s56 · Bounded piecewise-smooth alpha(f) sweep for Forward vs Gradient gauges
// Finishes cleanly at alpha = 2.50 by frame 2480 so [2500..2710] has maxDelta === 0.
// ---------------------------------------------------------------------------
export function alphaSchedule(frame: number): number {
  const seg = (f0: number, f1: number, a0: number, a1: number) =>
    mix(a0, a1, ease((frame - f0) / Math.max(1, f1 - f0)));

  if (frame < 516) return 1.0;
  if (frame < 780) return seg(516, 780, 1.0, 4.6);
  if (frame < 1030) return seg(780, 1030, 4.6, 0.22);
  if (frame < 1200) return seg(1030, 1200, 0.22, 1.0);
  if (frame < 1380) return 1.0; // settled around stableFrame 1310!
  if (frame < 1680) return seg(1380, 1680, 1.0, 4.0);
  if (frame < 2040) return seg(1680, 2040, 4.0, 0.25);
  if (frame < 2460) return seg(2040, 2460, 0.25, 2.5);
  return 2.5;
}

// ---------------------------------------------------------------------------
// s57 · 3D Saddle surface & Well-Conditioned Bowl + escape / descent curves
// ---------------------------------------------------------------------------
export function saddleZ(u: number, v: number): number {
  return 0.46 * (u * u - v * v);
}

export function bowlZ(u: number, v: number): number {
  return 0.42 * (u * u + v * v) - 0.35;
}

export function saddleEscapeCurve(t: number): Vec3[] {
  const uMax = clamp(t);
  const pts: Vec3[] = [];
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const s = (i / N) * uMax;
    const u = 0.14 * Math.exp(-3.2 * s);
    const v = 0.06 + 1.18 * Math.pow(s, 1.25);
    pts.push([u, v, saddleZ(u, v) + 0.04]);
  }
  return pts;
}

export function bowlDescentCurve(t: number): Vec3[] {
  const uMax = clamp(t);
  const pts: Vec3[] = [];
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const s = (i / N) * uMax;
    const rad = mix(1.08, 0.04, ease(s));
    const ang = -0.6 + s * 2.1;
    const u = rad * Math.cos(ang);
    const v = rad * Math.sin(ang);
    pts.push([u, v, bowlZ(u, v) + 0.04]);
  }
  return pts;
}

export function trainingLossCurve(u: number): number {
  const x = clamp(u);
  // Rapid early drop, slight non-convex saddle plateau, then smooth conditioned descent
  return 0.10 + 0.82 * Math.exp(-3.4 * x) + 0.055 * Math.exp(-Math.pow((x - 0.34) / 0.10, 2));
}

// ---------------------------------------------------------------------------
// s59 · Deep nested parameter constellation for Question 2 takeover
// ---------------------------------------------------------------------------
export type ParamNode = {
  readonly layer: number;
  readonly idx: number;
  readonly u: number; // [0..1] horizontal
  readonly v: number; // [0..1] vertical
  readonly delay: number; // [0..1] stagger
};

export const NESTED_PARAM_NODES: readonly ParamNode[] = (() => {
  const counts = [6, 8, 9, 9, 8, 5];
  const nodes: ParamNode[] = [];
  for (let l = 0; l < counts.length; l++) {
    const c = counts[l];
    for (let i = 0; i < c; i++) {
      nodes.push({
        layer: l,
        idx: i,
        u: l / (counts.length - 1),
        v: c === 1 ? 0.5 : i / (c - 1),
        delay: (l * 0.14 + (i / c) * 0.16) % 0.85,
      });
    }
  }
  return nodes;
})();

// ---------------------------------------------------------------------------
// s60 · Differentiable Computation Graph (DAG Circuit of size S)
// ---------------------------------------------------------------------------
export type CircuitNode = {
  readonly id: string;
  readonly col: number; // 0..5 topological depth
  readonly x: number;
  readonly y: number;
  readonly tex: string;
  readonly isParam: boolean;
  readonly isInput?: boolean;
  readonly isLoss?: boolean;
  readonly gradTex?: string;
};

export type CircuitEdge = readonly [fromIdx: number, toIdx: number];

export const CIRCUIT_NODES: readonly CircuitNode[] = [
  // Col 0: Inputs & Parameters (x = 240)
  {id: 'x', col: 0, x: 240, y: 240, tex: 'x', isParam: false, isInput: true},
  {id: 'w1', col: 0, x: 240, y: 365, tex: 'w_{1}', isParam: true, gradTex: '\\partial L / \\partial w_{1}'},
  {id: 'b1', col: 0, x: 240, y: 490, tex: 'b_{1}', isParam: true, gradTex: '\\partial L / \\partial b_{1}'},
  {id: 'w2', col: 0, x: 240, y: 615, tex: 'w_{2}', isParam: true, gradTex: '\\partial L / \\partial w_{2}'},
  // Col 1: First arithmetic ops (x = 530)
  {id: 'mul1', col: 1, x: 530, y: 302, tex: '\\times', isParam: false},
  {id: 'add1', col: 1, x: 530, y: 490, tex: '+', isParam: false},
  // Col 2: Elementary nonlinearities (x = 830)
  {id: 'relu', col: 2, x: 830, y: 360, tex: '\\mathrm{ReLU}', isParam: false},
  {id: 'mul2', col: 2, x: 830, y: 560, tex: '\\times', isParam: false},
  // Col 3: Logit & Exponential (x = 1135)
  {id: 'add2', col: 3, x: 1135, y: 420, tex: '+', isParam: false},
  {id: 'exp', col: 3, x: 1135, y: 585, tex: '\\exp', isParam: false},
  // Col 4: Log / NLL (x = 1425)
  {id: 'log', col: 4, x: 1425, y: 455, tex: '-\\log', isParam: false},
  // Col 5: Scalar Loss (x = 1685)
  {id: 'loss', col: 5, x: 1685, y: 455, tex: 'L', isParam: false, isLoss: true},
];

export const CIRCUIT_EDGES: readonly CircuitEdge[] = [
  [0, 4], // x -> mul1
  [1, 4], // w1 -> mul1
  [4, 5], // mul1 -> add1
  [2, 5], // b1 -> add1
  [5, 6], // add1 -> relu
  [3, 7], // w2 -> mul2
  [6, 7], // relu -> mul2
  [6, 8], // relu -> add2 (skip!)
  [7, 8], // mul2 -> add2
  [8, 9], // add2 -> exp
  [8, 10], // add2 -> -log
  [9, 10], // exp -> -log
  [10, 11], // -log -> L
];
