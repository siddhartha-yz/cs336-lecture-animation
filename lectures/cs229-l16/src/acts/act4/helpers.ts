// Shared True 3B1B v4 geometric & 3D MoE drawing primitives for Act 4 (CS229-L16).
import {makeCam3D, type Cam3D, type Vec3} from '../../cinema3d';
import {Clock, Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

/** Smooth 3B1B cubic Bezier interpolation helper for traveling pulses along routing arcs. */
export function evalBezier(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = clamp(t);
  const v = 1 - u;
  return [
    v * v * v * p0[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * p1[0],
    v * v * v * p0[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * p1[1],
  ];
}

/** Crisp 3B1B glowing diamond router node (no PPT boxes or glass cards). */
export function drawRouterDiamond(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  {
    a = 1,
    fill = P.gold,
    fill2 = P.orange,
    line = P.gold,
    fillAlpha = 0.22,
    glow = 12,
    main = true,
  }: {
    a?: number;
    fill?: string;
    fill2?: string;
    line?: string;
    fillAlpha?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.01) return;
  const outer: Point[] = [
    [cx, cy - ry],
    [cx + rx, cy],
    [cx, cy + ry],
    [cx - rx, cy],
  ];
  g.poly(outer, {fill, fill2, line, st: 2.6, a, fillAlpha, glow, main});
  const inner: Point[] = [
    [cx, cy - ry * 0.56],
    [cx + rx * 0.56, cy],
    [cx, cy + ry * 0.56],
    [cx - rx * 0.56, cy],
  ];
  g.poly(inner, {line: P.white, st: 1.2, a: a * 0.55, fillAlpha: 0, main: false});
}

/**
 * Draw a 3D perspective prism (expert slab / GPU block) using Cam3D projection.
 * Back-face/painter order is clean for top + front + side faces under standard yaw/pitch.
 */
export function drawPrism3D(
  g: Stage,
  cam: Cam3D,
  center: Vec3,
  size: Vec3,
  {
    topColor = P.cyan,
    frontColor = P.blue,
    sideColor = P.axis,
    lineColor = P.white,
    a = 1,
    fillAlpha = 0.72,
    glow = 0,
    st = 1.3,
    main = true,
  }: {
    topColor?: string;
    frontColor?: string;
    sideColor?: string;
    lineColor?: string;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    st?: number;
    main?: boolean;
  } = {},
): {topCenter: Point; frontCenter: Point; depth: number} | null {
  if (a <= 0.01) return null;
  const [cx, cy, cz] = center;
  const [hx, hy, hz] = [size[0] * 0.5, size[1] * 0.5, size[2] * 0.5];
  const corners: Vec3[] = [
    [cx - hx, cy - hy, cz - hz], // 0: L-F-B
    [cx + hx, cy - hy, cz - hz], // 1: R-F-B
    [cx + hx, cy + hy, cz - hz], // 2: R-K-B
    [cx - hx, cy + hy, cz - hz], // 3: L-K-B
    [cx - hx, cy - hy, cz + hz], // 4: L-F-T
    [cx + hx, cy - hy, cz + hz], // 5: R-F-T
    [cx + hx, cy + hy, cz + hz], // 6: R-K-T
    [cx - hx, cy + hy, cz + hz], // 7: L-K-T
  ];
  const p = corners.map(c => cam.project(c));
  if (p.some(pt => !pt.visible)) return null;

  const pt2 = (i: number): Point => [p[i].x, p[i].y];
  const faceDepth = (ids: readonly number[]) =>
    ids.reduce((s, i) => s + p[i].depth, 0) / ids.length;

  // Determine visible faces by signed 2D area (screen Y down, so CCW in 3D projects consistently)
  const faces: {ids: readonly [number, number, number, number]; fill: string; shade: number}[] = [
    {ids: [0, 1, 5, 4], fill: frontColor, shade: 0.86}, // -Y front
    {ids: [1, 2, 6, 5], fill: sideColor, shade: 0.68},  // +X right
    {ids: [3, 0, 4, 7], fill: sideColor, shade: 0.64},  // -X left
    {ids: [2, 3, 7, 6], fill: frontColor, shade: 0.62}, // +Y back
    {ids: [4, 5, 6, 7], fill: topColor, shade: 1.0},    // +Z top
  ];

  // Sort back-to-front by centroid depth
  const sorted = faces
    .map(f => ({...f, d: faceDepth(f.ids)}))
    .sort((u, v) => v.d - u.d);

  // Paint the 3 frontmost faces for crisp non-muddy translucent look
  const paintFaces = sorted.slice(sorted.length - 3);
  for (const f of paintFaces) {
    g.poly(
      f.ids.map(pt2),
      {
        fill: f.fill,
        line: lineColor,
        st,
        a: a * f.shade,
        fillAlpha,
        glow: f.fill === topColor ? glow : glow * 0.45,
        main,
      },
    );
  }

  const tc = cam.project([cx, cy, cz + hz]);
  const fc = cam.project([cx, cy - hy, cz]);
  const avgDepth = p.reduce((s, q) => s + q.depth, 0) / p.length;
  return {
    topCenter: [tc.x, tc.y],
    frontCenter: [fc.x, fc.y],
    depth: avgDepth,
  };
}

/** Animated luminous pulse bead traveling cleanly along a cubic Bezier path. */
export function drawBezierPulse(
  g: Stage,
  p0: Point,
  c1: Point,
  c2: Point,
  p1: Point,
  phase: number,
  color: string,
  {a = 1, r = 4.6, glow = 12}: {a?: number; r?: number; glow?: number} = {},
): void {
  if (a <= 0.01) return;
  const u = ((phase % 1) + 1) % 1;
  // Smooth fade at endpoints so pulses never pop abruptly
  const env = ease(u / 0.14) * ease((1 - u) / 0.14);
  if (env <= 0.01) return;
  const [x, y] = evalBezier(p0, c1, c2, p1, u);
  g.dot(x, y, r, color, a * env, false, glow);
  g.dot(x, y, r * 0.44, P.white, a * env * 0.85, false, 0);
}

/** Subtle deterministic pseudo-random generator for stable visual layouts. */
export function hash01(i: number, seed = 17): number {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Smooth continuous cyclic ramp in [0, 1) that freezes cleanly once `b.frame >= freezeAt`. */
export function smoothCycle(b: Clock, periodFrames: number, offset = 0, freezeAt = Infinity): number {
  const f = Math.min(b.frame, freezeAt);
  return (((f / Math.max(1, periodFrames)) + offset) % 1 + 1) % 1;
}

/** Re-export makeCam3D convenience preset tuned for Act 4 MoE stages. */
export function moeCam3D(opts: Parameters<typeof makeCam3D>[0] = {}): Cam3D {
  return makeCam3D({
    yaw: -0.58,
    pitch: 0.42,
    dist: 6.4,
    cx: 960,
    cy: 490,
    scale: 920,
    ...opts,
  });
}
