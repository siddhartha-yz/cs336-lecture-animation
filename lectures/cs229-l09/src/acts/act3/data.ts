// Static geometry & mathematical constants for CS229 L09 · Act 3 (Modular Backpropagation & Systems).
// 100% deterministic (zero Math.random()), 100% PALETTE / PAPER_INK compliant, ZERO CJK characters.
import {PALETTE as P} from '../../theme/palette';

export type PipelineBlock = {
  readonly id: 'mm' | 'sigma' | 'conv' | 'ln' | 'loss';
  readonly tex: string;
  readonly subTex: string;
  readonly label: string;
  readonly x: number;
  readonly w: number;
  readonly c1: string;
  readonly c2: string;
};

export const PIPELINE_BLOCKS: readonly PipelineBlock[] = [
  {id: 'mm', tex: '\\mathrm{MM}', subTex: 'M_{1}', label: 'MatMul', x: 255, w: 205, c1: P.cyan, c2: P.blue},
  {id: 'sigma', tex: '\\sigma', subTex: 'M_{2}', label: 'Activation', x: 525, w: 190, c1: P.green, c2: P.cyan},
  {id: 'conv', tex: '\\mathrm{Conv2D}', subTex: 'M_{3}', label: 'Conv2D', x: 780, w: 215, c1: P.blue, c2: P.lightCyan},
  {id: 'ln', tex: '\\mathrm{LN}', subTex: 'M_{k-1}', label: 'LayerNorm', x: 1060, w: 205, c1: P.purple, c2: P.blue},
  {id: 'loss', tex: '\\mathrm{Loss}', subTex: 'M_{k}', label: 'Loss', x: 1335, w: 225, c1: P.coral, c2: P.orange},
] as const;

export type MlpBlock = {
  readonly id: string;
  readonly modTex: string;
  readonly idxTex: string;
  readonly paramTex: string;
  readonly hasParam: boolean;
  readonly x: number;
  readonly w: number;
  readonly c1: string;
  readonly c2: string;
};

export const MLP_BLOCKS: readonly MlpBlock[] = [
  {
    id: 'm1',
    modTex: '\\mathrm{MM}_{W^{[1]},\\,b^{[1]}}',
    idxTex: 'M_{1}',
    paramTex: '\\theta^{[1]} = (W^{[1]}, b^{[1]})',
    hasParam: true,
    x: 205,
    w: 220,
    c1: P.cyan,
    c2: P.blue,
  },
  {
    id: 'm2',
    modTex: '\\sigma',
    idxTex: 'M_{2}',
    paramTex: '\\theta^{[2]} = \\varnothing',
    hasParam: false,
    x: 485,
    w: 160,
    c1: P.green,
    c2: P.cyan,
  },
  {
    id: 'm3',
    modTex: '\\mathrm{MM}_{W^{[2]},\\,b^{[2]}}',
    idxTex: 'M_{3}',
    paramTex: '\\theta^{[3]} = (W^{[2]}, b^{[2]})',
    hasParam: true,
    x: 705,
    w: 220,
    c1: P.cyan,
    c2: P.blue,
  },
  {
    id: 'mkm1',
    modTex: '\\mathrm{MM}_{W^{[r]},\\,b^{[r]}}',
    idxTex: 'M_{k-1}',
    paramTex: '\\theta^{[k-1]} = (W^{[r]}, b^{[r]})',
    hasParam: true,
    x: 1035,
    w: 230,
    c1: P.cyan,
    c2: P.blue,
  },
  {
    id: 'mk',
    modTex: '\\ell_{\\mathrm{logistic}}',
    idxTex: 'M_{k}',
    paramTex: '\\theta^{[k]} = \\varnothing',
    hasParam: false,
    x: 1335,
    w: 225,
    c1: P.coral,
    c2: P.orange,
  },
] as const;

