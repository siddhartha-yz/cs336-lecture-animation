// Shared 3D/2D SVM geometry, datasets & hollow TeX framing helpers for CS229-L06 Act 4.
import {
  drawAxes3D,
  drawCurve3D,
  drawGrid3D,
  drawSurface3D,
  drawSurfaces3D,
  type Cam3D,
  type Surface3DSpec,
  type Vec3,
} from '../../cinema3d';
import {drawCross, drawGlowDot, drawRing} from '../../kit';
import {clamp, mix, type Point, type Stage} from '../../stage';
import {texBounds} from '../../tex';
import {PALETTE as P} from '../../theme/palette';

// ---------------------------------------------------------------------------
// 1. 3D Vector Algebra Helpers
// ---------------------------------------------------------------------------

export function add3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function scale3(v: Vec3, s: number): Vec3 {
  return [v[0] * s, v[1] * s, v[2] * s];
}

export function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function len3(v: Vec3): number {
  return Math.hypot(v[0], v[1], v[2]);
}

export function norm3(v: Vec3): Vec3 {
  const l = len3(v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

export function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
}

// ---------------------------------------------------------------------------
// 2. 3D Primitives on Cinema3D Camera
// ---------------------------------------------------------------------------

export function drawArrow3D(
  g: Stage,
  cam: Cam3D,
  from: Vec3,
  to: Vec3,
  color: string,
  {
    st = 3.2,
    a = 1,
    t = 1,
    dashed = false,
    glow = 8,
    arrow = true,
    main = true,
  }: {
    st?: number;
    a?: number;
    t?: number;
    dashed?: boolean;
    glow?: number;
    arrow?: boolean;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.01) return;
  const tip = lerp3(from, to, u);
  const p0 = cam.project(from);
  const p1 = cam.project(tip);
  if (p0.visible && p1.visible) {
    g.line([p0.x, p0.y, p1.x, p1.y], color, st, a, arrow && u > 0.25, main, dashed, glow);
  }
}

export function drawRightAngle3D(
  g: Stage,
  cam: Cam3D,
  vertex: Vec3,
  dirA: Vec3,
  dirB: Vec3,
  size: number,
  color: string,
  a = 1,
  st = 2.2,
): void {
  if (a <= 0) return;
  const u = scale3(norm3(dirA), size);
  const v = scale3(norm3(dirB), size);
  const p1 = add3(vertex, u);
  const p2 = add3(p1, v);
  const p3 = add3(vertex, v);
  const s1 = cam.project(p1);
  const s2 = cam.project(p2);
  const s3 = cam.project(p3);
  if (s1.visible && s2.visible && s3.visible) {
    g.path(
      [
        [s1.x, s1.y],
        [s2.x, s2.y],
        [s3.x, s3.y],
      ],
      color,
      st,
      a,
      false,
      false,
      6,
    );
  }
}

export function drawRightAngle2D(
  g: Stage,
  vertex: Point,
  dirA: Point,
  dirB: Point,
  size: number,
  color: string,
  a = 1,
  st = 2.0,
): void {
  if (a <= 0) return;
  const la = Math.hypot(dirA[0], dirA[1]) || 1;
  const lb = Math.hypot(dirB[0], dirB[1]) || 1;
  const ux = (dirA[0] / la) * size;
  const uy = (dirA[1] / la) * size;
  const vx = (dirB[0] / lb) * size;
  const vy = (dirB[1] / lb) * size;
  const p1: Point = [vertex[0] + ux, vertex[1] + uy];
  const p2: Point = [vertex[0] + ux + vx, vertex[1] + uy + vy];
  const p3: Point = [vertex[0] + vx, vertex[1] + vy];
  g.path([p1, p2, p3], color, st, a, false, false, 4);
}

/** Draws a translucent oriented plane patch in 3D centered at `center` with orthonormal tangents `t1, t2`. */
export function drawPlanePatch3D(
  g: Stage,
  cam: Cam3D,
  center: Vec3,
  t1: Vec3,
  t2: Vec3,
  halfU: number,
  halfV: number,
  {
    color = P.gold,
    color2 = P.gold,
    wireColor = P.gold,
    a = 0.28,
    borderColor = P.gold,
    borderAlpha = 0.78,
    nu = 8,
    nv = 8,
    main = true,
  }: {
    color?: string;
    color2?: string;
    wireColor?: string;
    a?: number;
    borderColor?: string;
    borderAlpha?: number;
    nu?: number;
    nv?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 && borderAlpha <= 0) return;
  const fn = (u: number, v: number): Vec3 => [
    center[0] + u * t1[0] + v * t2[0],
    center[1] + u * t1[1] + v * t2[1],
    center[2] + u * t1[2] + v * t2[2],
  ];
  if (a > 0.005) {
    drawSurface3D(g, cam, fn, [-halfU, halfU], [-halfV, halfV], {
      nu,
      nv,
      color,
      color2,
      wireColor,
      wireSt: 0.55,
      a,
      shadeStrength: 0.36,
      yMaxScreen: 865,
      main,
    });
  }
  if (borderAlpha > 0.005) {
    const c00 = fn(-halfU, -halfV);
    const c10 = fn(halfU, -halfV);
    const c11 = fn(halfU, halfV);
    const c01 = fn(-halfU, halfV);
    drawCurve3D(g, cam, [c00, c10, c11, c01, c00], borderColor, {
      st: 2.0,
      a: borderAlpha,
      glow: 6,
      main,
    });
  }
}

// ---------------------------------------------------------------------------
// 3. Hollow TeX Highlight Frame (NEVER uses MathJax \boxed{}) & Vector Icons
// ---------------------------------------------------------------------------

export function drawFramedTex(
  g: Stage,
  spec: {
    latex: string;
    x: number;
    y: number;
    size: number;
    align?: 'left' | 'center' | 'right';
    color?: string;
    a?: number;
    write?: number;
    glow?: number;
    frameColor?: string;
    frameA?: number;
    padX?: number;
    padY?: number;
    st?: number;
    dashed?: boolean;
    frameGlow?: number;
    main?: boolean;
  },
): void {
  const {
    latex,
    x,
    y,
    size,
    align = 'center',
    color = P.white,
    a = 1,
    write = 1,
    glow = 0,
    frameColor,
    frameA = 0,
    padX = 20,
    padY = 13,
    st = 2.0,
    dashed = false,
    frameGlow = 8,
    main = false,
  } = spec;
  if (a > 0 && write > 0) {
    g.tex(latex, x, y, size, 'formula', {color, a, align, write, glow});
  }
  if (frameColor && frameA > 0.005) {
    drawTexFrame(g, latex, x, y, size, align, frameColor, {
      a: frameA,
      padX,
      padY,
      st,
      dashed,
      glow: frameGlow,
      main,
    });
  }
}

export function drawTexFrame(
  g: Stage,
  latex: string,
  x: number,
  y: number,
  size: number,
  align: 'left' | 'center' | 'right',
  color: string,
  {
    a = 1,
    padX = 18,
    padY = 12,
    st = 2.0,
    dashed = false,
    glow = 8,
    main = false,
  }: {
    a?: number;
    padX?: number;
    padY?: number;
    st?: number;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0) return;
  const [x0, y0, x1, y1] = texBounds(latex, x, y, size, align);
  g.rect(
    [x0 - padX, y0 - padY, x1 - x0 + padX * 2, y1 - y0 + padY * 2],
    color,
    st,
    a,
    main,
    dashed,
    glow,
  );
}

export function drawCheckmark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a = 1,
  st = 3.2,
): void {
  if (a <= 0) return;
  g.path(
    [
      [cx - r * 0.72, cy + r * 0.02],
      [cx - r * 0.16, cy + r * 0.6],
      [cx + r * 0.82, cy - r * 0.56],
    ],
    color,
    st,
    a,
    false,
    false,
    8,
  );
}

