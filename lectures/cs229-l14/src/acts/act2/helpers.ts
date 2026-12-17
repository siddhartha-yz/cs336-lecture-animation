// Bespoke True 3B1B v4 geometric primitives for CS229-L14 Act 2 (100% PALETTE compliant, zero CJK).
import {clamp, ease, mix, type Point, type Stage} from '../../stage';
import {crossfade, drawGlowDot, drawRing} from '../../kit';
import {drawCurve3D, type Cam3D, type Vec3} from '../../cinema3d';
import {PALETTE as P} from '../../theme/palette';

/** Deterministic pseudo-random number in [0, 1). */
export function hash01(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Smooth 3D unit vector normalization. */
export function norm3(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

/** Spherical linear interpolation between two unit 3D vectors. */
export function slerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  const ua = norm3(a);
  const ub = norm3(b);
  const dot = Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1] + ua[2] * ub[2]));
  const omega = Math.acos(dot);
  if (omega < 1e-4) {
    return norm3([mix(ua[0], ub[0], t), mix(ua[1], ub[1], t), mix(ua[2], ub[2], t)]);
  }
  const so = Math.sin(omega);
  const wa = Math.sin((1 - t) * omega) / so;
  const wb = Math.sin(t * omega) / so;
  return [wa * ua[0] + wb * ub[0], wa * ua[1] + wb * ub[1], wa * ua[2] + wb * ub[2]];
}

/** Subtle architectural corner-tick stage frame (clean 3B1B geometry, zero PPT box). */
export function drawStageFrame(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  a: number,
  {tick = 24, color = P.axis, grid = false, main = true}: {
    tick?: number;
    color?: string;
    grid?: boolean;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.004) return;
  if (grid) {
    const cols = 6;
    const rows = 4;
    for (let i = 1; i < cols; i++) {
      const gx = mix(x0, x1, i / cols);
      g.line([gx, y0, gx, y1], P.axis, 1, a * 0.14, false, false);
    }
    for (let j = 1; j < rows; j++) {
      const gy = mix(y0, y1, j / rows);
      g.line([x0, gy, x1, gy], P.axis, 1, a * 0.14, false, false);
    }
  }
  // Faint hairline border + crisp corner brackets
  g.rect([x0, y0, x1 - x0, y1 - y0], color, 1.1, a * 0.28, main);
  const cs: [Point, Point, Point][] = [
    [[x0, y0 + tick], [x0, y0], [x0 + tick, y0]],
    [[x1 - tick, y0], [x1, y0], [x1, y0 + tick]],
    [[x1, y1 - tick], [x1, y1], [x1 - tick, y1]],
    [[x0 + tick, y1], [x0, y1], [x0, y1 - tick]],
  ];
  for (const pts of cs) {
    g.path(pts, P.gloss, 2.2, a * 0.65, main);
  }
}

/** Helical elastic attraction spring between two 2D points. */
export function drawSpring(
  g: Stage,
  p0: Point,
  p1: Point,
  {
    coils = 7,
    amp = 10,
    color = P.green,
    st = 2.4,
    a = 1,
    t = 1,
    glow = 8,
    lead = 14,
    main = false,
  }: {
    coils?: number;
    amp?: number;
    color?: string;
    st?: number;
    a?: number;
    t?: number;
    glow?: number;
    lead?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.004 || u <= 0.01) return;
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return;
  const ux = dx / dist;
  const uy = dy / dist;
  const nx = -uy;
  const ny = ux;
  const effLead = Math.min(lead, dist * 0.22);
  const bodyLen = Math.max(0, dist - 2 * effLead);
  const effAmp = Math.min(amp, bodyLen * 0.18);
  const steps = Math.max(16, coils * 8);
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const frac = (i / steps) * u;
    const s = frac * dist;
    let offset = 0;
    if (s > effLead && s < dist - effLead && bodyLen > 1) {
      const bf = (s - effLead) / bodyLen;
      const env = Math.sin(Math.min(1, bf * 6) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - bf) * 6) * Math.PI * 0.5);
      offset = Math.sin(bf * coils * Math.PI * 2) * effAmp * env;
    }
    pts.push([p0[0] + ux * s + nx * offset, p0[1] + uy * s + ny * offset]);
  }
  g.path(pts, color, st, a, main, false, glow);
}

