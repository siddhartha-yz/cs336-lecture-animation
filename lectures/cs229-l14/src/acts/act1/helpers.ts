// Pure geometric vector glyphs and 3D primitives for CS229 L14 Act 1 (100% PALETTE compliant, zero CJK).
import {type Cam3D, drawCurve3D, type Vec3} from '../../cinema3d';
import {clamp, mix, type Point, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type ModalityKind = 'image' | 'text' | 'audio' | 'video';

/** Minimalist geometric modality icon (Image grid, Text lines, Audio waveform, Video filmstrip). */
export function drawModalityGlyph(
  g: Stage,
  kind: ModalityKind,
  cx: number,
  cy: number,
  size: number,
  color: string,
  a: number,
  main = true,
): void {
  if (a <= 0.004) return;
  const h = size * 0.5;
  const x0 = cx - h;
  const y0 = cy - h;

  // Crisp hairline frame (no g.glass)
  g.rect([x0, y0, size, size], color, 2.0, a * 0.88, main, false, 6);

  if (kind === 'image') {
    // 4x4 geometric pixel grid with a subtle diagonal mountain/cat intensity pattern
    const pad = size * 0.16;
    const inner = size - pad * 2;
    const step = inner / 4;
    const pat = [
      [0.2, 0.7, 0.2, 0.7],
      [0.3, 0.9, 0.9, 0.9],
      [0.4, 0.8, 0.5, 0.8],
      [0.2, 0.6, 0.7, 0.6],
    ];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const px = x0 + pad + c * step + 1.5;
        const py = y0 + pad + r * step + 1.5;
        const w = step - 3;
        g.data([px, py, w, w], color, a * pat[r][c] * 0.82, 0);
      }
    }
  } else if (kind === 'text') {
    // Editorial horizontal typography bars
    const lens = [0.68, 0.56, 0.72, 0.44];
    for (let i = 0; i < 4; i++) {
      const ly = y0 + size * (0.24 + i * 0.17);
      const lx0 = x0 + size * 0.15;
      const lx1 = lx0 + size * lens[i];
      g.line([lx0, ly, lx1, ly], color, 3.0, a * (i === 0 ? 0.95 : 0.72), false, false, false, 3);
    }
  } else if (kind === 'audio') {
    // Symmetric waveform bar spectrum
    const heights = [0.22, 0.48, 0.76, 0.42, 0.86, 0.60, 0.30];
    const pad = size * 0.15;
    const span = size - pad * 2;
    for (let i = 0; i < heights.length; i++) {
      const bx = x0 + pad + (i / (heights.length - 1)) * span;
      const bh = size * 0.36 * heights[i];
      g.line([bx, cy - bh, bx, cy + bh], color, 3.2, a * 0.9, false, false, false, 4);
    }
  } else {
    // Filmstrip with 3 sequential motion frames and sprockets
    const pad = size * 0.13;
    const fy = cy - size * 0.22;
    const fh = size * 0.44;
    const fw = (size - pad * 2 - 8) / 3;
    for (let i = 0; i < 3; i++) {
      const fx = x0 + pad + i * (fw + 4);
      g.rect([fx, fy, fw, fh], color, 1.5, a * 0.85, false);
      const dx = fx + fw * (0.3 + i * 0.2);
      g.dot(dx, cy, 3.2, color, a * 0.95, false, 4);
    }
    // Top & bottom sprocket ticks
    for (let i = 0; i < 4; i++) {
      const sx = x0 + size * (0.18 + i * 0.21);
      g.line([sx - 3, y0 + size * 0.14, sx + 3, y0 + size * 0.14], color, 2, a * 0.65);
      g.line([sx - 3, y0 + size * 0.86, sx + 3, y0 + size * 0.86], color, 2, a * 0.65);
    }
  }
}

/** Iconic geometric Persian cat head silhouette (crisp 3B1B vector outline + fill). */
export function drawCatGlyph(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a: number,
  glow = 8,
  main = false,
): void {
  if (a <= 0.004 || r <= 1) return;
  const pts: Point[] = [
    [cx - r * 0.72, cy + r * 0.10],
    [cx - r * 0.68, cy - r * 0.88], // left ear tip
    [cx - r * 0.24, cy - r * 0.46],
    [cx + r * 0.24, cy - r * 0.46],
    [cx + r * 0.68, cy - r * 0.88], // right ear tip
    [cx + r * 0.72, cy + r * 0.10],
    [cx + r * 0.48, cy + r * 0.68],
    [cx, cy + r * 0.82],
    [cx - r * 0.48, cy + r * 0.68],
  ];
  g.poly(pts, {fill: color, line: color, st: 2.2, a, fillAlpha: 0.24, glow, main});
  // Crisp geometric eyes & whiskers
  g.dot(cx - r * 0.26, cy + r * 0.04, Math.max(1.8, r * 0.09), P.white, a * 0.92);
  g.dot(cx + r * 0.26, cy + r * 0.04, Math.max(1.8, r * 0.09), P.white, a * 0.92);
  g.line([cx - r * 0.95, cy + r * 0.24, cx - r * 0.50, cy + r * 0.28], color, 1.5, a * 0.75);
  g.line([cx + r * 0.50, cy + r * 0.28, cx + r * 0.95, cy + r * 0.24], color, 1.5, a * 0.75);
}

