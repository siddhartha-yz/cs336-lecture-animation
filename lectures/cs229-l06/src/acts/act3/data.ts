// Data & refined 3B1B Cinema v3 geometry helpers for CS229-L06 Act 3 (Scenes 21-30).
// 100% PALETTE-locked, zero raw ASCII math, zero boxed LaTeX.
import {type Vec3} from '../../cinema3d';
import {Stage, clamp, mix, type Point} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';

export const sigmoid = (z: number): number => 1 / (1 + Math.exp(-z));

export type Sample2D = {
  x: number;
  y: number;
  cls: 1 | -1;
  tag?: 'A' | 'B' | 'C';
};

// Scene 22: Linearly separable 2D dataset matching CS229 Notes §6.1 (points A, B, C).
// Green wide-margin line: x2 = x1 - 0.5  <=>  -x1 + x2 + 0.5 = 0  (normal (-1, 1)/sqrt(2), positive above)
// Fragile red line: passes razor-close to C=(5.15, 5.10) while still zero-error on all training points!
export const S22_SAMPLES: readonly Sample2D[] = [
  // Positive crosses (above x2 = x1 - 1.25; A, B, C spaced cleanly so their perpendiculars never overlap!)
  {x: 1.45, y: 7.65, cls: 1, tag: 'A'},
  {x: 2.45, y: 6.15, cls: 1},
  {x: 3.15, y: 8.35, cls: 1},
  {x: 4.45, y: 7.35, cls: 1, tag: 'B'},
  {x: 5.55, y: 8.45, cls: 1},
  {x: 3.45, y: 5.75, cls: 1},
  {x: 5.15, y: 5.10, cls: 1, tag: 'C'},
  // Negative hollow circles (below x2 = x1 - 0.5)
  {x: 4.60, y: 2.55, cls: -1},
  {x: 5.65, y: 3.10, cls: -1},
  {x: 6.40, y: 2.20, cls: -1},
  {x: 6.75, y: 4.10, cls: -1},
  {x: 7.45, y: 3.05, cls: -1},
  {x: 8.10, y: 4.55, cls: -1},
  {x: 8.55, y: 2.40, cls: -1},
];

// Signed distance from (x, y) to line a*x + b*y + c = 0 (positive on positive side).
export function lineFoot2D(
  x: number,
  y: number,
  a: number,
  b: number,
  c: number,
): {fx: number; fy: number; dist: number} {
  const denom = a * a + b * b;
  const val = a * x + b * y + c;
  return {
    fx: x - (a * val) / denom,
    fy: y - (b * val) / denom,
    dist: Math.abs(val) / Math.sqrt(denom),
  };
}

// Scene 23: 3D linearly separable point clouds in [-2.4, 2.4]^2 x [-1.5, 1.5].
// Optimal hyperplane: x = 0 (normal along +x).
// Closest positive points sit at x = +0.92; closest negative points sit at x = -0.92.
export type Point3D = {p: Vec3; cls: 1 | -1; sv?: boolean};

export const S23_POINTS: readonly Point3D[] = [
  // Positive cluster (x >= +0.92)
  {p: [0.92, -0.55, 0.35], cls: 1, sv: true},
  {p: [0.92, 0.68, -0.22], cls: 1, sv: true},
  {p: [1.38, -1.10, -0.40], cls: 1},
  {p: [1.55, 0.15, 0.72], cls: 1},
  {p: [1.72, 1.05, 0.25], cls: 1},
  {p: [1.95, -0.35, -0.78], cls: 1},
  {p: [2.10, 0.55, 0.88], cls: 1},
  {p: [1.32, 1.25, -0.68], cls: 1},
  {p: [1.80, -0.95, 0.58], cls: 1},
  {p: [2.15, -0.10, 0.12], cls: 1},
  // Negative cluster (x <= -0.92)
  {p: [-0.92, 0.12, 0.28], cls: -1, sv: true},
  {p: [-0.92, -0.72, -0.42], cls: -1, sv: true},
  {p: [-1.35, 0.95, -0.35], cls: -1},
  {p: [-1.58, -0.20, 0.76], cls: -1},
  {p: [-1.76, -1.08, 0.18], cls: -1},
  {p: [-1.92, 0.42, -0.74], cls: -1},
  {p: [-2.08, -0.52, 0.84], cls: -1},
  {p: [-1.30, -1.18, -0.62], cls: -1},
  {p: [-1.78, 0.92, 0.56], cls: -1},
  {p: [-2.12, 0.08, -0.12], cls: -1},
];

// Scene 28: 8 sample functional margins and synchronized 2D scatter positions.
// Bar index 3 (sample #4) is the worst-case bottleneck closest to the boundary!
export type BottleneckSample = {
  idx: number;
  cls: 1 | -1;
  baseMargin: number;
  liftedMargin: number;
  // Scatter coords in [0, 10] x [0, 10], boundary line x2 = x1
  x: number;
  y: number;
  bottleneck?: boolean;
};

export const S28_SAMPLES: readonly BottleneckSample[] = [
  {idx: 1, cls: 1, baseMargin: 4.1, liftedMargin: 4.2, x: 2.1, y: 7.9},
  {idx: 2, cls: -1, baseMargin: 3.5, liftedMargin: 3.6, x: 7.4, y: 2.5},
  {idx: 3, cls: 1, baseMargin: 4.9, liftedMargin: 5.0, x: 1.5, y: 8.4},
  {idx: 4, cls: 1, baseMargin: 1.05, liftedMargin: 2.35, x: 4.7, y: 5.55, bottleneck: true},
  {idx: 5, cls: -1, baseMargin: 4.5, liftedMargin: 4.5, x: 8.2, y: 1.9},
  {idx: 6, cls: 1, baseMargin: 2.9, liftedMargin: 3.2, x: 3.4, y: 7.2},
  {idx: 7, cls: -1, baseMargin: 4.2, liftedMargin: 4.1, x: 8.6, y: 3.1},
  {idx: 8, cls: -1, baseMargin: 3.2, liftedMargin: 3.3, x: 6.5, y: 2.0},
];

