import {clamp, ease, mix, type Bounds, type Clock, type Point, type Stage} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {P, clamp, ease, mix};
export type {Bounds, Clock, Point, Stage};
export type Scene = (g: Stage, b: Clock) => void;

export function caption(
  g: Stage,
  text: string,
  x: number,
  y: number,
  size = 28,
  a = 1,
  align: 'left' | 'center' | 'right' = 'center',
  color: string = P.white,
  weight: 400 | 700 = 400,
) {
  g.text(text, x, y, size, 'anchor', {a, align, color, weight});
}

export function number(
  g: Stage,
  text: string,
  x: number,
  y: number,
  size = 32,
  a = 1,
  color: string = P.white,
  align: 'left' | 'center' | 'right' = 'center',
) {
  g.text(text, x, y, size, 'number', {font: 'math', a, color, align});
}

export function sourceNote(
  g: Stage,
  text: string,
  x: number,
  y: number,
  a = 1,
  align: 'left' | 'center' | 'right' = 'left',
) {
  g.text(text, x, y, 20, 'source', {a: a * 0.78, align, color: P.gloss});
}

// Luminous translucent gradient panel on pure black (replaces legacy g.glass).
export function panelGrad(
  g: Stage,
  box: Bounds,
  fill1: string,
  fill2: string,
  border: string,
  a = 1,
  dir: 'x' | 'y' = 'x',
  fillOpacity = 0.22,
) {
  if (a <= 0) return;
  g.gradRect(box, fill1, fill2, {dir, line: '', st: 0, a: clamp(a) * fillOpacity, main: true});
  g.rect(box, border, 1.8, clamp(a) * 0.88, true);
}

// Solid adjacent-hue gradient data bar (glow strictly 0).
export function gradBar(
  g: Stage,
  box: Bounds,
  fill1: string,
  fill2: string,
  a = 1,
  dir: 'x' | 'y' = 'x',
  line: string = P.white,
) {
  if (a <= 0 || box[2] <= 0.5 || box[3] <= 0.5) return;
  g.gradRect(box, fill1, fill2, {dir, line, st: 1.25, a: clamp(a), main: true});
}

// Gentle continuous Cinema v3 camera breathing within safe bounds.
export function subtleCamera(g: Stage, b: Clock, maxScale = 1.014, driftX = 0, driftY = 0) {
  const u = ease(b.frame / Math.max(1, b.row.frames));
  const scale = mix(1, maxScale, Math.sin(u * Math.PI));
  g.camera(scale, driftX * u, driftY * u, [960, 450]);
}

export function ring(
  g: Stage,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  width = 2,
  a = 1,
  main = true,
) {
  if (a <= 0) return;
  const pts: Point[] = Array.from({length: 65}, (_, i) => {
    const t = (i * Math.PI) / 32;
    return [x + rx * Math.cos(t), y + ry * Math.sin(t)];
  });
  g.path(pts, color, width, a, main);
}

export function node(g: Stage, x: number, y: number, r: number, color: string, a = 1) {
  if (a <= 0) return;
  g.dot(x, y, r, P.white, a, true);
  g.dot(x, y, Math.max(1, r - 1.5), color, a, true);
}

// Restrained focal hero dot with glow in [5..8] (use on at most 1-2 moving points per scene).
export function heroDot(
  g: Stage,
  x: number,
  y: number,
  r: number,
  color: string,
  a = 1,
  glow = 7,
) {
  if (a <= 0) return;
  g.dot(x, y, r, color, a, true, glow);
  g.dot(x, y, Math.max(1.8, r * 0.48), P.white, a * 0.92, false);
}

export function person(g: Stage, x: number, y: number, color: string, a = 1, scale = 1) {
  if (a <= 0) return;
  ring(g, x, y, 22 * scale, 22 * scale, color, 2, a, true);
  g.dot(x, y - 5.5 * scale, 5.5 * scale, color, a, false);
  g.path(
    [
      [x - 12 * scale, y + 9.5 * scale],
      [x - 8 * scale, y + 3.5 * scale],
      [x + 8 * scale, y + 3.5 * scale],
      [x + 12 * scale, y + 9.5 * scale],
    ],
    color,
    2.6,
    a,
    false,
  );
}

export function tick(g: Stage, x: number, y: number, color: string, a: number, scale = 1) {
  if (a <= 0) return;
  g.path(
    [
      [x - 10 * scale, y],
      [x - 3 * scale, y + 7 * scale],
      [x + 12 * scale, y - 9 * scale],
    ],
    color,
    3.4,
    a,
    false,
  );
}

export function crossMark(g: Stage, x: number, y: number, color: string, a: number, scale = 1) {
  if (a <= 0) return;
  const r = 9 * scale;
  g.line([x - r, y - r, x + r, y + r], color, 3.2, a, false, false);
  g.line([x - r, y + r, x + r, y - r], color, 3.2, a, false, false);
}
