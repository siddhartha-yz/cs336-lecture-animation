// Shared True 3B1B v4 geometric primitives for CS229 L14 Act 3 (s21..s30).
// 100% pure English, palette-locked, zero jitter, zero g.glass().
import {
  drawAxes3D,
  drawCurve3D,
  drawSurface3D,
  makeCam3D,
  type Cam3D,
  type Vec3,
} from '../../cinema3d';
import {texRow} from '../../instruments';
import {drawGlowDot, drawRing, SAFE} from '../../kit';
import {clamp, ease, mix, type Point, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type GlyphKind = 'cat' | 'dog' | 'plane' | 'house' | 'tree' | 'wave';

export const BATCH_GLYPHS: readonly GlyphKind[] = ['cat', 'plane', 'dog', 'house', 'tree', 'wave'];

/** Minimalist 3B1B procedural vector silhouette inside a sample tile (zero raster, zero clutter). */
export function drawMiniGlyph(
  g: Stage,
  kind: GlyphKind,
  cx: number,
  cy: number,
  r: number,
  color: string,
  a: number,
  {
    flipX = false,
    shift = false,
    crop = false,
    blur = false,
    st = 2.0,
  }: {
    flipX?: boolean;
    shift?: boolean;
    crop?: boolean;
    blur?: boolean;
    st?: number;
  } = {},
): void {
  if (a <= 0.01) return;
  const sx = flipX ? -1 : 1;
  const pt = (dx: number, dy: number): Point => [cx + dx * r * sx, cy + dy * r];
  const ink = shift ? P.magenta : color;
  const glow = blur ? 9 : 0;

  if (crop) {
    // Dashed inner crop bracket motif
    const cr = r * 0.92;
    g.rect([cx - cr, cy - cr * 0.85, cr * 1.48, cr * 1.38], P.gold, 1.4, a * 0.78, false, true);
  }

  switch (kind) {
    case 'cat': {
      // Pointed ears + sleek head silhouette
      const outline: Point[] = [
        pt(-0.62, 0.48),
        pt(-0.72, -0.15),
        pt(-0.58, -0.78),
        pt(-0.18, -0.35),
        pt(0.18, -0.35),
        pt(0.58, -0.78),
        pt(0.72, -0.15),
        pt(0.62, 0.48),
        pt(0.0, 0.72),
        pt(-0.62, 0.48),
      ];
      g.path(outline, ink, st, a, false, false, glow);
      g.dot(...pt(-0.26, -0.02), Math.max(1.8, r * 0.1), ink, a * 0.9);
      g.dot(...pt(0.26, -0.02), Math.max(1.8, r * 0.1), ink, a * 0.9);
      break;
    }
    case 'plane': {
      // Clean delta-wing silhouette
      const wing: Point[] = [
        pt(0.0, -0.82),
        pt(0.16, -0.22),
        pt(0.84, 0.25),
        pt(0.84, 0.42),
        pt(0.16, 0.22),
        pt(0.12, 0.62),
        pt(0.36, 0.78),
        pt(-0.36, 0.78),
        pt(-0.12, 0.62),
        pt(-0.16, 0.22),
        pt(-0.84, 0.42),
        pt(-0.84, 0.25),
        pt(-0.16, -0.22),
        pt(0.0, -0.82),
      ];
      g.path(wing, ink, st, a, false, false, glow);
      break;
    }
    case 'dog': {
      // Floppy ears + friendly snout silhouette
      const head: Point[] = [
        pt(-0.46, -0.52),
        pt(0.46, -0.52),
        pt(0.54, 0.45),
        pt(0.0, 0.68),
        pt(-0.54, 0.45),
        pt(-0.46, -0.52),
      ];
      g.path(head, ink, st, a, false, false, glow);
      g.path([pt(-0.46, -0.48), pt(-0.84, 0.15), pt(-0.56, 0.34)], ink, st, a * 0.9, false, false, glow);
      g.path([pt(0.46, -0.48), pt(0.84, 0.15), pt(0.56, 0.34)], ink, st, a * 0.9, false, false, glow);
      g.dot(...pt(0.0, 0.22), Math.max(2.2, r * 0.13), ink, a * 0.95);
      break;
    }
    case 'house': {
      // Pitched roof + walls
      g.path([pt(-0.78, -0.05), pt(0.0, -0.78), pt(0.78, -0.05)], ink, st, a, false, false, glow);
      g.path(
        [pt(-0.56, -0.1), pt(-0.56, 0.7), pt(0.56, 0.7), pt(0.56, -0.1)],
        ink,
        st,
        a,
        false,
        false,
        glow,
      );
      g.path([pt(-0.16, 0.7), pt(-0.16, 0.22), pt(0.16, 0.22), pt(0.16, 0.7)], ink, st * 0.85, a * 0.85);
      break;
    }
    case 'tree': {
      // Layered conifer + trunk
      g.path(
        [pt(0.0, -0.82), pt(0.64, 0.05), pt(0.26, 0.05), pt(0.74, 0.48), pt(-0.74, 0.48), pt(-0.26, 0.05), pt(-0.64, 0.05), pt(0.0, -0.82)],
        ink,
        st,
        a,
        false,
        false,
        glow,
      );
      g.line([...pt(0, 0.48), ...pt(0, 0.82)], ink, st * 1.1, a * 0.95);
      break;
    }
    case 'wave': {
      // Smooth sine wave horizon
      const pts: Point[] = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        pts.push(pt(mix(-0.78, 0.78, u), Math.sin(u * Math.PI * 2) * 0.42));
      }
      g.path(pts, ink, st, a, false, false, glow);
      const pts2: Point[] = [];
      for (let i = 0; i <= 16; i++) {
        const u = i / 16;
        pts2.push(pt(mix(-0.78, 0.78, u), 0.36 + Math.sin(u * Math.PI * 2 + 1.2) * 0.24));
      }
      g.path(pts2, ink, st * 0.8, a * 0.65, false, false, glow);
      break;
    }
  }
}

