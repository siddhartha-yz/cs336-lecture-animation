// Act 4 · Refined 3Blue1Brown Cinema Kit (luminous adjacent-hue gradients, crisp 1–1.5px strokes, glow = 0 on rect/text).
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
/** Focus envelope: full ink while active, gracefully dimmed context otherwise. */
export const dimTo = (active:number, low=.26) => mix(low, 1, clamp(active));

const HAN = /\p{Script=Han}/u;
/** Bilingual label: Latin Modern for Latin, Noto Serif SC for Han; Han glyphs rise in. */
export function ink(g:Stage, s:string, x:number, y:number, size:number, a=1, color:Ink=P.white,
    align:'left'|'center'|'right'='center', role:TextRole='anchor', weight:400|700=400) {
  if (a <= .002) return;
  g.text(s, x, y, size, role, {a:clamp(a), color, align, font:'math', weight,
    rise:HAN.test(s) ? clamp(4*a) : 1});
}
/** Monospace digits (bit strings, block IDs). */
export function mono(g:Stage, s:string, x:number, y:number, size:number, a=1, color:Ink=P.white,
    align:'left'|'center'|'right'='center') {
  if (a <= .002) return;
  g.text(s, x, y, size, 'number', {a:clamp(a), color, align, font:'mono'});
}
/** Pure matte LaTeX with 3B1B Write animation (glow strictly 0). */
export function tex(g:Stage, latex:string, x:number, y:number, size:number,
    {a=1, write=1, color=P.white as Ink, align='center' as 'left'|'center'|'right', role='formula' as TextRole}={}) {
  if (a <= .002 || write <= 0) return;
  g.tex(latex, x, y, size, role, {a:clamp(a), write:clamp(write), color, align});
}
/** Width of a LaTeX string at `size`. */
export const texW = (latex:string, size:number) => measureTex(latex, size).width;

// ── LaTeX semantic colour vocabulary (1 colour = 1 variable across all of Act 4) ──
export const col = (c:Ink, s:string) => `\\textcolor{${c}}{${s}}`;
export const vF = col(P.cyan, 'F_{\\text{MMA}}');
export const vIO = col(P.orange, '\\text{IO}');
export const vNexp = col(P.coral, 'N_{\\text{exp}}');
export const vG = col(P.gold, 'G');
export const vD = col(P.green, '(d_{k}+d_{v})');
export const vDk = col(P.green, 'd_{k}');
export const vDv = col(P.magenta, 'd_{v}');
export const vDh = col(P.green, 'd_{h}');
export const vS = col(P.lightCyan, 's_{KV}');
export const vB = col(P.purple, 'B_{k}');
export const vT = col(P.pink, 'T');

// ── Refined 3B1B Cinema Primitives ───────────────────────────────────────────
/** Solid or vertical-gradient data rectangle with crisp 1–1.5px stroke (strictly glow = 0). */
export function matte(g:Stage, [x, y, w, h]:Bounds, fill:Ink, a=1,
    {fill2=undefined as Ink|undefined, fillAlpha=.88, line=P.white as Ink|undefined, st=1.2, main=true}={}) {
  if (a <= .002 || w <= .2 || h <= .2) return;
  g.poly([[x, y], [x+w, y], [x+w, y+h], [x, y+h]], {fill, fill2, line, st:line ? st : 0, a:clamp(a), fillAlpha, main});
}
/** Luminous adjacent-hue gradient rectangle (strictly glow = 0, crisp border). */
export function grad(g:Stage, [x, y, w, h]:Bounds, c1:Ink, c2:Ink, a=1,
    {dir='x' as 'x'|'y', line=P.white as Ink, st=1.1, main=true}={}) {
  if (a <= .002 || w <= .2 || h <= .2) return;
  g.gradRect([x, y, w, h], c1, c2, {dir, line, st, a:clamp(a), glow:0, main});
}
/** Thin Manim SurroundingRectangle spotlighting one key equation term or cell. */
export function surround(g:Stage, [x, y, w, h]:Bounds, color:Ink=P.gold, a=1, st=1.6, main=false) {
  if (a <= .002) return;
  g.rect([x, y, w, h], color, st, clamp(a), main);
}
/** Crisp 3B1B horizontal curly brace (dir = -1 opens upward/points up, +1 points down). */
export function braceH(g:Stage, x0:number, x1:number, y:number, dir:1|-1, color:Ink, a=1, depth=14, st=1.6) {
  if (a <= .002 || Math.abs(x1-x0) < 12) return;
  const xm = (x0+x1)/2, d = dir*depth, r = Math.min(10, Math.abs(x1-x0)/6);
  const pts:XY[] = [
    [x0, y], [x0+r*.3, y+d*.45], [x0+r, y+d*.5],
    [xm-r, y+d*.5], [xm-r*.3, y+d*.6], [xm, y+d],
    [xm+r*.3, y+d*.6], [xm+r, y+d*.5],
    [x1-r, y+d*.5], [x1-r*.3, y+d*.45], [x1, y],
  ];
  g.path(pts, color, st, clamp(a));
}
/** Crisp 3B1B vertical curly brace (dir = -1 points left, +1 points right). */
export function braceV(g:Stage, x:number, y0:number, y1:number, dir:1|-1, color:Ink, a=1, depth=14, st=1.6, main=false) {
  if (a <= .002 || Math.abs(y1-y0) < 12) return;
  const ym = (y0+y1)/2, d = dir*depth, r = Math.min(10, Math.abs(y1-y0)/6);
  const pts:XY[] = [
    [x, y0], [x+d*.45, y0+r*.3], [x+d*.5, y0+r],
    [x+d*.5, ym-r], [x+d*.6, ym-r*.3], [x+d, ym],
    [x+d*.6, ym+r*.3], [x+d*.5, ym+r],
    [x+d*.5, y1-r], [x+d*.45, y1-r*.3], [x, y1],
  ];
  g.path(pts, color, st, clamp(a), main);
}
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
/** A crisp matte travelling data packet (zero glow). */
export function packet(g:Stage, path:XY[], u:number, color:Ink, a=1, r=6.5) {
  if (a <= .002 || u <= 0 || u >= 1) return;
  for (const [lag, rad, op] of [[.045, .52, .25], [.022, .75, .48], [0, 1, 1]]) {
    const t = u-lag, env = clamp(t/.06)*clamp((1-u)/.06)*a;
    if (env <= .002) continue;
    const [x, y] = along(path, t);
    g.dot(x, y, r*rad, color, env*op);
    if (!lag) g.dot(x, y, r*.36, P.white, env);
  }
}
/** Periodic phase in [0,1). */
export const cycle = (frame:number, period:number, offset=0) => ((frame/period+offset)%1+1)%1;

