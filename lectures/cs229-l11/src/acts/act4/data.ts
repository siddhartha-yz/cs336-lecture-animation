// Deterministic seeded datasets and pure-geometry primitives for CS229-L11 Act 4 (PCA).
// 100% pure PALETTE compliant, zero Math.random(), zero CJK.
import {Stage, clamp, mix, type Point} from '../../stage';
import {type Cam3D, type Vec3} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randn(rng: () => number): number {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// ---------------------------------------------------------------------------
// 1. Car Dataset: City MPG vs Highway MPG (Chris Re's board sketch)
// ---------------------------------------------------------------------------

export type CarClass = 'suv' | 'sedan' | 'hybrid';
export type CarPoint = {
  city: number;
  hwy: number;
  cls: CarClass;
  skewed?: boolean;
};

function buildCarDataset(): readonly CarPoint[] {
  const rng = mulberry32(2290411);
  const pts: CarPoint[] = [];

  // Heavy SUVs & Trucks (lower-left)
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const city = 11.5 + t * 8.5 + randn(rng) * 1.1;
    const hwy = city * 1.14 + 3.2 + randn(rng) * 1.5;
    pts.push({city, hwy, cls: 'suv'});
  }
  // Economy Sedans (middle)
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const city = 23.5 + t * 12.5 + randn(rng) * 1.4;
    const hwy = city * 1.12 + 4.4 + randn(rng) * 2.1;
    pts.push({city, hwy, cls: 'sedan'});
  }
  // Fuel-efficient Hybrids (upper-right)
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    const city = 42.0 + t * 11.5 + randn(rng) * 1.3;
    const hwy = city * 1.03 + 4.6 + randn(rng) * 1.6;
    pts.push({city, hwy, cls: 'hybrid'});
  }
  // Highway-skewed outliers (higher on highway than stop-and-go city)
  pts.push({city: 21.5, hwy: 36.8, cls: 'sedan', skewed: true});
  pts.push({city: 27.0, hwy: 43.2, cls: 'sedan', skewed: true});
  pts.push({city: 33.5, hwy: 49.0, cls: 'sedan', skewed: true});
  return pts;
}

export const CAR_DATA: readonly CarPoint[] = buildCarDataset();

export type Pca2DStats = {
  mx: number;
  my: number;
  u1: readonly [number, number];
  u2: readonly [number, number];
  lam1: number;
  lam2: number;
  stdX: number;
  stdY: number;
};

export function computePca2D(points: readonly (readonly [number, number])[]): Pca2DStats {
  const n = points.length;
  let sx = 0;
  let sy = 0;
  for (const [x, y] of points) {
    sx += x;
    sy += y;
  }
  const mx = sx / n;
  const my = sy / n;
  let cxx = 0;
  let cxy = 0;
  let cyy = 0;
  for (const [x, y] of points) {
    const dx = x - mx;
    const dy = y - my;
    cxx += dx * dx;
    cxy += dx * dy;
    cyy += dy * dy;
  }
  cxx /= n;
  cxy /= n;
  cyy /= n;

  const tr = cxx + cyy;
  const disc = Math.sqrt(Math.max(0, (cxx - cyy) * (cxx - cyy) + 4 * cxy * cxy));
  const lam1 = 0.5 * (tr + disc);
  const lam2 = 0.5 * (tr - disc);
  const ang = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
  let u1x = Math.cos(ang);
  let u1y = Math.sin(ang);
  if (u1x < 0) {
    u1x = -u1x;
    u1y = -u1y;
  }
  const u2x = -u1y;
  const u2y = u1x;
  return {
    mx,
    my,
    u1: [u1x, u1y],
    u2: [u2x, u2y],
    lam1,
    lam2,
    stdX: Math.sqrt(Math.max(1e-6, cxx)),
    stdY: Math.sqrt(Math.max(1e-6, cyy)),
  };
}

export const CAR_PCA: Pca2DStats = computePca2D(CAR_DATA.map((d) => [d.city, d.hwy] as const));

export function carClassColor(cls: CarClass): string {
  if (cls === 'suv') return P.coral;
  if (cls === 'hybrid') return P.green;
  return P.cyan;
}

// ---------------------------------------------------------------------------
// 2. Redundant Features (mph vs kph) & RC Helicopter Pilots (Ch. 12)
// ---------------------------------------------------------------------------