export function drawCrossMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a = 1,
  st = 3.2,
): void {
  if (a <= 0) return;
  drawCross(g, cx, cy, r, color, {st, a, glow: 8});
}

// ---------------------------------------------------------------------------
// 4. Deterministic Linearly Separable 2D & 3D Datasets (Exact Margin Geometry)
// ---------------------------------------------------------------------------

export type Sample2D = {readonly x: number; readonly y: number; readonly label: 1 | -1; readonly isMin?: boolean};

/**
 * 2D dataset separated cleanly by hyperplane:
 *   w = [0.6, 0.8] (||w|| = 1), b = -3.8  =>  0.6*x + 0.8*y - 3.8 = 0
 * Exact signed geometric margin for each point is y_i * (0.6*x + 0.8*y - 3.8).
 * Closest points have exact distance 0.72!
 */
export const HYPER_2D = Object.freeze({
  wx: 0.6,
  wy: 0.8,
  b: -3.8,
  minMargin: 0.72,
});

export const SAMPLES_2D: readonly Sample2D[] = [
  // Positive class (+1, cyan crosses)
  {x: 3.1, y: 3.325, label: 1, isMin: true}, // 0.6*3.1 + 0.8*3.325 - 3.8 = 0.72
  {x: 1.5, y: 4.525, label: 1, isMin: true}, // 0.6*1.5 + 0.8*4.525 - 3.8 = 0.72
  {x: 4.5, y: 2.85, label: 1}, // margin = 1.18
  {x: 2.3, y: 5.05, label: 1}, // margin = 1.62
  {x: 3.8, y: 4.4, label: 1}, // margin = 2.00
  {x: 5.1, y: 3.8, label: 1}, // margin = 2.30
  {x: 4.9, y: 5.0, label: 1}, // margin = 3.14
  // Negative class (-1, coral rings)
  {x: 2.0, y: 2.35, label: -1, isMin: true}, // -(0.6*2.0 + 0.8*2.35 - 3.8) = 0.72
  {x: 3.6, y: 1.15, label: -1, isMin: true}, // -(0.6*3.6 + 0.8*1.15 - 3.8) = 0.72
  {x: 1.1, y: 2.4, label: -1}, // margin = 1.22
  {x: 2.7, y: 0.9, label: -1}, // margin = 1.46
  {x: 0.8, y: 1.6, label: -1}, // margin = 2.04
  {x: 1.8, y: 0.7, label: -1}, // margin = 2.16
  {x: 0.7, y: 0.6, label: -1}, // margin = 2.90
];

