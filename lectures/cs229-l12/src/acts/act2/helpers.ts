// Shared deterministic geometric primitives for CS229-L12 Act 2 (True 3B1B v4).
import {Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

/** Deterministic PRNG in [0, 1) for reproducible noise point clouds & pixel grids. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic Box-Muller standard normal pair. */
export function randnPair(rng: () => number): [number, number] {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  const r = Math.sqrt(-2 * Math.log(u1));
  const th = 2 * Math.PI * u2;
  return [r * Math.cos(th), r * Math.sin(th)];
}

/** Draw a smooth Gaussian bell curve with optional soft translucent polygon fill. */
export function drawGaussianBell(
  g: Stage,
  cx: number,
  baseY: number,
  sigmaPx: number,
  peakH: number,
  color: string,
  {
    a = 1,
    st = 3.2,
    fillAlpha = 0.2,
    glow = 8,
    spanSigma = 3.4,
    steps = 64,
    main = true,
    dashed = false,
  }: {
    a?: number;
    st?: number;
    fillAlpha?: number;
    glow?: number;
    spanSigma?: number;
    steps?: number;
    main?: boolean;
    dashed?: boolean;
  } = {},
): void {
  if (a <= 0.005 || peakH <= 0.5 || sigmaPx <= 1) return;
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const z = mix(-spanSigma, spanSigma, i / steps);
    const x = cx + z * sigmaPx;
    const y = baseY - peakH * Math.exp(-0.5 * z * z);
    pts.push([x, y]);
  }
  if (fillAlpha > 0) {
    const polyPts: Point[] = [[pts[0][0], baseY], ...pts, [pts[pts.length - 1][0], baseY]];
    g.poly(polyPts, {fill: color, a: a * fillAlpha, fillAlpha: 1, main: false});
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

/** Draw a crisp crystalline mechanical gear (pure vector path, zero glass/boxes). */
export function drawGear(
  g: Stage,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  teeth: number,
  angle: number,
  color: string,
  {a = 1, st = 2.4, glow = 6, main = true}: {a?: number; st?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  const pts: Point[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const th0 = angle + i * step;
    const th1 = th0 + step * 0.22;
    const th2 = th0 + step * 0.34;
    const th3 = th0 + step * 0.66;
    const th4 = th0 + step * 0.78;
    pts.push([cx + Math.cos(th0) * rInner, cy + Math.sin(th0) * rInner]);
    pts.push([cx + Math.cos(th1) * rInner, cy + Math.sin(th1) * rInner]);
    pts.push([cx + Math.cos(th2) * rOuter, cy + Math.sin(th2) * rOuter]);
    pts.push([cx + Math.cos(th3) * rOuter, cy + Math.sin(th3) * rOuter]);
    pts.push([cx + Math.cos(th4) * rInner, cy + Math.sin(th4) * rInner]);
  }
  pts.push(pts[0]);
  g.path(pts, color, st, a, main, false, glow);
  // Inner hub ring + spokes
  const hubR = rInner * 0.42;
  const hub: Point[] = [];
  for (let i = 0; i <= 24; i++) {
    const th = (i / 24) * Math.PI * 2;
    hub.push([cx + Math.cos(th) * hubR, cy + Math.sin(th) * hubR]);
  }
  g.path(hub, color, st * 0.85, a * 0.85, false, false, 0);
  for (let k = 0; k < 4; k++) {
    const th = angle + (k * Math.PI) / 2;
    g.line(
      [
        cx + Math.cos(th) * hubR,
        cy + Math.sin(th) * hubR,
        cx + Math.cos(th) * (rInner * 0.92),
        cy + Math.sin(th) * (rInner * 0.92),
      ],
      color,
      st * 0.7,
      a * 0.65,
      false,
      false,
    );
  }
  g.dot(cx, cy, 4.5, color, a, false, glow * 0.5);
}

/** Draw a clean multi-layer neural network synapse graph (nodes + curved/straight weights). */
export function drawNeuralNet(
  g: Stage,
  x0: number,
  x1: number,
  cy: number,
  height: number,
  layerSizes: readonly number[],
  color: string,
  {a = 1, glow = 10, pulse = 0, main = true}: {a?: number; glow?: number; pulse?: number; main?: boolean} = {},
): void {
  if (a <= 0.005 || layerSizes.length < 2) return;
  const layers: Point[][] = [];
  for (let l = 0; l < layerSizes.length; l++) {
    const lx = mix(x0, x1, l / (layerSizes.length - 1));
    const n = layerSizes[l];
    const pts: Point[] = [];
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0.5 : i / (n - 1);
      const ly = cy - height * 0.5 + f * height;
      pts.push([lx, ly]);
    }
    layers.push(pts);
  }
  for (let l = 0; l < layers.length - 1; l++) {
    for (const pA of layers[l]) {
      for (const pB of layers[l + 1]) {
        g.line([pA[0], pA[1], pB[0], pB[1]], color, 1.35, a * 0.34, false, false);
      }
    }
  }
  for (let l = 0; l < layers.length; l++) {
    for (let i = 0; i < layers[l].length; i++) {
      const [nx, ny] = layers[l][i];
      const boost = pulse > 0 ? 1 + 0.35 * pulse : 1;
      g.dot(nx, ny, 7.2 * boost, color, a, main && (l === 0 || l === layers.length - 1), glow * (0.6 + 0.4 * pulse));
      g.dot(nx, ny, 2.8, P.white, a * 0.85, false, 0);
    }
  }
}

/** Draw a crisp horizontal curly/square grouping bracket under or over a range [x0, x1]. */
export function drawHBracket(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  dir: 'up' | 'down',
  color: string,
  {depth = 14, st = 2.4, a = 1, glow = 0, main = true}: {depth?: number; st?: number; a?: number; glow?: number; main?: boolean} = {},
): void {
  if (a <= 0.005 || x1 <= x0 + 4) return;
  const dy = dir === 'down' ? depth : -depth;
  const xm = (x0 + x1) * 0.5;
  g.path(
    [
      [x0, y],
      [x0, y + dy * 0.65],
      [xm - 10, y + dy * 0.65],
      [xm, y + dy],
      [xm + 10, y + dy * 0.65],
      [x1, y + dy * 0.65],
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

/** Smoothly reveal a horizontal bar from left to right. */
export function drawProgressPillBar(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  frac: number,
  fill: string,
  fill2: string,
  a: number,
  glow = 0,
): void {
  if (a <= 0.005) return;
  g.rect([x, y, w, h], P.axis, 1.4, a * 0.55, false);
  const fw = Math.max(0, w * clamp(frac));
  if (fw > 1.5) {
    g.gradRect([x, y, fw, h], fill, fill2, {dir: 'x', line: fill, st: 1.5, a, glow, main: true});
  }
}

/** Evaluate cubic bezier at parameter u in [0, 1]. */
export function evalCubic(p0: Point, c1: Point, c2: Point, p1: Point, u: number): Point {
  const t = clamp(u);
  const m = 1 - t;
  return [
    m * m * m * p0[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t * t * t * p1[0],
    m * m * m * p0[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t * t * t * p1[1],
  ];
}

/** Smooth ease-in-out with zero overshoot, clamped cleanly to [0, 1]. */
export function ramp(frame: number, start: number, dur: number): number {
  return ease((frame - start) / Math.max(1, dur));
}