// Scene 29: Clean separable scatter for the scaling cheat question.
export const S29_SAMPLES: readonly Sample2D[] = [
  {x: 1.25, y: 7.45, cls: 1},
  {x: 2.35, y: 6.35, cls: 1},
  {x: 4.15, y: 8.45, cls: 1},
  {x: 4.55, y: 6.55, cls: 1},
  {x: 2.05, y: 4.95, cls: 1},
  {x: 5.8, y: 3.8, cls: -1},
  {x: 6.9, y: 2.6, cls: -1},
  {x: 7.6, y: 4.2, cls: -1},
  {x: 8.3, y: 2.1, cls: -1},
  {x: 6.1, y: 1.9, cls: -1},
];

/**
 * Draw a hollow rectangular frame around a g.tex() equation using exact measureTex bounds.
 * Replaces MathJax \boxed{} (which renders an opaque filled rectangle in our SVG path renderer).
 */
export function drawTexFrame(
  g: Stage,
  latex: string,
  x: number,
  y: number,
  size: number,
  color: string,
  {
    a = 1,
    padX = 22,
    padY = 14,
    st = 2.0,
    dashed = false,
    glow = 8,
    align = 'center' as 'left' | 'center' | 'right',
    main = false,
  } = {},
): void {
  if (a <= 0) return;
  const m = measureTex(latex, size);
  const left =
    align === 'left'
      ? x - padX
      : align === 'right'
        ? x - m.width - padX
        : x - m.width * 0.5 - padX;
  const top = y - m.height * 0.5 - padY;
  g.rect([left, top, m.width + padX * 2, m.height + padY * 2], color, st, a, main, dashed, glow);
}

/** Draw a crisp right-angle square symbol at vertex `v` along unit directions `u1` and `u2`. */
export function drawRightAngle(
  g: Stage,
  v: Point,
  u1: Point,
  u2: Point,
  size: number,
  color: string,
  a = 1,
  st = 2.0,
): void {
  if (a <= 0) return;
  const p1: Point = [v[0] + u1[0] * size, v[1] + u1[1] * size];
  const p2: Point = [p1[0] + u2[0] * size, p1[1] + u2[1] * size];
  const p3: Point = [v[0] + u2[0] * size, v[1] + u2[1] * size];
  g.path([p1, p2, p3], color, st, a, false, false, 0);
}

/** Helper to draw a clipped line `a*x + b*y + c = 0` inside a 2D axes plot box. */
export function clipLineToBox(
  a: number,
  b: number,
  c: number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
): [Point, Point] | null {
  const pts: Point[] = [];
  const eps = 1e-6;
  const add = (x: number, y: number) => {
    if (x >= xMin - eps && x <= xMax + eps && y >= yMin - eps && y <= yMax + eps) {
      if (!pts.some(([px, py]) => Math.hypot(px - x, py - y) < 1e-3)) {
        pts.push([Math.max(xMin, Math.min(xMax, x)), Math.max(yMin, Math.min(yMax, y))]);
      }
    }
  };
  if (Math.abs(b) > eps) {
    add(xMin, -(a * xMin + c) / b);
    add(xMax, -(a * xMax + c) / b);
  }
  if (Math.abs(a) > eps) {
    add(-(b * yMin + c) / a, yMin);
    add(-(b * yMax + c) / a, yMax);
  }
  if (pts.length < 2) return null;
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  return [pts[0], pts[pts.length - 1]];
}

/** Draw a smooth glowing double-headed dimension bar between two screen points. */
export function drawCaliper(
  g: Stage,
  p0: Point,
  p1: Point,
  color: string,
  a = 1,
  {st = 2.6, tick = 10, glow = 8, main = false} = {},
): void {
  if (a <= 0) return;
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const len = Math.hypot(dx, dy);
  if (len < 6) return;
  const nx = -dy / len;
  const ny = dx / len;
  const mx = mix(p0[0], p1[0], 0.5);
  const my = mix(p0[1], p1[1], 0.5);
  g.line([mx, my, p0[0], p0[1]], color, st, a, true, main, false, glow);
  g.line([mx, my, p1[0], p1[1]], color, st, a, true, main, false, glow);
  g.line(
    [p0[0] - nx * tick, p0[1] - ny * tick, p0[0] + nx * tick, p0[1] + ny * tick],
    color,
    st * 0.85,
    a * 0.9,
    false,
    false,
  );
  g.line(
    [p1[0] - nx * tick, p1[1] - ny * tick, p1[0] + nx * tick, p1[1] + ny * tick],
    color,
    st * 0.85,
    a * 0.9,
    false,
    false,
  );
}

/** Draw a subtle glowing checkmark (vector path, zero unicode font mismatch). */
export function drawCheckmark(
  g: Stage,
  cx: number,
  cy: number,
  size: number,
  color: string,
  a = 1,
  glow = 8,
): void {
  if (a <= 0) return;
  const pts: Point[] = [
    [cx - size * 0.52, cy + size * 0.04],
    [cx - size * 0.14, cy + size * 0.44],
    [cx + size * 0.58, cy - size * 0.42],
  ];
  g.path(pts, color, 3.4, clamp(a), false, false, glow);
}

/** Shared palette export for convenience */
export {P};
