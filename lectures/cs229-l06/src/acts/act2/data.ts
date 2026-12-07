// Shared deterministic datasets and Refined 3B1B Cinema v3 geometric helpers for CS229-L06 Act 2.
import {Stage, clamp, ease, mix, type Point} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import type {Vec3} from '../../cinema3d';

export type Sample2D = {
  readonly x1: number;
  readonly x2: number;
  readonly y: 1 | -1;
};

/**
 * Deterministic nonlinear ring dataset shared across l06_18 (2D linear failure)
 * and l06_19 (3D paraboloid feature lift z = x1^2 + x2^2).
 */
export const RING_SAMPLES: readonly Sample2D[] = (() => {
  const pts: Sample2D[] = [];
  // 16 inner positive points (r in [0.20, 0.86], well inside r = 1.215)
  for (let i = 0; i < 16; i++) {
    const th = i * 2.3999632297 + 0.25;
    const frac = (i + 0.5) / 16;
    const r = 0.20 + 0.64 * Math.sqrt(frac);
    const x1 = r * Math.cos(th) * 1.06;
    const x2 = r * Math.sin(th) * 0.94;
    pts.push({x1, x2, y: 1});
  }
  // 22 outer negative points (r in [1.46, 1.92], cleanly above z = 0.62 once lifted)
  for (let i = 0; i < 22; i++) {
    const th = (i / 22) * Math.PI * 2 + 0.14 * Math.sin(i * 1.9);
    const r = 1.50 + 0.36 * (0.5 + 0.5 * Math.sin(i * 2.7 + 0.4));
    const x1 = r * Math.cos(th) * 1.05;
    const x2 = r * Math.sin(th) * 0.96;
    pts.push({x1, x2, y: -1});
  }
  return pts;
})();

/** Paraboloid vertical elevation z = 0.42 * (x1^2 + x2^2) used in l06_19. */
export const paraboloidZ = (x1: number, x2: number): number => 0.42 * (x1 * x1 + x2 * x2);

/** Separating plane height zCut = 0.62 -> intersects paraboloid at r = sqrt(0.62 / 0.42) ≈ 1.215. */
export const LIFT_ZCUT = 0.62;
export const LIFT_RCUT = Math.sqrt(LIFT_ZCUT / 0.42);

/** Deterministic 32-bin vocabulary count profile for l06_16 Laplace +1 lift demonstration. */
export const VOCAB_COUNTS: readonly number[] = [
  14, 9, 0, 22, 6, 0, 11, 4,
  18, 0, 7, 13, 3, 0, 16, 8,
  0, 5, 19, 10, 0, 12, 4, 0,
  9, 15, 0, 6, 11, 0, 7, 13,
];

export type EmbedWord = {
  readonly word: string;
  readonly pair: 0 | 1 | 2;
  readonly color: string;
  readonly isoSlot: readonly [number, number];
  readonly vec3: Vec3;
  readonly labelDx: number;
  readonly labelDy: number;
};

/** Exact lecture word pairs for l06_18 (one/two, mother/father, London/Tokyo). */
export const EMBED_WORDS: readonly EmbedWord[] = [
  {word: 'one', pair: 0, color: P.cyan, isoSlot: [230, 245], vec3: [-1.25, 0.92, 1.15], labelDx: -48, labelDy: -18},
  {word: 'two', pair: 0, color: P.cyan, isoSlot: [580, 245], vec3: [-0.68, 1.25, 1.38], labelDx: 48, labelDy: 20},
  {word: 'mother', pair: 1, color: P.gold, isoSlot: [230, 425], vec3: [1.02, 0.78, -0.35], labelDx: -12, labelDy: -30},
  {word: 'father', pair: 1, color: P.gold, isoSlot: [580, 425], vec3: [1.46, 0.36, -0.68], labelDx: 12, labelDy: 32},
  {word: 'London', pair: 2, color: P.purple, isoSlot: [230, 605], vec3: [-0.68, -1.25, -0.88], labelDx: -16, labelDy: -28},
  {word: 'Tokyo', pair: 2, color: P.purple, isoSlot: [580, 605], vec3: [-0.08, -1.02, -1.18], labelDx: 16, labelDy: 30},
];

/** Clean horizontal mathematical brace (dir = 1 points down, -1 points up). */
export function drawBraceH(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  dir: 1 | -1,
  color: string,
  {a = 1, depth = 14, st = 2.2, glow = 6, main = false}: {
    a?: number;
    depth?: number;
    st?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0 || x1 <= x0 + 8) return;
  const xm = (x0 + x1) * 0.5;
  const yMid = y + dir * depth;
  const yTip = y + dir * (depth + 9);
  const c = Math.min(18, (x1 - x0) * 0.14);
  const pts: Point[] = [
    [x0, y],
    [x0 + c * 0.35, yMid],
    [xm - c, yMid],
    [xm, yTip],
    [xm + c, yMid],
    [x1 - c * 0.35, yMid],
    [x1, y],
  ];
  g.path(pts, color, st, a, main, false, glow);
}

