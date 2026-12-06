import {Clock, Stage, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, ease, mix};
export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void;
export const on = (b: Clock, name: string, frames = 38) => b.fade(name, frames / 60);
export function between(b: Clock, start: string, end: string) {
  return ease((b.frame - b.row.cues[start]) / (b.row.cues[end] - b.row.cues[start]));
}

export function anchors(g: Stage, b: Clock, steps: readonly [string, string][]) {
  steps.forEach(([cue, text], i) => {
    const next = steps[i + 1];
    const leave = next ? ease((b.row.cues[next[0]] - b.frame) / 24) : 1;
    g.text(text, 960, 96, 40, 'anchor', {a: on(b, cue, 24) * leave});
  });
}

// Shaped advances in ems for the actual Film Latin math runs, including its fallback glyphs.
// Native Skia and browser rendering thus use the same centering and script positions.
const advances: Record<string,number> = {
  "√KL(π ‖ π": 4.5321,
  "ref": 1.142,
  ")": 0.389,
  "β KL(π ‖ π": 4.99515,
  "H(π) = −Σ": 5.07405,
  "y": 0.528,
  " π(y|x) log π(y|x)": 7.7051,
  "r(x, y": 2.448,
  "w": 0.722,
  "l": 0.278,
  ") = β log": 4.04605,
  "π": 0.60205,
  "ref,w": 2.142,
  "ref,l": 1.698,
  "β [log (π": 3.8151,
  " / π": 1.76805,
  ") − log (π": 4.43505,
  ")]": 0.667,
  "Z(x) = Σ": 4.083,
  " π": 0.93505,
  "(y|x) exp(r(x,y)/β)": 8.35705,
  "h(y) = log π": 5.51905,
  "θ": 0.60205,
  "(y|x) − log π": 5.76905,
  "(y|x)": 2.112,
  "m = β [h(y": 4.96305,
  ") − h(y": 3.306,
  "β σ(−m) [∇ log π": 7.6852,
  "(y": 0.917,
  "|x) − ∇ log π": 5.7871,
  "|x)]": 1.473,
  "h(y": 1.473,
  "log π": 2.21305,
  "|x)": 1.195,
  "|y": 0.806,
  "|": 0.278,
};
export function math(g: Stage, value: string, x: number, y: number, size: number, a = 1) {
  if (a <= 0) return;
  if (!value.includes('_{')) {
    g.text(value,x,y,size,'formula',{font:'math',a});
    return;
  }
  const runs = value.split(/_\{([^}]+)\}/).map((text,i) => {
    const subscript = i % 2 === 1;
    const fontSize = subscript ? Math.max(20,size*.64) : size;
    const width = text ? advances[text]*fontSize : 0;
    return {text,fontSize,width,dy:subscript ? size*.31 : 0};
  });
  let pen=x-runs.reduce((sum,r)=>sum+r.width,0)/2;
  for(const r of runs) {
    g.text(r.text,pen,y+r.dy,r.fontSize,'formula',{font:'math',align:'left',a});
    pen+=r.width;
  }
}

export function fraction(g: Stage, x: number, y: number, width: number,
    numerator: string, denominator: string, size: number, ink: string, a = 1) {
  math(g, numerator, x, y - size / 2 - 18, size, a);
  g.line([x - width / 2, y, x + width / 2, y], ink, 2, a);
  math(g, denominator, x, y + size / 2 + 18, size, a);
}

// Sample the visible parameter interval. Its endpoint follows the pen between samples.
export function trace(g: Stage, fn: (u: number) => Point, ink: string,
    end = 1, a = 1, stroke = 4, dashed = false, start = 0) {
  if (a <= 0 || end <= start) return;
  const points = Array.from({length: 65}, (_, i) => fn(mix(start, end, i / 64)));
  g.path(points, ink, stroke, a, true, dashed);
}
