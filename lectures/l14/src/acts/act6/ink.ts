import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Point = [number, number];
export type Scene = (g: Stage, b: Clock) => void;
export const on = (b: Clock, key: string, frames = 42) => b.fade(key, frames / 60);
export const span = (b: Clock, a: string, z: string) =>
  ease((b.frame - b.row.cues[a]) / (b.row.cues[z] - b.row.cues[a]));
export const colors = [P.cyan, P.gold, P.green, P.purple];

export function ink(g: Stage, s: string, x: number, y: number, size: number,
    a = 1, color: string = P.white, role: TextRole = 'formula',
    align: 'left' | 'right' | 'center' = 'center') {
  g.text(s, x, y, size, role, {a, color, align, font: role === 'source' ? 'serif' : 'math'});
}
export function anchor(g: Stage, s: string, x: number, y: number, size = 28, a = 1, color: string = P.white) {
  ink(g, s, x, y, size, a, color, 'anchor');
}
export function bulb(g: Stage, x: number, y: number, r: number, c: string, a = 1) {
  g.dot(x, y, r + 1.3, P.white, a, true);
  g.dot(x, y, r, c, a, true);
}
export function packet(g: Stage, from: Point, to: Point, t: number, c: string, a = 1) {
  const u = clamp(t);
  bulb(g, mix(from[0], to[0], u), mix(from[1], to[1], u), 6, c,
    a * ease(u / .09) * ease((1 - u) / .09));
}
// Segment lengths encode a normalized mixture. Leave a hairline between sources.
export function mixture(g: Stage, x: number, y: number, w: number, h: number, weights: number[], a = 1) {
  const total = weights.reduce((sum, n) => sum + n, 0);
  let left = x;
  weights.forEach((v, i) => {
    const length = w * v / total;
    if (length > 2) g.data([left, y, length - 2, h], colors[i % colors.length], a);
    left += length;
  });
}
export function rack(g: Stage, x: number, y: number, w: number, h: number, active: number) {
  g.rect([x, y, w, h], P.lightCyan, 2, .85, true);
  for (let r = 0; r < 5; r++) {
    const top = y + 12 + r * (h - 20) / 5;
    for (let c = 0; c < 3; c++) {
      g.data([x + 13 + c * (w - 50) / 3, top, (w - 65) / 3, (h - 50) / 5],
        r % 2 ? P.blue : P.cyan, mix(.33, .96, active));
    }
    bulb(g, x + w - 17, top + (h - 50) / 10, 3.2, P.green, mix(.3, 1, active));
  }
}
// Deterministic uniform area samples on a 3-source simplex (Dirichlet(1,1,1)).
export function simplex(g: Stage, x: number, y: number, w: number, h: number, a: number, spread = 1) {
  const top: Point = [x + w / 2, y];
  g.path([[x,y+h],top,[x+w,y+h],[x,y+h]],P.lightCyan,2.4,.9,true);
  for (let i = 1; i <= 3; i++) {
    const k = i / 4;
    g.line([x+w*k/2,y+h*(1-k),x+w*(1-k/2),y+h*(1-k)],P.axis,1,.6);
    g.line([x+w*k,y+h,x+w*k/2,y+h*(1-k)],P.axis,1,.6);
  }
  for (let i = 1; i <= 31; i++) {
    const r = Math.sqrt((i * .618033989) % 1), u = (i * .414213562) % 1;
    const px = x+w*((1-r)/2+r*u), py = y+h*r;
    bulb(g,mix(top[0],px,spread),mix(y+h*2/3,py,spread),3.8,P.cyan,a);
  }
}