export type AtomicGateSpec = {
  readonly sym: string;
  readonly x: number;
  readonly y: number;
  readonly col: string;
};

export const ATOMIC_GATES: readonly AtomicGateSpec[] = [
  {sym: '+', x: 310, y: 340, col: P.cyan},
  {sym: '-', x: 635, y: 340, col: P.lightCyan},
  {sym: '\\times', x: 960, y: 340, col: P.blue},
  {sym: '\\div', x: 1285, y: 340, col: P.purple},
  {sym: '\\mathrm{ReLU}', x: 1610, y: 340, col: P.green},
] as const;

export type MicroNode = {
  readonly sx: number;
  readonly sy: number;
  readonly cluster: 0 | 1 | 2 | 3;
  readonly sym: '+' | '-' | '×' | '÷';
};

// Deterministic 64-node micro-gate cloud (16 per macro cluster) for s10 macro_module_engineering.
export const MICRO_NODES: readonly MicroNode[] = (() => {
  const syms: readonly ('+' | '-' | '×' | '÷')[] = ['+', '×', '-', '÷'];
  const out: MicroNode[] = [];
  for (let i = 0; i < 64; i++) {
    const col = i % 16;
    const row = Math.floor(i / 16);
    const jitterX = (((i * 37 + 13) % 19) - 9) * 3.2;
    const jitterY = (((i * 53 + 7) % 17) - 8) * 3.6;
    const sx = 195 + col * 102 + jitterX;
    const sy = 275 + row * 124 + jitterY;
    const cluster = Math.min(3, Math.floor(col / 4)) as 0 | 1 | 2 | 3;
    out.push({sx, sy, cluster, sym: syms[(i * 3 + row) % 4]});
  }
  return out;
})();

export type MacroCluster = {
  readonly id: 'mm' | 'sigma' | 'conv' | 'ln';
  readonly tex: string;
  readonly backTex: string;
  readonly costTex: string;
  readonly label: string;
  readonly x: number;
  readonly w: number;
  readonly c1: string;
  readonly c2: string;
};

export const MACRO_CLUSTERS: readonly MacroCluster[] = [
  {
    id: 'mm',
    tex: '\\mathrm{MM}',
    backTex: 'B[\\mathrm{MM}]',
    costTex: '\\Theta(\\mathrm{Fwd})',
    label: 'MatMul',
    x: 165,
    w: 345,
    c1: P.cyan,
    c2: P.blue,
  },
  {
    id: 'sigma',
    tex: '\\sigma',
    backTex: 'B[\\sigma]',
    costTex: '\\Theta(\\mathrm{Fwd})',
    label: 'Activation',
    x: 575,
    w: 325,
    c1: P.green,
    c2: P.cyan,
  },
  {
    id: 'conv',
    tex: '\\mathrm{Conv2D}',
    backTex: 'B[\\mathrm{Conv2D}]',
    costTex: '\\Theta(\\mathrm{Fwd})',
    label: 'Conv2D',
    x: 965,
    w: 360,
    c1: P.blue,
    c2: P.lightCyan,
  },
  {
    id: 'ln',
    tex: '\\mathrm{LN}',
    backTex: 'B[\\mathrm{LN}]',
    costTex: '\\Theta(\\mathrm{Fwd})',
    label: 'LayerNorm',
    x: 1390,
    w: 365,
    c1: P.purple,
    c2: P.blue,
  },
] as const;

export const HBM_SLABS: readonly {readonly tex: string; readonly z0: number; readonly z1: number}[] = [
  {tex: 'u^{[1]}', z0: 0.05, z1: 0.42},
  {tex: 'u^{[2]}', z0: 0.57, z1: 0.94},
  {tex: 'u^{[3]}', z0: 1.09, z1: 1.46},
  {tex: 'u^{[4]}', z0: 1.61, z1: 1.98},
  {tex: 'u^{[k-1]}', z0: 2.13, z1: 2.50},
] as const;
