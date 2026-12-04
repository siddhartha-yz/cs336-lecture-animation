import {Clock, Stage, clamp, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Heading = [cue: string, chinese: string, english: string];

export function between(b: Clock, start: string, end: string) {
  const cues = b.row.cues;
  return ease((b.frame - cues[start]) / (cues[end] - cues[start]));
}

export function headings(g: Stage, b: Clock, lines: Heading[]) {
  lines.forEach(([cue, chinese, english], i) => {
    const next = lines[i + 1];
    const out = next ? ease((b.row.cues[next[0]] - b.frame) / 18) : 1;
    const a = b.fade(cue, .4) * out;
    g.text(chinese + ' · ' + english, 960, 94, 39, 'anchor', {a, font: 'math'});
  });
}

export function latin(g: Stage, value: string, x: number, y: number, size: number,
  a = 1, align: 'center' | 'left' | 'right' = 'center', color: string = P.white) {
  g.text(value, x, y, size, 'formula', {a, align, color, font: 'math'});
}

export function cite(g: Stage, value: string, a: number) {
  g.text(value, 1680, 854, 20, 'source', {align: 'right', a, font: 'serif'});
}

// Reveal by travelled distance. The pen and its arrowhead turn together at each corner.
export function trace(g: Stage, points: Point[], t: number, color: string, a = 1,
  arrow = false, width = 3) {
  if (t <= 0 || a <= 0 || points.length < 2) return;
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  const travel = lengths.reduce((acc, v) => acc + v, 0) * clamp(t);
  let left = travel;
  const visible = [points[0]];
  let direction = 0;
  for (const [i, length] of lengths.entries()) {
    if (!length) continue;
    const [x, y] = points[i], [nx, ny] = points[i + 1];
    const u = Math.min(1, left / length);
    visible.push([mix(x, nx, u), mix(y, ny, u)]);
    direction = Math.atan2(ny - y, nx - x);
    left -= length;
    if (left <= 0) break;
  }
  g.path(visible, color, width, a, true);
  if (arrow) {
    const [x, y] = visible[visible.length - 1], wing = Math.min(15, travel / 2);
    g.path([[x - wing * Math.cos(direction - .49), y - wing * Math.sin(direction - .49)],
      [x, y], [x - wing * Math.cos(direction + .49), y - wing * Math.sin(direction + .49)]],
    color, width, a, true);
  }
}

export function span(g: Stage, left: number, right: number, y: number, depth: number,
  t: number, a = 1, color: string = P.gold) {
  trace(g, [[left, y - depth], [left, y], [right, y], [right, y - depth]], t, color, a, false, 2.5);
}

// A folded sheet keeps its identity while travelling through different instruments.
export function folio(g: Stage, x: number, y: number, w: number, h: number, ink: string,
  a: number, rules: readonly number[] = [.82, 1, .68]) {
  const fold = Math.min(25, w * .2, h * .24), pad = Math.min(24, w * .16);
  g.path([[x, y], [x + w - fold, y], [x + w, y + fold], [x + w, y + h], [x, y + h], [x, y]],
    ink, 2.3, a, true);
  g.path([[x + w - fold, y], [x + w - fold, y + fold], [x + w, y + fold]], ink, 1.5, a);
  rules.forEach((fraction, i) => {
    const yy = y + h * (.32 + .48 * (i + .5) / rules.length);
    g.line([x + pad, yy, x + pad + (w - 2 * pad) * fraction, yy], ink, 2.7, a);
  });
}

export function book(g: Stage, x: number, y: number, w: number, h: number, ink: string, a: number) {
  for (const side of [-1, 1]) {
    // Follow the binding down the center and let the text follow the curved leaves.
    const point = (u: number, v: number): Point =>
      [x + side * w * .5 * u, y + h * (v + .14 * (1 - u) - .10 * Math.sin(Math.PI * u))];
    const edge = (v: number, from = 0, to = 1) =>
      Array.from({length: 13}, (_, i) => point(mix(from, to, i / 12), v));
    g.path([...edge(0), ...edge(.84, 1, 0), point(0, 0)], ink, 2.7, a, true);
    g.path(edge(.92), ink, 1.3, a);
    for (const [i, end] of [.83, .9, .67].entries()) {
      g.path(edge(.27 + .16 * i, .15, end), ink, 2.1, a);
    }
  }
}
