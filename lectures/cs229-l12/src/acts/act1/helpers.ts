// Deterministic visual & 3D math primitives for CS229-L12 Act 1 (100% PALETTE compliant).
import {
  drawCurve3D,
  drawSurface3D,
  type Cam3D,
  type Surface3DOpts,
  type Vec3,
} from '../../cinema3d';
import {clamp, ease, mix, type Point, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

/** Deterministic mulberry32 PRNG (zero Math.random(), zero frame flicker). */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic standard normal sample via Box-Muller transform. */
export function randn(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** Normalized 1D Gaussian PDF. */
export function gauss1D(x: number, mu: number, sigma: number): number {
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

/** Smooth ellipse contour drawn as a closed path. */
export function drawEllipse(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  {
    rot = 0,
    st = 2.4,
    a = 1,
    dashed = false,
    glow = 0,
    segs = 48,
    main = false,
  }: {
    rot?: number;
    st?: number;
    a?: number;
    dashed?: boolean;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || rx <= 0.4 || ry <= 0.4) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const lx = rx * Math.cos(th);
    const ly = ry * Math.sin(th);
    pts.push([cx + lx * cr - ly * sr, cy + lx * sr + ly * cr]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

/** Rotated 3D ellipsoid parametric surface function (Euler Z-Y rotation). */
export function makeEllipsoidFn(
  rx: number,
  ry: number,
  rz: number,
  rotZ = 0,
  rotY = 0,
): (u: number, v: number) => Vec3 {
  const cz = Math.cos(rotZ);
  const sz = Math.sin(rotZ);
  const cy = Math.cos(rotY);
  const sy = Math.sin(rotY);
  return (u: number, v: number): Vec3 => {
    const x0 = rx * Math.sin(v) * Math.cos(u);
    const y0 = ry * Math.sin(v) * Math.sin(u);
    const z0 = rz * Math.cos(v);
    // Rotate around Y then Z
    const x1 = x0 * cy + z0 * sy;
    const y1 = y0;
    const z1 = -x0 * sy + z0 * cy;
    return [x1 * cz - y1 * sz, x1 * sz + y1 * cz, z1];
  };
}

/** Draw a 3D ellipsoid surface plus its principal equator & meridian rings. */
export function drawEllipsoid3D(
  g: Stage,
  cam: Cam3D,
  rx: number,
  ry: number,
  rz: number,
  {
    rotZ = 0,
    rotY = 0,
    color = P.cyan,
    color2 = P.blue,
    wireColor = P.lightCyan,
    ringColor = P.white,
    a = 0.72,
    ringAlpha = 0.78,
    nu = 16,
    nv = 10,
    main = true,
  }: {
    rotZ?: number;
    rotY?: number;
    color?: string;
    color2?: string;
    wireColor?: string;
    ringColor?: string;
    a?: number;
    ringAlpha?: number;
    nu?: number;
    nv?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0) return;
  const fn = makeEllipsoidFn(rx, ry, rz, rotZ, rotY);
  const opts: Surface3DOpts = {
    nu,
    nv,
    color,
    color2,
    wireColor,
    wireSt: 0.7,
    a,
    shadeStrength: 0.52,
    yMaxScreen: 865,
    main,
  };
  drawSurface3D(g, cam, fn, [0, Math.PI * 2], [0.06, Math.PI - 0.06], opts);

  if (ringAlpha > 0) {
    const eq: Vec3[] = [];
    const mer: Vec3[] = [];
    for (let i = 0; i <= 40; i++) {
      const th = (i / 40) * Math.PI * 2;
      eq.push(fn(th, Math.PI * 0.5));
      mer.push(fn(0, th));
    }
    drawCurve3D(g, cam, eq, ringColor, {st: 1.8, a: ringAlpha, glow: 6, main: false});
    drawCurve3D(g, cam, mer, ringColor, {st: 1.4, a: ringAlpha * 0.55, main: false});
  }
}

/** Precomputed deterministic noise grid for diffusion snapshots (s03, s04). */
type NoiseCell = {col: string; jitterX: number; jitterY: number; phase: number};
const NOISE_PALETTE = [P.white, P.cyan, P.lightCyan, P.gold, P.coral, P.purple, P.gloss, P.blue];

export function makeNoiseGrid(cols: number, rows: number, seed: number): NoiseCell[] {
  const rng = makeRng(seed);
  const out: NoiseCell[] = [];
  for (let i = 0; i < cols * rows; i++) {
    out.push({
      col: NOISE_PALETTE[Math.floor(rng() * NOISE_PALETTE.length)],
      jitterX: (rng() - 0.5) * 2,
      jitterY: (rng() - 0.5) * 2,
      phase: rng(),
    });
  }
  return out;
}

const SNAP_GRID_8 = makeNoiseGrid(8, 8, 22912);

/**
 * Crisp minimalist vector landscape / diffusion snapshot inside [x, y, size, size].
 * `noiseLevel` in [0, 1]: 0 = crisp clean portrait/landscape; 1 = pure white Gaussian static.
 */
export function drawDiffusionSnapshot(
  g: Stage,
  cx: number,
  cy: number,
  size: number,
  noiseLevel: number,
  a: number,
  {
    borderColor = P.gloss,
    borderGlow = 0,
    seedOffset = 0,
    main = true,
  }: {
    borderColor?: string;
    borderGlow?: number;
    seedOffset?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0) return;
  const nl = clamp(noiseLevel);
  const cleanA = a * ease(1 - nl * 1.15);
  const half = size * 0.5;
  const x0 = cx - half;
  const y0 = cy - half;

  // Dark canvas interior frame
  g.rect([x0, y0, size, size], borderColor, 2.2, a, main, false, borderGlow);

  // Clean vector landscape (twilight horizon + sun + twin geometric peaks + water reflection)
  if (cleanA > 0.02) {
    const pad = 6;
    const ix = x0 + pad;
    const iy = y0 + pad;
    const iw = size - pad * 2;
    const ih = size - pad * 2;
    const horizon = iy + ih * 0.62;

    // Sky glow band
    g.gradRect([ix, iy, iw, horizon - iy], P.blue, P.purple, {
      dir: 'y',
      line: P.bg,
      st: 0,
      a: cleanA * 0.34,
      main: false,
    });
    // Sun disc
    const sunX = ix + iw * 0.68;
    const sunY = iy + ih * 0.27;
    g.dot(sunX, sunY, iw * 0.125, P.gold, cleanA * 0.95, false, 10 * cleanA);
    g.dot(sunX, sunY, iw * 0.065, P.white, cleanA * 0.65, false, 0);

    // Back mountain peak
    g.poly(
      [
        [ix, horizon],
        [ix + iw * 0.34, iy + ih * 0.28],
        [ix + iw * 0.64, horizon],
      ],
      {fill: P.cyan, fill2: P.blue, line: P.lightCyan, st: 1.5, a: cleanA * 0.88, fillAlpha: 0.72, main: false},
    );
    // Front mountain peak
    g.poly(
      [
        [ix + iw * 0.26, horizon],
        [ix + iw * 0.62, iy + ih * 0.38],
        [ix + iw, horizon],
      ],
      {fill: P.purple, fill2: P.blue, line: P.lightCyan, st: 1.5, a: cleanA * 0.92, fillAlpha: 0.78, main: false},
    );
    // Crisp horizon + reflection ripples
    g.line([ix, horizon, ix + iw, horizon], P.lightCyan, 1.6, cleanA * 0.9, false, false);
    for (let k = 0; k < 3; k++) {
      const ry = horizon + (k + 1) * (ih * 0.095);
      const halfSpan = iw * (0.34 - k * 0.08);
      g.line([cx - halfSpan, ry, cx + halfSpan, ry], P.cyan, 1.5, cleanA * (0.65 - k * 0.16), false, false);
    }
  }

  // Coarse silhouette contours visible in mid-noise regime (nl in 0.15..0.75)
  const contourA = a * clamp(1 - Math.abs(nl - 0.45) * 2.1);
  if (contourA > 0.03) {
    const pad = 10;
    const ix = x0 + pad;
    const iy = y0 + pad;
    const iw = size - pad * 2;
    const ih = size - pad * 2;
    const horizon = iy + ih * 0.62;
    g.path(
      [
        [ix, horizon],
        [ix + iw * 0.34, iy + ih * 0.28],
        [ix + iw * 0.64, horizon],
      ],
      P.lightCyan,
      1.6,
      contourA * 0.65,
      false,
      true,
    );
    g.dot(ix + iw * 0.68, iy + ih * 0.27, iw * 0.11, P.gold, contourA * 0.45, false, 8);
  }

  // Deterministic stochastic pixel noise overlay (8x8 cells for clean fast Skia rendering)
  const noiseA = a * ease(nl);
  if (noiseA > 0.02) {
    const n = 8;
    const pad = 6;
    const cell = (size - pad * 2) / n;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const idx = (r * n + c + seedOffset * 13) % SNAP_GRID_8.length;
        const cellInfo = SNAP_GRID_8[idx];
        // At low noise only sparse speckles appear; at nl=1 full isotropic field fills the frame
        const cellVis = ease((nl - cellInfo.phase * 0.55) / 0.45);
        const ca = noiseA * cellVis * (0.35 + 0.5 * cellInfo.phase);
        if (ca <= 0.03) continue;
        const bx = x0 + pad + c * cell + 1.2;
        const by = y0 + pad + r * cell + 1.2;
        g.data([bx, by, cell - 2.4, cell - 2.4], cellInfo.col, ca, 0);
      }
    }
  }
}

/** Deterministic precomputed non-Gaussian bimodal twin-crescent cloud (normalized to zero mean, identity cov). */
export type CloudPt = {x0: number; y0: number; ex: number; ey: number; side: 0 | 1};

export function makeBimodalCloud(count: number, seed: number): CloudPt[] {
  const rng = makeRng(seed);
  const raw: {x: number; y: number; ex: number; ey: number; side: 0 | 1}[] = [];
  for (let i = 0; i < count; i++) {
    const side: 0 | 1 = i % 2 === 0 ? 0 : 1;
    const angle = (rng() - 0.5) * Math.PI * 0.92;
    const rad = 1.25 + randn(rng) * 0.12;
    let x: number;
    let y: number;
    if (side === 0) {
      x = Math.cos(angle) * rad - 0.42;
      y = Math.sin(angle) * rad + 0.25;
    } else {
      x = -Math.cos(angle) * rad + 0.42;
      y = -Math.sin(angle) * rad - 0.25;
    }
    raw.push({x, y, ex: randn(rng), ey: randn(rng), side});
  }
  // Center and whiten to exact sample covariance = I so Cov(x_0) = I is literally true!
  let mx = 0;
  let my = 0;
  for (const p of raw) {
    mx += p.x;
    my += p.y;
  }
  mx /= count;
  my /= count;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const p of raw) {
    const dx = p.x - mx;
    const dy = p.y - my;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  sxx /= count;
  syy /= count;
  sxy /= count;
  // Cholesky L of [[sxx, sxy], [sxy, syy]] -> L = [[l11, 0], [l21, l22]]
  const l11 = Math.sqrt(Math.max(1e-6, sxx));
  const l21 = sxy / l11;
  const l22 = Math.sqrt(Math.max(1e-6, syy - l21 * l21));

  return raw.map(p => {
    const dx = p.x - mx;
    const dy = p.y - my;
    const wx = dx / l11;
    const wy = (dy - l21 * wx) / l22;
    return {x0: wx, y0: wy, ex: p.ex, ey: p.ey, side: p.side};
  });
}
