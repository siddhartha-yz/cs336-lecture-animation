// Pure deterministic mathematical models & layout data for Stanford CS229 L09 · Act 1.
import type {Vec3} from '../../cinema3d';
import {clamp, mix, type Point} from '../../stage';

// ---------------------------------------------------------------------------
// s01 · Non-convex 3D Neural Loss Surface J(theta) & SGD Trajectory
// ---------------------------------------------------------------------------
export function lossSurface(u: number, v: number): number {
  const bowl = 0.24 * (u * u + 0.85 * v * v);
  const bump1 = 0.56 * Math.exp(-((u + 0.65) * (u + 0.65) + (v - 0.55) * (v - 0.55)) * 1.45);
  const bump2 = 0.42 * Math.exp(-((u - 0.85) * (u - 0.85) + (v + 0.72) * (v + 0.72)) * 1.35);
  const basin = -0.54 * Math.exp(-((u - 0.18) * (u - 0.18) + (v - 0.12) * (v - 0.12)) * 1.65);
  const ripple = 0.08 * Math.sin(u * 2.1) * Math.cos(v * 2.1);
  return 0.76 + bowl + bump1 + bump2 + basin + ripple;
}

// Smooth stochastic gradient descent path descending into the central basin.
export const SGD_WAYPOINTS: readonly [number, number][] = [
  [-1.12, 0.88],
  [-0.86, 0.46],
  [-0.52, 0.64],
  [-0.24, 0.34],
  [0.02, 0.26],
  [0.16, 0.14],
];

export function sampleSgdTrajectory(progress: number, samples = 48): Vec3[] {
  const p = clamp(progress);
  const totalSegs = SGD_WAYPOINTS.length - 1;
  const maxPos = p * totalSegs;
  const pts: Vec3[] = [];
  for (let i = 0; i <= samples; i++) {
    const pos = (i / samples) * maxPos;
    const idx = Math.min(totalSegs - 1, Math.floor(pos));
    const localT = pos - idx;
    const [u0, v0] = SGD_WAYPOINTS[idx];
    const [u1, v1] = SGD_WAYPOINTS[idx + 1];
    const u = mix(u0, u1, localT);
    const v = mix(v0, v1, localT);
    pts.push([u, v, lossSurface(u, v) + 0.035]);
  }
  return pts;
}

export function sgdPointAndStep(progress: number): {pos: Vec3; next: Vec3} {
  const p = clamp(progress);
  const totalSegs = SGD_WAYPOINTS.length - 1;
  const pos = p * totalSegs;
  const idx = Math.min(totalSegs - 1, Math.floor(pos));
  const localT = pos - idx;
  const [u0, v0] = SGD_WAYPOINTS[idx];
  const [u1, v1] = SGD_WAYPOINTS[idx + 1];
  const u = mix(u0, u1, localT);
  const v = mix(v0, v1, localT);
  const du = u1 - u0;
  const dv = v1 - v0;
  const len = Math.hypot(du, dv) || 1;
  const nu = u + (du / len) * 0.36;
  const nv = v + (dv / len) * 0.36;
  return {
    pos: [u, v, lossSurface(u, v) + 0.04],
    next: [nu, nv, lossSurface(nu, nv) + 0.05],
  };
}

// ---------------------------------------------------------------------------
// s02 · 4-Layer Deep MLP Architecture Topology
// ---------------------------------------------------------------------------
export const MLP_LAYER_XS: readonly number[] = [260, 580, 910, 1240, 1520];
export const MLP_LAYER_COUNTS: readonly number[] = [4, 6, 6, 4, 1];