/** Opposing repulsion arrows radiating outward from midpoint between p0 and p1. */
export function drawRepelPair(
  g: Stage,
  p0: Point,
  p1: Point,
  {
    color = P.coral,
    st = 2.8,
    a = 1,
    t = 1,
    glow = 10,
    gap = 16,
    pad = 22,
    main = false,
  }: {
    color?: string;
    st?: number;
    a?: number;
    t?: number;
    glow?: number;
    gap?: number;
    pad?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0.004 || u <= 0.01) return;
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const dist = Math.hypot(dx, dy);
  if (dist < gap * 2 + pad * 2 + 8) return;
  const ux = dx / dist;
  const uy = dy / dist;
  const mx = (p0[0] + p1[0]) * 0.5;
  const my = (p0[1] + p1[1]) * 0.5;
  const halfLen = (dist * 0.5 - gap - pad) * u;
  if (halfLen < 6) return;
  // Left/toward-p0 arrow
  g.line(
    [mx - ux * gap, my - uy * gap, mx - ux * (gap + halfLen), my - uy * (gap + halfLen)],
    color,
    st,
    a,
    true,
    main,
    false,
    glow,
  );
  // Right/toward-p1 arrow
  g.line(
    [mx + ux * gap, my + uy * gap, mx + ux * (gap + halfLen), my + uy * (gap + halfLen)],
    color,
    st,
    a,
    true,
    main,
    false,
    glow,
  );
  // Subtle opposing wave ticks at center
  const nx = -uy;
  const ny = ux;
  g.line([mx - nx * 8, my - ny * 8, mx + nx * 8, my + ny * 8], color, 1.8, a * 0.65, false, false, false, glow * 0.5);
}

/** Dashed elliptical contour ring. */
export function drawEllipseContour(
  g: Stage,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  {st = 2, a = 0.7, dashed = true, segs = 48, glow = 0, main = false}: {
    st?: number;
    a?: number;
    dashed?: boolean;
    segs?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.004 || rx <= 1 || ry <= 1) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([cx + Math.cos(th) * rx, cy + Math.sin(th) * ry]);
  }
  g.path(pts, color, st, a, main, dashed, glow);
}

/** Minimalist geometric Cat silhouette glyph (crisp ears + face + whiskers). */
export function drawCatGlyph(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a = 1,
  glow = 6,
): void {
  if (a <= 0.004 || r <= 1) return;
  const pts: Point[] = [
    [cx - r * 0.78, cy - r * 0.15],
    [cx - r * 0.85, cy - r * 0.95],
    [cx - r * 0.25, cy - r * 0.55],
    [cx + r * 0.25, cy - r * 0.55],
    [cx + r * 0.85, cy - r * 0.95],
    [cx + r * 0.78, cy - r * 0.15],
    [cx + r * 0.58, cy + r * 0.62],
    [cx, cy + r * 0.82],
    [cx - r * 0.58, cy + r * 0.62],
  ];
  g.poly(pts, {fill: color, line: P.white, st: 1.4, a, fillAlpha: 0.26, glow, main: false});
  g.dot(cx - r * 0.28, cy - r * 0.04, Math.max(1.8, r * 0.1), P.white, a * 0.9);
  g.dot(cx + r * 0.28, cy - r * 0.04, Math.max(1.8, r * 0.1), P.white, a * 0.9);
  // Whiskers
  g.line([cx - r * 0.36, cy + r * 0.28, cx - r * 0.96, cy + r * 0.18], color, 1.3, a * 0.75);
  g.line([cx - r * 0.36, cy + r * 0.36, cx - r * 0.92, cy + r * 0.44], color, 1.3, a * 0.75);
  g.line([cx + r * 0.36, cy + r * 0.28, cx + r * 0.96, cy + r * 0.18], color, 1.3, a * 0.75);
  g.line([cx + r * 0.36, cy + r * 0.36, cx + r * 0.92, cy + r * 0.44], color, 1.3, a * 0.75);
}

