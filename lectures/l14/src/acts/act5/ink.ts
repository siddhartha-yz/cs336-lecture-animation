import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P};
export type Point = [number, number];

export const at = (b: Clock, cue: string, duration = 48) => b.fade(cue, duration / 60);
export const span = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));

export function label(g: Stage, value: string, x: number, y: number, size: number,
  color: string = P.white, a = 1, role: TextRole = 'sample') {
  g.text(value, x, y, size, role, {color, a, font: role === 'source' ? 'serif' : 'math'});
}
export function anchor(g: Stage, value: string, x: number, y: number, size = 32,
  color: string = P.white, a = 1) {
  label(g, value, x, y, size, color, a, 'anchor');
}
export function tile(g: Stage, x: number, y: number, w: number, h: number, color: string, a = 1) {
  if (w > 0 && h > 0) g.data([x, y, w, h], color, a);
}

// Travelling token on a physical conduit. Its speed is measured along the wire,
// and both ends fade before a new token leaves the inlet.
export function conduit(g: Stage, points: Point[], color: string, frame: number,
  period: number, a = 1) {
  g.path(points, color, 2.5, .65 * a, true);
  const lengths = points.slice(1).map(([x,y],i) => Math.hypot(x-points[i][0],y-points[i][1]));
  const u = ((frame % period) + period) % period / period;
  let distance = u * lengths.reduce((n,d) => n+d, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (distance <= lengths[i] && lengths[i] > 0) {
      const t = distance / lengths[i];
      const x = mix(points[i][0], points[i+1][0], t), y = mix(points[i][1], points[i+1][1], t);
      const alpha = a * ease(u / .12) * ease((1-u) / .12);
      g.dot(x, y, 8, color, .45 * alpha);
      g.dot(x, y, 4, P.white, alpha);
      break;
    }
    distance -= lengths[i];
  }
}

export function loopPoints(x: number, y: number, rx: number, ry: number, fraction = 1): Point[] {
  return Array.from({length: 49}, (_,i) => {
    const angle = -Math.PI / 2 + 2 * Math.PI * fraction * i / 48;
    return [x + rx * Math.cos(angle), y + ry * Math.sin(angle)];
  });
}
