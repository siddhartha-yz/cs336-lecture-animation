// Shared True 3B1B v4 geometric primitives for CS229-L16 Act 6 (100% pure English, zero glass/clutter).
import {Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

/** Evaluate a point on a cubic Bezier curve at parameter t in [0, 1]. */
export function evalCubic(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
  ];
}

/** Crisp animated vector padlock whose shackle smoothly lifts and opens as unlockT goes 0 -> 1. */
export function drawPadlock(
  g: Stage,
  cx: number,
  cy: number,
  scale: number,
  unlockT: number,
  color: string,
  a: number,
  glow = 8,
): void {
  if (a <= 0.01) return;
  const u = ease(unlockT);
  const bw = 44 * scale;
  const bh = 34 * scale;
  const bx = cx - bw * 0.5;
  const by = cy - bh * 0.2;

  // Shackle U-arch lifts vertically and pivots smoothly open on the right hinge
  const r = 14 * scale;
  const lift = u * 13 * scale;
  const swing = u * 0.52;
  const hingeX = cx + r;
  const hingeY = by - lift;
  const shacklePts: Point[] = [];
  const segs = 16;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    let lx: number;
    let ly: number;
    if (f < 0.25) {
      // Left leg
      const s = f / 0.25;
      lx = -r;
      ly = mix(2 * scale, -10 * scale, s);
    } else if (f <= 0.75) {
      // Semicircular top arch
      const th = mix(Math.PI, 0, (f - 0.25) / 0.5);
      lx = Math.cos(th) * r;
      ly = -10 * scale - Math.sin(th) * r;
    } else {
      // Right leg
      const s = (f - 0.75) / 0.25;
      lx = r;
      ly = mix(-10 * scale, 2 * scale, s);
    }
    // Pivot around right base (r, 0) when unlocking
    const dx = lx - r;
    const dy = ly;
    const cs = Math.cos(swing);
    const sn = Math.sin(swing);
    const rx = dx * cs - dy * sn;
    const ry = dx * sn + dy * cs;
    shacklePts.push([hingeX + rx, hingeY + ry]);
  }
  g.path(shacklePts, color, 4.2 * scale, a, false, false, glow);

  // Solid outlined lock body with subtle inner gradient and keyhole
  g.gradRect([bx, by, bw, bh], P.bg, color, {
    dir: 'y',
    line: color,
    st: 2.6 * scale,
    a: a * 0.92,
    glow: glow * 0.6,
    main: false,
  });
  g.dot(cx, by + bh * 0.44, 4.2 * scale, P.bg, a, false, 0);
  g.line([cx, by + bh * 0.48, cx, by + bh * 0.74], P.bg, 3.2 * scale, a, false, false);
}

/** Clean 3B1B weight matrix lattice with smooth deterministic cell illumination. */
export function drawWeightLattice(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  cols: number,
  rows: number,
  {
    baseColor = P.blue,
    activeColor = P.gold,
    mixT = 0,
    wavePhase = 0,
    waveStrength = 0,
    a = 1,
    main = true,
  }: {
    baseColor?: string;
    activeColor?: string;
    mixT?: number;
    wavePhase?: number;
    waveStrength?: number;
    a?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.01) return;
  const u = ease(mixT);
  const pad = 16;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;
  const cw = innerW / cols;
  const ch = innerH / rows;
  const gap = Math.min(7, cw * 0.16, ch * 0.16);

  // Outer frame crossfades smoothly from baseColor to activeColor
  if (1 - u > 0.01) {
    g.rect([x, y, w, h], baseColor, 2.4, a * (1 - u), main, false, 6);
  }
  if (u > 0.01) {
    g.rect([x, y, w, h], activeColor, 2.8, a * u, main, false, 10);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Deterministic pseudo-weight pattern
      const hVal = ((r * 7 + c * 13 + 5) % 11) / 10;
      const diag = (r / Math.max(1, rows - 1) + c / Math.max(1, cols - 1)) * 0.5;
      const dist = Math.abs(diag - wavePhase);
      const pulse = waveStrength > 0 ? Math.max(0, 1 - dist * 3.8) * waveStrength : 0;
      const cellAlpha = a * (0.24 + 0.42 * hVal + 0.34 * pulse);
      const bx = x + pad + c * cw + gap * 0.5;
      const by = y + pad + r * ch + gap * 0.5;
      const bw = cw - gap;
      const bh = ch - gap;

      if (1 - u > 0.01) {
        g.data([bx, by, bw, bh], baseColor, clamp(cellAlpha * (1 - u)), 0);
      }
      if (u > 0.01) {
        g.data([bx, by, bw, bh], activeColor, clamp(cellAlpha * u), pulse > 0.35 ? 8 * pulse : 0);
      }
    }
  }
}

/** Crisp horizontal bracket/brace spanning [x0, x1] at y, pointing 'up' or 'down'. */
export function drawHorizontalBrace(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  dir: 'up' | 'down',
  color: string,
  a: number,
  st = 2.2,
  main = false,
): void {
  if (a <= 0.01 || x1 <= x0 + 8) return;
  const s = dir === 'down' ? 1 : -1;
  const xm = (x0 + x1) * 0.5;
  const hook = 10 * s;
  const tip = 18 * s;
  g.path(
    [
      [x0, y],
      [x0, y + hook],
      [xm - 12, y + hook],
      [xm, y + tip],
      [xm + 12, y + hook],
      [x1, y + hook],
      [x1, y],
    ],
    color,
    st,
    a,
    main,
    false,
    0,
  );
}

/** Sleek non-glass token tile with subtle dark-velvet gradient and crisp vector LaTeX symbol. */
export function drawTokenTile(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  latex: string,
  {
    accent = P.cyan,
    textColor = P.white,
    fillAlpha = 0.24,
    lineAlpha = 0.92,
    a = 1,
    size = 28,
    write = 1,
    glow = 0,
    main = true,
  }: {
    accent?: string;
    textColor?: string;
    fillAlpha?: number;
    lineAlpha?: number;
    a?: number;
    size?: number;
    write?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.01) return;
  g.gradRect([x, y, w, h], accent, P.bg, {
    dir: 'y',
    line: accent,
    st: 1.8,
    a: a * fillAlpha,
    glow: 0,
    main,
  });
  g.rect([x, y, w, h], accent, 2.2, a * lineAlpha, main, false, glow);
  if (latex && write > 0.005) {
    g.tex(latex, x + w * 0.5, y + h * 0.5, size, 'formula', {
      color: textColor,
      a,
      write,
      glow: glow * 0.5,
    });
  }
}

/** Glowing traveling signal bead along a cubic Bezier curve. */
export function drawBezierPulse(
  g: Stage,
  p0: Point,
  c1: Point,
  c2: Point,
  p1: Point,
  t: number,
  color: string,
  a: number,
  r = 6,
): void {
  if (a <= 0.01 || t <= 0 || t >= 1) return;
  const edgeFade = Math.sin(clamp(t) * Math.PI);
  const [px, py] = evalCubic(p0, c1, c2, p1, clamp(t));
  g.dot(px, py, r, color, a * edgeFade, false, 12);
  g.dot(px, py, r * 0.42, P.white, a * edgeFade * 0.85, false, 0);
}
