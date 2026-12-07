// Lightweight 3D perspective camera, grid, axes, and painter-sorted translucent surfaces (100% PALETTE compliant).
import {clamp, mix, type Point, type Stage} from './stage';
import {PALETTE as P} from './theme/palette';

export type Vec3 = readonly [number, number, number];
export type Proj3D = {x: number; y: number; depth: number; visible: boolean};

export type Cam3DOpts = {
  yaw?: number;
  pitch?: number;
  fov?: number;
  dist?: number;
  cx?: number;
  cy?: number;
  scale?: number;
  target?: Vec3;
  lightDir?: Vec3;
};

export type Cam3D = {
  project: (p: Vec3) => Proj3D;
  lightDir: Vec3;
};

function norm3(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function makeCam3D(opts: Cam3DOpts = {}): Cam3D {
  const {
    yaw = -0.62,
    pitch = 0.42,
    fov = 1.0,
    dist = 5.5,
    cx = 960,
    cy = 480,
    scale = 920,
    target = [0, 0, 0],
    lightDir = [0.42, -0.58, 0.70],
  } = opts;

  const cyaw = Math.cos(yaw);
  const syaw = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  // Right-handed Z-up camera basis rotated by yaw around Z and tilted by pitch.
  const right: Vec3 = [cyaw, syaw, 0];
  const up: Vec3 = [-syaw * sp, cyaw * sp, cp];
  const fwd: Vec3 = [-syaw * cp, cyaw * cp, -sp];
  const kScale = scale * fov;

  return {
    lightDir: norm3(lightDir),
    project(p: Vec3): Proj3D {
      const vx = p[0] - target[0];
      const vy = p[1] - target[1];
      const vz = p[2] - target[2];
      const camX = vx * right[0] + vy * right[1] + vz * right[2];
      const camY = vx * up[0] + vy * up[1] + vz * up[2];
      const camZ = dist + vx * fwd[0] + vy * fwd[1] + vz * fwd[2];
      if (camZ <= 0.25) {
        return {x: cx, y: cy, depth: camZ, visible: false};
      }
      const inv = kScale / camZ;
      return {
        x: cx + camX * inv,
        y: cy - camY * inv,
        depth: camZ,
        visible: true,
      };
    },
  };
}

export type Grid3DOpts = {
  xRange: readonly [number, number];
  yRange: readonly [number, number];
  z?: number;
  stepX?: number;
  stepY?: number;
  color?: string;
  borderColor?: string;
  a?: number;
  borderAlpha?: number;
  st?: number;
  main?: boolean;
};

export function drawGrid3D(g: Stage, cam: Cam3D, opts: Grid3DOpts): void {
  const {
    xRange: [x0, x1],
    yRange: [y0, y1],
    z = 0,
    stepX = (x1 - x0) / 5,
    stepY = (y1 - y0) / 5,
    color = P.blue,
    borderColor = P.cyan,
    a = 0.35,
    borderAlpha = 0.85,
    st = 1.2,
    main = false,
  } = opts;
  if (a <= 0 && borderAlpha <= 0) return;

  const seg = (pA: Vec3, pB: Vec3, col: string, alpha: number, width: number) => {
    if (alpha <= 0) return;
    const pa = cam.project(pA);
    const pb = cam.project(pB);
    if (pa.visible && pb.visible) {
      g.line([pa.x, pa.y, pb.x, pb.y], col, width, alpha, false, main);
    }
  };

  const nx = Math.max(1, Math.round((x1 - x0) / stepX));
  const ny = Math.max(1, Math.round((y1 - y0) / stepY));

  for (let i = 1; i < nx; i++) {
    const x = mix(x0, x1, i / nx);
    seg([x, y0, z], [x, y1, z], color, a, st);
  }
  for (let j = 1; j < ny; j++) {
    const y = mix(y0, y1, j / ny);
    seg([x0, y, z], [x1, y, z], color, a, st);
  }

  // Crisp outer perimeter border.
  const bCol = borderColor ?? color;
  seg([x0, y0, z], [x1, y0, z], bCol, borderAlpha, st * 1.4);
  seg([x1, y0, z], [x1, y1, z], bCol, borderAlpha, st * 1.4);
  seg([x1, y1, z], [x0, y1, z], bCol, borderAlpha, st * 1.4);
  seg([x0, y1, z], [x0, y0, z], bCol, borderAlpha, st * 1.4);
}

export type Axes3DOpts = {
  xRange: readonly [number, number];
  yRange: readonly [number, number];
  zRange: readonly [number, number];
  origin?: Vec3;
  ticks?: number;
  tickSize?: number;
  color?: string;
  a?: number;
  st?: number;
  main?: boolean;
};

export function drawAxes3D(g: Stage, cam: Cam3D, opts: Axes3DOpts): void {
  const {
    xRange: [x0, x1],
    yRange: [y0, y1],
    zRange: [z0, z1],
    origin = [x0, y0, z0],
    ticks = 5,
    tickSize = 0.045 * Math.max(x1 - x0, y1 - y0, z1 - z0),
    color = P.white,
    a = 0.92,
    st = 2.2,
    main = true,
  } = opts;
  if (a <= 0) return;

  const [ox, oy, oz] = origin;
  const seg = (pA: Vec3, pB: Vec3, width = st, alpha = a) => {
    const pa = cam.project(pA);
    const pb = cam.project(pB);
    if (pa.visible && pb.visible) {
      g.line([pa.x, pa.y, pb.x, pb.y], color, width, alpha, false, main);
    }
  };

  seg([x0, oy, oz], [x1, oy, oz]);
  seg([ox, y0, oz], [ox, y1, oz]);
  seg([ox, oy, z0], [ox, oy, z1]);

  if (ticks > 0) {
    const h = tickSize * 0.5;
    for (let i = 1; i <= ticks; i++) {
      const f = i / ticks;
      const xt = mix(x0, x1, f);
      seg([xt, oy - h, oz], [xt, oy + h, oz], st * 0.85, a * 0.85);
      const yt = mix(y0, y1, f);
      seg([ox - h, yt, oz], [ox + h, yt, oz], st * 0.85, a * 0.85);
      const zt = mix(z0, z1, f);
      seg([ox - h, oy, zt], [ox + h, oy, zt], st * 0.85, a * 0.85);
    }
  }
}

export function drawCurve3D(
  g: Stage,
  cam: Cam3D,
  points: readonly Vec3[],
  color: string,
  {st = 2.5, a = 1, dashed = false, glow = 0, main = false}: {st?: number; a?: number; dashed?: boolean; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0 || points.length < 2) return;
  const pts2d: Point[] = [];
  for (const p of points) {
    const pr = cam.project(p);
    if (pr.visible) pts2d.push([pr.x, pr.y]);
  }
  if (pts2d.length >= 2) {
    g.path(pts2d, color, st, a, main, dashed, glow);
  }
}

export type Surface3DFn = (u: number, v: number) => number | Vec3;

export type Surface3DOpts = {
  nu?: number;
  nv?: number;
  color?: string;
  color2?: string;
  wireColor?: string;
  wireSt?: number;
  a?: number;
  shadeStrength?: number;
  zClip?: readonly [number, number];
  yMaxScreen?: number;
  opacityFn?: (u: number, v: number, z: number, shade: number) => number;
  main?: boolean;
};

type Quad3D = {
  pts: Point[];
  depth: number;
  fill: string;
  fill2?: string;
  line?: string;
  st: number;
  a: number;
  main: boolean;
};

function collectSurfaceQuads(
  cam: Cam3D,
  fn: Surface3DFn,
  uRange: readonly [number, number],
  vRange: readonly [number, number],
  opts: Surface3DOpts,
  out: Quad3D[],
): void {
  const {
    nu = 24,
    nv = 24,
    color = P.cyan,
    color2,
    wireColor,
    wireSt = 0.75,
    a = 0.72,
    shadeStrength = 0.48,
    zClip,
    yMaxScreen = 880,
    opacityFn,
    main = true,
  } = opts;
  if (a <= 0) return;

  const grid: (Vec3 | null)[][] = [];
  const proj: (Proj3D | null)[][] = [];
  for (let i = 0; i <= nu; i++) {
    const u = mix(uRange[0], uRange[1], i / nu);
    const row3: (Vec3 | null)[] = [];
    const rowP: (Proj3D | null)[] = [];
    for (let j = 0; j <= nv; j++) {
      const v = mix(vRange[0], vRange[1], j / nv);
      const val = fn(u, v);
      const p3: Vec3 = typeof val === 'number' ? [u, v, val] : val;
      if (!Number.isFinite(p3[0]) || !Number.isFinite(p3[1]) || !Number.isFinite(p3[2])) {
        row3.push(null);
        rowP.push(null);
        continue;
      }
      const clamped3: Vec3 = zClip
        ? [p3[0], p3[1], Math.max(zClip[0], Math.min(zClip[1], p3[2]))]
        : p3;
      const pr = cam.project(clamped3);
      row3.push(clamped3);
      rowP.push(pr.visible ? pr : null);
    }
    grid.push(row3);
    proj.push(rowP);
  }

  for (let i = 0; i < nu; i++) {
    const uc = mix(uRange[0], uRange[1], (i + 0.5) / nu);
    for (let j = 0; j < nv; j++) {
      const p00 = grid[i][j];
      const p10 = grid[i + 1][j];
      const p11 = grid[i + 1][j + 1];
      const p01 = grid[i][j + 1];
      const s00 = proj[i][j];
      const s10 = proj[i + 1][j];
      const s11 = proj[i + 1][j + 1];
      const s01 = proj[i][j + 1];
      if (!p00 || !p10 || !p11 || !p01 || !s00 || !s10 || !s11 || !s01) continue;
      if (s00.y > yMaxScreen || s10.y > yMaxScreen || s11.y > yMaxScreen || s01.y > yMaxScreen) continue;

      const d1: Vec3 = [p11[0] - p00[0], p11[1] - p00[1], p11[2] - p00[2]];
      const d2: Vec3 = [p01[0] - p10[0], p01[1] - p10[1], p01[2] - p10[2]];
      const normal = norm3(cross3(d1, d2));
      const lambert = Math.abs(dot3(normal, cam.lightDir));
      const shade = (1 - shadeStrength) + shadeStrength * lambert;

      const vc = mix(vRange[0], vRange[1], (j + 0.5) / nv);
      const zc = (p00[2] + p10[2] + p11[2] + p01[2]) * 0.25;
      const quadA = clamp(opacityFn ? opacityFn(uc, vc, zc, shade) : a * shade);
      if (quadA <= 0.01) continue;

      out.push({
        pts: [
          [s00.x, s00.y],
          [s10.x, s10.y],
          [s11.x, s11.y],
          [s01.x, s01.y],
        ],
        depth: (s00.depth + s10.depth + s11.depth + s01.depth) * 0.25,
        fill: color,
        fill2: color2,
        line: wireColor,
        st: wireSt,
        a: quadA,
        main,
      });
    }
  }
}

export function drawSurface3D(
  g: Stage,
  cam: Cam3D,
  fn: Surface3DFn,
  uRange: readonly [number, number],
  vRange: readonly [number, number],
  opts: Surface3DOpts = {},
): void {
  const quads: Quad3D[] = [];
  collectSurfaceQuads(cam, fn, uRange, vRange, opts, quads);
  quads.sort((a, b) => b.depth - a.depth);
  for (const q of quads) {
    g.poly(q.pts, {fill: q.fill, fill2: q.fill2, line: q.line, st: q.st, a: q.a, fillAlpha: 1, main: q.main});
  }
}

export type Surface3DSpec = {
  fn: Surface3DFn;
  uRange: readonly [number, number];
  vRange: readonly [number, number];
  opts?: Surface3DOpts;
};

// Painter-sort multiple intersecting or stacked 3D surfaces together in one unified depth pass.
export function drawSurfaces3D(g: Stage, cam: Cam3D, surfaces: readonly Surface3DSpec[]): void {
  const quads: Quad3D[] = [];
  for (const s of surfaces) {
    collectSurfaceQuads(cam, s.fn, s.uRange, s.vRange, s.opts ?? {}, quads);
  }
  quads.sort((a, b) => b.depth - a.depth);
  for (const q of quads) {
    g.poly(q.pts, {fill: q.fill, fill2: q.fill2, line: q.line, st: q.st, a: q.a, fillAlpha: 1, main: q.main});
  }
}
