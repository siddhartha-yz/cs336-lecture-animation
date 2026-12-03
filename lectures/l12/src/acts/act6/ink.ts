import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type Point = [number, number];
export type Scene = (g: Stage, b: Clock) => void;

// A replacement label starts on its word. Its predecessor leaves the same space first.
export function before(b: Clock, cue: string, lead = 18) {
  return ease((b.row.cues[cue] - b.frame) / lead);
}

export function term(g: Stage, zh: string, en: string, a = 1) {
  if (a <= 0) return;
  if (g.bilingual) {
    g.text(zh, 244, 100, 43, 'anchor', {align: 'left', a, rise: a});
  }
  const left = g.bilingual ? 244 + zh.length * 43 + 34 : 244;
  g.text(en, left, 101, g.bilingual ? 33 : 43, 'anchor',
    {align: 'left', font: 'math', a, rise: a, color: P.lightCyan});
}

export function tag(g: Stage, value: string, x: number, y: number, w: number, a = 1, size = 31, h = 72) {
  g.glass([x - w / 2, y - h / 2, w, h], P.blue, .95 * a);
  g.text(value, x, y, size, 'anchor', {font: 'math', a});
}

// Open ends keep the cell or group being measured visible.
export function corners(g: Stage, [x, y, w, h]: Bounds, a = 1, leg = 16, color: string = P.gold) {
  for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1],
    [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    g.path([[px, py + sy * leg], [px, py], [px + sx * leg, py]], color, 3, a);
  }
}

export function gridLines(g: Stage, x: number, y: number, cols: number, rows: number, pitch: number, a: number) {
  g.rect([x, y, cols * pitch, rows * pitch], P.lightCyan, 1.6, .79 * a, true);
  for (let c = 1; c < cols; c++)
    g.line([x + c * pitch, y, x + c * pitch, y + rows * pitch], P.axis, 1.25, a);
  for (let r = 1; r < rows; r++)
    g.line([x, y + r * pitch, x + cols * pitch, y + r * pitch], P.axis, 1.25, a);
}

// Trace by distance along the actual polyline. The moving tip stays continuous at a bend.
export function trace(g: Stage, pts: Point[], t: number, color: string, a = 1, width = 3, arrow = false, dashed = false) {
  if (t <= 0 || a <= 0) return pts[0];
  const lengths = pts.slice(1).map(([x,y], i) => Math.hypot(x - pts[i][0], y - pts[i][1]));
  let left = lengths.reduce((sum, d) => sum + d, 0) * clamp(t);
  const visible: Point[] = [pts[0]];
  for (let i = 0; i < lengths.length; i++) {
    const [x,y] = pts[i], [X,Y] = pts[i+1], d = lengths[i];
    if (!d) continue;
    const u = Math.min(1, left / d);
    visible.push([mix(x, X, u), mix(y, Y, u)]);
    left -= d;
    if (left <= 0) break;
  }
  g.path(visible, color, width, a, true, dashed);
  if (arrow && visible.length >= 2) {
    const [x,y] = visible[visible.length - 1], [p,q] = visible[visible.length - 2];
    const angle = Math.atan2(y - q, x - p);
    const head = 15 * clamp(t * 12);
    g.path([[x - head * Math.cos(angle - .5), y - head * Math.sin(angle - .5)], [x,y],
      [x - head * Math.cos(angle + .5), y - head * Math.sin(angle + .5)]], color, width, a);
  }
  return visible[visible.length-1];
}

export function curve(a: Point, b: Point, c: Point, d: Point): Point[] {
  return Array.from({length: 33}, (_, i) => {
    const t = i / 32, s = 1 - t;
    return [s*s*s*a[0] + 3*s*s*t*b[0] + 3*s*t*t*c[0] + t*t*t*d[0],
      s*s*s*a[1] + 3*s*s*t*b[1] + 3*s*t*t*c[1] + t*t*t*d[1]];
  });
}
