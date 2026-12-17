// Shared True 3B1B v4 geometric primitives for CS229-L16 Act 5 (In-Context Learning & Zero-Shot Prompting).
import {Stage, clamp, ease, mix, type Point} from '../../stage';
import {drawGlowDot} from '../../kit';
import {PALETTE as P} from '../../theme/palette';

export function bezierPt(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - clamp(t);
  const v = clamp(t);
  const u2 = u * u;
  const v2 = v * v;
  return [
    u2 * u * p0[0] + 3 * u2 * v * c1[0] + 3 * u * v2 * c2[0] + v2 * v * p1[0],
    u2 * u * p0[1] + 3 * u2 * v * c1[1] + 3 * u * v2 * c2[1] + v2 * v * p1[1],
  ];
}

export function drawFlowBeads(
  g: Stage,
  p0: Point,
  c1: Point,
  c2: Point,
  p1: Point,
  phase: number,
  color: string,
  {count = 3, r = 5.5, a = 1, glow = 12}: {count?: number; r?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.01) return;
  for (let i = 0; i < count; i++) {
    const raw = (phase + i / count) % 1;
    const t = raw < 0 ? raw + 1 : raw;
    const edgeFade = ease(t / 0.14) * ease((1 - t) / 0.14);
    const pt = bezierPt(p0, c1, c2, p1, t);
    drawGlowDot(g, pt[0], pt[1], r, color, {a: a * edgeFade, glow});
  }
}

export function drawFramePanel(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  {
    borderColor = P.axis,
    accentColor = P.cyan,
    a = 1,
    st = 1.6,
    tick = 16,
    main = true,
    dashed = false,
    glow = 0,
  }: {
    borderColor?: string;
    accentColor?: string;
    a?: number;
    st?: number;
    tick?: number;
    main?: boolean;
    dashed?: boolean;
    glow?: number;
  } = {},
): void {
  if (a <= 0.01) return;
  g.rect([x, y, w, h], borderColor, st, a * 0.72, main, dashed, glow);
  if (tick > 0 && !dashed) {
    const t = Math.min(tick, w * 0.25, h * 0.25);
    const ca = a * 0.92;
    g.path([[x, y + t], [x, y], [x + t, y]], accentColor, st + 0.6, ca, false, false, glow * 0.6);
    g.path([[x + w - t, y], [x + w, y], [x + w, y + t]], accentColor, st + 0.6, ca, false, false, glow * 0.6);
    g.path([[x, y + h - t], [x, y + h], [x + t, y + h]], accentColor, st + 0.6, ca, false, false, glow * 0.6);
    g.path([[x + w - t, y + h], [x + w, y + h], [x + w, y + h - t]], accentColor, st + 0.6, ca, false, false, glow * 0.6);
  }
}

export function drawLlmCore(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  {
    color = P.cyan,
    color2 = P.blue,
    a = 1,
    layers = 5,
    glow = 10,
    formula = 'p_{\\theta}',
    formulaSize = 38,
    formulaColor = P.white,
    write = 1,
    subLabel,
    subColor = P.lightCyan,
    pulse = 0,
  }: {
    color?: string;
    color2?: string;
    a?: number;
    layers?: number;
    glow?: number;
    formula?: string;
    formulaSize?: number;
    formulaColor?: string;
    write?: number;
    subLabel?: string;
    subColor?: string;
    pulse?: number;
  } = {},
): void {
  if (a <= 0.01) return;
  g.gradRect([x, y, w, h], color2, color, {
    dir: 'y',
    line: color,
    st: 2.2,
    a: a * 0.22,
    glow: glow * (0.7 + 0.3 * clamp(pulse)),
    main: true,
  });
  drawFramePanel(g, x, y, w, h, {
    borderColor: color,
    accentColor: color,
    a,
    st: 2.0,
    tick: 18,
    main: true,
    glow: glow * 0.5,
  });

  // Layered Transformer horizontal bands inside core
  const padX = Math.max(18, w * 0.09);
  const topY = y + h * 0.16;
  const botY = y + h * 0.84;
  for (let i = 0; i < layers; i++) {
    const f = layers > 1 ? i / (layers - 1) : 0.5;
    const ly = mix(topY, botY, f);
    const bandA = a * (0.28 + 0.24 * Math.exp(-Math.pow((f - clamp(pulse)) * 2.8, 2)));
    g.line([x + padX, ly, x + w - padX, ly], color, 1.5, bandA, false, false);
    g.dot(x + padX, ly, 3.2, color, bandA * 1.1, false);
    g.dot(x + w - padX, ly, 3.2, color, bandA * 1.1, false);
  }

  // Center mathematical identity
  const cy = subLabel ? y + h * 0.44 : y + h * 0.50;
  if (formula) {
    g.tex(formula, x + w * 0.5, cy, formulaSize, 'formula', {
      color: formulaColor,
      a,
      write,
      glow: glow * 0.4,
    });
  }
  if (subLabel) {
    g.text(subLabel, x + w * 0.5, y + h * 0.74, 22, 'anchor', {
      color: subColor,
      a: a * 0.92,
      weight: 700,
    });
  }
}

