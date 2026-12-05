// Act 2 drawing kit (forked from the approved Act 1 kit). Every coordinate is a 1080p pixel; every motion is a float ease.
import {Clock, Stage, clamp, ease, mix, type Bounds, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P};
export type {Bounds};
export type XY = [number, number];
export type Ink = string;

/** Frame of a named cue. */
export const at = (b:Clock, cue:string) => {
  const f = b.row.cues[cue];
  if (f === undefined) throw Error(b.row.id+': unknown cue '+cue);
  return f;
};
/** 0 → 1 over `frames`, starting on the cue frame. */
export const on = (b:Clock, cue:string, frames=27) => ease((b.frame-at(b, cue))/frames);
/** 1 → 0 over `frames`, finishing on the cue frame (a label retires before its successor). */
export const off = (b:Clock, cue:string, frames=24) => 1-ease((b.frame-at(b, cue)+frames)/frames);
export const since = (b:Clock, cue:string) => b.frame-at(b, cue);
export const ramp = (f:number, start:number, length:number) => ease((f-start)/length);
export const lin = (f:number, start:number, length:number) => clamp((f-start)/length);
/** Ease between two cues. */
export const between = (b:Clock, first:string, last:string) =>
  ease((b.frame-at(b, first))/Math.max(1, at(b, last)-at(b, first)));

const HAN = /\p{Script=Han}/u;
/** Bilingual label: Latin Modern for Latin, Noto Serif SC for Han; Han glyphs rise in. */
export function ink(g:Stage, s:string, x:number, y:number, size:number, a=1, color:Ink=P.white,
    align:'left'|'center'|'right'='center', role:TextRole='anchor', weight:400|700=400) {
  if (a <= 0) return;
  g.text(s, x, y, size, role, {a:clamp(a), color, align, font:'math', weight,
    rise:HAN.test(s) ? clamp(4*a) : 1});
}
/** Thousands separators with a fixed number of decimals (natural Arabic numerals only). */
export function fmt(v:number, decimals=0) {
  const neg = v < 0, s = Math.abs(v).toFixed(decimals);
  const [whole, frac] = s.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '−' : '')+grouped+(frac ? '.'+frac : '');
}
/** Count-up readout that lands exactly on the published value. */
export const counted = (value:number, t:number, decimals=0) => fmt(value*clamp(t), decimals);

/** Polyline of a circular arc (radians, 0 = +x, clockwise on screen). */
export function arc(cx:number, cy:number, r:number, a0:number, a1:number, n=48):XY[] {
  return Array.from({length:n+1}, (_, i) => {
    const q = mix(a0, a1, i/n);
    return [cx+r*Math.cos(q), cy+r*Math.sin(q)] as XY;
  });
}
/** Partial polyline: the first fraction `t` of the path, by arc length. */
export function trace(points:XY[], t:number):XY[] {
  if (t >= 1) return points;
  if (t <= 0 || points.length < 2) return [];
  const seg = points.slice(1).map(([x, y], i) => Math.hypot(x-points[i][0], y-points[i][1]));
  let d = seg.reduce((s, v) => s+v, 0)*t;
  const out:XY[] = [points[0]];
  for (let i = 0; i < seg.length; i++) {
    if (d >= seg[i]) { out.push(points[i+1]); d -= seg[i]; continue; }
    const k = seg[i] ? d/seg[i] : 0;
    out.push([mix(points[i][0], points[i+1][0], k), mix(points[i][1], points[i+1][1], k)]);
    break;
  }
  return out;
}
export function along(points:XY[], t:number):XY {
  const part = trace(points, clamp(t));
  return part.length ? part[part.length-1] : points[0];
}
/** A travelling packet: bright core plus a short afterimage, fading at both ports. */
export function packet(g:Stage, path:XY[], u:number, color:Ink, a=1, r=7) {
  if (a <= 0 || u <= 0 || u >= 1) return;
  for (const [lag, rad, op] of [[.05, .55, .28], [.025, .78, .5], [0, 1, 1]]) {
    const t = u-lag, env = clamp(t/.06)*clamp((1-u)/.06)*a;
    if (env <= 0) continue;
    const [x, y] = along(path, t);
    g.dot(x, y, r*rad, color, env*op);
    if (!lag) g.dot(x, y, r*.38, P.white, env);
  }
}
/** Periodic phase in [0,1). */
export const cycle = (frame:number, period:number, offset=0) => ((frame/period+offset)%1+1)%1;
/** Deterministic pseudo-random in [0,1) for layout choices (never for motion). */
export function hash(i:number, j=0) {
  const s = Math.sin(i*127.1+j*311.7)*43758.5453;
  return ((s%1)+1)%1;
}
/** Check mark drawn as a vector stroke (no glyph dependency). */
export function check(g:Stage, x:number, y:number, s:number, color:Ink, a=1) {
  g.path([[x, y], [x+.36*s, y+.36*s], [x+s, y-.42*s]], color, 3, a);
}
/** Down-pointing alert arrow drawn as vector strokes. */
export function downArrow(g:Stage, x:number, y:number, h:number, color:Ink, a=1) {
  g.line([x, y-h/2, x, y+h/2], color, 3, a, true);
}
/** Glass container with a centred two-line bilingual label. */
export function plaque(g:Stage, box:Bounds, color:Ink, en:string, zh:string, a=1,
    sizes:[number, number]=[28, 24], glass=.5, textColor:Ink=P.white) {
  const [x, y, w, h] = box;
  g.glass(box, color, glass*a);
  const gap = (sizes[0]+sizes[1])*.5+18;
  ink(g, en, x+w/2, y+h/2-gap/2, sizes[0], a, textColor);
  ink(g, zh, x+w/2, y+h/2+gap/2, sizes[1], a, P.gloss);
}

