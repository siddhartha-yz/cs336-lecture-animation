import {Clock, Stage, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {advances} from './advances';

export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];
type Ink = string;

// Timed contours retain the same vertices as the pen travels along them.
export function curve(g: Stage, point: (t: number) => Point, color: Ink, width: number,
    alpha = 1, progress = 1, segments = 60) {
  g.path(Array.from({length: segments + 1}, (_, i) => point(progress * i / segments)),
    color, width, alpha, true);
}
export function ellipse(g: Stage, x: number, y: number, rx: number, ry: number,
    color: Ink, width: number, alpha = 1) {
  curve(g, t => [x + rx * Math.cos(t * 2 * Math.PI), y + ry * Math.sin(t * 2 * Math.PI)],
    color, width, alpha);
}
export function line(g: Stage, x: number, y: number, ex: number, ey: number,
    color: Ink = P.axis, width = 2, alpha = 1, arrow = false) {
  g.line([x, y, ex, ey], color, width, alpha, arrow, true);
}
export function text(g: Stage, value: string, x: number, y: number, size = 30,
    alpha = 1, color: Ink = P.white) {
  g.text(value, x, y, size, 'anchor', {a: alpha, color});
}
export function node(g: Stage, box: [number,number,number,number], value: string,
    hue: Ink, size = 32, alpha = 1) {
  const [x,y,w,h] = box;
  g.glass(box, hue, alpha);
  math(g, value, x + w / 2, y + h / 2, size, alpha);
}

// Use measured advances of the bundled math faces. Subscripts travel with their base.
type Run = {value: string; scale: number; offset: number; width: number};
const formulas = new Map<string, Run[]>();
export function math(g: Stage, value: string, x: number, y: number, size = 40,
    alpha = 1, color: Ink = P.white) {
  if (alpha <= 0) return;
  let runs = formulas.get(value);
  if (!runs) {
    runs = [];
    for (const match of value.matchAll(/([_^])\{([^{}]+)\}|([^_^]+)/gu)) {
      const script = match[1], word = match[2] ?? match[3], scale = script ? .68 : 1;
      const width = Array.from(word as string).reduce((w, ch) => w + (advances[ch] ?? .6), 0) * scale;
      runs.push({value: word, scale, offset: script === '_' ? .28 : script === '^' ? -.45 : 0, width});
    }
    formulas.set(value, runs);
  }
  let pen = x - size * runs.reduce((w,r) => w + r.width, 0) / 2;
  for (const r of runs) {
    g.text(r.value, pen, y + size * r.offset, size * r.scale, 'formula',
      {a: alpha, color, align: 'left', font: 'math'});
    pen += size * r.width;
  }
}
type Anchor = readonly [cue: string, value: string];
export function anchors(g: Stage, b: Clock, entries: readonly Anchor[], y = 123, color: Ink = P.white) {
  entries.forEach(([cue,value], i) => {
    const next = entries[i + 1];
    const a = b.fade(cue) * (next ? ease((b.row.cues[next[0]] - b.frame) / 20) : 1);
    text(g, value, 960, y + mix(7,0,a), 39, a, color);
  });
}