/** Smoothly animated vector diagonal strike-through slash. */
export function drawStrike(
  g: Stage,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  t: number,
  {a = 1, st = 3.2, glow = 10, main = false}: {a?: number; st?: number; glow?: number; main?: boolean} = {},
): void {
  const u = ease(t);
  if (a <= 0 || u <= 0.01) return;
  g.line([x0, y0, mix(x0, x1, u), mix(y0, y1, u)], color, st, a, false, main, false, glow);
}

/** Smoothly animated vector checkmark centered near (cx, cy). */
export function drawCheckMark(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  t: number,
  {a = 1, st = 3.4, glow = 10, main = false}: {a?: number; st?: number; glow?: number; main?: boolean} = {},
): void {
  const u = ease(t);
  if (a <= 0 || u <= 0.01) return;
  const p0: Point = [cx - r * 0.72, cy + r * 0.04];
  const p1: Point = [cx - r * 0.18, cy + r * 0.58];
  const p2: Point = [cx + r * 0.82, cy - r * 0.54];
  const seg1 = clamp(u / 0.38);
  const seg2 = clamp((u - 0.38) / 0.62);
  const pts: Point[] = [p0, [mix(p0[0], p1[0], seg1), mix(p0[1], p1[1], seg1)]];
  if (seg2 > 0.01) {
    pts.push([mix(p1[0], p2[0], seg2), mix(p1[1], p2[1], seg2)]);
  }
  g.path(pts, color, st, a, main, false, glow);
}

/** Sleek 3B1B geometric architectural arch portal for l06_20 SVM roadmap. */
export function drawArchPortal(
  g: Stage,
  cx: number,
  baseY: number,
  halfW: number,
  height: number,
  color: string,
  {
    fill2,
    a = 1,
    fillAlpha = 0.12,
    st = 2.8,
    glow = 12,
    main = true,
  }: {
    fill2?: string;
    a?: number;
    fillAlpha?: number;
    st?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0) return;
  const springY = baseY - height * 0.54;
  const archR = height - height * 0.54;
  const pts: Point[] = [[cx - halfW, baseY], [cx - halfW, springY]];
  const segs = 28;
  for (let i = 1; i < segs; i++) {
    const th = Math.PI - (i / segs) * Math.PI;
    pts.push([cx + Math.cos(th) * halfW, springY - Math.sin(th) * archR]);
  }
  pts.push([cx + halfW, springY], [cx + halfW, baseY]);

  if (fillAlpha > 0.005) {
    g.poly(pts, {
      fill: color,
      fill2: fill2 ?? P.bg,
      a,
      fillAlpha,
      st: 0,
      main,
    });
  }
  g.path(pts, color, st, a, main, false, glow);
  // Crisp base floor anchor line
  g.line([cx - halfW - 14, baseY, cx + halfW + 14, baseY], color, st * 0.85, a * 0.85, false, false, false, glow * 0.5);
}

/** Generate points along a 3D horizontal ellipse / circle at height z. */
export function circle3D(radius: number, z: number, segs = 56, rxScale = 1, ryScale = 1): Vec3[] {
  const out: Vec3[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    out.push([radius * rxScale * Math.cos(th), radius * ryScale * Math.sin(th), z]);
  }
  return out;
}

/** Minimal geometric convergence dial for l06_20 turnkey SVM indicator (0 idle jitter). */
export function drawTurnkeyDial(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  t: number,
  {a = 1, main = true}: {a?: number; main?: boolean} = {},
): void {
  const u = ease(t);
  if (a <= 0 || u <= 0.01) return;
  const startAng = Math.PI * 0.85;
  const endAng = Math.PI * 2.15;
  const segs = 32;
  const track: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(startAng, endAng, i / segs);
    track.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(track, P.axis, 2.2, a * 0.65, main, false);

  const activeEnd = mix(startAng, endAng, u);
  const activePts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = mix(startAng, activeEnd, i / segs);
    activePts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
  }
  g.path(activePts, P.green, 3.2, a * 0.95, main, false, 10);

  // Subtle dial ticks
  for (let k = 0; k <= 4; k++) {
    const th = mix(startAng, endAng, k / 4);
    g.line(
      [cx + Math.cos(th) * (r - 6), cy + Math.sin(th) * (r - 6), cx + Math.cos(th) * (r + 3), cy + Math.sin(th) * (r + 3)],
      k === 4 ? P.green : P.gloss,
      1.6,
      a * 0.8,
    );
  }

  // Smoothly swept needle settling at locked convergence angle
  const needleX = cx + Math.cos(activeEnd) * (r * 0.78);
  const needleY = cy + Math.sin(activeEnd) * (r * 0.78);
  g.line([cx, cy, needleX, needleY], P.gold, 2.8, a, false, main, false, 8);
  g.dot(cx, cy, 4.5, P.gold, a, false, 6);
}