export function signedDist2D(s: Sample2D): number {
  const {wx, wy, b} = HYPER_2D;
  return s.label * (wx * s.x + wy * s.y + b);
}

export function foot2D(s: Sample2D): [number, number] {
  const {wx, wy, b} = HYPER_2D;
  const val = wx * s.x + wy * s.y + b;
  return [s.x - val * wx, s.y - val * wy];
}

export type Sample3D = {readonly p: Vec3; readonly label: 1 | -1; readonly isSupport?: boolean};

/**
 * 3D dataset for Optimal Margin Street (Scenes 35 & 38):
 * Optimal separating plane is x = 0 (normal along +x = [1, 0, 0]).
 * Closest positive samples sit at x = +0.92; closest negative at x = -0.92.
 */
export const SAMPLES_3D: readonly Sample3D[] = [
  // Positive (+1, cyan) — two support vectors at exact x = +0.92
  {p: [0.92, -0.75, 0.62], label: 1, isSupport: true},
  {p: [0.92, 0.82, -0.42], label: 1, isSupport: true},
  {p: [1.48, -1.15, -0.58], label: 1},
  {p: [1.62, 0.25, 0.88], label: 1},
  {p: [1.85, 1.05, 0.35], label: 1},
  {p: [1.35, -0.15, -0.92], label: 1},
  {p: [2.05, -0.55, 0.45], label: 1},
  {p: [1.72, 0.68, -0.85], label: 1},
  // Negative (-1, coral) — two support vectors at exact x = -0.92
  {p: [-0.92, 0.12, 0.54], label: -1, isSupport: true},
  {p: [-0.92, -0.84, -0.56], label: -1, isSupport: true},
  {p: [-1.45, 0.95, -0.45], label: -1},
  {p: [-1.68, -0.32, 0.85], label: -1},
  {p: [-1.92, 0.65, 0.58], label: -1},
  {p: [-1.38, 1.12, 0.15], label: -1},
  {p: [-1.82, -1.05, 0.22], label: -1},
  {p: [-1.55, -0.25, -0.95], label: -1},
];

// ---------------------------------------------------------------------------
// 5. Shared 3D Convex Paraboloid Bowl + Linear Feasible Walls (Scenes 39 & 40)
// ---------------------------------------------------------------------------

