import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, ease, mix};
export type Point = [number, number];
export const on = (b: Clock, cue: string, frames = 38) => b.fade(cue, frames / 60);
export const phase = (b: Clock, cue: string, delay: number, frames: number) =>
  ease((b.frame - b.row.cues[cue] - delay) / frames);

export function text(g: Stage, value: string, x: number, y: number, size: number,
  color: string = P.white, a = 1, role: TextRole = 'sample') {
  g.text(value, x, y, size, role, {color, a, font: role === 'source' ? 'serif' : 'math',
    rise: /\p{Script=Han}/u.test(value) ? clamp(a * 5) : 1});
}

export function anchor(g: Stage, value: string, x: number, y: number, size = 32, a = 1) {
  text(g, value, x, y, size, P.white, a, 'anchor');
}

export function tile(g: Stage, x: number, y: number, w: number, h: number, color: string, a = 1) {
  g.data([x - w / 2, y - h / 2, w, h], color, a);
}

export function tag(g: Stage, value: string, x: number, y: number, w: number,
  color: string, a = 1, size = 30, h = 58) {
  g.glass([x - w / 2, y - h / 2, w, h], color, a);
  text(g, value, x, y, size, P.white, a);
}

// The packet vanishes at both ports before the next pass starts.
export function packet(g: Stage, from: Point, to: Point, frame: number,
  period: number, color: string, a = 1) {
  const u = ((frame % period) + period) % period / period;
  const alpha = a * ease(u / .12) * ease((1 - u) / .12);
  const x = mix(from[0], to[0], u), y = mix(from[1], to[1], u);
  g.dot(x, y, 7, color, alpha);
  g.dot(x, y, 2.6, P.white, alpha);
}

export function page(g: Stage, x: number, y: number, w: number, h: number,
  color: string, a = 1) {
  const fold = Math.min(w / 5, h / 6);
  g.path([[x,y],[x+w-fold,y],[x+w,y+fold],[x+w,y+h],[x,y+h],[x,y]],color,2.5,a,true);
  g.path([[x+w-fold,y],[x+w-fold,y+fold],[x+w,y+fold]],color,2,a);
}

// Short typeset lines stand for the same bytes wherever the page is copied.
export function lines(g: Stage, x: number, y: number, w: number, pitch: number,
  lengths: readonly number[], color: string, a = 1) {
  lengths.forEach((length, i) => g.line([x, y + i*pitch, x + w*length, y + i*pitch], color, 4, a));
}
