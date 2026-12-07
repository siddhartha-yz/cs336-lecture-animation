// Shared pure-geometry drawing helpers for Act 4 (True 3B1B v4 · 100% PALETTE compliant).
import {Stage, clamp, ease, mix, type Point} from '../../stage';
import {drawGlowDot, drawRing} from '../../kit';
import {PALETTE as P} from '../../theme/palette';

/** Deterministic [0, 1) hash from integer seed (zero Math.random jitter). */
export function hash01(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

/** Draw a clean, layered 3B1B neural network backbone with optional golden weight illumination or frozen lock tint. */
export function drawNeuralNet(
  g: Stage,
  box: readonly [number, number, number, number],
  layers: readonly number[],
  {
    a = 1,
    edgeColor = P.blue,
    nodeColor = P.cyan,
    activeColor = P.gold,
    activeT = 0,
    edgeAlpha = 0.36,
    nodeR = 8,
    glow = 8,
    main = true,
    frameColor,
    frameAlpha = 0,
    pulsePhase = -1,
  }: {
    a?: number;
    edgeColor?: string;
    nodeColor?: string;
    activeColor?: string;
    activeT?: number;
    edgeAlpha?: number;
    nodeR?: number;
    glow?: number;
    main?: boolean;
    frameColor?: string;
    frameAlpha?: number;
    pulsePhase?: number; // 0..1 wave sweeping left-to-right across layers (-1 = off)
  } = {},
): Point[][] {
  const [x, y, w, h] = box;
  const cols: Point[][] = [];
  const L = layers.length;
  for (let l = 0; l < L; l++) {
    const n = layers[l];
    const lx = L === 1 ? x + w * 0.5 : mix(x + 28, x + w - 28, l / (L - 1));
    const col: Point[] = [];
    const span = h - 44;
    for (let i = 0; i < n; i++) {
      const ly = n === 1 ? y + h * 0.5 : mix(y + 22, y + 22 + span, i / (n - 1));
      col.push([lx, ly]);
    }
    cols.push(col);
  }
  if (a <= 0.005) return cols;

  if (frameColor && frameAlpha > 0.005) {
    g.rect([x, y, w, h], frameColor, 2, a * frameAlpha, main);
  }

  const at = clamp(activeT);
  // Edges
  for (let l = 0; l < L - 1; l++) {
    const cA = cols[l];
    const cB = cols[l + 1];
    const layerPos = (l + 0.5) / Math.max(1, L - 1);
    const wave =
      pulsePhase >= 0 ? Math.exp(-Math.pow((layerPos - pulsePhase) * 3.4, 2)) : 0;
    for (let i = 0; i < cA.length; i++) {
      for (let j = 0; j < cB.length; j++) {
        const [x1, y1] = cA[i];
        const [x2, y2] = cB[j];
        if (at < 0.99) {
          g.line([x1, y1, x2, y2], edgeColor, 1.35, a * edgeAlpha * (1 - at * 0.72), false, false);
        }
        if (at > 0.01) {
          g.line([x1, y1, x2, y2], activeColor, 1.65, a * edgeAlpha * 1.35 * at, false, false, false, glow * 0.35 * at);
        }
        if (wave > 0.08) {
          g.line([x1, y1, x2, y2], activeColor, 2.0, a * 0.45 * wave, false, false, false, glow * 0.5 * wave);
        }
      }
    }
  }

  // Nodes
  for (let l = 0; l < L; l++) {
    const col = cols[l];
    const layerPos = l / Math.max(1, L - 1);
    const wave =
      pulsePhase >= 0 ? Math.exp(-Math.pow((layerPos - pulsePhase) * 3.8, 2)) : 0;
    for (let i = 0; i < col.length; i++) {
      const [nx, ny] = col[i];
      if (at < 0.99) {
        drawGlowDot(g, nx, ny, nodeR, nodeColor, {
          a: a * (1 - at * 0.7),
          glow: glow * 0.7,
          main: main && (i === 0 || i === col.length - 1) && (l === 0 || l === L - 1),
        });
      }
      if (at > 0.01 || wave > 0.08) {
        const eff = clamp(at + wave * 0.65);
        drawGlowDot(g, nx, ny, nodeR * mix(0.85, 1.08, eff), activeColor, {
          a: a * eff,
          glow: glow * eff,
          main: false,
        });
      }
    }
  }

  return cols;
}

/** Draw crisp geometric corner brackets around a box (architectural lock motif). */
export function drawCornerBrackets(
  g: Stage,
  box: readonly [number, number, number, number],
  color: string,
  {len = 22, st = 2.8, a = 1, glow = 6, main = false}: {
    len?: number;
    st?: number;
    a?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005) return;
  const [x, y, w, h] = box;
  const x1 = x + w;
  const y1 = y + h;
  g.path([[x, y + len], [x, y], [x + len, y]], color, st, a, main, false, glow);
  g.path([[x1 - len, y], [x1, y], [x1, y + len]], color, st, a, main, false, glow);
  g.path([[x, y1 - len], [x, y1], [x + len, y1]], color, st, a, main, false, glow);
  g.path([[x1 - len, y1], [x1, y1], [x1, y1 - len]], color, st, a, main, false, glow);
}

/** Crisp geometric vector padlock icon (for Frozen Backbone in linear probing). */
export function drawPadlock(
  g: Stage,
  cx: number,
  cy: number,
  size: number,
  color: string,
  {a = 1, closed = 1, glow = 8}: {a?: number; closed?: number; glow?: number} = {},
): void {
  if (a <= 0.005) return;
  const bw = size * 1.1;
  const bh = size * 0.84;
  const bx = cx - bw * 0.5;
  const by = cy - bh * 0.1;
  // Shackle U-arch lifting slightly when closed < 1
  const lift = (1 - clamp(closed)) * size * 0.35;
  const r = size * 0.32;
  const shacklePts: Point[] = [];
  shacklePts.push([cx - r, by + 2 - lift]);
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const th = Math.PI + (i / segs) * Math.PI;
    shacklePts.push([cx + Math.cos(th) * r, by - size * 0.24 - lift + Math.sin(th) * r]);
  }
  shacklePts.push([cx + r, by + 2]);
  g.path(shacklePts, color, 3.0, a, false, false, glow * 0.7);
  // Lock body
  g.gradRect([bx, by, bw, bh], color, P.blue, {
    dir: 'y',
    line: color,
    st: 2.2,
    a: a * 0.28,
    glow: glow * 0.4,
    main: false,
  });
  g.rect([bx, by, bw, bh], color, 2.4, a, false, false, glow);
  // Keyhole dot + stem
  g.dot(cx, by + bh * 0.42, size * 0.11, P.white, a * 0.95, false, glow * 0.5);
  g.line([cx, by + bh * 0.46, cx, by + bh * 0.72], P.white, 2.4, a * 0.9, false, false);
}

