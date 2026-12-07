// Exact mathematical data & geometry helpers for CS229-L06 Act 6 (Scenes 51–60).
// Every formula, KKT condition, support vector coordinate, and inner product is analytically exact.
import type {Vec3} from '../../cinema3d';

export type SvmPoint2D = {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly label: 1 | -1;
  readonly sv: boolean;
  readonly alpha: number;
  readonly spotlight?: boolean;
};

// Exact analytically solved linear SVM:
//   w* = (1, 1)^T, b* = -2  =>  hyperplane: x1 + x2 = 2
//   +1 rail: x1 + x2 = 3  (SV1=(1,2), SV2=(2,1))
//   -1 rail: x1 + x2 = 1  (SV3=(0.5,0.5))
// Exact KKT multipliers: alpha1 = 0.5, alpha2 = 0.5, alpha3 = 1.0
//   sum(alpha_i y^(i)) = 0.5 + 0.5 - 1.0 = 0
//   sum(alpha_i y^(i) x^(i)) = (0.5,1.0) + (1.0,0.5) - (0.5,0.5) = (1, 1) = w*
export const SVM_W: readonly [number, number] = [1, 1];
export const SVM_B = -2;

export const SVM_POINTS_2D: readonly SvmPoint2D[] = [
  // Positive Support Vectors (on x1 + x2 = 3)
  {id: 'sv1', x: 1.0, y: 2.0, label: 1, sv: true, alpha: 0.5},
  {id: 'sv2', x: 2.0, y: 1.0, label: 1, sv: true, alpha: 0.5},
  // Positive interior samples (x1 + x2 > 3, alpha* = 0)
  {id: 'pSpot', x: 2.75, y: 2.45, label: 1, sv: false, alpha: 0, spotlight: true},
  {id: 'p1', x: 1.55, y: 2.65, label: 1, sv: false, alpha: 0},
  {id: 'p2', x: 2.35, y: 1.95, label: 1, sv: false, alpha: 0},
  {id: 'p3', x: 3.05, y: 1.45, label: 1, sv: false, alpha: 0},
  {id: 'p4', x: 1.95, y: 2.85, label: 1, sv: false, alpha: 0},
  {id: 'p5', x: 2.95, y: 2.15, label: 1, sv: false, alpha: 0},
  {id: 'p6', x: 1.15, y: 2.95, label: 1, sv: false, alpha: 0},
  // Negative Support Vector (on x1 + x2 = 1)
  {id: 'sv3', x: 0.5, y: 0.5, label: -1, sv: true, alpha: 1.0},
  // Negative interior samples (x1 + x2 < 1, alpha* = 0)
  {id: 'n1', x: -0.35, y: 0.65, label: -1, sv: false, alpha: 0},
  {id: 'n2', x: 0.65, y: -0.45, label: -1, sv: false, alpha: 0},
  {id: 'n3', x: -0.55, y: -0.15, label: -1, sv: false, alpha: 0},
  {id: 'n4', x: 0.15, y: -0.55, label: -1, sv: false, alpha: 0},
  {id: 'n5', x: -0.15, y: 0.15, label: -1, sv: false, alpha: 0},
  {id: 'n6', x: -0.75, y: 0.45, label: -1, sv: false, alpha: 0},
];

// Test query point for Scene 58:
// x = (2.4, 2.1):
//   <x^(1), x> = 1*2.4 + 2*2.1 = 6.6
//   <x^(2), x> = 2*2.4 + 1*2.1 = 6.9
//   <x^(3), x> = 0.5*2.4 + 0.5*2.1 = 2.25
//   0.5(6.6) + 0.5(6.9) - 1.0(2.25) - 2.0 = +2.50 > 0
export const SVM_TEST_PT: readonly [number, number] = [2.4, 2.1];

export type SvmPoint3D = {
  readonly pos: Vec3;
  readonly label: 1 | -1;
  readonly sv: boolean;
  readonly drift: Vec3;
};