export const SPEED_DATA: readonly (readonly [number, number])[] = (() => {
  const rng = mulberry32(2290433);
  const pts: [number, number][] = [];
  for (let i = 0; i < 24; i++) {
    const mph = 68 + (i / 23) * 102 + (rng() - 0.5) * 2.4;
    const kph = Math.round(mph * 1.60934) + (rng() - 0.5) * 1.6;
    pts.push([mph, kph]);
  }
  return pts;
})();

export const PILOT_DATA: readonly (readonly [number, number])[] = (() => {
  const rng = mulberry32(2290434);
  const pts: [number, number][] = [];
  for (let i = 0; i < 34; i++) {
    const z = -1.65 + (i / 33) * 3.3 + randn(rng) * 0.14;
    const noise = randn(rng) * 0.24;
    const skill = clamp((z * 0.72 + noise * 0.5 + 2.2) / 4.4) * 8.6 + 0.7;
    const enjoy = clamp((z * 0.76 - noise * 0.5 + 2.2) / 4.4) * 8.6 + 0.7;
    pts.push([skill, enjoy]);
  }
  return pts;
})();

export const PILOT_PCA: Pca2DStats = computePca2D(PILOT_DATA);

// ---------------------------------------------------------------------------
// 3. Uncentered Question Cloud centered at (50, 50), elongated along -30 deg
// ---------------------------------------------------------------------------

export const UNCENTERED_CLOUD: readonly (readonly [number, number])[] = (() => {
  const rng = mulberry32(2290436);
  const pts: [number, number][] = [];
  const ang = -0.54; // ~-31 deg: unmistakably distinct from +45 deg ray to (50, 50)
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  for (let i = 0; i < 32; i++) {
    const s = ((i / 31) * 2 - 1) * 13.5 + randn(rng) * 1.4;
    const t = randn(rng) * 2.1;
    pts.push([50 + s * ca - t * sa, 50 + s * sa + t * ca]);
  }
  return pts;
})();

export const UNCENTERED_PCA: Pca2DStats = computePca2D(UNCENTERED_CLOUD);

// ---------------------------------------------------------------------------
// 4. 3D Point Clouds for Scene 31 (Workhorse Intro) & Scene 39 (Subspace)
// ---------------------------------------------------------------------------

export type Cloud3DPoint = {
  p: Vec3;
  proj: Vec3;
  color: string;
};

export const INTRO_CLOUD_3D: readonly Cloud3DPoint[] = (() => {
  const rng = mulberry32(2290431);
  const pts: Cloud3DPoint[] = [];
  const palette = [P.cyan, P.lightCyan, P.green, P.gold];
  for (let i = 0; i < 56; i++) {
    const u = randn(rng) * 1.15;
    const v = randn(rng) * 0.68;
    const w = randn(rng) * 0.42;
    // Slight tilt of the 3D pancake around X/Y so the 2D projection plane feels rich in 3D
    const x = Math.max(-2.2, Math.min(2.2, u));
    const y = Math.max(-1.6, Math.min(1.6, v));
    const z = Math.max(-1.1, Math.min(1.1, w));
    const ci = Math.min(3, Math.max(0, Math.floor(((x + 2.2) / 4.4) * 4)));
    pts.push({p: [x, y, z], proj: [x, y, 0], color: palette[ci]});
  }
  return pts;
})();

export const SUBSPACE_CLOUD_3D: readonly {p: Vec3; proj: Vec3; hero?: boolean}[] = (() => {
  const rng = mulberry32(2290439);
  const pts: {p: Vec3; proj: Vec3; hero?: boolean}[] = [
    // Hero point in front-right clear space with prominent perpendicular residual above the u1-u2 plane
    {p: [1.38, -0.92, 1.32], proj: [1.38, -0.92, 0], hero: true},
  ];
  for (let i = 0; i < 15; i++) {
    const x = -1.65 + (i / 14) * 3.3 + randn(rng) * 0.22;
    const y = randn(rng) * 0.95;
    const sign = i % 3 === 0 ? -1 : 1;
    const z = sign * (0.35 + rng() * 0.72);
    const cx = Math.max(-1.85, Math.min(1.85, x));
    const cy = Math.max(-1.55, Math.min(1.55, y));
    pts.push({p: [cx, cy, z], proj: [cx, cy, 0]});
  }
  return pts;
})();

// ---------------------------------------------------------------------------
// 5. Geometric Helpers (Right-Angle Marker, Vector Arrow, 3D Arrow)
// ---------------------------------------------------------------------------

