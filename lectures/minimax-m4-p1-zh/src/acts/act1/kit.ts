// Act 1 · Refined 3Blue1Brown Cinema kit: luminous adjacent-hue gradients, crisp vector edges, restrained focal glow.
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
/** 1 → 0 over `frames`, finishing on the cue frame. */
export const off = (b:Clock, cue:string, frames=24) => 1-ease((b.frame-at(b, cue)+frames)/frames);
export const ramp = (f:number, start:number, length:number) => ease((f-start)/length);
export const lin = (f:number, start:number, length:number) => clamp((f-start)/length);
/** Spotlight dimming envelope: full ink while active, quiet context otherwise. */
export const dimTo = (active:number, low=.26) => mix(low, 1, clamp(active));

const HAN = /\p{Script=Han}/u;
/** Bilingual crisp matte label (Latin Modern + Noto Serif SC). */
export function ink(g:Stage, s:string, x:number, y:number, size:number, a=1, color:Ink=P.white,
    align:'left'|'center'|'right'='center', role:TextRole='anchor', weight:400|700=400) {
  if (a <= .002) return;
  g.text(s, x, y, size, role, {a:clamp(a), color, align, font:'math', weight,
    rise:HAN.test(s) ? clamp(4*a) : 1});
}
/** Smooth dual-layer color cross-fade for text (zero hard color swaps). */
export function crossInk(g:Stage, s:string, x:number, y:number, size:number, a:number,
    c0:Ink, c1:Ink, blend:number, align:'left'|'center'|'right'='center', role:TextRole='anchor') {
  const t = clamp(blend);
  if (a*(1-t) > .002) ink(g, s, x, y, size, a*(1-t), c0, align, role);
  if (a*t > .002) ink(g, s, x, y, size, a*t, c1, align, role);
}
/** Monospace digits / compact codes. */
export function mono(g:Stage, s:string, x:number, y:number, size:number, a=1, color:Ink=P.white,
    align:'left'|'center'|'right'='center') {
  if (a <= .002) return;
  g.text(s, x, y, size, 'number', {a:clamp(a), color, align, font:'mono'});
}
/** LaTeX with pure 3B1B Write animation (always starting from 0, zero glow). */
export function tex(g:Stage, latex:string, x:number, y:number, size:number,
    {a=1, write=1, color=P.white as Ink, align='center' as 'left'|'center'|'right', role='formula' as TextRole}={}) {
  if (a <= .002 || write <= 0) return;
  g.tex(latex, x, y, size, role, {a:clamp(a), write:clamp(write), color, align});
}
export const texW = (latex:string, size:number) => measureTex(latex, size).width;
export const col = (c:Ink, s:string) => `\\textcolor{${c}}{${s}}`;

/** Luminous adjacent-hue gradient bar (strictly glow = 0 on rect, crisp 1–1.4px edge). */
export function gradBar(g:Stage, [x, y, w, h]:Bounds, fill1:Ink, fill2:Ink, a=1,
    {dir='x' as 'x'|'y', line=P.white as Ink, st=1.25, fillAlpha=.88, main=true}={}) {
  if (a <= .002 || w <= .4 || h <= .4) return;
  const alpha = clamp(a);
  if (fillAlpha >= .72 || st <= 0) {
    g.gradRect([x, y, w, h], fill1, fill2, {dir, line, st, a:alpha*fillAlpha, glow:0, main});
  } else {
    g.gradRect([x, y, w, h], fill1, fill2, {dir, line:fill1, st:0, a:alpha*fillAlpha, glow:0, main:false});
    g.rect([x, y, w, h], line, st, alpha, main);
  }
}
/** Smooth dual-layer gradient bar cross-fading cleanly from [f0a, f0b] to [f1a, f1b] (zero hard color swaps). */
export function crossGradBar(g:Stage, box:Bounds, fill0:readonly [Ink, Ink], fill1:readonly [Ink, Ink],
    blend:number, a=1, {dir='x' as 'x'|'y', line=P.white as Ink, st=1.25, fillAlpha=.88, main=true}={}) {
  const t = clamp(blend);
  if (a*(1-t) > .002) gradBar(g, box, fill0[0], fill0[1], a*(1-t), {dir, line, st, fillAlpha, main});
  if (a*t > .002) gradBar(g, box, fill1[0], fill1[1], a*t, {dir, line, st, fillAlpha, main});
}
/** Flat matte 3B1B rectangle (solid fillOpacity 0.80-0.90 + crisp 1.25px white edge, zero glow). */
export function matteBar(g:Stage, [x, y, w, h]:Bounds, fill:Ink, a=1,
    {line=P.white as Ink, st=1.25, fillAlpha=.86, main=true}={}) {
  if (a <= .002 || w <= .4 || h <= .4) return;
  g.poly([[x, y], [x+w, y], [x+w, y+h], [x, y+h]], {fill, line, st, a:clamp(a), fillAlpha, main});
}
/** Smooth dual-layer matte bar cross-fading cleanly from fill0 to fill1. */
export function crossBar(g:Stage, box:Bounds, fill0:Ink, fill1:Ink, blend:number, a=1,
    {line=P.white as Ink, st=1.25, fillAlpha=.86, main=true}={}) {
  const t = clamp(blend);
  if (a*(1-t) > .002) matteBar(g, box, fill0, a*(1-t), {line, st, fillAlpha, main});
  if (a*t > .002) matteBar(g, box, fill1, a*t, {line, st, fillAlpha, main});
}
/** Restrained focal accent dot (glow strictly 5..7) for a single hero curve tip or moving focal marker. */
export function accentDot(g:Stage, x:number, y:number, r:number, color:Ink, a=1, glow=6) {
  if (a <= .002 || r <= .5) return;
  const al = clamp(a), gl = Math.min(7, Math.max(0, glow));
  g.dot(x, y, r, color, al, true, gl*al);
  g.dot(x, y, r*.36, P.white, al);
}
/** Manim SurroundingRectangle: thin 1.5px unfilled spotlight frame, zero glow. */
export function surround(g:Stage, box:Bounds, color:Ink=P.gold, a=1, st=1.5) {
  if (a <= .002) return;
  g.rect(box, color, st, clamp(a), false, false);
}
/** Clean Manim curly brace pointing up (-1) or down (+1). */
export function brace(g:Stage, x0:number, x1:number, y:number, dir:1|-1, color:Ink=P.gloss, a=1) {
  if (a <= .002 || x1-x0 < 24) return;
  const xm = (x0+x1)/2, d = 10*dir, r = Math.min(12, (x1-x0)/6);
  g.path([
    [x0, y], [x0, y+d*.5], [x0+r, y+d*.6],
    [xm-r, y+d*.6], [xm, y+d], [xm+r, y+d*.6],
    [x1-r, y+d*.6], [x1, y+d*.5], [x1, y],
  ], color, 1.5, clamp(a));
}
/** Minimalist matte check mark (zero glow). */
export function check(g:Stage, x:number, y:number, s:number, color:Ink, a=1) {
  if (a <= .002) return;
  g.path([[x, y], [x+.36*s, y+.36*s], [x+s, y-.42*s]], color, 2.6, clamp(a), false);
}
/** Quiet empirical figure citation (18px, alpha 0.40, no border pill). */
export function cite(g:Stage, label:string, a=1, x=1820, y=854) {
  if (a <= .002) return;
  g.text(label, x, y, 18, 'source', {a:.40*clamp(a), color:P.gloss, align:'right', font:'math'});
}