/**
 * Luminous 3B1B Cinema segmented interval strip: subtle gradient base + crisp white dividers +
 * spotlight-lit adjacent-hue gradient cells (strictly glow = 0 on all rects).
 */
export function intervals(g:Stage, [x, y, w, h]:Bounds, n:number, a:number,
    {baseColor=P.blue as Ink, baseColor2=P.lightCyan as Ink, hiColor=P.cyan as Ink, hiColor2=P.green as Ink,
      base=.22, lit=((_:number) => 0) as (i:number) => number, edge=P.white as Ink}={}) {
  if (a <= .002) return;
  const cw = w/n;
  matte(g, [x, y, w, h], baseColor, a, {fill2:baseColor2, fillAlpha:base, line:edge, st:1.1});
  for (let i = 1; i < n; i++) g.line([x+i*cw, y, x+i*cw, y+h], edge, .9, .42*a);
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    if (l > .01) grad(g, [x+i*cw, y, cw, h], hiColor, hiColor2, a*l, {line:P.white, st:1.15});
  }
}
/** Minimalist circular progress dial (optional subtle focal tipGlow <= 6 ONLY on active hero knob). */
export function dial(g:Stage, cx:number, cy:number, r:number, t:number, color:Ink, a:number, lit:number, tipGlow=0) {
  if (a <= .002) return;
  g.path(arc(cx, cy, r, 0, 2*Math.PI, 72), P.axis, 3, .45*a, true);
  for (let i = 0; i < 12; i++) {
    const q = -Math.PI/2+i*Math.PI/6, r0 = r+7, r1 = r+(i%3 ? 11 : 15);
    g.line([cx+r0*Math.cos(q), cy+r0*Math.sin(q), cx+r1*Math.cos(q), cy+r1*Math.sin(q)], P.axis, 1.2, .4*a);
  }
  if (t > .002) {
    const q1 = -Math.PI/2+2*Math.PI*.86*clamp(t);
    g.path(arc(cx, cy, r, -Math.PI/2, q1, 64), color, 5.5, a*mix(.32, 1, lit), true);
    g.dot(cx+r*Math.cos(q1), cy+r*Math.sin(q1), 6.5, color, a*mix(.4, 1, lit), true, tipGlow > 0 ? tipGlow*lit : 0);
    g.dot(cx+r*Math.cos(q1), cy+r*Math.sin(q1), 2.8, P.white, a*mix(.4, 1, lit));
  }
}
/** Minimalist 3B1B pie disc gauge (like p1_10.png). */
export function pie(g:Stage, cx:number, cy:number, r:number, frac:number, color:Ink, a:number) {
  if (a <= .002) return;
  g.path(arc(cx, cy, r, 0, 2*Math.PI, 40), P.white, 1.2, .75*a);
  const f = clamp(frac);
  if (f > .005) {
    const pts:XY[] = [[cx, cy], ...arc(cx, cy, r-1, -Math.PI/2, -Math.PI/2+2*Math.PI*f, 24)];
    g.poly(pts, {fill:color, a:clamp(a), fillAlpha:.85, main:false});
  }
}
/** Small matte check mark. */
export function check(g:Stage, x:number, y:number, s:number, color:Ink, a:number) {
  if (a <= .002) return;
  g.path([[x-s*.5, y], [x-s*.12, y+s*.38], [x+s*.55, y-s*.42]], color, 2.8, clamp(a), true);
}
