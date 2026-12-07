// Mathematical data and 3D Cinema v3 geometry helpers for CS229 L04 Act 1.
import {type Cam3D, type Vec3, drawCurve3D, drawSurface3D} from '../../cinema3d';
import {drawGlowDot, drawRing} from '../../kit';
import {type Point, type Stage, clamp, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export function v3Add(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function v3Sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function v3Scale(a: Vec3, s: number): Vec3 {
  return [a[0] * s, a[1] * s, a[2] * s];
}

export function v3Dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function v3Cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function v3Len(a: Vec3): number {
  return Math.hypot(a[0], a[1], a[2]);
}

export function v3Norm(a: Vec3): Vec3 {
  const len = v3Len(a) || 1;
  return [a[0] / len, a[1] / len, a[2] / len];
}

export function v3Mix(a: Vec3, b: Vec3, t: number): Vec3 {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
}

/** Construct an orthonormal basis (u, v) spanning the plane orthogonal to unit normal n. */
export function planeBasis(normal: Vec3): {n: Vec3; u: Vec3; v: Vec3} {
  const n = v3Norm(normal);
  const ref: Vec3 = Math.abs(n[0]) < 0.78 ? [1, 0, 0] : [0, 1, 0];
  const u = v3Norm(v3Cross(ref, n));
  const v = v3Norm(v3Cross(n, u));
  return {n, u, v};
}

/** Evaluate cubic Bezier point at continuous parameter t in [0, 1]. */
export function cubicPoint(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  const x = u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0];
  const y = u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1];
  return [x, y];
}

/** Sigmoid function with configurable steepness k. */
export function sigmoid(z: number, k = 1): number {
  const v = k * z;
  if (v > 35) return 1;
  if (v < -35) return 0;
  return 1 / (1 + Math.exp(-v));
}

/** Draw a crisp luminous square marker (positive class y = 1) centered at (x, y). */
export function drawSquareMarker(
  g: Stage,
  x: number,
  y: number,
  half: number,
  color: string,
  {a = 1, glow = 10, fillAlpha = 0.28, st = 2.8, main = false}: {
    a?: number;
    glow?: number;
    fillAlpha?: number;
    st?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || half <= 0.5) return;
  const pts: Point[] = [
    [x - half, y - half],
    [x + half, y - half],
    [x + half, y + half],
    [x - half, y + half],
  ];
  g.poly(pts, {fill: color, line: color, st, a, fillAlpha, glow, main});
  g.dot(x, y, Math.max(2.2, half * 0.28), P.white, a * 0.78, false, 0);
}

/** Draw a 3D vector arrow with glowing shaft and optional 3D right-angle bracket at base. */
export function drawArrow3D(
  g: Stage,
  cam: Cam3D,
  from: Vec3,
  to: Vec3,
  color: string,
  {st = 3.8, a = 1, glow = 12, dashed = false, main = true, t = 1}: {
    st?: number;
    a?: number;
    glow?: number;
    dashed?: boolean;
    main?: boolean;
    t?: number;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.01) return;
  const cur = v3Mix(from, to, u);
  const p0 = cam.project(from);
  const p1 = cam.project(cur);
  if (!p0.visible || !p1.visible) return;
  g.line([p0.x, p0.y, p1.x, p1.y], color, st, a, u > 0.2, main, dashed, glow);
}

/** Draw a 3D right-angle square indicator between two orthogonal unit directions u1, u2 from origin. */
export function drawRightAngle3D(
  g: Stage,
  cam: Cam3D,
  origin: Vec3,
  u1: Vec3,
  u2: Vec3,
  size: number,
  color: string,
  a = 1,
): void {
  if (a <= 0) return;
  const pA = v3Add(origin, v3Scale(u1, size));
  const pB = v3Add(pA, v3Scale(u2, size));
  const pC = v3Add(origin, v3Scale(u2, size));
  drawCurve3D(g, cam, [pA, pB, pC], color, {st: 2.2, a, glow: 6, main: false});
}