/** Thousands separators with fixed decimals (natural Arabic digits only). */
export function fmt(v:number, decimals=0) {
  const neg = v < 0, s = Math.abs(v).toFixed(decimals);
  const [whole, frac] = s.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '−' : '')+grouped+(frac ? '.'+frac : '');
}
/** Smooth count-up landing exactly on the published value. */
export const counted = (value:number, t:number, decimals=0) => fmt(value*clamp(t), decimals);

/** Polyline of a circular arc (radians, 0 = +x, clockwise). */
export function arc(cx:number, cy:number, r:number, a0:number, a1:number, n=48):XY[] {
  return Array.from({length:n+1}, (_, i) => {
    const q = mix(a0, a1, i/n);
    return [cx+r*Math.cos(q), cy+r*Math.sin(q)] as XY;
  });
}
/** Luminous proportion pie-circle (pure 3B1B geometric budget gauge with adjacent-hue gradient wedge, zero glow). */
export function pieCircle(g:Stage, cx:number, cy:number, r:number, frac:number, color:Ink, a=1, color2?:Ink) {
  if (a <= .002 || r <= 1) return;
  const f = clamp(frac);
  g.path(arc(cx, cy, r, 0, 2*Math.PI, 48), P.axis, 1.3, .55*a, false);
  if (f > .003) {
    const start = -Math.PI/2, end = start+2*Math.PI*f;
    const pts:XY[] = [[cx, cy], ...arc(cx, cy, r, start, end, 36)];
    g.poly(pts, {fill:color, fill2:color2, line:P.white, st:1.25, a:clamp(a), fillAlpha:.88, main:false});
  }
  g.dot(cx, cy, 2.2, P.white, a);
}
/** Partial polyline: first fraction `t` by arc length. */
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
export function sCtl(p0:XY, p1:XY):[XY, XY, XY, XY] {
  const ym = (p0[1]+p1[1])/2;
  return [p0, [p0[0], ym], [p1[0], ym], p1];
}
export function sPath(p0:XY, p1:XY, n=28):XY[] {
  const [a, c1, c2, d] = sCtl(p0, p1);
  return Array.from({length:n+1}, (_, i) => bez(a, c1, c2, d, i/n));
}
export function hCtl(p0:XY, p1:XY):[XY, XY, XY, XY] {
  const xm = (p0[0]+p1[0])/2;
  return [p0, [xm, p0[1]], [xm, p1[1]], p1];
}
export function hPath(p0:XY, p1:XY, n=28):XY[] {
  const [a, c1, c2, d] = hCtl(p0, p1);
  return Array.from({length:n+1}, (_, i) => bez(a, c1, c2, d, i/n));
}
/** Crisp matte travelling token dot (zero glow). */
export function mattePacket(g:Stage, path:XY[], u:number, color:Ink, a=1, r=5.5) {
  if (a <= .002 || u <= 0 || u >= 1) return;
  const env = clamp(u/.06)*clamp((1-u)/.06)*clamp(a);
  if (env <= .002) return;
  const [x, y] = along(path, u);
  g.dot(x, y, r, color, env, false);
  g.dot(x, y, r*.36, P.white, env);
}
/** Periodic phase in [0,1). */
export const cycle = (frame:number, period:number, offset=0) => ((frame/period+offset)%1+1)%1;
/** Deterministic hash in [0,1) for static layout picks. */
export function hash(i:number, j=0) {
  const s = Math.sin(i*127.1+j*311.7)*43758.5453;
  return ((s%1)+1)%1;
}
