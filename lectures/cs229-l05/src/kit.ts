// Shared True 3B1B v4 Visual Toolkit (100% VISUAL_CONSTITUTION_v4 compliant).
// Zero PPT headers, zero bottom banners, zero idle camera drift, zero g.glass() cards, zero write-floor stalls.
import {Clock, Stage, clamp, ease, mix, type Point, type TextRole} from './stage';
import {approxTextWidth} from './instruments';
import {PALETTE as P} from './theme/palette';
import {W} from './timeline';

export const SAFE = Object.freeze({
  left: 48,
  right: W - 48, // 1872
  top: 48,
  bottom: 868, // hard clearance above y=890 subtitle band
  subTop: 890,
  cx: 960,
  cy: 445,
});

// ---------------------------------------------------------------------------
// 1. Temporal choreography helpers (zero static write-floors, smooth easing)
// ---------------------------------------------------------------------------

/** Resolve a named cue frame from Clock (throws if unknown cue). */
export function cueFrame(b: Clock, cue: string): number {
  const f = b.row.cues[cue];
  if (f === undefined) throw Error(`${b.row.id}: unknown cue ${cue}`);
  return f;
}

/** Smooth 0 -> 1 ramp starting at a named cue (+ optional frame offset) over `dur` frames. */
export function on(b: Clock, cue: string, dur = 36, offset = 0): number {
  return ease((b.frame - (cueFrame(b, cue) + offset)) / Math.max(1, dur));
}

/** Smooth 1 -> 0 fade starting at a named cue (+ optional frame offset) over `dur` frames. */
export function off(b: Clock, cue: string, dur = 30, offset = 0): number {
  return 1 - on(b, cue, dur, offset);
}

/** Smooth 0 -> 1 ramp starting at an absolute frame inside the scene. */
export function onAt(b: Clock, startFrame: number, dur = 36): number {
  return ease((b.frame - startFrame) / Math.max(1, dur));
}

/** Smooth 1 -> 0 fade starting at an absolute frame inside the scene. */
export function offAt(b: Clock, startFrame: number, dur = 30): number {
  return 1 - onAt(b, startFrame, dur);
}

/** Smooth visibility window [startFrame, endFrame] with symmetric/custom fades. */
export function windowAt(
  b: Clock,
  startFrame: number,
  endFrame: number,
  fadeIn = 26,
  fadeOut = 26,
): number {
  return onAt(b, startFrame, fadeIn) * offAt(b, endFrame - fadeOut, fadeOut);
}

/**
 * Strictly mutually exclusive phase handoff (Hard Ban #7):
 * Outgoing reaches exact 0 at t=0.44, brief black breath [0.44..0.56], incoming rises [0.56..1].
 * Guarantees ZERO ghost overlap when replacing an equation or label in-place.
 */
export function phaseSwap(t: number): readonly [outA: number, inA: number] {
  const u = clamp(t);
  return [1 - ease(u / 0.44), ease((u - 0.56) / 0.44)];
}

/**
 * Smooth dual-layer color crossfade (Hard Ban #6):
 * Never flip shape color with a 1-frame ternary; paint old color at a1 and new color at a2.
 */
export function crossfade(t: number): readonly [a1: number, a2: number] {
  const u = ease(t);
  return [1 - u, u];
}

/**
 * Zero-jitter camera helper (3B1B v4 standard):
 * Idle sine-wave micro-oscillation is permanently disabled (`ampScale = 0`, `ampY = 0`)
 * so Skia font hinting and 1px strokes NEVER shimmer on static/reading frames.
 * Only applies a camera transform when an explicit non-identity transition is active.
 */
export function breatheCam(
  g: Stage,
  _b: Clock,
  {
    scale = 1,
    dx = 0,
    dy = 0,
    ampScale: _ampScale = 0,
    ampY: _ampY = 0,
    periodSec: _periodSec = 14,
    pivot = [960, 445] as [number, number],
  } = {},
): void {
  if (Math.abs(scale - 1) > 1e-6 || Math.abs(dx) > 1e-6 || Math.abs(dy) > 1e-6) {
    g.camera(scale, dx, dy, pivot);
  }
}

// ---------------------------------------------------------------------------
// 2. Measured typography & understated floating bilingual anchors
// ---------------------------------------------------------------------------