/** Draw a glowing 3D angle arc between two vectors vA and vB starting at origin. */
export function drawAngleArc3D(
  g: Stage,
  cam: Cam3D,
  origin: Vec3,
  vA: Vec3,
  vB: Vec3,
  radius: number,
  color: string,
  {a = 1, st = 2.6, glow = 8, segs = 24}: {a?: number; st?: number; glow?: number; segs?: number} = {},
): void {
  if (a <= 0) return;
  const dA = v3Norm(vA);
  const dB = v3Norm(vB);
  const dot = Math.max(-0.999, Math.min(0.999, v3Dot(dA, dB)));
  const omega = Math.acos(dot);
  const sinO = Math.sin(omega);
  if (sinO < 1e-4) return;
  const pts: Vec3[] = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const w0 = Math.sin((1 - f) * omega) / sinO;
    const w1 = Math.sin(f * omega) / sinO;
    pts.push(
      v3Add(
        origin,
        v3Scale(
          [dA[0] * w0 + dB[0] * w1, dA[1] * w0 + dB[1] * w1, dA[2] * w0 + dB[2] * w1],
          radius,
        ),
      ),
    );
  }
  drawCurve3D(g, cam, pts, color, {st, a, glow, main: false});
}

/** Draw a translucent Cinema v3 3D hyperplane centered at origin with given normal. */
export function drawHyperplane3D(
  g: Stage,
  cam: Cam3D,
  normal: Vec3,
  halfExtent: number,
  {
    color = P.gold,
    color2 = P.cyan,
    wireColor = P.gold,
    a = 0.42,
    borderA = 0.9,
    nu = 12,
    nv = 12,
    main = true,
  }: {
    color?: string;
    color2?: string;
    wireColor?: string;
    a?: number;
    borderA?: number;
    nu?: number;
    nv?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 && borderA <= 0) return;
  const {u, v} = planeBasis(normal);
  const ptAt = (s: number, t: number): Vec3 => [
    u[0] * s + v[0] * t,
    u[1] * s + v[1] * t,
    u[2] * s + v[2] * t,
  ];
  if (a > 0) {
    drawSurface3D(g, cam, ptAt, [-halfExtent, halfExtent], [-halfExtent, halfExtent], {
      nu,
      nv,
      color,
      color2,
      wireColor,
      wireSt: 0.65,
      a,
      shadeStrength: 0.44,
      yMaxScreen: 865,
      main,
    });
  }
  if (borderA > 0) {
    const c0 = ptAt(-halfExtent, -halfExtent);
    const c1 = ptAt(halfExtent, -halfExtent);
    const c2 = ptAt(halfExtent, halfExtent);
    const c3 = ptAt(-halfExtent, halfExtent);
    drawCurve3D(g, cam, [c0, c1, c2, c3, c0], wireColor, {
      st: 2.4,
      a: borderA,
      glow: 10,
      main,
    });
  }
}

