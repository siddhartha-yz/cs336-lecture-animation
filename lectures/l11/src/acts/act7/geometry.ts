// All drawing coordinates refer to the common 1920 × 1080 film plane.
import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, clamp, ease, mix};
export type {Bounds};
export type XY = [number, number];
export type Ink = typeof P[keyof typeof P];
type Align = 'left' | 'center' | 'right';

export const enter = (b: Clock, word: string, frames = 26) => b.fade(word, frames / 60);
export const travel = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));
export const leave = (b: Clock, word: string, frames = 22) =>
  ease((b.row.cues[word] - b.frame) / frames);

export function math(g: Stage, s: string, x: number, y: number, px: number,
    a = 1, color: Ink = P.white, align: Align = 'center') {
  g.text(s, x, y, px, 'formula', {font:'math', color, align, a});
}

type Legend = readonly [word: string, text: string];
// The inscription belongs to the instrument. Clear the old ink before lettering that spot again.
export function inscription(g: Stage, b: Clock, entries: readonly Legend[],
    x = 218, y = 782, size = 31, align: Align = 'left') {
  entries.forEach(([cue, value], i) => {
    const a = enter(b, cue) * (i + 1 < entries.length ? leave(b, entries[i + 1][0]) : 1);
    g.text(value, x, y, size, 'anchor', {font:'math', a, rise:a, align});
  });
}

export function credit(g: Stage, x: number, y: number, a: number, color: Ink = P.white) {
  g.text('Lingle, 2024 · μ-Transfer', x, y, 18, 'source', {font:'serif', align:'right', color, a});
}

export function line(g: Stage, x: number, y: number, X: number, Y: number, color: Ink,
    a = 1, width = 2, dashed = false) {
  g.line([x,y,X,Y], color, width, a, false, true, dashed);
}

export function arrow(g: Stage, from: XY, to: XY, color: Ink, a = 1, width = 3.5) {
  g.line([...from, ...to], color, width, a, true, true);
}

export function point(g: Stage, x: number, y: number, r: number, color: Ink, a = 1) {
  g.dot(x,y,r,P.white,a,true);
  g.dot(x,y,r-1.25,color,a,true);
}

export function curve(g: Stage, sample: (u: number) => XY, color: Ink, a: number,
    end = 1, width = 3.6, dashed = false) {
  if (a <= 0 || end <= 0) return;
  const path: XY[] = [];
  for (let i = 0; i <= 48; i++) path.push(sample(end * i / 48));
  g.path(path,color,width,a,true,dashed);
}

export function bracket(g: Stage, x: number, top: number, bottom: number, lip: number, color: Ink, a: number) {
  g.path([[x+lip,top],[x,top],[x,bottom],[x+lip,bottom]],color,2.6,a,true);
}

export function tick(g: Stage, x: number, y: number, a: number, pass = true, size = 12) {
  if (pass) {
    g.path([[x-size,y],[x-size*.27,y+size*.68],[x+size,y-size*.8]],P.green,4.3,a,true);
  } else {
    line(g,x-size,y-size,x+size,y+size,P.coral,a,4.3);
    line(g,x-size,y+size,x+size,y-size,P.coral,a,4.3);
  }
}