export function drawPadlock(
  g: Stage,
  cx: number,
  cy: number,
  scale = 1,
  {
    color = P.cyan,
    a = 1,
    locked = 1,
    glow = 10,
  }: {color?: string; a?: number; locked?: number; glow?: number} = {},
): void {
  if (a <= 0.01) return;
  const bw = 38 * scale;
  const bh = 30 * scale;
  const bx = cx - bw * 0.5;
  const by = cy - bh * 0.2;
  const sr = 12 * scale;
  const lift = mix(10 * scale, 0, ease(locked));

  // Shackle U-arch
  const pts: Point[] = [];
  const shackleBot = by + 2 * scale - lift;
  const archCy = by - 11 * scale - lift;
  pts.push([cx - sr, shackleBot]);
  for (let i = 0; i <= 14; i++) {
    const th = Math.PI + (i / 14) * Math.PI;
    pts.push([cx + Math.cos(th) * sr, archCy + Math.sin(th) * sr]);
  }
  pts.push([cx + sr, by + 2 * scale]);
  g.path(pts, color, 3.2 * scale, a, false, false, glow * 0.7);

  // Body
  g.gradRect([bx, by, bw, bh], color, P.blue, {
    dir: 'y',
    line: color,
    st: 2.2 * scale,
    a: a * 0.34,
    glow: glow * 0.6,
    main: false,
  });
  g.rect([bx, by, bw, bh], color, 2.4 * scale, a, false, false, glow * 0.4);
  g.dot(cx, by + bh * 0.44, 3.8 * scale, P.white, a, false, glow * 0.4);
  g.line([cx, by + bh * 0.48, cx, by + bh * 0.76], P.white, 2.4 * scale, a * 0.95);
}

export function drawTokenChip(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  {
    fillAlpha = 0.24,
    a = 1,
    st = 2.0,
    glow = 0,
    main = true,
    dashed = false,
  }: {
    fillAlpha?: number;
    a?: number;
    st?: number;
    glow?: number;
    main?: boolean;
    dashed?: boolean;
  } = {},
): void {
  if (a <= 0.01) return;
  if (!dashed && fillAlpha > 0) {
    g.gradRect([x, y, w, h], color, P.bg, {
      dir: 'y',
      line: color,
      st,
      a: a * fillAlpha,
      glow: glow * 0.5,
      main,
    });
  }
  g.rect([x, y, w, h], color, st, a, main, dashed, glow);
}

export function drawBracketH(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  dir: 'up' | 'down',
  {
    color = P.gloss,
    st = 2.2,
    a = 1,
    hook = 14,
    tip = 10,
    glow = 0,
  }: {color?: string; st?: number; a?: number; hook?: number; tip?: number; glow?: number} = {},
): void {
  if (a <= 0.01 || x1 <= x0 + 4) return;
  const s = dir === 'down' ? 1 : -1;
  const mid = (x0 + x1) * 0.5;
  g.path(
    [
      [x0, y - s * hook],
      [x0, y],
      [mid - tip, y],
      [mid, y + s * tip],
      [mid + tip, y],
      [x1, y],
      [x1, y - s * hook],
    ],
    color,
    st,
    a,
    false,
    false,
    glow,
  );
}

export function drawCrossOut(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {st = 3.2, a = 1, glow = 8}: {st?: number; a?: number; glow?: number} = {},
): void {
  if (a <= 0.01) return;
  g.line([cx - r, cy - r, cx + r, cy + r], color, st, a, false, false, false, glow);
  g.line([cx + r, cy - r, cx - r, cy + r], color, st, a, false, false, false, glow);
}

/** Smooth horizontal curly-like pointer brace along a vertical span. */
export function drawBracketV(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  side: 'left' | 'right',
  {
    color = P.cyan,
    st = 2.4,
    a = 1,
    hook = 14,
    tip = 10,
    glow = 6,
  }: {color?: string; st?: number; a?: number; hook?: number; tip?: number; glow?: number} = {},
): void {
  if (a <= 0.01 || y1 <= y0 + 4) return;
  const s = side === 'left' ? -1 : 1;
  const mid = (y0 + y1) * 0.5;
  g.path(
    [
      [x - s * hook, y0],
      [x, y0],
      [x, mid - tip],
      [x + s * tip, mid],
      [x, mid + tip],
      [x, y1],
      [x - s * hook, y1],
    ],
    color,
    st,
    a,
    false,
    false,
    glow,
  );
}
