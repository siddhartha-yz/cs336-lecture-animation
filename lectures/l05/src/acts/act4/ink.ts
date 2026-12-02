// All dimensions are in the shared 1920 × 1080 stage. The same 32-word
// ribbon survives the trip from a DRAM readout to a warp transaction.
import {Clock, Stage, clamp, ease, mix, type Bounds, type Text} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, P, clamp, ease, mix};
export type Painter = (g: Stage, b: Clock) => void;
export type Pt = [number, number];
export const LANES = 32;
export const WORD = 4;
export const BURST = LANES * WORD;
export const STRIP = {x: 256, y: 622, pitch: 44, h: 52};
export const ticks = [0, 8, 16, 24, 31] as const;
export const sub = (n: number) => String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]);
export const ramp = (b: Clock, key: string, duration = 22) =>
  ease((b.frame - b.row.cues[key]) / duration);
export const between = (b: Clock, first: string, last: string) =>
  clamp((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));
export const retire = (b: Clock, frames = 20) => ease((b.row.frames - 1 - b.frame) / frames);

export function label(g: Stage, value: string, x: number, y: number, size = 32,
  color: string = P.white, a = 1, align: Text['align'] = 'center', role: Text['role'] = 'anchor') {
  g.text(value, x, y, size, role, {font: 'math', align, color, a});
}
export function term(g: Stage, b: Clock, value: string, x: number, y: number, size = 44,
  color: string = P.white, a = 1, align: Text['align'] = 'left') {
  g.text(value, x, y, size, 'anchor', {font: 'math', color, align, a, rise: b.intro(.45)});
}
export function ink(g: Stage, box: Bounds, fill: string, a = 1) {
  if (a > 0 && box[2] > 0 && box[3] > 0)
    g.items.push({kind: 'rect', box, fill, st: 0, a, main: true});
}
export function wire(g: Stage, p: Pt[], col: string, a = 1, width = 2, dashed = false) {
  g.path(p, col, width, a, true, dashed);
}
export function line(g: Stage, x: number, y: number, X: number, Y: number, col: string, width = 2,
  a = 1, arrow = false) { g.line([x, y, X, Y], col, width, a, arrow, true); }
export function bracket(g: Stage, x: number, X: number, y: number, up: number, c: string, a = 1) {
  wire(g, [[x, y - up], [x, y], [X, y], [X, y - up]], c, a, 2.5);
}
// A single continuous wash inside a convex section. Stage.path is stroked in
// both renderers; sweeping it once keeps the glass uniform (no alpha seams).
export function section(g: Stage, polygon: Pt[], color: string, opacity: number, edge = 0) {
  if (opacity <= 0) return;
  const top = Math.min(...polygon.map(p => p[1])), bottom = Math.max(...polygon.map(p => p[1]));
  const n = Math.ceil((bottom - top) / 3);
  if (n < 1) return;
  const dy = (bottom - top) / n, strokes: Pt[] = [];
  for (let j = 0; j < n; j++) {
    const y = top + (j + .5) * dy, xs: number[] = [];
    for (let k = 0; k < polygon.length; k++) {
      const [x0, y0] = polygon[k], [x1, y1] = polygon[(k + 1) % polygon.length];
      if ((y0 <= y && y < y1) || (y1 <= y && y < y0)) xs.push(mix(x0, x1, (y - y0) / (y1 - y0)));
    }
    if (xs.length >= 2) {
      const l = Math.min(...xs), r = Math.max(...xs);
      strokes.push([j % 2 ? r : l, y], [j % 2 ? l : r, y]);
    }
  }
  wire(g, strokes, color, opacity, dy + .5);
  if (edge > 0) wire(g, [...polygon, polygon[0]], color, edge, 2);
}
export function grid(g: Stage, x: number, y: number, w: number, h: number, cols: number, rows: number,
  color: string, a = 1) {
  if (a <= 0) return;
  g.rect([x, y, w, h], color, 2, a, true);
  for (let i = 1; i < cols; i++)
    line(g, x + i*w/cols, y, x + i*w/cols, y + h, color, i%4 ? 1 : 1.6, a*(i%4 ? .33 : .76));
  for (let j = 1; j < rows; j++)
    line(g, x, y + j*h/rows, x + w, y + j*h/rows, color, j%4 ? 1 : 1.6, a*(j%4 ? .33 : .76));
}
export function strip(g: Stage, x: number, y: number, pitch: number, h: number, color: string,
  glow: number | ((i: number) => number), a = 1) {
  for (let i = 0; i < LANES; i++) {
    const v = typeof glow === 'number' ? glow : glow(i);
    const box: Bounds = [x + i*pitch + 1, y, pitch-2, h];
    g.rect(box, color, 1.4, a*(1-v)*.75, true);
    g.data(box, color, a*v);
  }
}
export function bus(g: Stage, glow: number, a = 1) {
  const {x,y,pitch,h} = STRIP;
  strip(g, x,y,pitch,h, P.green, glow,a);
}
// Straight, constant-speed passage even on a path with unequal legs.
export function traveller(g: Stage, pts: Pt[], phase: number, c: string, a = 1, r = 5) {
  if (a <= 0 || phase <= 0 || phase >= 1) return;
  const lengths = pts.slice(1).map(([x,y],i) => Math.hypot(x-pts[i][0], y-pts[i][1]));
  let d = phase * lengths.reduce((s,l) => s+l,0);
  for (let i=0;i<lengths.length;i++) {
    if (d <= lengths[i] && lengths[i] > 0) {
      const t = d/lengths[i];
      g.dot(mix(pts[i][0],pts[i+1][0],t),mix(pts[i][1],pts[i+1][1],t),r,c,a,true);
      return;
    }
    d -= lengths[i];
  }
}