/** Draws a crisp 90-degree square corner at `corner` along unit screen directions `d1` and `d2`. */
export function drawRightAngle(
  g: Stage,
  corner: Point,
  d1: Point,
  d2: Point,
  size: number,
  color: string,
  a = 1,
  st = 2.0,
): void {
  if (a <= 0 || size <= 0.5) return;
  const l1 = Math.hypot(d1[0], d1[1]) || 1;
  const l2 = Math.hypot(d2[0], d2[1]) || 1;
  const u1x = (d1[0] / l1) * size;
  const u1y = (d1[1] / l1) * size;
  const u2x = (d2[0] / l2) * size;
  const u2y = (d2[1] / l2) * size;
  g.path(
    [
      [corner[0] + u1x, corner[1] + u1y],
      [corner[0] + u1x + u2x, corner[1] + u1y + u2y],
      [corner[0] + u2x, corner[1] + u2y],
    ],
    color,
    st,
    a,
    false,
    false,
    0,
  );
}

/** Projects and draws a 3D arrow from p0 to p1 with optional glow. */
export function drawArrow3D(
  g: Stage,
  cam: Cam3D,
  p0: Vec3,
  p1: Vec3,
  color: string,
  {st = 3.2, a = 1, glow = 8, dashed = false, main = true}: {
    st?: number;
    a?: number;
    glow?: number;
    dashed?: boolean;
    main?: boolean;
  } = {},
): void {
  if (a <= 0) return;
  const s0 = cam.project(p0);
  const s1 = cam.project(p1);
  if (!s0.visible || !s1.visible) return;
  g.line([s0.x, s0.y, s1.x, s1.y], color, st, a, true, main, dashed, glow);
}

/** Draws a 3D right-angle square corner projected into 2D screen coordinates. */
export function drawRightAngle3D(
  g: Stage,
  cam: Cam3D,
  corner: Vec3,
  v1: Vec3,
  v2: Vec3,
  size: number,
  color: string,
  a = 1,
  st = 2.0,
): void {
  if (a <= 0 || size <= 0.01) return;
  const l1 = Math.hypot(v1[0], v1[1], v1[2]) || 1;
  const l2 = Math.hypot(v2[0], v2[1], v2[2]) || 1;
  const a1: Vec3 = [corner[0] + (v1[0] / l1) * size, corner[1] + (v1[1] / l1) * size, corner[2] + (v1[2] / l1) * size];
  const a2: Vec3 = [corner[0] + (v2[0] / l2) * size, corner[1] + (v2[1] / l2) * size, corner[2] + (v2[2] / l2) * size];
  const mid: Vec3 = [
    a1[0] + (v2[0] / l2) * size,
    a1[1] + (v2[1] / l2) * size,
    a1[2] + (v2[2] / l2) * size,
  ];
  const p1 = cam.project(a1);
  const pm = cam.project(mid);
  const p2 = cam.project(a2);
  if (p1.visible && pm.visible && p2.visible) {
    g.path(
      [
        [p1.x, p1.y],
        [pm.x, pm.y],
        [p2.x, p2.y],
      ],
      color,
      st,
      a,
      false,
      false,
      0,
    );
  }
}

/** Soft tilted elliptical cluster halo (pure vector polygon, zero shadow/card). */
export function drawTiltEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number,
  color: string,
  {a = 1, fillAlpha = 0.08, st = 1.6, segs = 36}: {
    a?: number;
    fillAlpha?: number;
    st?: number;
    segs?: number;
  } = {},
): void {
  if (a <= 0 || rx <= 1 || ry <= 1) return;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const pts: Point[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const ex = Math.cos(th) * rx;
    const ey = Math.sin(th) * ry;
    pts.push([cx + ex * ca - ey * sa, cy + ex * sa + ey * ca]);
  }
  g.poly(pts, {fill: color, line: color, st, a, fillAlpha, main: false});
}

/** Smoothly interpolated segment from p0 toward p1 by fraction t in [0, 1]. */
export function drawGrowLine(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  t: number,
  color: string,
  {st = 2.6, a = 1, arrow = false, dashed = false, glow = 0, main = false}: {
    st?: number;
    a?: number;
    arrow?: boolean;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.01) return;
  g.line([x0, y0, mix(x0, x1, u), mix(y0, y1, u)], color, st, a, arrow && u > 0.25, main, dashed, glow);
}