/** Draw a 3D rotating translucent triangular optical prism (for Scenes 01 & 10). */
export function drawOpticalPrism3D(
  g: Stage,
  cam: Cam3D,
  radius: number,
  halfH: number,
  rotAngle: number,
  {a = 1, main = true}: {a?: number; main?: boolean} = {},
): void {
  if (a <= 0) return;
  const ring = (z: number): Vec3[] =>
    [0, 1, 2].map(k => {
      const th = rotAngle + (k * Math.PI * 2) / 3;
      return [radius * Math.cos(th), radius * Math.sin(th), z];
    });
  const bot = ring(-halfH);
  const top = ring(halfH);

  type Face = {verts: Vec3[]; fill: string; fill2: string; line: string};
  const faces: Face[] = [
    {verts: [bot[0], bot[1], top[1], top[0]], fill: P.purple, fill2: P.cyan, line: P.lightCyan},
    {verts: [bot[1], bot[2], top[2], top[1]], fill: P.blue, fill2: P.purple, line: P.purple},
    {verts: [bot[2], bot[0], top[0], top[2]], fill: P.cyan, fill2: P.green, line: P.gold},
    {verts: [top[0], top[1], top[2]], fill: P.lightCyan, fill2: P.purple, line: P.white},
    {verts: [bot[0], bot[2], bot[1]], fill: P.purple, fill2: P.blue, line: P.purple},
  ];

  const projected = faces
    .map(face => {
      const ps = face.verts.map(v => cam.project(v));
      if (ps.some(p => !p.visible)) return null;
      const depth = ps.reduce((acc, p) => acc + p.depth, 0) / ps.length;
      const pts: Point[] = ps.map(p => [p.x, p.y]);
      return {...face, pts, depth};
    })
    .filter((f): f is NonNullable<typeof f> => f !== null)
    .sort((x, y) => y.depth - x.depth);

  for (const f of projected) {
    g.poly(f.pts, {
      fill: f.fill,
      fill2: f.fill2,
      line: f.line,
      st: 1.8,
      a: a * 0.85,
      fillAlpha: 0.24,
      glow: 8,
      main,
    });
  }
}

/** Draw a 3D glowing probability simplex triangle (for Scene 01 Pillar 3). */
export function drawSimplex3D(
  g: Stage,
  cam: Cam3D,
  angle: number,
  radius: number,
  {a = 1, main = true}: {a?: number; main?: boolean} = {},
): void {
  if (a <= 0) return;
  const v0: Vec3 = [radius, -radius * 0.45, -radius * 0.35];
  const v1: Vec3 = [-radius * 0.65, radius * 0.95, -radius * 0.35];
  const v2: Vec3 = [-radius * 0.25, -radius * 0.35, radius * 1.05];
  const p0 = cam.project(v0);
  const p1 = cam.project(v1);
  const p2 = cam.project(v2);
  if (!p0.visible || !p1.visible || !p2.visible) return;

  g.poly(
    [
      [p0.x, p0.y],
      [p1.x, p1.y],
      [p2.x, p2.y],
    ],
    {fill: P.cyan, fill2: P.purple, line: P.lightCyan, st: 2.2, a: a * 0.92, fillAlpha: 0.2, glow: 8, main},
  );
  // Subtle barycentric contour subdivisions
  for (const s of [0.33, 0.66]) {
    drawCurve3D(g, cam, [v3Mix(v0, v2, s), v3Mix(v1, v2, s)], P.lightCyan, {st: 1.1, a: a * 0.35});
    drawCurve3D(g, cam, [v3Mix(v0, v1, s), v3Mix(v2, v1, s)], P.purple, {st: 1.1, a: a * 0.35});
  }
  drawGlowDot(g, p0.x, p0.y, 7.5, P.cyan, {a, glow: 10});
  drawGlowDot(g, p1.x, p1.y, 7.5, P.purple, {a, glow: 10});
  drawGlowDot(g, p2.x, p2.y, 7.5, P.green, {a, glow: 10});

  // Orbiting probability distribution point inside the simplex
  const w0 = 0.34 + 0.2 * Math.cos(angle);
  const w1 = 0.33 + 0.2 * Math.sin(angle * 0.85);
  const w2 = 1 - w0 - w1;
  const pt3: Vec3 = [
    v0[0] * w0 + v1[0] * w1 + v2[0] * w2,
    v0[1] * w0 + v1[1] * w1 + v2[1] * w2,
    v0[2] * w0 + v1[2] * w1 + v2[2] * w2,
  ];
  const pp = cam.project(pt3);
  if (pp.visible) {
    drawRing(g, pp.x, pp.y, 13, P.gold, {st: 2.2, a: a * 0.8, glow: 10});
    drawGlowDot(g, pp.x, pp.y, 6, P.gold, {a, glow: 12});
  }
}

export type Sample3D = {
  pos: Vec3;
  label: 0 | 1;
};