/** Clamps horizontal placement using approxTextWidth so labels never clip past SAFE bounds. */
export function safeText(
  g: Stage,
  value: string,
  x: number,
  y: number,
  size: number,
  role: TextRole,
  opts: {
    color?: string;
    a?: number;
    align?: 'left' | 'center' | 'right';
    font?: 'serif' | 'math' | 'mono' | 'symbol';
    rise?: number;
    weight?: 400 | 700;
    minX?: number;
    maxX?: number;
  } = {},
): void {
  const {align = 'center', minX = SAFE.left, maxX = SAFE.right, ...rest} = opts;
  const w = approxTextWidth(value, size);
  let cx = x;
  if (align === 'left') cx = Math.max(minX, Math.min(maxX - w, x));
  else if (align === 'right') cx = Math.max(minX + w, Math.min(maxX, x));
  else cx = Math.max(minX + w * 0.5, Math.min(maxX - w * 0.5, x));
  const cy = Math.min(SAFE.bottom - size * 0.65, Math.max(SAFE.top, y));
  g.text(value, cx, cy, size, role, {...rest, align});
}

/**
 * @deprecated Forbidden for bottom banners and prose anchors under True 3B1B v4
 * (`VISUAL_CONSTITUTION_v4.md` / `[V4-TEXT-CLUTTER]`).
 * New v4 scenes MUST rely on pure geometry, `g.tex(...)` math, and sparse 2–4 char labels
 * instead of bottom `English · 中文` banners. Retained solely for legacy scene compatibility.
 */
export function bilingualAnchor(
  g: Stage,
  en: string,
  zh: string,
  x: number,
  y: number,
  a = 1,
  {
    size = 24,
    enColor = P.white as string,
    zhColor = P.gloss as string,
    align = 'center' as 'left' | 'center' | 'right',
    gap = 14,
    weight = 400 as 400 | 700,
  }: {
    size?: number;
    enColor?: string;
    zhColor?: string;
    align?: 'left' | 'center' | 'right';
    gap?: number;
    weight?: 400 | 700;
  } = {},
): void {
  if (a <= 0) return;
  const wEn = approxTextWidth(en, size);
  const wZh = approxTextWidth(zh, size);
  const total = wEn + gap * 2 + wZh;
  const cx =
    align === 'left'
      ? x + total * 0.5
      : align === 'right'
        ? x - total * 0.5
        : x;
  const clampedCx = Math.max(SAFE.left + total * 0.5, Math.min(SAFE.right - total * 0.5, cx));
  const dotX = clampedCx + (wEn - wZh) * 0.5;
  const cy = Math.min(SAFE.bottom - size * 0.65, y);

  g.text(en, dotX - gap, cy, size, 'anchor', {color: enColor, a, align: 'right', weight});
  g.text('·', dotX, cy, size, 'gloss', {color: P.axis, a: a * 0.9, align: 'center'});
  g.text(zh, dotX + gap, cy, size, 'gloss', {color: zhColor, a, align: 'left'});
}

// ---------------------------------------------------------------------------
// 3. 2D Mathematical Coordinate Stage & 3B1B Geometric Primitives
// ---------------------------------------------------------------------------

export type Axes2D = {
  x0: number;
  y0: number; // bottom (yMin) in screen pixels
  x1: number;
  y1: number; // top (yMax) in screen pixels
  xRange: readonly [number, number];
  yRange: readonly [number, number];
  px: (x: number) => number;
  py: (y: number) => number;
};

export function createAxes2D(cfg: {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  xRange: readonly [number, number];
  yRange: readonly [number, number];
}): Axes2D {
  const {x0, y0, x1, y1, xRange, yRange} = cfg;
  const [xa, xb] = xRange;
  const [ya, yb] = yRange;
  return {
    x0,
    y0,
    x1,
    y1,
    xRange,
    yRange,
    px: (x: number) => mix(x0, x1, (x - xa) / (xb - xa)),
    py: (y: number) => mix(y0, y1, (y - ya) / (yb - ya)),
  };
}