/** Crisp sample tile frame + procedural silhouette (uses g.gradRect, zero g.glass). */
export function drawSampleTile(
  g: Stage,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: GlyphKind,
  borderColor: string,
  a: number,
  opts: {
    flipX?: boolean;
    shift?: boolean;
    crop?: boolean;
    blur?: boolean;
    glow?: number;
    main?: boolean;
    fillAlpha?: number;
  } = {},
): void {
  if (a <= 0.01) return;
  const {flipX = false, shift = false, crop = false, blur = false, glow = 0, main = true, fillAlpha = 0.16} = opts;
  g.poly(
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    {
      fill: borderColor,
      line: borderColor,
      st: 1.8,
      a,
      fillAlpha,
      glow,
      main,
    },
  );
  drawMiniGlyph(g, kind, x + w * 0.5, y + h * 0.5, Math.min(w, h) * 0.32, borderColor, a * 0.94, {
    flipX,
    shift,
    crop,
    blur,
    st: Math.max(1.6, Math.min(w, h) * 0.025),
  });
}

/** Deterministic realistic cosine similarity values for a 6x6 SimCLR batch matrix. */
export const SIM_MATRIX_6: readonly (readonly number[])[] = [
  [0.94, 0.08, 0.21, 0.11, 0.06, 0.14],
  [0.09, 0.91, 0.05, 0.17, 0.12, 0.07],
  [0.23, 0.06, 0.93, 0.09, 0.14, 0.11],
  [0.10, 0.16, 0.08, 0.92, 0.18, 0.09],
  [0.07, 0.11, 0.13, 0.19, 0.95, 0.15],
  [0.13, 0.08, 0.10, 0.09, 0.16, 0.90],
];

export type SimMatrixOpts = {
  n?: number;
  cell?: number;
  gap?: number;
  a?: number;
  fillProgress?: number; // 0..1 wave fill of numeric values
  diagGlow?: number; // 0..1 diagonal highlight emphasis
  offDiagPulse?: number; // 0..1 off-diagonal coral emphasis
  activeRow?: number; // -1 for none, or 0..n-1
  activeCol?: number; // -1 for none, or 0..n-1
  dimOthers?: number; // 0..1 dim non-active rows
  showValues?: boolean;
  showHeaders?: boolean;
  valueScale?: number; // 0..1 interpolates values toward sharp diagonal contrast
  main?: boolean;
};