export function mlpLayerNodes(layerIdx: number): Point[] {
  const count = MLP_LAYER_COUNTS[layerIdx];
  const x = MLP_LAYER_XS[layerIdx];
  const cy = 488;
  const span = count === 1 ? 0 : count === 4 ? 260 : 336;
  const pts: Point[] = [];
  for (let i = 0; i < count; i++) {
    const y = count === 1 ? cy : mix(cy - span * 0.5, cy + span * 0.5, i / (count - 1));
    pts.push([x, y]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// s03 · Differentiable Circuit DAG & Elementary Gate Catalog
// ---------------------------------------------------------------------------
export type CircuitGateSpec = {
  id: string;
  x: number;
  y: number;
  latex: string;
  kind: 'input' | 'arith' | 'elem' | 'out';
  cue?: string;
};

export const INTRO_CIRCUIT_NODES: readonly CircuitGateSpec[] = [
  {id: 'in1', x: 210, y: 245, latex: 'x_1', kind: 'input'},
  {id: 'in2', x: 210, y: 425, latex: 'x_2', kind: 'input'},
  {id: 'in3', x: 210, y: 605, latex: 'x_3', kind: 'input'},

  {id: 'gateAdd', x: 525, y: 255, latex: '+', kind: 'arith', cue: 'opAdd'},
  {id: 'gateMul', x: 525, y: 430, latex: '\\times', kind: 'arith', cue: 'opMul'},
  {id: 'gateSub', x: 525, y: 595, latex: '-', kind: 'arith', cue: 'opSub'},

  {id: 'gateRelu', x: 870, y: 235, latex: '\\mathrm{ReLU}', kind: 'elem', cue: 'fnRelu'},
  {id: 'gateExp', x: 870, y: 425, latex: '\\exp', kind: 'elem', cue: 'fnExp'},
  {id: 'gateSin', x: 870, y: 610, latex: '\\sin', kind: 'elem', cue: 'fnSin'},

  {id: 'gateDiv', x: 1215, y: 315, latex: '\\div', kind: 'arith', cue: 'opDiv'},
  {id: 'gateSig', x: 1215, y: 535, latex: '\\sigma', kind: 'elem', cue: 'fnSig'},

  {id: 'gateLog', x: 1465, y: 425, latex: '\\log', kind: 'elem', cue: 'fnLog'},
  {id: 'out', x: 1705, y: 425, latex: 'f(x)', kind: 'out'},
];

export const INTRO_CIRCUIT_EDGES: readonly [number, number][] = [
  [0, 3],
  [1, 3],
  [1, 4],
  [2, 4],
  [0, 4],
  [2, 5],
  [1, 5],
  [3, 6],
  [4, 7],
  [5, 8],
  [3, 7],
  [6, 9],
  [7, 9],
  [7, 10],
  [8, 10],
  [9, 11],
  [10, 11],
  [11, 12],
];

export const GATE_CATALOG_ARITH: readonly {tex: string; cue: string}[] = [
  {tex: '+', cue: 'opAdd'},
  {tex: '-', cue: 'opSub'},
  {tex: '\\times', cue: 'opMul'},
  {tex: '\\div', cue: 'opDiv'},
];

export const GATE_CATALOG_ELEM: readonly {tex: string; cue: string}[] = [
  {tex: '\\mathrm{ReLU}', cue: 'fnRelu'},
  {tex: '\\exp', cue: 'fnExp'},
  {tex: '\\log', cue: 'fnLog'},
  {tex: '\\sin', cue: 'fnSin'},
  {tex: '\\cos', cue: 'fnCos'},
  {tex: '\\sigma', cue: 'fnSig'},
];

// ---------------------------------------------------------------------------
// s05 · Size-N Circuit Node Layout (12 elementary gates, l inputs -> 1 scalar)
// ---------------------------------------------------------------------------
export const SIZE_N_INPUTS: readonly Point[] = [
  [245, 290],
  [245, 395],
  [245, 500],
  [245, 650],
];

export const SIZE_N_GATES: readonly {x: number; y: number; tex: string}[] = [
  {x: 520, y: 270, tex: '+'},
  {x: 520, y: 410, tex: '\\times'},
  {x: 520, y: 550, tex: '-'},
  {x: 520, y: 670, tex: '\\sigma'},

  {x: 825, y: 255, tex: '\\exp'},
  {x: 825, y: 395, tex: '\\mathrm{ReLU}'},
  {x: 825, y: 535, tex: '+'},
  {x: 825, y: 675, tex: '\\cos'},

  {x: 1135, y: 300, tex: '\\times'},
  {x: 1135, y: 465, tex: '\\div'},
  {x: 1135, y: 630, tex: '\\log'},

  {x: 1395, y: 465, tex: '+'},
];

export const SIZE_N_EDGES: readonly [string, number, number][] = [
  // ['in', inputIdx, gateIdx]
  ['in', 0, 0],
  ['in', 1, 0],
  ['in', 1, 1],
  ['in', 2, 1],
  ['in', 2, 2],
  ['in', 3, 2],
  ['in', 3, 3],
  // ['gate', fromGateIdx, toGateIdx]
  ['gate', 0, 4],
  ['gate', 0, 5],
  ['gate', 1, 5],
  ['gate', 1, 6],
  ['gate', 2, 6],
  ['gate', 2, 7],
  ['gate', 3, 7],
  ['gate', 4, 8],
  ['gate', 5, 8],
  ['gate', 5, 9],
  ['gate', 6, 9],
  ['gate', 6, 10],
  ['gate', 7, 10],
  ['gate', 8, 11],
  ['gate', 9, 11],
  ['gate', 10, 11],
];

// ---------------------------------------------------------------------------
// s08 · Deterministic 8x8 Weight Matrix Activation Pattern
// ---------------------------------------------------------------------------
export const MATRIX_D = 8;
export function matrixCellIntensity(r: number, c: number): number {
  const diag = Math.exp(-Math.abs(r - c) * 0.55);
  const wave = 0.35 + 0.35 * Math.sin(r * 1.7 + c * 2.3);
  return clamp(0.28 + 0.45 * diag + 0.27 * wave);
}

// ---------------------------------------------------------------------------
// s10 · 3D Quadratic Curvature Bowl for Hessian-Vector Product
// ---------------------------------------------------------------------------
// Positive-definite quadratic f(u, v) = 0.5 * (1.25 u^2 + 0.65 u v + 0.65 v^2)
export function quadraticBowl(u: number, v: number): number {
  return 0.18 + 0.46 * (1.25 * u * u + 0.62 * u * v + 0.68 * v * v);
}

// Direction unit vector v = (cos(phi), sin(phi)) along which the vertical golden slice cuts.
export const HVP_SLICE_ANGLE = 0.52;

export function hvpSliceCurve(tSpan = 1.28, samples = 48): Vec3[] {
  const ca = Math.cos(HVP_SLICE_ANGLE);
  const sa = Math.sin(HVP_SLICE_ANGLE);
  const pts: Vec3[] = [];
  for (let i = 0; i <= samples; i++) {
    const s = mix(-tSpan, tSpan, i / samples);
    const u = s * ca;
    const v = s * sa;
    pts.push([u, v, quadraticBowl(u, v) + 0.025]);
  }
  return pts;
}