/** Minimalist geometric Airplane glyph. */
export function drawAirplaneGlyph(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a = 1,
  glow = 6,
): void {
  if (a <= 0.004 || r <= 1) return;
  const pts: Point[] = [
    [cx + r * 0.95, cy],
    [cx + r * 0.15, cy - r * 0.20],
    [cx - r * 0.18, cy - r * 0.92],
    [cx - r * 0.42, cy - r * 0.92],
    [cx - r * 0.24, cy - r * 0.18],
    [cx - r * 0.78, cy - r * 0.12],
    [cx - r * 0.96, cy - r * 0.42],
    [cx - r * 0.96, cy + r * 0.42],
    [cx - r * 0.78, cy + r * 0.12],
    [cx - r * 0.24, cy + r * 0.18],
    [cx - r * 0.42, cy + r * 0.92],
    [cx - r * 0.18, cy + r * 0.92],
    [cx + r * 0.15, cy + r * 0.20],
  ];
  g.poly(pts, {fill: color, line: P.white, st: 1.3, a, fillAlpha: 0.28, glow, main: false});
}

/** Minimalist geometric Building glyph. */
export function drawBuildingGlyph(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a = 1,
  glow = 6,
): void {
  if (a <= 0.004 || r <= 1) return;
  const w = r * 1.1;
  const h = r * 1.65;
  g.gradRect([cx - w * 0.5, cy - h * 0.5, w, h], color, P.bg, {dir: 'y', line: color, st: 1.8, a: a * 0.85, glow, main: false});
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      const wx = cx - w * 0.26 + col * w * 0.34;
      const wy = cy - h * 0.34 + row * h * 0.24;
      g.data([wx, wy, w * 0.18, h * 0.14], P.white, a * 0.55);
    }
  }
}

/**
 * Crisp geometric vector photograph used in s12 / s13 / s16:
 * Features stylized twin mountains, golden sun, horizon, and a geometric cat figure.
 * Supports sub-region crop (normalized [u0, v0, u1, v1]), continuous horizontal mirror flipT,
 * Gaussian blur halos (blurT), additive noise speckles (noiseT), and color-shift/grayscale (grayT).
 */