/** Draws a crisp B x B SimCLR similarity matrix with optional row/col/diagonal choreography. */
export function drawSimMatrix(
  g: Stage,
  x0: number,
  y0: number,
  opts: SimMatrixOpts = {},
): {w: number; h: number; cellRect: (r: number, c: number) => readonly [number, number, number, number]} {
  const {
    n = 6,
    cell = 78,
    gap = 6,
    a = 1,
    fillProgress = 1,
    diagGlow = 0,
    offDiagPulse = 0,
    activeRow = -1,
    activeCol = -1,
    dimOthers = 0,
    showValues = true,
    showHeaders = true,
    valueScale = 1,
    main = true,
  } = opts;

  const step = cell + gap;
  const total = n * step - gap;
  const cellRect = (r: number, c: number): readonly [number, number, number, number] => [
    x0 + c * step,
    y0 + r * step,
    cell,
    cell,
  ];

  if (a <= 0.01) return {w: total, h: total, cellRect};

  // Row and column headers
  if (showHeaders) {
    for (let i = 0; i < n; i++) {
      const rowFocus = activeRow < 0 ? 1 : i === activeRow ? 1 : mix(1, 0.28, dimOthers);
      const colFocus = activeCol < 0 ? 1 : i === activeCol ? 1 : mix(1, 0.55, dimOthers);
      const cy = y0 + i * step + cell * 0.5;
      const cx = x0 + i * step + cell * 0.5;
      g.tex(`\\hat{x}^{(${i + 1})}`, x0 - 20, cy, Math.max(20, cell * 0.34), 'formula', {
        color: i === activeRow ? P.gold : P.cyan,
        a: a * rowFocus,
        align: 'right',
      });
      g.tex(`\\tilde{x}^{(${i + 1})}`, cx, y0 - 26, Math.max(20, cell * 0.34), 'formula', {
        color: i === activeCol ? P.gold : P.lightCyan,
        a: a * colFocus,
        align: 'center',
      });
    }
  }

  // Matrix cells
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const [cx, cy, cw, ch] = cellRect(r, c);
      const isDiag = r === c;
      const rowFocus = activeRow < 0 ? 1 : r === activeRow ? 1 : mix(1, 0.22, dimOthers);
      const colHighlight = activeCol === c ? 1 : 0;
      const waveIdx = (r + c) / Math.max(1, 2 * (n - 1));
      const cellReveal = ease((fillProgress * 1.35 - waveIdx * 0.35) / 0.35);

      const rawVal = SIM_MATRIX_6[r % 6][c % 6];
      const shownVal = isDiag ? mix(0.54, rawVal, valueScale) : mix(0.36, rawVal, valueScale);

      // Smooth dual-layer coloring (zero 1-frame snap)
      const baseFill = isDiag ? P.gold : P.blue;
      const baseFillA = isDiag
        ? mix(0.14, 0.34, diagGlow) * cellReveal
        : mix(0.08, 0.16, shownVal) * cellReveal;
      const baseLine = isDiag ? P.gold : P.axis;
      const cellAlpha = a * rowFocus;

      g.poly(
        [
          [cx, cy],
          [cx + cw, cy],
          [cx + cw, cy + ch],
          [cx, cy + ch],
        ],
        {
          fill: baseFill,
          line: baseLine,
          st: isDiag ? mix(1.6, 2.8, diagGlow) : 1.2,
          a: cellAlpha,
          fillAlpha: clamp(baseFillA),
          glow: isDiag ? 10 * diagGlow * rowFocus : 0,
          main,
        },
      );

      // Off-diagonal coral emphasis overlay (crossfaded cleanly)
      if (!isDiag && offDiagPulse > 0.01) {
        g.poly(
          [
            [cx, cy],
            [cx + cw, cy],
            [cx + cw, cy + ch],
            [cx, cy + ch],
          ],
          {
            fill: P.coral,
            line: P.coral,
            st: 1.5,
            a: cellAlpha * offDiagPulse * 0.85,
            fillAlpha: 0.22,
            main: false,
          },
        );
      }

      // Column highlight tint
      if (colHighlight > 0 && activeRow < 0) {
        g.rect([cx, cy, cw, ch], P.lightCyan, 2.2, a * 0.72, false);
      }

      // Crisp numeric readout inside cell
      if (showValues && cellReveal > 0.12) {
        const textSize = Math.max(20, Math.round(cell * 0.28));
        const valColor = isDiag ? P.gold : P.gloss;
        g.text(shownVal.toFixed(2), cx + cw * 0.5, cy + ch * 0.5, textSize, 'number', {
          color: valColor,
          a: cellAlpha * cellReveal * (isDiag ? 1 : 0.86),
          weight: isDiag ? 700 : 400,
        });
      }
    }
  }

  return {w: total, h: total, cellRect};
}