/** Crisp geometric delta-wing airplane silhouette. */
export function drawAirplaneGlyph(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a: number,
  glow = 8,
  main = false,
): void {
  if (a <= 0.004 || r <= 1) return;
  const pts: Point[] = [
    [cx + r * 0.95, cy],            // nose
    [cx + r * 0.18, cy - r * 0.16],
    [cx - r * 0.20, cy - r * 0.90], // upper wingtip
    [cx - r * 0.44, cy - r * 0.84],
    [cx - r * 0.24, cy - r * 0.16],
    [cx - r * 0.72, cy - r * 0.12],
    [cx - r * 0.92, cy - r * 0.42], // upper tail
    [cx - r * 0.96, cy - r * 0.34],
    [cx - r * 0.84, cy],
    [cx - r * 0.96, cy + r * 0.34],
    [cx - r * 0.92, cy + r * 0.42], // lower tail
    [cx - r * 0.72, cy + r * 0.12],
    [cx - r * 0.24, cy + r * 0.16],
    [cx - r * 0.44, cy + r * 0.84],
    [cx - r * 0.20, cy + r * 0.90], // lower wingtip
    [cx + r * 0.18, cy + r * 0.16],
  ];
  g.poly(pts, {fill: color, line: color, st: 2.0, a, fillAlpha: 0.28, glow, main});
}

/** Crisp geometric bulldog silhouette (broad jaw + folded ears). */
export function drawBulldogGlyph(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a: number,
  glow = 6,
): void {
  if (a <= 0.004 || r <= 1) return;
  const pts: Point[] = [
    [cx - r * 0.82, cy - r * 0.42],
    [cx - r * 0.48, cy - r * 0.68],
    [cx + r * 0.48, cy - r * 0.68],
    [cx + r * 0.82, cy - r * 0.42],
    [cx + r * 0.88, cy + r * 0.26],
    [cx + r * 0.58, cy + r * 0.72],
    [cx - r * 0.58, cy + r * 0.72],
    [cx - r * 0.88, cy + r * 0.26],
  ];
  g.poly(pts, {fill: color, line: color, st: 2.0, a, fillAlpha: 0.24, glow, main: false});
  g.dot(cx - r * 0.28, cy - r * 0.10, Math.max(1.8, r * 0.09), P.white, a * 0.9);
  g.dot(cx + r * 0.28, cy - r * 0.10, Math.max(1.8, r * 0.09), P.white, a * 0.9);
  g.line([cx - r * 0.24, cy + r * 0.34, cx + r * 0.24, cy + r * 0.34], color, 2.0, a * 0.85);
}

/** Crisp geometric fire truck silhouette. */
export function drawFireTruckGlyph(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a: number,
  glow = 6,
): void {
  if (a <= 0.004 || r <= 1) return;
  const body: Point[] = [
    [cx - r * 0.92, cy + r * 0.40],
    [cx - r * 0.92, cy - r * 0.36],
    [cx + r * 0.36, cy - r * 0.36],
    [cx + r * 0.54, cy - r * 0.08],
    [cx + r * 0.92, cy - r * 0.04],
    [cx + r * 0.92, cy + r * 0.40],
  ];
  g.poly(body, {fill: color, line: color, st: 2.0, a, fillAlpha: 0.26, glow, main: false});
  // Ladder line on roof
  g.line([cx - r * 0.82, cy - r * 0.52, cx + r * 0.32, cy - r * 0.52], P.gold, 2.2, a * 0.9);
  // Wheels
  g.dot(cx - r * 0.48, cy + r * 0.52, Math.max(2.5, r * 0.18), P.white, a * 0.9);
  g.dot(cx + r * 0.50, cy + r * 0.52, Math.max(2.5, r * 0.18), P.white, a * 0.9);
}

/** Crisp geometric lock icon for frozen pretrained encoders. */
export function drawPadlockGlyph(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a: number,
): void {
  if (a <= 0.004) return;
  const bw = r * 1.4;
  const bh = r * 1.1;
  g.rect([cx - bw * 0.5, cy - bh * 0.2, bw, bh], color, 2.2, a, false, false, 4);
  const pts: Point[] = [];
  const sr = r * 0.45;
  for (let i = 0; i <= 12; i++) {
    const th = Math.PI + (i / 12) * Math.PI;
    pts.push([cx + Math.cos(th) * sr, cy - bh * 0.2 + Math.sin(th) * sr]);
  }
  g.path(pts, color, 2.4, a, false, false, 4);
  g.dot(cx, cy + bh * 0.35, Math.max(2, r * 0.16), color, a);
}

