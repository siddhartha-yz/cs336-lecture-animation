// Shared geometric & 3D helpers for CS229-L16 Act 2 (True 3B1B v4 · Pure English Canvas).
import {type Cam3D, type Vec3} from '../../cinema3d';
import {clamp, ease, mix, type Point, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

/** Smooth 0 -> 1 step between two frame numbers. */
export function ramp(frame: number, start: number, dur = 36): number {
  return ease((frame - start) / Math.max(1, dur));
}

/** Smooth horizontal curly-style bracket spanning [x0, x1] at y, pointing up (-1) or down (+1). */
export function drawSpanBracket(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  dir: -1 | 1,
  color: string,
  a: number,
  {depth = 12, st = 2.2, glow = 0, main = false}: {depth?: number; st?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005 || x1 <= x0 + 6) return;
  const xm = (x0 + x1) * 0.5;
  const tip = y + dir * depth;
  const mid = y + dir * depth * 0.45;
  g.path(
    [
      [x0, y],
      [x0, mid],
      [xm - 8, mid],
      [xm, tip],
      [xm + 8, mid],
      [x1, mid],
      [x1, y],
    ],
    color,
    st,
    a,
    main,
    false,
    glow,
  );
}

/** Draw a painter-sorted 3D axis-aligned rectangular prism with Lambert face shading. */
export function drawBox3D(
  g: Stage,
  cam: Cam3D,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  fill: string,
  {
    fill2,
    line = P.white,
    st = 1.4,
    a = 1,
    fillAlpha = 0.78,
    glow = 0,
    main = true,
  }: {
    fill2?: string;
    line?: string;
    st?: number;
    a?: number;
    fillAlpha?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const v: Vec3[] = [
    [x0, y0, z0], // 0
    [x1, y0, z0], // 1
    [x1, y1, z0], // 2
    [x0, y1, z0], // 3
    [x0, y0, z1], // 4
    [x1, y0, z1], // 5
    [x1, y1, z1], // 6
    [x0, y1, z1], // 7
  ];
  const proj = v.map(p => cam.project(p));
  if (proj.some(p => !p.visible)) return;

  const faces: {idx: readonly [number, number, number, number]; n: Vec3}[] = [
    {idx: [0, 1, 2, 3], n: [0, 0, -1]},
    {idx: [4, 5, 6, 7], n: [0, 0, 1]},
    {idx: [0, 1, 5, 4], n: [0, -1, 0]},
    {idx: [3, 2, 6, 7], n: [0, 1, 0]},
    {idx: [0, 3, 7, 4], n: [-1, 0, 0]},
    {idx: [1, 2, 6, 5], n: [1, 0, 0]},
  ];

  const sorted = faces
    .map(f => {
      const depth =
        (proj[f.idx[0]].depth + proj[f.idx[1]].depth + proj[f.idx[2]].depth + proj[f.idx[3]].depth) *
        0.25;
      const lambert = Math.abs(
        f.n[0] * cam.lightDir[0] + f.n[1] * cam.lightDir[1] + f.n[2] * cam.lightDir[2],
      );
      const shade = 0.52 + 0.48 * lambert;
      const pts: Point[] = [
        [proj[f.idx[0]].x, proj[f.idx[0]].y],
        [proj[f.idx[1]].x, proj[f.idx[1]].y],
        [proj[f.idx[2]].x, proj[f.idx[2]].y],
        [proj[f.idx[3]].x, proj[f.idx[3]].y],
      ];
      return {pts, depth, shade};
    })
    .sort((p, q) => q.depth - p.depth);

  // Draw the 3 front-facing (nearest) faces + subtle back depth for crisp 3B1B solid clarity.
  for (let i = 0; i < sorted.length; i++) {
    const f = sorted[i];
    const isFront = i >= 3;
    const faceA = clamp(a * (isFront ? f.shade : f.shade * 0.28));
    if (faceA <= 0.01) continue;
    g.poly(f.pts, {
      fill,
      fill2,
      line: isFront ? line : undefined,
      st: isFront ? st : 0,
      a: faceA,
      fillAlpha: isFront ? fillAlpha : fillAlpha * 0.45,
      glow: isFront ? glow : 0,
      main,
    });
  }
}

/** Draw a dashed 3D wireframe bounding box (ideal for showing freed KV cache volume). */
export function drawWireBox3D(
  g: Stage,
  cam: Cam3D,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  color: string,
  a: number,
  {st = 1.6, dashed = true, main = false}: {st?: number; dashed?: boolean; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  const v: Vec3[] = [
    [x0, y0, z0],
    [x1, y0, z0],
    [x1, y1, z0],
    [x0, y1, z0],
    [x0, y0, z1],
    [x1, y0, z1],
    [x1, y1, z1],
    [x0, y1, z1],
  ];
  const p = v.map(pt => cam.project(pt));
  const edges: readonly [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  for (const [i, j] of edges) {
    if (p[i].visible && p[j].visible) {
      g.line([p[i].x, p[i].y, p[j].x, p[j].y], color, st, a, false, main, dashed);
    }
  }
}

/** Draw a 3D wireframe sphere (latitude + longitude great circles) using Cam3D. */
export function drawWireSphere3D(
  g: Stage,
  cam: Cam3D,
  radius: number,
  a: number,
  {color = P.axis, eqColor = P.blue, segs = 40, main = true}: {
    color?: string;
    eqColor?: string;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const lats = [-0.55, 0, 0.55];
  for (const lat of lats) {
    const r = radius * Math.cos(lat);
    const z = radius * Math.sin(lat);
    const pts: Point[] = [];
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      const pr = cam.project([r * Math.cos(th), r * Math.sin(th), z]);
      if (pr.visible) pts.push([pr.x, pr.y]);
    }
    const isEq = lat === 0;
    if (pts.length >= 2) {
      g.path(pts, isEq ? eqColor : color, isEq ? 2.0 : 1.25, a * (isEq ? 0.58 : 0.34), main);
    }
  }
  const lons = [0, Math.PI / 3, (2 * Math.PI) / 3];
  for (const lon of lons) {
    const pts: Point[] = [];
    for (let i = 0; i <= segs; i++) {
      const ph = (i / segs) * Math.PI * 2;
      const pr = cam.project([
        radius * Math.cos(ph) * Math.cos(lon),
        radius * Math.cos(ph) * Math.sin(lon),
        radius * Math.sin(ph),
      ]);
      if (pr.visible) pts.push([pr.x, pr.y]);
    }
    if (pts.length >= 2) {
      g.path(pts, color, 1.25, a * 0.32, main);
    }
  }
}

/** Draw a 3D vector arrow from origin to tip (scaled by progress t). */
export function drawArrow3D(
  g: Stage,
  cam: Cam3D,
  tip: Vec3,
  color: string,
  a: number,
  {st = 2.6, t = 1, glow = 6, main = false}: {st?: number; t?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005 || t <= 0.01) return;
  const p0 = cam.project([0, 0, 0]);
  const p1 = cam.project([tip[0] * t, tip[1] * t, tip[2] * t]);
  if (!p0.visible || !p1.visible) return;
  g.line([p0.x, p0.y, p1.x, p1.y], color, st, a, true, main, false, glow);
  g.dot(p1.x, p1.y, 4.2, color, a, false, glow * 0.6);
}

/** Softmax over numeric array. */
export function softmax(xs: readonly number[]): number[] {
  const m = Math.max(...xs);
  const ex = xs.map(v => Math.exp(v - m));
  const s = ex.reduce((acc, v) => acc + v, 0) || 1;
  return ex.map(v => v / s);
}

/** Smoothly evaluate a cubic Bezier point at u in [0, 1]. */
export function bezierPoint(p0: Point, c1: Point, c2: Point, p1: Point, u: number): Point {
  const t = clamp(u);
  const m = 1 - t;
  return [
    m * m * m * p0[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t * t * t * p1[0],
    m * m * m * p0[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t * t * t * p1[1],
  ];
}

/** Smoothly interpolate a 3D unit vector on the sphere (nlerp). */
export function nlerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  const u = clamp(t);
  const x = mix(a[0], b[0], u);
  const y = mix(a[1], b[1], u);
  const z = mix(a[2], b[2], u);
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}