/** 3D sample cloud cleanly separated by normal [-0.38, 0.26, 0.89] (Scene 05). */
export const HYPERPLANE_NORMAL_S5: Vec3 = v3Norm([-0.38, 0.26, 0.89]);

export const SAMPLES_3D_S5: readonly Sample3D[] = [
  // Positive samples (y = 1, cyan squares): n . pos > +0.52, well-spaced in 2D projection
  {pos: [-0.95, 0.62, 0.92], label: 1},
  {pos: [-0.28, 0.96, 0.82], label: 1},
  {pos: [0.34, 0.72, 1.08], label: 1},
  {pos: [-0.88, -0.64, 0.92], label: 1},
  {pos: [0.58, 0.12, 0.98], label: 1},
  {pos: [-0.10, -0.58, 0.88], label: 1},
  {pos: [-1.15, -0.02, 0.62], label: 1},
  // Negative samples (y = 0, coral rings): n . pos < -0.52
  {pos: [0.95, -0.48, -0.58], label: 0},
  {pos: [0.42, -0.95, -0.62], label: 0},
  {pos: [1.12, 0.22, -0.55], label: 0},
  {pos: [-0.12, -0.78, -0.82], label: 0},
  {pos: [0.65, 0.45, -0.78], label: 0},
  {pos: [-0.45, -0.18, -0.95], label: 0},
  {pos: [0.18, 0.65, -0.92], label: 0},
];

/** Scene 06 online vector addition exact 3D math:
 *  thetaOld . xNew = -0.2645 < 0 (misclassified positive square!)
 *  thetaNew = thetaOld + alpha * xNew -> thetaNew . xNew = +0.633 > 0 (correctly classified!)
 */
export const THETA_OLD_S6: Vec3 = [-0.55, 0.22, 0.80];
export const X_NEW_S6: Vec3 = [1.05, 0.15, 0.35];
export const ALPHA_S6 = 0.72;
export const ALPHA_X_S6: Vec3 = v3Scale(X_NEW_S6, ALPHA_S6);
export const THETA_NEW_S6: Vec3 = v3Add(THETA_OLD_S6, ALPHA_X_S6);

/** Background samples for Scene 06 that stay properly separated under both thetaOld and thetaNew. */
export const BG_SAMPLES_S6: readonly Sample3D[] = [
  {pos: [-0.42, 0.88, 0.96], label: 1},
  {pos: [0.16, 0.74, 1.08], label: 1},
  {pos: [-0.92, 0.42, 0.94], label: 1},
  {pos: [0.32, -0.35, 0.95], label: 1},
  {pos: [-0.20, -0.55, 0.88], label: 1},
  {pos: [0.72, -0.58, -0.75], label: 0},
  {pos: [0.18, -0.82, -0.85], label: 0},
  {pos: [-0.42, -0.45, -0.92], label: 0},
  {pos: [0.62, 0.35, -0.88], label: 0},
  {pos: [-0.15, 0.48, -0.96], label: 0},
];

/** 2D separable cloud for Scene 07 Phase A. */
export const SEPARABLE_2D_S7: readonly {x: number; y: number; label: 0 | 1}[] = [
  {x: 0.45, y: 1.05, label: 1},
  {x: 1.15, y: 0.78, label: 1},
  {x: 0.88, y: 0.28, label: 1},
  {x: 1.32, y: 1.22, label: 1},
  {x: -0.95, y: -0.45, label: 0},
  {x: -0.42, y: -1.08, label: 0},
  {x: -1.25, y: -0.92, label: 0},
  {x: -0.78, y: -0.18, label: 0},
];

/** Classic 4-point XOR diagonal configuration for Scenes 07 & 08. */
export const XOR_2D: readonly {x: number; y: number; label: 0 | 1}[] = [
  {x: 0.92, y: 0.85, label: 1},
  {x: -0.92, y: -0.85, label: 1},
  {x: -0.92, y: 0.85, label: 0},
  {x: 0.92, y: -0.85, label: 0},
];