/** 8x8 cat pixel bitmap (5 columns wide inside an 8-column canvas, shiftable by shiftCols = 0..3). */
export const CAT_BITMAP_5X7: readonly (readonly number[])[] = [
  [1, 0, 0, 0, 1],
  [1, 1, 0, 1, 1],
  [1, 1, 1, 1, 1],
  [1, 0.35, 1, 0.35, 1],
  [1, 1, 1, 1, 1],
  [0, 1, 1, 1, 0],
  [0, 1, 0, 1, 0],
];

/** Sample intensity [0..1] of an 8x8 shifted cat pixel grid at (row, col). */
export function sampleCatPixel(row: number, col: number, shiftCols: number): number {
  const r = row - 1;
  const c = col - shiftCols;
  if (r < 0 || r >= CAT_BITMAP_5X7.length || c < 0 || c >= 5) return 0;
  return CAT_BITMAP_5X7[r][c];
}

/** Draw a crisp 8x8 pixel matrix with optional diff highlight overlay. */
export function drawCatPixelGrid(
  g: Stage,
  x: number,
  y: number,
  size: number,
  shiftCols: number,
  color: string,
  a: number,
  {diffShift = -1, diffAlpha = 0, main = true}: {diffShift?: number; diffAlpha?: number; main?: boolean} = {},
): void {
  if (a <= 0.004) return;
  const cell = size / 8;
  const gap = 3;
  g.rect([x - 6, y - 6, size + 12, size + 12], P.axis, 1.5, a * 0.72, main);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const v = sampleCatPixel(r, c, shiftCols);
      const cx = x + c * cell + gap * 0.5;
      const cy = y + r * cell + gap * 0.5;
      const cw = cell - gap;
      if (v > 0.05) {
        g.data([cx, cy, cw, cw], color, a * (0.28 + 0.68 * v), v > 0.8 ? 4 : 0);
      } else {
        g.rect([cx, cy, cw, cw], P.axis, 0.8, a * 0.24, false);
      }
      if (diffShift >= 0 && diffAlpha > 0.01) {
        const vOther = sampleCatPixel(r, c, diffShift);
        const diff = Math.abs(v - vOther);
        if (diff > 0.25) {
          g.rect([cx, cy, cw, cw], P.coral, 2.0, a * diffAlpha * diff, false, false, 6);
        }
      }
    }
  }
}

/** Draw a 3D projected spherical neighborhood shell (3 orthogonal great circles around center). */
export function drawSphereShell3D(
  g: Stage,
  cam: Cam3D,
  center: Vec3,
  radius: number,
  color: string,
  a: number,
  {st = 2.0, glow = 8, segs = 40, dashed = false}: {st?: number; glow?: number; segs?: number; dashed?: boolean} = {},
): void {
  if (a <= 0.004 || radius <= 0.01) return;
  const [cx, cy, cz] = center;
  const ringXY: Vec3[] = [];
  const ringXZ: Vec3[] = [];
  const ringYZ: Vec3[] = [];
  for (let i = 0; i <= segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const ct = Math.cos(th) * radius;
    const stn = Math.sin(th) * radius;
    ringXY.push([cx + ct, cy + stn, cz]);
    ringXZ.push([cx + ct, cy, cz + stn]);
    ringYZ.push([cx, cy + ct, cz + stn]);
  }
  drawCurve3D(g, cam, ringXY, color, {st, a, glow, dashed});
  drawCurve3D(g, cam, ringXZ, color, {st: st * 0.85, a: a * 0.62, glow: glow * 0.6, dashed});
  drawCurve3D(g, cam, ringYZ, color, {st: st * 0.85, a: a * 0.62, glow: glow * 0.6, dashed});
}

/** Draw a crisp 3D vector arrow from origin (or start) to end in cinema3d space. */
export function drawVector3D(
  g: Stage,
  cam: Cam3D,
  from: Vec3,
  to: Vec3,
  color: string,
  {st = 2.6, a = 1, t = 1, arrow = true, dashed = false, glow = 6, main = false}: {
    st?: number;
    a?: number;
    t?: number;
    arrow?: boolean;
    dashed?: boolean;
    glow?: number;
    main?: boolean;
  } = {},
): {x: number; y: number; visible: boolean} {
  const u = clamp(t);
  const tip: Vec3 = [
    mix(from[0], to[0], u),
    mix(from[1], to[1], u),
    mix(from[2], to[2], u),
  ];
  const p0 = cam.project(from);
  const p1 = cam.project(tip);
  if (a > 0.004 && u > 0.01 && p0.visible && p1.visible) {
    g.line([p0.x, p0.y, p1.x, p1.y], color, st, a, arrow && u > 0.85, main, dashed, glow);
  }
  return {x: p1.x, y: p1.y, visible: p0.visible && p1.visible};
}

/** Deterministic PRNG (Mulberry32) for jitter-free point clouds. */
export function seededRand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
