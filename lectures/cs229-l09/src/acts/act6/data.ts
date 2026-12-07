// Pure deterministic mathematical data & 3D geometry helpers for CS229 L09 · Act 6
// (Vectorization Over Training Examples, Conventions & Unified Synthesis)
import type {Vec3} from '../../cinema3d';
import {clamp, ease, mix} from '../../stage';

// ---------------------------------------------------------------------------
// s02 & s03 · Column-Major Matrix Dimensions & Deterministic Cell Intensities
// ---------------------------------------------------------------------------
export const WEIGHT_ROWS = 4;
export const INPUT_DIM_D = 5;
export const BATCH_B = 3;

export function weightCellAlpha(r: number, c: number): number {
  const v = 0.5 + 0.36 * Math.sin(r * 1.9 + c * 1.15 + 0.4);
  return clamp(v);
}

export function inputCellAlpha(r: number, c: number): number {
  const v = 0.52 + 0.34 * Math.cos(r * 1.45 - c * 1.2 + 0.6);
  return clamp(v);
}

export function outputCellAlpha(r: number, c: number): number {
  const v = 0.55 + 0.32 * Math.sin(r * 1.3 + c * 1.7 + 1.1);
  return clamp(v);
}

// ---------------------------------------------------------------------------
// s05 · True 3D Matrix Transpose (180-deg around main diagonal) & Arc Swap
// ---------------------------------------------------------------------------
export type SlabCell3D = {
  r: number;
  c: number;
  corners: [Vec3, Vec3, Vec3, Vec3];
};

/**
 * Rotate a local 3D point `(lx, ly, lz)` around the main diagonal axis `(1, -1, 0)/sqrt(2)`
 * by angle `theta` (at theta = PI, `(lx, ly, lz) -> (-ly, -lx, -lz)`, physically flipping
 * columns into rows and rows into columns in true 3D!).
 */
export function rotateAboutMainDiag(p: Vec3, theta: number): Vec3 {
  const s2 = Math.SQRT1_2;
  const kx = s2;
  const ky = -s2;
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  const omc = 1 - ct;
  const [x, y, z] = p;
  const kdot = kx * x + ky * y;
  // Cross product k x p
  const cx = ky * z;
  const cy = -kx * z;
  const cz = kx * y - ky * x;
  return [
    x * ct + cx * st + kx * kdot * omc,
    y * ct + cy * st + ky * kdot * omc,
    z * ct + cz * st,
  ];
}

/**
 * Build a grid of 3D quads for a matrix slab of size `rows x cols` with cell pitch `cellSize`,
 * rotated around its main diagonal by `transposeT * PI` and translated to `center`.
 */
export function buildMatrixSlab3D(
  rows: number,
  cols: number,
  cellSize: number,
  transposeT: number,
  center: Vec3,
): SlabCell3D[] {
  const theta = ease(clamp(transposeT)) * Math.PI;
  const gap = cellSize * 0.08;
  const halfW = (cols * cellSize) * 0.5;
  const halfH = (rows * cellSize) * 0.5;
  const out: SlabCell3D[] = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = -halfW + c * cellSize + gap;
      const x1 = -halfW + (c + 1) * cellSize - gap;
      // Row 0 is at the top (+y in local slab space)
      const yTop = halfH - r * cellSize - gap;
      const yBot = halfH - (r + 1) * cellSize + gap;
      const localCorners: [Vec3, Vec3, Vec3, Vec3] = [
        [x0, yTop, 0],
        [x1, yTop, 0],
        [x1, yBot, 0],
        [x0, yBot, 0],
      ];
      const worldCorners = localCorners.map((pt) => {
        const rot = rotateAboutMainDiag(pt, theta);
        // Map slab local (x, y, z) into camera 3D space (X horizontal, Y depth, Z vertical)
        return [
          center[0] + rot[0],
          center[1] + rot[2],
          center[2] + rot[1],
        ] as Vec3;
      }) as [Vec3, Vec3, Vec3, Vec3];
      out.push({r, c, corners: worldCorners});
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// s10 · 3D Training Loss Landscape J(theta) & Unseen Test Landscape L(theta)
// ---------------------------------------------------------------------------
export function trainLossSurface(u: number, v: number): number {
  // Smooth non-convex bowl with clear global minimum near (0.28, -0.22) reaching ~0.08
  const du = u - 0.28;
  const dv = v + 0.22;
  const bowl = 0.34 * (du * du + dv * dv);
  const ripple = 0.14 * Math.sin(1.7 * u + 0.4) * Math.cos(1.5 * v - 0.3);
  const bump = 0.26 * Math.exp(-((u + 0.65) ** 2 + (v - 0.52) ** 2) / 0.42);
  return Math.max(0.06, 0.12 + bowl + ripple + bump);
}

export function testLossSurface(u: number, v: number): number {
  // Shifted unseen test distribution: valley sits elsewhere (-0.42, 0.35),
  // so the training minimizer (0.28, -0.22) sits noticeably higher -> Generalization Gap!
  const du = u + 0.42;
  const dv = v - 0.35;
  const bowl = 0.32 * (du * du + dv * dv);
  const ridge = 0.32 * Math.exp(-((u - 0.38) ** 2 + (v + 0.28) ** 2) / 0.52);
  const wave = 0.10 * Math.cos(1.5 * u - 0.6) * Math.sin(1.4 * v + 0.5);
  return Math.max(0.20, 0.30 + bowl + ridge + wave);
}

export function sampleDescentPath(steps = 44): Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s = ease(t);
    const u = mix(-1.05, 0.28, s) + 0.22 * Math.sin(t * Math.PI * 2.0) * (1 - t);
    const v = mix(0.88, -0.22, s) - 0.18 * Math.sin(t * Math.PI * 1.5) * (1 - t);
    pts.push([u, v, trainLossSurface(u, v) + 0.03]);
  }
  return pts;
}

export function descentParticleAt(t: number): Vec3 {
  const u0 = clamp(t);
  const s = ease(u0);
  const u = mix(-1.05, 0.28, s) + 0.22 * Math.sin(u0 * Math.PI * 2.0) * (1 - u0);
  const v = mix(0.88, -0.22, s) - 0.18 * Math.sin(u0 * Math.PI * 1.5) * (1 - u0);
  return [u, v, trainLossSurface(u, v) + 0.035];
}