export type DrawAxes2DOpts = {
  a?: number;
  xAxisAlpha?: number;
  yAxisAlpha?: number;
  yGrow?: number; // 0..1 vertical axis growth from y0 toward y1
  xTicks?: readonly number[];
  yTicks?: readonly number[];
  xFmt?: (v: number) => string;
  yFmt?: (v: number) => string;
  gridAlpha?: number;
  axisColor?: string;
  xGlowColor?: string;
  yGlowColor?: string;
  xGlow?: number;
  yGlow?: number;
  main?: boolean;
};

export function drawAxes2D(g: Stage, ax: Axes2D, opts: DrawAxes2DOpts = {}): void {
  const {
    a = 1,
    xAxisAlpha = 1,
    yAxisAlpha = 1,
    yGrow = 1,
    xTicks = [],
    yTicks = [],
    xFmt = (v: number) => String(v),
    yFmt = (v: number) => String(v),
    gridAlpha = 0.14,
    axisColor = P.gloss,
    xGlowColor,
    yGlowColor,
    xGlow = 0,
    yGlow = 0,
    main = true,
  } = opts;
  if (a <= 0) return;

  const xa = a * clamp(xAxisAlpha);
  const ya = a * clamp(yAxisAlpha);
  const yg = clamp(yGrow);
  const yTop = mix(ax.y0, ax.y1, yg);

  // Subtle dark-velvet gridlines (never loud full-screen decoration)
  if (gridAlpha > 0 && xa > 0 && ya > 0 && yg > 0.05) {
    const ga = a * gridAlpha * Math.min(xAxisAlpha, yAxisAlpha) * yg;
    for (const xt of xTicks) {
      const sx = ax.px(xt);
      if (sx > ax.x0 + 4 && sx <= ax.x1 + 1) {
        g.line([sx, ax.y0, sx, yTop], P.axis, 1, ga, false, false);
      }
    }
    for (const yt of yTicks) {
      const sy = ax.py(yt);
      if (sy < ax.y0 - 4 && sy >= yTop - 1) {
        g.line([ax.x0, sy, ax.x1, sy], P.axis, 1, ga, false, false);
      }
    }
  }

  // X-axis & ticks
  if (xa > 0) {
    g.line([ax.x0, ax.y0, ax.x1 + 18, ax.y0], axisColor, 2.4, xa, true, main);
    if (xGlowColor && xGlow > 0) {
      g.line([ax.x0, ax.y0, ax.x1 + 18, ax.y0], xGlowColor, 3.2, xa * clamp(xGlow), true, false, false, 12);
    }
    for (const xt of xTicks) {
      const sx = ax.px(xt);
      g.line([sx, ax.y0 - 5, sx, ax.y0 + 6], axisColor, 1.8, xa * 0.85, false, false);
      g.text(xFmt(xt), sx, ax.y0 + 27, 21, 'number', {color: P.gloss, a: xa * 0.9});
    }
  }

  // Y-axis & ticks
  if (ya > 0 && yg > 0.02) {
    g.line([ax.x0, ax.y0, ax.x0, yTop - 16 * yg], axisColor, 2.4, ya, yg > 0.25, main);
    if (yGlowColor && yGlow > 0) {
      g.line([ax.x0, ax.y0, ax.x0, yTop - 16 * yg], yGlowColor, 3.2, ya * clamp(yGlow), yg > 0.25, false, false, 12);
    }
    for (const yt of yTicks) {
      const sy = ax.py(yt);
      if (sy >= yTop - 2) {
        g.line([ax.x0 - 6, sy, ax.x0 + 5, sy], axisColor, 1.8, ya * 0.85, false, false);
        g.text(yFmt(yt), ax.x0 - 16, sy, 21, 'number', {color: P.gloss, a: ya * 0.9, align: 'right'});
      }
    }
  }
}

/** Iconic 3B1B luminous data point: glowing colored disc + bright subtle core. */
export function drawGlowDot(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {a = 1, glow = 10, core = P.white, coreRatio = 0.34, main = false}: {
    a?: number;
    glow?: number;
    core?: string;
    coreRatio?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || r <= 0.1) return;
  g.dot(x, y, r, color, a, main, glow);
  if (coreRatio > 0) {
    g.dot(x, y, r * coreRatio, core, a * 0.72, false, 0);
  }
}

