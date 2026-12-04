import {Clock, Stage, ease, mix, type Bounds, type Text} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type Painter = (g: Stage, b: Clock) => void;
export type Point = [number, number];

type Lettering = Partial<Pick<Text, 'color' | 'align' | 'font' | 'rise' | 'role'>>;
export function ink(g: Stage, s: string, x: number, y: number, size: number, a = 1,
  {color = P.white, align = 'center', font = 'math', rise = 1, role = 'sample'}: Lettering = {}) {
  g.text(s, x, y, size, role, {color, align, font, a, rise});
}

export function term(g: Stage, zh: string, en: string, x: number, y: number, size = 31,
  a = 1, align: Text['align'] = 'left', rise = 1) {
  ink(g, g.bilingual ? zh + ' · ' + en : zh, x, y, size, a, {align, rise, role: 'anchor'});
}

// A 16-frame exposure reaches half brightness on the named word itself.
export const onWord = (b: Clock, key: string) => ease((b.frame - b.row.cues[key] + 8) / 16);
export const between = (b: Clock, from: string, to: string) =>
  ease((b.frame - b.row.cues[from]) / (b.row.cues[to] - b.row.cues[from]));

export function solid(g: Stage, box: Bounds, color: string, a = 1) {
  g.data(box, color, .86 * a);
}

export function brackets(g: Stage, x: number, y: number, w: number, h: number,
  a = 1, color: string = P.gold, lip = 15) {
  g.path([[x+lip,y], [x,y], [x,y+h], [x+lip,y+h]], color, 3.2, a, true);
  g.path([[x+w-lip,y], [x+w,y], [x+w,y+h], [x+w-lip,y+h]], color, 3.2, a, true);
}

// Branches leave and enter ports horizontally. The bead follows exactly the painted curve.
export function bend(start: Point, end: Point, t: number): Point {
  const middle = (start[0] + end[0]) / 2;
  const u = 1-t;
  return [u*u*u*start[0] + 3*u*t*middle + t*t*t*end[0], mix(start[1], end[1], t*t*(3-2*t))];
}

export function fork(g: Stage, start: Point, end: Point, color: string, a: number) {
  g.path(Array.from({length: 25}, (_, i) => bend(start, end, i/24)), color, 2.5, a, true);
}

export function node(g: Stage, box: Bounds, color: string, title: string, detail: string,
  a = 1, size = 34, rise = 1) {
  const [x,y,w,h] = box;
  g.glass(box, color, a);
  ink(g, title, x+w/2, y+h/2-22, size, a, {rise});
  ink(g, detail, x+w/2, y+h/2+27, 24, a, {rise});
}

export const PAGE_W = 340, PAGE_H = 166;
// The sample is the short title of the Common Crawl March 2018 release named in sources.md.
// Keeping its domain and wording intact makes a copy or a derived task recognizable.
export function webPage(g: Stage, x: number, y: number, color: string = P.cyan, a = 1, letters = a) {
  g.glass([x,y,PAGE_W,PAGE_H], color, a);
  ink(g, 'commoncrawl.org', x+25,y+32, 22,letters,{align:'left',font:'mono'});
  ink(g, 'March 2018 Crawl', x+25,y+87, 29,letters,{align:'left'});
  ink(g, 'Archive Now Available', x+25,y+130, 29,letters,{align:'left'});
}

export const ORIGIN = 250, SPAN = 1400, RIGHT = ORIGIN+SPAN, RULER_Y = 244, RULER_H = 60;
export function ruler(g: Stage, name: string, value: string, valueAlpha: number, a = 1) {
  const y = RULER_Y+RULER_H+22;
  ink(g, name, ORIGIN,174,43,a,{align:'left'});
  ink(g, value, RIGHT,164,74,valueAlpha*a,{color:P.gold,align:'right',role:'number'});
  solid(g,[ORIGIN,RULER_Y,SPAN,RULER_H],P.cyan,a);
  g.line([ORIGIN,y,RIGHT,y],P.axis,1.5,a);
  for (let i=0; i<=20; i++) {
    const x = ORIGIN+SPAN*i/20;
    g.line([x,y,x,y+(i%5===0 ? 15 : 8)],P.axis,1.5,a);
  }
  ink(g,'0',ORIGIN-23,372,28,a,{role:'number',align:'right'});
}

// Clear the old inscription before a new one uses the same baseline.
export const until = (b: Clock, cue: string, frames = 22) => ease((b.row.cues[cue]-b.frame)/frames);

// The shared join holds the outgoing last pose. Retire its labels before a different
// apparatus occupies the same space; draw a carried page or readout after this call.
export function clearForJoin(g: Stage, b: Clock) {
  if (b.remaining>24) return;
  const out = ease((b.remaining-1)/23);
  for (const mark of g.items) mark.a *= mark.kind==='text' ? out : mix(.18,1,out);
}
