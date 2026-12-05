// Act 3 drawing kit (shared idiom with Act 1). Every coordinate is a 1080p pixel; every motion is a float ease.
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

// ── Act 3 additions ─────────────────────────────────────────────────────────
/** Glass chip with one centred label. */
export function chip(g:Stage, box:Bounds, color:Ink, s:string, a=1, size=24, glass=.4,
    textColor:Ink=P.white, role:TextRole='anchor') {
  if (a <= 0) return;
  const [x, y, w, h] = box;
  g.glass(box, color, glass*a);
  ink(g, s, x+w/2, y+h/2, size, a, textColor, 'center', role);
}
/** A coral strike-through drawn left → right over `t`. */
export function strike(g:Stage, x0:number, x1:number, y:number, t:number, a=1, color:Ink=P.coral) {
  if (t <= 0 || a <= 0) return;
  g.line([x0, y, mix(x0, x1, clamp(t)), y], color, 3.5, a);
}
/** Vector X mark centred on (x, y). */
export function cross(g:Stage, x:number, y:number, s:number, color:Ink, a=1, t=1) {
  if (a <= 0 || t <= 0) return;
  const u = clamp(2*t), v = clamp(2*t-1);
  g.line([x-s, y-s, mix(x-s, x+s, u), mix(y-s, y+s, u)], color, 4, a);
  if (v > 0) g.line([x+s, y-s, mix(x+s, x-s, v), mix(y-s, y+s, v)], color, 4, a);
}
/** Arrow from p to q drawn progressively over `t`. */
export function arrow(g:Stage, p:XY, q:XY, t:number, color:Ink, a=1, st=2.5, dashed=false) {
  if (t <= 0 || a <= 0) return;
  const u = clamp(t);
  g.line([p[0], p[1], mix(p[0], q[0], u), mix(p[1], q[1], u)], color, st, a, u > .98, false, dashed);
}
/** Axis-aligned grid lines inside a box. */
export function grid(g:Stage, box:Bounds, step:number, color:Ink, st:number, a:number) {
  if (a <= 0) return;
  const [x, y, w, h] = box;
  for (let u = step; u < w-.5; u += step) g.line([x+u, y, x+u, y+h], color, st, a);
  for (let v = step; v < h-.5; v += step) g.line([x, y+v, x+w, y+v], color, st, a);
}
/** Smooth on → off envelope between two cues. */
export const span = (b:Clock, first:string, last:string, inF=27, outF=24) => on(b, first, inF)*off(b, last, outF);
