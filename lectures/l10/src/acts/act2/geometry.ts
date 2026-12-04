import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type {Bounds};
export type Color = (typeof P)[keyof typeof P];
export type XY = [number, number];
type Align = 'left' | 'center' | 'right';

export const on = (b: Clock, cue: string, frames = 24) => b.fade(cue, frames / 60);
export const travel = (b: Clock, first: string, last: string) =>
  ease((b.frame - b.row.cues[first]) / (b.row.cues[last] - b.row.cues[first]));
export const before = (b: Clock, cue: string, frames = 24) =>
  ease((b.row.cues[cue] - b.frame) / frames);

export function ink(g: Stage, value: string, x: number, y: number, size: number,
    a = 1, color: Color = P.white, align: Align = 'center', role: TextRole = 'formula') {
  g.text(value, x, y, size, role, {a, color, align,
    font: role === 'source' ? 'serif' : role === 'sample' ? 'mono' : 'math',
    rise: /\p{Script=Han}/u.test(value) ? a : 1});
}

export function anchor(g: Stage, value: string, x: number, y: number, size: number,
    a = 1, align: Align = 'left', role: 'anchor' | 'question' = 'anchor') {
  ink(g, value, x, y, size, a, P.white, align, role);
}

// The renderer multiplies glass fills by .38. Keep the rim at full ink
// independently of the .19 fill, including during a word-timed entrance.
export function glass(g: Stage, box: Bounds, color: Color, a = 1) {
  if (a <= 0) return;
  g.items.push({kind: 'rect', box, fill: color, st: 0, a: .5 * a, main: true, material: 'glass'});
  g.rect(box, color, 2, a, true);
}

export function matrix(g: Stage, box: Bounds, cols: number, rows: number, color: Color,
    fill = 1, a = 1) {
  const [x, y, w, h] = box;
  g.rect(box, color, 1.5, .72 * a, true);
  g.data(box, color, .86 * fill * a);
  const ruling = (line: [number, number, number, number]) => {
    g.line(line, P.bg, 2.5, .68 * fill * a);
    g.line(line, P.white, 1, mix(.20, .64, fill) * a);
  };
  for (let i = 1; i < cols; i++) ruling([x + w * i / cols, y, x + w * i / cols, y + h]);
  for (let j = 1; j < rows; j++) ruling([x, y + h * j / rows, x + w, y + h * j / rows]);
}

export function bracket(g: Stage, x1: number, x2: number, y: number, tip: number,
    color: Color, a = 1) {
  g.path([[x1, y + tip], [x1, y], [x2, y], [x2, y + tip]], color, 2, a, true);
}

export function point(g: Stage, x: number, y: number, radius: number, color: Color, a = 1) {
  g.dot(x, y, radius, P.white, a, true);
  g.dot(x, y, radius - 1.25, color, .91 * a, true);
}

// Interpolate distance, including at elbows. A pulse extinguishes at its port.
export function pulse(g: Stage, path: XY[], u: number, color: Color, a = 1, radius = 6) {
  if (u <= 0 || u >= 1 || a <= 0) return;
  const lengths = path.slice(1).map(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1]));
  let d = u * lengths.reduce((sum, v) => sum + v, 0);
  for (const [i, length] of lengths.entries()) {
    if (d <= length || i === lengths.length - 1) {
      const t = length ? clamp(d / length) : 0;
      point(g, mix(path[i][0], path[i+1][0], t), mix(path[i][1], path[i+1][1], t),
        radius, color, a * ease(u / .055) * ease((1 - u) / .055));
      return;
    }
    d -= length;
  }
}

export const prefix = ['Never', 'going', 'to', 'give', 'you', 'up'] as const;

export function token(g: Stage, word: string, box: Bounds, color: Color, a = 1, size = 27) {
  glass(g, box, color, a);
  ink(g, word, box[0] + box[2]/2, box[1] + box[3]/2, size, a, P.white, 'center', 'sample');
}

// Each token keeps its two vector fingerprints when it moves or is read back.
// The short strokes stand for components; their number is not the head width H.
export function kvPair(g: Stage, x: number, y: number, w: number, h: number, index: number,
    a = 1, keyColor: Color = P.cyan, valueColor: Color = P.green) {
  const band = (h - 6) / 2;
  for (const [v, color] of [keyColor, valueColor].entries()) {
    const top = y + v * (band + 6);
    g.data([x, top, w, band], color, .85 * a);
    for (let i = 0; i < 5; i++) {
      const xx = x + (i + 1) * w / 6;
      const hh = band * (.24 + .12 * ((3*i + index + v) % 4) + .08 * ((i + index + 2*v) % 3));
      g.line([xx, top + band - 3, xx, top + band - 3 - hh], P.bg, 2.3, .88 * a);
    }
  }
}