// ── Act 2 additions ────────────────────────────────────────────────────────
/** Straight arrow revealed from its tail by fraction `t`. */
export function arrow(g:Stage, x1:number, y1:number, x2:number, y2:number, color:Ink, st=2.5, a=1, t=1, dashed=false) {
  if (a <= 0 || t <= 0) return;
  g.line([x1, y1, mix(x1, x2, clamp(t)), mix(y1, y2, clamp(t))], color, st, a, true, false, dashed);
}
/** Closed circle outline as a polyline. */
export function ring(g:Stage, x:number, y:number, r:number, color:Ink, st=2, a=1, dashed=false) {
  if (a > 0) g.path(arc(x, y, r, 0, 2*Math.PI, 56), color, st, a, false, dashed);
}
/** Diagonal cross (strike-out) mark. */
export function cross(g:Stage, x:number, y:number, s:number, color:Ink, a=1, st=3.5) {
  g.line([x-s, y-s, x+s, y+s], color, st, a);
  g.line([x-s, y+s, x+s, y-s], color, st, a);
}
/** Horizontal curly brace from x0 to x1; tip points down (dir=1) or up (dir=-1). */
export function brace(g:Stage, x0:number, x1:number, y:number, d:number, color:Ink, a=1, dir=1, st=2) {
  if (a <= 0) return;
  const m = (x0+x1)/2, q = d*dir;
  g.path([[x0, y], [x0+12, y+q*.5], [m-14, y+q*.5], [m, y+q], [m+14, y+q*.5], [x1-12, y+q*.5], [x1, y]], color, st, a);
}
/** Vertical curly brace from y0 to y1 at x; tip points left (dir=-1) or right (dir=1). */
export function vbrace(g:Stage, x:number, y0:number, y1:number, d:number, color:Ink, a=1, dir=-1, st=2) {
  if (a <= 0) return;
  const m = (y0+y1)/2, q = d*dir;
  g.path([[x, y0], [x+q*.5, y0+12], [x+q*.5, m-14], [x+q, m], [x+q*.5, m+14], [x+q*.5, y1-12], [x, y1]], color, st, a);
}
/** Single centred glyph with optional vector hat / bar and small super/subscripts (no combining marks). */
export function sym(g:Stage, base:string, x:number, y:number, size:number, color:Ink, a=1,
    o:{hat?:boolean; bar?:boolean; sup?:string; sub?:string; tall?:boolean}={}) {
  if (a <= 0) return;
  ink(g, base, x, y, size, a, color, 'center', 'formula');
  const top = o.tall ? .36 : .3;
  if (o.hat) g.path([[x-.2*size, y-(top+.08)*size], [x, y-(top+.22)*size], [x+.2*size, y-(top+.08)*size]], color, Math.max(2, size/22), a);
  if (o.bar) g.line([x-.24*size, y-(top+.12)*size, x+.24*size, y-(top+.12)*size], color, Math.max(2, size/22), a);
  if (o.sup) ink(g, o.sup, x+.3*size, y-.34*size, .56*size, a, color, 'left', 'formula');
  if (o.sub) ink(g, o.sub, x+.3*size, y+.3*size, .56*size, a, color, 'left', 'formula');
}
/** Gear outline (teeth on a circle) rotated by `rot` radians. */
export function gear(g:Stage, cx:number, cy:number, r:number, teeth:number, rot:number, color:Ink, a=1, st=2.5) {
  if (a <= 0) return;
  const pts:XY[] = [];
  const n = teeth*4;
  for (let i = 0; i <= n; i++) {
    const q = rot+2*Math.PI*i/n, k = i%4, rr = k === 1 || k === 2 ? r : r*.8;
    pts.push([cx+rr*Math.cos(q), cy+rr*Math.sin(q)]);
  }
  g.path(pts, color, st, a);
  g.path(arc(cx, cy, r*.32, 0, 2*Math.PI, 28), color, st, a);
}