export function drawVectorPhoto(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  {
    a = 1,
    borderColor = P.gloss as string,
    crop = [0, 0, 1, 1] as readonly [number, number, number, number],
    flipT = 0,
    blurT = 0,
    noiseT = 0,
    grayT = 0,
    variant = 'cat' as 'cat' | 'building',
    main = true,
  }: {
    a?: number;
    borderColor?: string;
    crop?: readonly [number, number, number, number];
    flipT?: number;
    blurT?: number;
    noiseT?: number;
    grayT?: number;
    variant?: 'cat' | 'building';
    main?: boolean;
  } = {},
): void {
  if (a <= 0.004) return;
  const [u0, v0, u1, v1] = crop;
  const uw = Math.max(0.05, u1 - u0);
  const vh = Math.max(0.05, v1 - v0);
  const flipScale = mix(1, -1, ease(flipT));

  // Map normalized scene coordinate (su, sv) in [0,1]^2 through crop + continuous mirror flip into [x,x+w] x [y,y+h]
  const mapPt = (su: number, sv: number): Point => {
    const cu = (su - u0) / uw;
    const cv = (sv - v0) / vh;
    const fu = 0.5 + (cu - 0.5) * flipScale;
    const px = Math.max(x + 3, Math.min(x + w - 3, x + fu * w));
    const py = Math.max(y + 3, Math.min(y + h - 3, y + cv * h));
    return [px, py];
  };
  const inCrop = (su: number, sv: number, pad = 0.02): boolean =>
    su >= u0 - pad && su <= u1 + pad && sv >= v0 - pad && sv <= v1 + pad;

  const [colA, grayA] = crossfade(grayT);

  // Subtle dark canvas backing frame
  g.rect([x, y, w, h], borderColor, 2.2, a, main);

  const drawLayer = (dxOff: number, dyOff: number, layerAlpha: number) => {
    const pt = (su: number, sv: number): Point => {
      const [px, py] = mapPt(su, sv);
      return [
        Math.max(x + 3, Math.min(x + w - 3, px + dxOff)),
        Math.max(y + 3, Math.min(y + h - 3, py + dyOff)),
      ];
    };

    if (variant === 'cat') {
      // Sun in upper-right (su=0.74, sv=0.25)
      if (inCrop(0.74, 0.25, 0.16)) {
        const [sx, sy] = pt(0.74, 0.25);
        const sr = Math.min(w, h) * (0.11 / Math.sqrt(uw * vh)) * 0.72;
        const clampedR = Math.min(sr, Math.min(sx - x - 4, x + w - sx - 4, sy - y - 4, y + h - sy - 4));
        if (clampedR > 3) {
          if (colA > 0.01) g.dot(sx, sy, clampedR, P.gold, layerAlpha * colA * 0.9, false, 10 * colA);
          if (grayA > 0.01) g.dot(sx, sy, clampedR, P.gloss, layerAlpha * grayA * 0.75, false, 0);
        }
      }

      // Twin mountain ridge across middle
      const ridge: Point[] = [
        pt(0.02, 0.76),
        pt(0.24, 0.40),
        pt(0.46, 0.66),
        pt(0.68, 0.34),
        pt(0.98, 0.76),
      ];
      if (colA > 0.01) {
        g.poly(ridge, {fill: P.blue, line: P.lightCyan, st: 1.8, a: layerAlpha * colA, fillAlpha: 0.24, main: false});
      }
      if (grayA > 0.01) {
        g.poly(ridge, {fill: P.axis, line: P.gloss, st: 1.8, a: layerAlpha * grayA, fillAlpha: 0.22, main: false});
      }

      // Horizon ground band
      const [hx0, hy0] = pt(0.02, 0.76);
      const [hx1, hy1] = pt(0.98, 0.76);
      if (colA > 0.01) g.line([hx0, hy0, hx1, hy1], P.green, 2.0, layerAlpha * colA * 0.75);
      if (grayA > 0.01) g.line([hx0, hy0, hx1, hy1], P.gloss, 2.0, layerAlpha * grayA * 0.65);

      // Stylized geometric Cat in foreground center (su in [0.24, 0.68], sv in [0.36, 0.88])
      const catHead: Point[] = [
        pt(0.32, 0.54),
        pt(0.30, 0.34),
        pt(0.42, 0.44),
        pt(0.54, 0.44),
        pt(0.66, 0.34),
        pt(0.64, 0.54),
        pt(0.58, 0.72),
        pt(0.48, 0.78),
        pt(0.38, 0.72),
      ];
      if (colA > 0.01) {
        g.poly(catHead, {fill: P.cyan, line: P.white, st: 2.0, a: layerAlpha * colA, fillAlpha: 0.34, glow: 6, main: false});
      }
      if (grayA > 0.01) {
        g.poly(catHead, {fill: P.gloss, line: P.white, st: 2.0, a: layerAlpha * grayA, fillAlpha: 0.28, main: false});
      }
      // Cat eyes
      for (const ex of [0.41, 0.55]) {
        if (inCrop(ex, 0.56, 0.04)) {
          const [epx, epy] = pt(ex, 0.56);
          const er = Math.max(2.5, Math.min(w, h) * 0.025);
          if (colA > 0.01) g.dot(epx, epy, er, P.gold, layerAlpha * colA);
          if (grayA > 0.01) g.dot(epx, epy, er, P.white, layerAlpha * grayA);
        }
      }
      // Whiskers
      const whisk: [number, number, number, number][] = [
        [0.37, 0.64, 0.22, 0.61],
        [0.37, 0.68, 0.23, 0.71],
        [0.59, 0.64, 0.74, 0.61],
        [0.59, 0.68, 0.73, 0.71],
      ];
      for (const [x1, y1, x2, y2] of whisk) {
        const pA = pt(x1, y1);
        const pB = pt(x2, y2);
        if (colA > 0.01) g.line([pA[0], pA[1], pB[0], pB[1]], P.lightCyan, 1.6, layerAlpha * colA * 0.85);
        if (grayA > 0.01) g.line([pA[0], pA[1], pB[0], pB[1]], P.gloss, 1.6, layerAlpha * grayA * 0.75);
      }
    } else {
      // Geometric architectural skyline (image z)
      const b1: Point[] = [pt(0.14, 0.88), pt(0.14, 0.34), pt(0.42, 0.34), pt(0.42, 0.88)];
      const b2: Point[] = [pt(0.46, 0.88), pt(0.46, 0.18), pt(0.82, 0.18), pt(0.82, 0.88)];
      g.poly(b1, {fill: P.coral, line: P.orange, st: 1.8, a: layerAlpha, fillAlpha: 0.32, main: false});
      g.poly(b2, {fill: P.orange, line: P.coral, st: 1.8, a: layerAlpha, fillAlpha: 0.26, main: false});
      // Geometric airplane crossing sky
      const [ax, ay] = pt(0.28, 0.20);
      drawAirplaneGlyph(g, ax, ay, Math.min(w, h) * 0.11, P.gold, layerAlpha * 0.9, 4);
      // Window grid ticks
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 2; c++) {
          const [wx, wy] = pt(0.55 + c * 0.14, 0.30 + r * 0.16);
          g.dot(wx, wy, Math.max(2.5, Math.min(w, h) * 0.026), P.gold, layerAlpha * 0.8);
        }
      }
    }
  };

  // Gaussian blur effect via soft concentric multi-pass offset halos
  const bt = ease(blurT);
  if (bt > 0.02) {
    const rad = bt * 6.5;
    const dirs: Point[] = [
      [rad, 0], [-rad, 0], [0, rad], [0, -rad],
      [rad * 0.7, rad * 0.7], [-rad * 0.7, -rad * 0.7],
    ];
    for (const [ox, oy] of dirs) {
      drawLayer(ox, oy, a * bt * 0.20);
    }
    drawLayer(0, 0, a * mix(1, 0.72, bt));
  } else {
    drawLayer(0, 0, a);
  }

  // Additive Gaussian noise speckles (deterministic)
  const nt = ease(noiseT);
  if (nt > 0.02) {
    const count = 34;
    for (let i = 0; i < count; i++) {
      const nx = x + 8 + hash01(i * 13.7 + 1) * (w - 16);
      const ny = y + 8 + hash01(i * 29.3 + 7) * (h - 16);
      const nr = 1.6 + hash01(i * 5.1) * 2.2;
      const col = i % 3 === 0 ? P.white : i % 3 === 1 ? P.gold : P.lightCyan;
      g.dot(nx, ny, nr, col, a * nt * 0.72);
    }
  }
}