export function drawConvexQPStage3D(
  g: Stage,
  cam: Cam3D,
  {
    bowlA = 1,
    wallsA = 1,
    ballT = 1,
    showAxes = true,
    showContours = true,
    compact = false,
  }: {
    bowlA?: number;
    wallsA?: number;
    ballT?: number;
    showAxes?: boolean;
    showContours?: boolean;
    compact?: boolean;
  } = {},
): {optScreen: Point | null} {
  if (bowlA <= 0) return {optScreen: null};

  // Subtle dark base grid at z = 0
  drawGrid3D(g, cam, {
    xRange: [-2.1, 2.1],
    yRange: [-2.1, 2.1],
    z: 0,
    stepX: 0.7,
    stepY: 0.7,
    color: P.blue,
    borderColor: P.cyan,
    a: 0.18 * bowlA,
    borderAlpha: 0.42 * bowlA,
    st: 1.0,
    main: true,
  });

  if (showAxes) {
    drawAxes3D(g, cam, {
      xRange: [-2.15, 2.25],
      yRange: [-2.15, 2.25],
      zRange: [0, 2.55],
      origin: [0, 0, 0],
      ticks: 4,
      tickSize: 0.12,
      color: P.gloss,
      a: 0.58 * bowlA,
      st: 1.8,
      main: true,
    });
  }

  // Paraboloid f(w1, w2) = 0.5 * (w1^2 + w2^2) on polar grid for super crisp concentric symmetry!
  const paraboloid = (r: number, th: number): Vec3 => {
    const w1 = r * Math.cos(th);
    const w2 = r * Math.sin(th);
    return [w1, w2, 0.5 * r * r];
  };

  // Linear constraint wall 1: w1 + 0.55*w2 >= 1.15  (active at optimum!)
  // Parametrized along wall line: p(s) = [0.88 - 0.55*s, 0.49 + s] (unit tangent approx)
  const wall1 = (s: number, z: number): Vec3 => {
    const w1 = 0.88 - 0.55 * s;
    const w2 = 0.49 + 1.0 * s;
    return [w1, w2, z];
  };

  // Linear constraint wall 2: 0.25*w1 + w2 >= 0.75
  const wall2 = (s: number, z: number): Vec3 => {
    const w1 = -0.35 + 1.0 * s;
    const w2 = 0.84 - 0.25 * s;
    return [w1, w2, z];
  };

  const surfaces: Surface3DSpec[] = [
    {
      fn: paraboloid,
      uRange: [0.08, 2.08],
      vRange: [0, Math.PI * 2],
      opts: {
        nu: compact ? 11 : 14,
        nv: compact ? 22 : 28,
        color: P.green,
        color2: P.cyan,
        wireColor: P.lightCyan,
        wireSt: 0.55,
        a: 0.72 * bowlA,
        shadeStrength: 0.48,
        yMaxScreen: 865,
        opacityFn: (r, th, _z, shade) => {
          const w1 = r * Math.cos(th);
          const w2 = r * Math.sin(th);
          const feasible = w1 + 0.55 * w2 >= 1.15 && 0.25 * w1 + w2 >= 0.75;
          const base = wallsA > 0.1 ? mix(0.62, feasible ? 0.84 : 0.28, wallsA) : 0.68;
          return clamp(base * bowlA * shade);
        },
        main: true,
      },
    },
  ];

  if (wallsA > 0.02) {
    surfaces.push(
      {
        fn: wall1,
        uRange: [-1.45, 1.35],
        vRange: [0, 2.35],
        opts: {
          nu: 8,
          nv: 6,
          color: P.cyan,
          color2: P.blue,
          wireColor: P.lightCyan,
          wireSt: 0.45,
          a: 0.24 * wallsA * bowlA,
          shadeStrength: 0.35,
          yMaxScreen: 865,
          main: false,
        },
      },
      {
        fn: wall2,
        uRange: [-1.25, 1.95],
        vRange: [0, 2.35],
        opts: {
          nu: 8,
          nv: 6,
          color: P.blue,
          color2: P.cyan,
          wireColor: P.lightCyan,
          wireSt: 0.45,
          a: 0.18 * wallsA * bowlA,
          shadeStrength: 0.35,
          yMaxScreen: 865,
          main: false,
        },
      },
    );
  }

  drawSurfaces3D(g, cam, surfaces);

  // Concentric level contours on the paraboloid
  if (showContours) {
    for (const rRing of [0.85, 1.42, 2.02]) {
      const pts: Vec3[] = [];
      const segs = 48;
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        pts.push([rRing * Math.cos(th), rRing * Math.sin(th), 0.5 * rRing * rRing + 0.015]);
      }
      drawCurve3D(g, cam, pts, P.green, {st: 1.4, a: 0.46 * bowlA});
    }
  }

  // Intersection curve of active linear wall 1 with the paraboloid (highlights the feasible slice!)
  if (wallsA > 0.02) {
    const slicePts: Vec3[] = [];
    for (let i = 0; i <= 36; i++) {
      const s = mix(-1.25, 1.15, i / 36);
      const w1 = 0.88 - 0.55 * s;
      const w2 = 0.49 + 1.0 * s;
      const z = 0.5 * (w1 * w1 + w2 * w2);
      if (z <= 2.25) slicePts.push([w1, w2, z + 0.02]);
    }
    drawCurve3D(g, cam, slicePts, P.cyan, {st: 3.0, a: 0.92 * wallsA * bowlA, glow: 8});

    // Base line on z=0 for active constraint
    drawCurve3D(
      g,
      cam,
      [
        [0.88 - 0.55 * -1.45, 0.49 - 1.45, 0.015],
        [0.88 - 0.55 * 1.35, 0.49 + 1.35, 0.015],
      ],
      P.cyan,
      {st: 2.0, a: 0.72 * wallsA * bowlA, dashed: true},
    );
  }

  // Exact unique global minimum on feasible set:
  // Minimize 0.5*(w1^2+w2^2) s.t. w1 + 0.55*w2 >= 1.15 and 0.25*w1 + w2 >= 0.75
  // Unconstrained on wall1: w* = (1.15 / (1 + 0.55^2)) * [1, 0.55] = [0.8829, 0.4856]
  // Check wall2: 0.25*0.8829 + 0.4856 = 0.7063 < 0.75 -> BOTH walls active at corner!
  // Corner intersection: w1 + 0.55*w2 = 1.15, 0.25*w1 + w2 = 0.75 =>
  // w2 = (0.75 - 0.25*1.15)/(1 - 0.25*0.55) = 0.4625/0.8625 = 0.5362, w1 = 1.15 - 0.55*0.5362 = 0.8551
  const optW1 = 0.8551;
  const optW2 = 0.5362;
  const optZ = 0.5 * (optW1 * optW1 + optW2 * optW2);

  let optScreen: Point | null = null;
  if (ballT > 0.01) {
    // Smooth trajectory sliding down inside the feasible region onto (optW1, optW2, optZ)
    const u = clamp(ballT);
    const curW1 = mix(1.68, optW1, u) + 0.14 * Math.sin(u * Math.PI) * (1 - u);
    const curW2 = mix(1.18, optW2, u) - 0.12 * Math.sin(u * Math.PI) * (1 - u);
    const curZ = 0.5 * (curW1 * curW1 + curW2 * curW2) + 0.05;

    // Trail curve
    const trail: Vec3[] = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const f = (i / steps) * u;
      const tw1 = mix(1.68, optW1, f) + 0.14 * Math.sin(f * Math.PI) * (1 - f);
      const tw2 = mix(1.18, optW2, f) - 0.12 * Math.sin(f * Math.PI) * (1 - f);
      trail.push([tw1, tw2, 0.5 * (tw1 * tw1 + tw2 * tw2) + 0.04]);
    }
    drawCurve3D(g, cam, trail, P.gold, {st: 2.6, a: 0.72 * bowlA * Math.min(1, u * 3), dashed: true, glow: 6});

    const ballP = cam.project([curW1, curW2, curZ]);
    const baseP = cam.project([curW1, curW2, 0]);
    if (ballP.visible) {
      if (baseP.visible) {
        g.line([ballP.x, ballP.y, baseP.x, baseP.y], P.gold, 1.8, 0.58 * bowlA * Math.min(1, u * 3), false, false, true);
        g.dot(baseP.x, baseP.y, 4.2, P.gold, 0.75 * bowlA * Math.min(1, u * 3));
      }
      const lockPulse = u > 0.92 ? (u - 0.92) / 0.08 : 0;
      if (lockPulse > 0) {
        drawRing(g, ballP.x, ballP.y, mix(14, 21, lockPulse), P.gold, {
          st: 2.4,
          a: 0.82 * lockPulse * bowlA,
          glow: 12,
        });
      }
      drawGlowDot(g, ballP.x, ballP.y, compact ? 7.5 : 9.5, P.gold, {
        a: bowlA * Math.min(1, u * 4),
        glow: 16,
        main: true,
      });
      optScreen = [ballP.x, ballP.y];
    }
  } else {
    const p = cam.project([optW1, optW2, optZ + 0.05]);
    if (p.visible) optScreen = [p.x, p.y];
  }

  return {optScreen};
}