// 3D margin street points for Scene 56:
// Separating hyperplane: x = 0 (gold plane)
// +1 guardrail: x = +0.78 (cyan plane)
// -1 guardrail: x = -0.78 (coral plane)
export const SVM_POINTS_3D: readonly SvmPoint3D[] = [
  // 3 Support Vectors sitting dead-on x = ±0.78
  {pos: [0.78, -0.75, 0.92], label: 1, sv: true, drift: [0, 0, 0]},
  {pos: [0.78, 0.72, 1.36], label: 1, sv: true, drift: [0, 0, 0]},
  {pos: [-0.78, 0.05, 1.12], label: -1, sv: true, drift: [0, 0, 0]},
  // Positive interior non-SVs (x > 1.25)
  {pos: [1.45, -1.05, 0.55], label: 1, sv: false, drift: [1.2, -0.5, 0.2]},
  {pos: [1.62, -0.35, 1.48], label: 1, sv: false, drift: [1.3, -0.2, 0.4]},
  {pos: [1.85, 0.45, 0.78], label: 1, sv: false, drift: [1.4, 0.3, -0.1]},
  {pos: [2.15, -0.82, 1.22], label: 1, sv: false, drift: [1.5, -0.4, 0.3]},
  {pos: [1.38, 0.98, 0.65], label: 1, sv: false, drift: [1.1, 0.6, -0.2]},
  {pos: [2.05, 0.12, 1.62], label: 1, sv: false, drift: [1.5, 0.1, 0.5]},
  {pos: [2.32, 0.88, 1.08], label: 1, sv: false, drift: [1.6, 0.5, 0.2]},
  {pos: [1.52, 0.18, 0.38], label: 1, sv: false, drift: [1.2, 0.1, -0.3]},
  {pos: [2.25, -0.28, 0.68], label: 1, sv: false, drift: [1.5, -0.2, -0.2]},
  {pos: [1.76, -1.18, 1.38], label: 1, sv: false, drift: [1.3, -0.6, 0.3]},
  {pos: [1.92, 1.12, 1.54], label: 1, sv: false, drift: [1.4, 0.6, 0.4]},
  // Negative interior non-SVs (x < -1.25)
  {pos: [-1.42, -0.95, 0.62], label: -1, sv: false, drift: [-1.2, -0.5, -0.1]},
  {pos: [-1.68, -0.22, 1.52], label: -1, sv: false, drift: [-1.3, -0.1, 0.4]},
  {pos: [-1.88, 0.58, 0.84], label: -1, sv: false, drift: [-1.4, 0.3, -0.1]},
  {pos: [-2.18, -0.78, 1.26], label: -1, sv: false, drift: [-1.5, -0.4, 0.3]},
  {pos: [-1.36, 1.02, 0.72], label: -1, sv: false, drift: [-1.1, 0.5, -0.2]},
  {pos: [-2.02, 0.18, 1.65], label: -1, sv: false, drift: [-1.5, 0.1, 0.5]},
  {pos: [-2.35, 0.82, 1.05], label: -1, sv: false, drift: [-1.6, 0.5, 0.2]},
  {pos: [-1.55, 0.26, 0.42], label: -1, sv: false, drift: [-1.2, 0.2, -0.3]},
  {pos: [-2.28, -0.32, 0.72], label: -1, sv: false, drift: [-1.5, -0.2, -0.2]},
  {pos: [-1.72, -1.15, 1.34], label: -1, sv: false, drift: [-1.3, -0.6, 0.3]},
  {pos: [-1.96, 1.14, 1.50], label: -1, sv: false, drift: [-1.4, 0.6, 0.4]},
];

// Saddle surface for Scene 52: L(w, alpha) = 1.18 + 0.38 * w^2 - 0.34 * (alpha - 1.1)^2
// Saddle center at (w* = 0, alpha* = 1.1, z* = 1.18)
export const SADDLE_W_STAR = 0;
export const SADDLE_A_STAR = 1.1;
export const SADDLE_Z_STAR = 1.18;

export function saddleZ(w: number, alpha: number): number {
  const dw = w - SADDLE_W_STAR;
  const da = alpha - SADDLE_A_STAR;
  return SADDLE_Z_STAR + 0.38 * dw * dw - 0.34 * da * da;
}

// Kernel paraboloid lifting data for Scene 60:
// Inner core (cyan, r <= 0.72) vs Outer ring (coral, r >= 1.25) + 1 soft-margin outlier
export type KernelRingPt = {
  readonly x: number;
  readonly y: number;
  readonly cls: 1 | -1;
  readonly slack?: boolean;
};

export const KERNEL_RING_PTS: readonly KernelRingPt[] = [
  // Inner core (+1, cyan)
  ...Array.from({length: 12}, (_, i) => {
    const ang = (i / 12) * Math.PI * 2 + 0.22;
    const r = 0.32 + (i % 3) * 0.16;
    return {x: Math.cos(ang) * r, y: Math.sin(ang) * r, cls: 1 as const};
  }),
  // Outer ring (-1, coral)
  ...Array.from({length: 18}, (_, i) => {
    const ang = (i / 18) * Math.PI * 2 + 0.1;
    const r = 1.32 + (i % 3) * 0.14;
    return {x: Math.cos(ang) * r, y: Math.sin(ang) * r, cls: -1 as const};
  }),
  // One soft-margin slack sample sitting slightly across the separating plane
  {x: 0.72, y: -0.46, cls: -1 as const, slack: true},
];

export function kernelParaboloidZ(x: number, y: number): number {
  return 0.56 * (x * x + y * y);
}