/** Draw a concentric radiant halo hub (used for Foundation Model core / Omni core). */
export function drawRadiantHub(
  g: Stage,
  cx: number,
  cy: number,
  r: number,
  color: string,
  {a = 1, glow = 16, rings = 3, main = true}: {a?: number; glow?: number; rings?: number; main?: boolean} = {},
): void {
  if (a <= 0.005) return;
  for (let i = rings; i >= 1; i--) {
    const ri = r * (1 + i * 0.26);
    const ra = a * (0.14 + (rings - i) * 0.12);
    drawRing(g, cx, cy, ri, color, {st: 1.8, a: ra, glow: glow * 0.5, segs: 40, main: false});
  }
  drawRing(g, cx, cy, r, color, {st: 3.4, a, glow, segs: 44, main});
  g.dot(cx, cy, r * 0.94, P.bg, a * 0.92, false, 0);
  drawRing(g, cx, cy, r * 0.86, color, {st: 1.4, a: a * 0.55, glow: glow * 0.4, segs: 36, main: false});
}

/** Draw an animated horizontal curly/square dimension bracket under or over a span. */
export function drawSpanBracket(
  g: Stage,
  x0: number,
  x1: number,
  y: number,
  tickDir: 1 | -1,
  color: string,
  {a = 1, depth = 16, st = 2.4, glow = 6, main = false}: {
    a?: number;
    depth?: number;
    st?: number;
    glow?: number;
    main?: boolean;
  } = {},
): void {
  if (a <= 0.005 || x1 <= x0) return;
  const dy = tickDir * depth;
  g.path(
    [
      [x0, y - dy],
      [x0, y],
      [x1, y],
      [x1, y - dy],
    ],
    color,
    st,
    a,
    main,
    false,
    glow,
  );
  const mid = (x0 + x1) * 0.5;
  g.line([mid, y, mid, y + dy * 0.75], color, st, a, false, false, false, glow);
}

/** Slice a string cleanly by 0..1 typing progress (returns empty string if progress <= 0). */
export function typedSlice(text: string, progress: number): string {
  const u = clamp(progress);
  if (u <= 0.001) return '';
  const n = Math.max(1, Math.round(text.length * u));
  return text.slice(0, n);
}

/** Smooth cubic ease with clamp over [start, start + dur]. */
export function ramp(frame: number, start: number, dur: number): number {
  return ease((frame - start) / Math.max(1, dur));
}