/** Crisp vector hollow circle `O` drawn as a closed path (smoothly anti-aliased & scalable). */
export function drawRing(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {st = 3.2, a = 1, glow = 8, segs = 28, main = false}: {
    st?: number;
    a?: number;
    glow?: number;
    segs?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || r <= 0.4) return;
  const pts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    pts.push([x + Math.cos(th) * r, y + Math.sin(th) * r]);
  }
  g.path(pts, color, st, a, main, false, glow);
}

/** Crisp vector diagonal cross `×` drawn as two rounded strokes. */
export function drawCross(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  {st = 3.4, a = 1, glow = 8, main = false}: {
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || r <= 0.4) return;
  const d = r * 0.78;
  g.line([x - d, y - d, x + d, y + d], color, st, a, false, main, false, glow);
  g.line([x + d, y - d, x - d, y + d], color, st, a, false, main, false, glow);
}

/** Smoothly animated continuous curve from left to right (pure floating-point endpoint, zero snap). */
export function drawCurve2D(
  g: Stage,
  ax: Axes2D,
  fn: (x: number) => number,
  {
    steps = 96,
    color = P.cyan,
    st = 3.6,
    a = 1,
    t = 1,
    glow = 10,
    dashed = false,
    xMin = ax.xRange[0],
    xMax = ax.xRange[1],
    main = true,
  }: {
    steps?: number;
    color?: string;
    st?: number;
    a?: number;
    t?: number;
    glow?: number;
    dashed?: boolean;
    xMin?: number;
    xMax?: number;
    main?: boolean;
  } = {},
): void {
  const u = clamp(t);
  if (a <= 0 || u <= 0.004) return;
  const xEnd = mix(xMin, xMax, u);
  const pts: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const xv = mix(xMin, xEnd, f);
    const yv = fn(xv);
    const sy = ax.py(yv);
    if (sy >= ax.y1 - 12 && sy <= ax.y0 + 12) {
      pts.push([ax.px(xv), Math.max(SAFE.top, Math.min(SAFE.bottom, sy))]);
    }
  }
  if (pts.length >= 2) {
    g.path(pts, color, st, a, main, dashed, glow);
  }
}

/** Vertical + optional horizontal golden readout probe on a 2D plot. */
export function drawProbe2D(
  g: Stage,
  ax: Axes2D,
  xVal: number,
  yVal: number,
  {
    a = 1,
    vProgress = 1,
    hProgress = 0,
    color = P.gold,
    glow = 10,
    dashed = true,
  }: {
    a?: number;
    vProgress?: number;
    hProgress?: number;
    color?: string;
    glow?: number;
    dashed?: boolean;
  } = {},
): void {
  if (a <= 0) return;
  const sx = ax.px(xVal);
  const sy = ax.py(yVal);
  const vp = clamp(vProgress);
  const hp = clamp(hProgress);
  if (vp > 0.01) {
    const curY = mix(ax.y0, sy, vp);
    g.line([sx, ax.y0, sx, curY], color, 2.4, a * 0.9, false, false, dashed, glow * 0.6);
    g.dot(sx, ax.y0, 5.5, color, a, false, glow * 0.5);
  }
  if (hp > 0.01) {
    const curX = mix(sx, ax.x0, hp);
    g.line([sx, sy, curX, sy], color, 2.4, a * 0.9, false, false, dashed, glow * 0.6);
    if (hp > 0.85) {
      g.dot(ax.x0, sy, 5.5, color, a * ease((hp - 0.85) / 0.15), false, glow * 0.5);
    }
  }
  if (vp > 0.9) {
    const da = a * ease((vp - 0.9) / 0.1);
    drawRing(g, sx, sy, 11, color, {st: 2.6, a: da, glow});
    g.dot(sx, sy, 4.5, P.white, da, false, glow * 0.5);
  }
}

/** Crisp mathematical square bracket (`[` or `]`) for column vectors & matrices. */
export function drawBracket(
  g: Stage,
  x: number,
  y0: number,
  y1: number,
  side: 'left' | 'right',
  {color = P.white, st = 2.6, a = 1, hook = 16, glow = 0, main = true}: {
    color?: string;
    st?: number;
    a?: number;
    hook?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0) return;
  const dx = side === 'left' ? hook : -hook;
  g.path(
    [
      [x + dx, y0],
      [x, y0],
      [x, y1],
      [x + dx, y1],
    ],
    color,
    st,
    a,
    main,
    false,
    glow,
  );
}
