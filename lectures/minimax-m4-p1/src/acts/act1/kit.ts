// Act 1 · Cinema v3 kit. Every coordinate is a 1080p pixel; every motion is a float ease.
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P, measureTex};
export type {Bounds, Point};
export type XY = Point;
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
/** Focus envelope: full ink while active, a dim context level otherwise. */
export const dimTo = (active:number, low=.28) => mix(low, 1, clamp(active));

const HAN = /\p{Script=Han}/u;
/** Bilingual label: Latin Modern for Latin, Noto Serif SC for Han; Han glyphs rise in. */
export function ink(g:Stage, s:string, x:number, y:number, size:number, a=1, color:Ink=P.white,
    align:'left'|'center'|'right'='center', role:TextRole='anchor', weight:400|700=400) {
  if (a <= .002) return;
  g.text(s, x, y, size, role, {a:clamp(a), color, align, font:'math', weight,
    rise:HAN.test(s) ? clamp(4*a) : 1});
}
/** Monospace digits / compact codes. */
export function mono(g:Stage, s:string, x:number, y:number, size:number, a=1, color:Ink=P.white,
    align:'left'|'center'|'right'='center') {
  if (a <= .002) return;
  g.text(s, x, y, size, 'number', {a:clamp(a), color, align, font:'mono'});
}
/** LaTeX with 3B1B Write: stroke-then-fill, always starting from 0 and finishing cleanly at 1. */
export function tex(g:Stage, latex:string, x:number, y:number, size:number,
    {a=1, write=1, color=P.white as Ink, align='center' as 'left'|'center'|'right', glow=0, role='formula' as TextRole}={}) {
  if (a <= .002 || write <= 0) return;
  g.tex(latex, x, y, size, role, {a:clamp(a), write:clamp(write), color, align, glow:write >= 1 ? glow : 0});
}
export const texW = (latex:string, size:number) => measureTex(latex, size).width;
export const col = (c:Ink, s:string) => `\\textcolor{${c}}{${s}}`;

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
/** Point on a cubic Bézier. */
export function bez(p0:XY, c1:XY, c2:XY, p1:XY, t:number):XY {
  const u = 1-t;
  return [u*u*u*p0[0]+3*u*u*t*c1[0]+3*u*t*t*c2[0]+t*t*t*p1[0],
    u*u*u*p0[1]+3*u*u*t*c1[1]+3*u*t*t*c2[1]+t*t*t*p1[1]];
}
/** Vertical S-curve control points. */
export function sCtl(p0:XY, p1:XY):[XY, XY, XY, XY] {
  const ym = (p0[1]+p1[1])/2;
  return [p0, [p0[0], ym], [p1[0], ym], p1];
}
/** Sampled S-curve as a polyline. */
export function sPath(p0:XY, p1:XY, n=28):XY[] {
  const [a, c1, c2, d] = sCtl(p0, p1);
  return Array.from({length:n+1}, (_, i) => bez(a, c1, c2, d, i/n));
}
/** Horizontal S-curve control points. */
export function hCtl(p0:XY, p1:XY):[XY, XY, XY, XY] {
  const xm = (p0[0]+p1[0])/2;
  return [p0, [xm, p0[1]], [xm, p1[1]], p1];
}
/** Sampled horizontal S-curve. */
export function hPath(p0:XY, p1:XY, n=28):XY[] {
  const [a, c1, c2, d] = hCtl(p0, p1);
  return Array.from({length:n+1}, (_, i) => bez(a, c1, c2, d, i/n));
}
/** A travelling packet: glowing core plus a short afterimage, fading at both ports. */
export function packet(g:Stage, path:XY[], u:number, color:Ink, a=1, r=7) {
  if (a <= 0 || u <= 0 || u >= 1) return;
  for (const [lag, rad, op] of [[.055, .55, .28], [.026, .78, .55], [0, 1, 1]]) {
    const t = u-lag, env = clamp(t/.06)*clamp((1-u)/.06)*a;
    if (env <= 0) continue;
    const [x, y] = along(path, t);
    g.dot(x, y, r*rad, color, env*op, !lag, lag ? 0 : 12);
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
/** Gradient interval bar split into `n` cells with per-cell glow lighting. */
export function intervals(g:Stage, [x, y, w, h]:Bounds, n:number, a:number,
    {c1=P.blue as Ink, c2=P.cyan as Ink, hi1=P.cyan as Ink, hi2=P.green as Ink, base=.3, lit=((_:number) => 0) as (i:number) => number, glow=10, edge=P.white as Ink}={}) {
  if (a <= .002) return;
  const cw = w/n;
  g.gradRect([x, y, w, h], c1, c2, {a:a*base, line:edge, st:1.2});
  for (let i = 1; i < n; i++) g.line([x+i*cw, y, x+i*cw, y+h], edge, 1, .45*a);
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    if (l > .01) g.gradRect([x+i*cw, y, cw, h], hi1, hi2, {a:a*l, line:P.white, st:1.4, glow:glow*l});
  }
}
/** Circular progress dial (track + glowing arc + ticks). */
export function dial(g:Stage, cx:number, cy:number, r:number, t:number, color:Ink, a:number, lit=1) {
  if (a <= .002) return;
  g.path(arc(cx, cy, r, 0, 2*Math.PI, 64), P.axis, 4.5, .65*a, true);
  for (let i = 0; i < 24; i++) {
    const q = -Math.PI/2+i*Math.PI/12, r0 = r+7, r1 = r+(i%6 ? 11 : 15);
    g.line([cx+r0*Math.cos(q), cy+r0*Math.sin(q), cx+r1*Math.cos(q), cy+r1*Math.sin(q)], P.gloss, 1.3, .42*a);
  }
  if (t > .002) {
    const q1 = -Math.PI/2+2*Math.PI*clamp(t);
    g.path(arc(cx, cy, r, -Math.PI/2, q1, 64), color, 7, a*mix(.55, 1, lit), true, false, 14*lit);
    g.dot(cx+r*Math.cos(q1), cy+r*Math.sin(q1), 7.5, color, a, true, 10*lit);
    g.dot(cx+r*Math.cos(q1), cy+r*Math.sin(q1), 3, P.white, a);
  }
}
/** Vector check mark with optional bloom glow. */
export function check(g:Stage, x:number, y:number, s:number, color:Ink, a=1, glow=8) {
  if (a <= .002) return;
  g.path([[x, y], [x+.36*s, y+.36*s], [x+s, y-.42*s]], color, 3.2, a, true, false, glow);
}
/** Down-pointing alert arrow drawn as vector strokes. */
export function downArrow(g:Stage, x:number, y:number, h:number, color:Ink, a=1) {
  if (a <= .002) return;
  g.line([x, y-h/2, x, y+h/2], color, 3, a, true, true, false, 8);
}
/** Luminous Cinema v3 glass card with top gradient accent stripe and two-line bilingual label. */
export function plaque(g:Stage, box:Bounds, color:Ink, en:string, zh:string, a=1,
    sizes:[number, number]=[26, 22], glass=.48, textColor:Ink=P.white, accent2?:Ink) {
  if (a <= .002) return;
  const [x, y, w, h] = box;
  g.glass(box, color, glass*a, 8*a);
  g.gradRect([x+2, y+2, w-4, 5], color, accent2 ?? P.white, {a:.85*a, line:color, st:0, glow:6*a});
  const gap = (sizes[0]+sizes[1])*.5+16;
  ink(g, en, x+w/2, y+h/2-gap/2+3, sizes[0], a, textColor);
  ink(g, zh, x+w/2, y+h/2+gap/2+3, sizes[1], a, P.gloss);
}