/** Sleek 3B1B geometric neural encoder prism (`\phi_\theta`). */
export function drawEncoderPrism(
  g: Stage,
  cx: number,
  cy: number,
  w: number,
  h: number,
  color: string,
  {a = 1, pulseT = 0, glow = 8, main = true}: {
    a?: number;
    pulseT?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.004) return;
  const hw = w * 0.5;
  const hh = h * 0.5;
  const taper = hh * 0.22;
  const pts: Point[] = [
    [cx - hw, cy - hh],
    [cx + hw, cy - hh + taper],
    [cx + hw, cy + hh - taper],
    [cx - hw, cy + hh],
  ];
  g.poly(pts, {fill: color, fill2: P.bg, line: color, st: 2.4, a, fillAlpha: 0.26, glow, main});

  // Internal layer depth ribs
  for (let i = 1; i <= 3; i++) {
    const f = i / 4;
    const lx = mix(cx - hw, cx + hw, f);
    const lhh = mix(hh, hh - taper, f) - 8;
    g.line([lx, cy - lhh, lx, cy + lhh], color, 1.3, a * 0.35);
  }
  // Optional travelling signal pulse wave inside prism
  if (pulseT > 0.01 && pulseT < 0.99) {
    const px = mix(cx - hw + 10, cx + hw - 10, pulseT);
    const phh = mix(hh, hh - taper, pulseT) - 10;
    const pa = Math.sin(pulseT * Math.PI);
    g.line([px, cy - phh, px, cy + phh], P.white, 2.8, a * pa * 0.85, false, false, false, 12);
  }

  g.tex('\\phi_\\theta', cx, cy, 34, 'formula', {color: P.white, a, align: 'center'});
}

