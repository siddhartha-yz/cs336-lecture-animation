import {Clock, Stage, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, ease, mix, P};
export type Point = [number, number];
export const on = (b: Clock, cue: string, frames = 40) => b.fade(cue, frames / 60);

export function ink(g: Stage, value: string, x: number, y: number, size: number,
  color: string = P.white, a = 1, role: TextRole = 'sample') {
  g.text(value, x, y, size, role, {color, a, font: 'math'});
}

export function anchor(g: Stage, value: string, x: number, y: number, a = 1, size = 30) {
  ink(g, value, x, y, size, P.white, a, 'anchor');
}

export function source(g: Stage, value: string) {
  g.text(value, 1716, 842, 18, 'source', {font: 'serif', color: P.gloss, align: 'right'});
}

// A signal travels at constant distance per frame, including across elbows.
// Its brightness vanishes at the ports before a new packet leaves the source.
export function wire(g: Stage, path: Point[], frame: number, color: string,
  a = 1, period = 155, offset = 0) {
  g.path(path, color, 2, a * .60, true);
  const t = ((frame / period + offset) % 1 + 1) % 1;
  const lengths = path.slice(1).map(([x, y], i) => Math.hypot(x-path[i][0], y-path[i][1]));
  let distance = t * lengths.reduce((sum, length) => sum + length, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (lengths[i] > 0 && distance <= lengths[i]) {
      const u = distance / lengths[i];
      const x = mix(path[i][0], path[i+1][0], u), y = mix(path[i][1], path[i+1][1], u);
      const light = a * ease(t / .09) * ease((1-t) / .09);
      g.dot(x, y, 6.5, color, light, true);
      g.dot(x, y, 2.6, P.white, light);
      return;
    }
    distance -= lengths[i];
  }
}

export function token(g: Stage, x: number, y: number, w: number, h: number, color: string, a = 1) {
  g.data([x-w/2, y-h/2, w, h], color, a);
}

// A small facsimile of a source file. An unequal line pattern distinguishes the files.
export function file(g: Stage, x: number, y: number, w: number, h: number,
  color: string, a = 1, variant = 0) {
  const fold = w * .22;
  g.path([[x,y],[x+w-fold,y],[x+w,y+fold],[x+w,y+h],[x,y+h],[x,y]], color, 2, a, true);
  g.path([[x+w-fold,y],[x+w-fold,y+fold],[x+w,y+fold]], color, 1.5, a);
  for (let i = 0; i < 3; i++) {
    const yy = y+h*(.4+i*.18);
    g.line([x+w*.16, yy, x+w*(.48+.13*((i+variant)%3)), yy], color, 2.5, a);
  }
}

export function circuit(g: Stage, x: number, y: number, scale: number, color: string, a = 1) {
  const s = scale;
  g.glass([x-57*s,y-46*s,114*s,92*s], color, a);
  for (let i = -1; i <= 1; i++) {
    for (const sign of [-1,1]) {
      g.line([x+sign*57*s,y+i*24*s,x+sign*73*s,y+i*24*s],color,3*s,a);
      g.line([x+i*30*s,y+sign*46*s,x+i*30*s,y+sign*60*s],color,3*s,a);
    }
    for (let j = -1; j <= 1; j++)
      token(g,x+j*27*s,y+i*22*s,18*s,14*s,color,a);
  }
}