/** 3D unit hypersphere S^{m-1} stage using cinema3d.ts (100% PALETTE compliant). */
export function drawUnitSphere3D(
  g: Stage,
  {
    cx = 620,
    cy = 475,
    yaw = -0.58,
    pitch = 0.34,
    scale = 940,
    dist = 4.6,
    a = 1,
    showAxes = true,
  }: {
    cx?: number;
    cy?: number;
    yaw?: number;
    pitch?: number;
    scale?: number;
    dist?: number;
    a?: number;
    showAxes?: boolean;
  } = {},
): Cam3D {
  const cam = makeCam3D({yaw, pitch, dist, cx, cy, scale, target: [0, 0, 0]});
  if (a <= 0.01) return cam;

  // Translucent shaded unit sphere shell
  drawSurface3D(
    g,
    cam,
    (u, v) => [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)],
    [0, Math.PI * 2],
    [-Math.PI * 0.48, Math.PI * 0.48],
    {
      nu: 22,
      nv: 14,
      color: P.blue,
      color2: P.cyan,
      wireColor: P.lightCyan,
      wireSt: 0.45,
      a: 0.22 * a,
      shadeStrength: 0.58,
      yMaxScreen: 870,
      main: true,
    },
  );

  // Crisp equator & meridian great circles
  const ringPts = (fn: (t: number) => Vec3): Vec3[] => {
    const out: Vec3[] = [];
    for (let i = 0; i <= 56; i++) out.push(fn((i / 56) * Math.PI * 2));
    return out;
  };
  drawCurve3D(g, cam, ringPts(t => [Math.cos(t), Math.sin(t), 0]), P.cyan, {st: 1.8, a: 0.58 * a, main: true});
  drawCurve3D(g, cam, ringPts(t => [Math.cos(t), 0, Math.sin(t)]), P.blue, {st: 1.3, a: 0.42 * a});
  drawCurve3D(g, cam, ringPts(t => [0, Math.cos(t), Math.sin(t)]), P.blue, {st: 1.3, a: 0.42 * a});

  if (showAxes) {
    drawAxes3D(g, cam, {
      xRange: [-1.22, 1.28],
      yRange: [-1.22, 1.28],
      zRange: [-1.22, 1.28],
      origin: [0, 0, 0],
      ticks: 0,
      color: P.axis,
      a: 0.52 * a,
      st: 1.4,
      main: false,
    });
  }

  return cam;
}

/** Draws a 3D arrow from origin (or start) to end point with glowing tip dot. */
export function drawVec3Arrow(
  g: Stage,
  cam: Cam3D,
  from: Vec3,
  to: Vec3,
  color: string,
  a: number,
  {st = 3.2, glow = 8, tipR = 6.5, dashed = false, main = true}: {st?: number; glow?: number; tipR?: number; dashed?: boolean; main?: boolean} = {},
): {x: number; y: number; visible: boolean} {
  const p0 = cam.project(from);
  const p1 = cam.project(to);
  if (a > 0.01 && p0.visible && p1.visible) {
    g.line([p0.x, p0.y, p1.x, p1.y], color, st, a, !dashed, main, dashed, glow * 0.65);
    if (tipR > 0) {
      drawGlowDot(g, p1.x, p1.y, tipR, color, {a, glow, main: false});
    }
  }
  return {x: p1.x, y: p1.y, visible: p1.visible};
}

/** Spherical linear interpolation (slerp) between two unit 3D vectors for geodesic arcs. */
export function slerp3(u: Vec3, v: Vec3, t: number): Vec3 {
  const d = Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]));
  const omega = Math.acos(d);
  if (omega < 1e-4) return u;
  const so = Math.sin(omega);
  const w0 = Math.sin((1 - t) * omega) / so;
  const w1 = Math.sin(t * omega) / so;
  return [w0 * u[0] + w1 * v[0], w0 * u[1] + w1 * v[1], w0 * u[2] + w1 * v[2]];
}

/** Minimal floating pure-English corner cue (NO box, NO pill, NO slide header, strictly <= 24 chars). */
export function sparseTag(
  g: Stage,
  text: string,
  x: number,
  y: number,
  color: string,
  a: number,
  align: 'left' | 'center' | 'right' = 'left',
  size = 24,
): void {
  if (a <= 0.01) return;
  const cx = Math.max(SAFE.left, Math.min(SAFE.right, x));
  const cy = Math.max(SAFE.top, Math.min(SAFE.bottom - 20, y));
  g.text(text, cx, cy, size, 'anchor', {color, a, align, weight: 700});
}

/** Helper to draw a subtle glowing focus ring around a coordinate. */
export function pulseRing(g: Stage, x: number, y: number, r: number, color: string, a: number): void {
  if (a <= 0.01) return;
  drawRing(g, x, y, r, color, {st: 2.4, a, glow: 8});
}

export {texRow};