/** Luminous 3D hypersphere wireframe S^{d-1} rendered via cinema3d.ts. */
export function drawHypersphere3D(
  g: Stage,
  cam: Cam3D,
  radius: number,
  {
    a = 1,
    color = P.blue,
    equatorColor = P.cyan,
    main = true,
  }: {
    a?: number;
    color?: string;
    equatorColor?: string;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.004) return;
  const segs = 56;
  // Equator
  const eqPts: Vec3[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    eqPts.push([Math.cos(th) * radius, Math.sin(th) * radius, 0]);
  }
  drawCurve3D(g, cam, eqPts, equatorColor, {st: 2.1, a: a * 0.72, main, glow: 5});

  // Latitude rings
  for (const latDeg of [-45, 45]) {
    const lat = (latDeg * Math.PI) / 180;
    const r = Math.cos(lat) * radius;
    const z = Math.sin(lat) * radius;
    const ring: Vec3[] = [];
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      ring.push([Math.cos(th) * r, Math.sin(th) * r, z]);
    }
    drawCurve3D(g, cam, ring, color, {st: 1.2, a: a * 0.32, dashed: true, main: false});
  }

  // Longitude meridians
  for (let m = 0; m < 4; m++) {
    const phi = (m / 4) * Math.PI;
    const cp = Math.cos(phi);
    const sp = Math.sin(phi);
    const mer: Vec3[] = [];
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      mer.push([Math.cos(th) * cp * radius, Math.cos(th) * sp * radius, Math.sin(th) * radius]);
    }
    drawCurve3D(g, cam, mer, color, {st: 1.35, a: a * 0.36, main: m < 2 && main});
  }
}

/** Great-circle geodesic curve on a 3D sphere of given radius. */
export function drawGeodesic3D(
  g: Stage,
  cam: Cam3D,
  u: Vec3,
  v: Vec3,
  radius: number,
  color: string,
  {st = 3.0, a = 1, t = 1, dashed = false, glow = 8, lift = 1.01, main = false}: {
    st?: number;
    a?: number;
    t?: number;
    dashed?: boolean;
    glow?: number;
    lift?: number;
    main?: boolean;
  } = {},
): void {
  const prog = clamp(t);
  if (a <= 0.004 || prog <= 0.01) return;
  const steps = 28;
  const pts: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const f = (i / steps) * prog;
    const p = slerp3(u, v, f);
    pts.push([p[0] * radius * lift, p[1] * radius * lift, p[2] * radius * lift]);
  }
  drawCurve3D(g, cam, pts, color, {st, a, dashed, glow, main});
}

/** Projected 3D luminous node with depth-scaled radius. */
export function drawNode3D(
  g: Stage,
  cam: Cam3D,
  p: Vec3,
  baseR: number,
  color: string,
  {a = 1, glow = 12, main = false}: {a?: number; glow?: number; main?: boolean} = {},
): {x: number; y: number; depth: number; visible: boolean; r: number} {
  const pr = cam.project(p);
  const r = baseR * Math.max(0.65, Math.min(1.4, 5.4 / Math.max(1.5, pr.depth)));
  if (pr.visible && a > 0.004) {
    drawGlowDot(g, pr.x, pr.y, r, color, {a, glow, main});
  }
  return {...pr, r};
}

export {drawGlowDot, drawRing};
