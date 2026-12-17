// Shared pure-English True 3B1B v4 geometry helpers for CS229 L15 Act 2.
import {Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {type Cam3D, type Vec3} from '../../cinema3d';

/** Semantic marker for LaTeX strings passed to g.tex() through variables/arrays. */
export const tex = (s: string): string => s;

/** Clean framed stage box (no g.glass, pure crisp border + subtle dark gradient fill). */
export function drawStageBox(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  borderColor: string,
  {
    a = 1,
    st = 2.2,
    glow = 0,
    fill = P.bg,
    fill2,
    dashed = false,
    main = true,
  }: {
    a?: number;
    st?: number;
    glow?: number;
    fill?: string;
    fill2?: string;
    dashed?: boolean;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  if (fill2) {
    g.gradRect([x, y, w, h], fill, fill2, {dir: 'y', line: borderColor, st, a, glow, main});
  } else {
    g.rect([x, y, w, h], borderColor, st, a, main, dashed, glow);
  }
}

/** Crisp 3D projected arrow from pA to pB with subtle 2D arrowhead. */
export function drawArrow3D(
  g: Stage,
  cam: Cam3D,
  pA: Vec3,
  pB: Vec3,
  color: string,
  {
    st = 2.6,
    a = 1,
    t = 1,
    glow = 0,
    arrow = true,
    main = true,
  }: {
    st?: number;
    a?: number;
    t?: number;
    glow?: number;
    arrow?: boolean;
    main?: boolean;
  } = {},
): Point | null {
  const u = clamp(t);
  if (a <= 0.005 || u <= 0.01) return null;
  const tip: Vec3 = [
    mix(pA[0], pB[0], u),
    mix(pA[1], pB[1], u),
    mix(pA[2], pB[2], u),
  ];
  const sA = cam.project(pA);
  const sB = cam.project(tip);
  if (!sA.visible || !sB.visible) return null;
  g.line([sA.x, sA.y, sB.x, sB.y], color, st, a, arrow && u > 0.35, main, false, glow);
  return [sB.x, sB.y];
}

/** Crisp token chip on the sequence rail (pure geometric outline + LaTeX symbol). */
export function drawTokenNode(
  g: Stage,
  cx: number,
  cy: number,
  w: number,
  h: number,
  latex: string,
  color: string,
  {
    a = 1,
    size = 30,
    glow = 0,
    fillAlpha = 0.16,
    main = true,
  }: {
    a?: number;
    size?: number;
    glow?: number;
    fillAlpha?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const x = cx - w * 0.5;
  const y = cy - h * 0.5;
  if (fillAlpha > 0) {
    g.poly(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      {fill: color, line: color, st: 2.2, a, fillAlpha, glow, main},
    );
  } else {
    g.rect([x, y, w, h], color, 2.2, a, main, false, glow);
  }
  g.tex(latex, cx, cy, size, 'formula', {color: P.white, a, write: 1});
}

/** Sleek segmented row-vector bar representing an embedding e_{x_t} in R^{1 x d}. */
export function drawEmbeddingStrip(
  g: Stage,
  cx: number,
  cy: number,
  w: number,
  h: number,
  color: string,
  seed: number,
  {
    cells = 6,
    a = 1,
    glow = 0,
    main = true,
  }: {
    cells?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const cw = w / cells;
  for (let i = 0; i < cells; i++) {
    const hash = Math.abs(Math.sin((seed + 1) * 12.9898 + (i + 1) * 78.233));
    const cellA = a * mix(0.28, 0.88, hash);
    g.data([x0 + i * cw + 1.5, y0 + 1.5, cw - 3, h - 3], color, cellA, i === seed % cells ? glow : 0);
  }
  g.rect([x0, y0, w, h], color, 1.8, a * 0.95, main, false, glow * 0.5);
}

/** Mini vertical categorical histogram representing a |V|-way distribution. */
export function drawMiniHistogram(
  g: Stage,
  cx: number,
  bottomY: number,
  w: number,
  maxH: number,
  probs: readonly number[],
  color: string,
  {
    a = 1,
    grow = 1,
    highlightIdx = -1,
    highlightColor = P.gold,
    glow = 0,
    main = true,
  }: {
    a?: number;
    grow?: number;
    highlightIdx?: number;
    highlightColor?: string;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  const gProg = ease(grow);
  if (a <= 0.005 || gProg <= 0.01) return;
  const x0 = cx - w * 0.5;
  g.line([x0 - 8, bottomY, x0 + w + 8, bottomY], P.gloss, 2, a * 0.85, false, main);
  const n = probs.length;
  const gap = 5;
  const bw = (w - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    const bh = Math.max(4, probs[i] * maxH * gProg);
    const bx = x0 + i * (bw + gap);
    const isHi = i === highlightIdx;
    const col = isHi ? highlightColor : color;
    const barA = a * (isHi ? 0.98 : 0.72);
    g.data([bx, bottomY - bh, bw, bh], col, barA, isHi ? Math.max(8, glow) : glow * 0.4);
  }
}

/** Tall slender vertical logit column bar showing signed positive/negative cells. */
export function drawLogitColumn(
  g: Stage,
  cx: number,
  cy: number,
  w: number,
  h: number,
  seed: number,
  accentColor: string,
  {
    a = 1,
    glow = 0,
    main = true,
  }: {
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const x0 = cx - w * 0.5;
  const y0 = cy - h * 0.5;
  const rows = 8;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    const v = Math.sin((seed + 1) * 4.3 + r * 2.1);
    const col = v >= 0 ? accentColor : P.coral;
    const mag = 0.25 + 0.65 * Math.abs(v);
    g.data([x0 + 3, y0 + r * rh + 2, (w - 6) * mag, rh - 4], col, a * 0.82, 0);
  }
  g.rect([x0, y0, w, h], accentColor, 2.0, a, main, false, glow);
}
