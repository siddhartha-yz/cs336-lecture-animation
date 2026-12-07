// Act 2 · Refined 3Blue1Brown Cinema kit (luminous adjacent-hue gradients, zero rect/text glow, float eases).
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
/** Spotlight dimming envelope: full ink while active, quiet context level otherwise. */
export const dimTo = (active:number, low=.26) => mix(low, 1, clamp(active));

const HAN = /\p{Script=Han}/u;
/** Crisp bilingual label: Latin Modern for Latin, Noto Serif SC for Han; Han glyphs rise in. */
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
/** Crisp matte LaTeX with 3B1B Write stroke-then-fill animation (zero glow). */
export function tex(g:Stage, latex:string, x:number, y:number, size:number,
    {a=1, write=1, color=P.white as Ink, align='center' as 'left'|'center'|'right', role='formula' as TextRole}={}) {
  if (a <= .002 || write <= 0) return;
  g.tex(latex, x, y, size, role, {a:clamp(a), write:clamp(write), color, align});
}
/** Width of a LaTeX string at `size`. */
export const texW = (latex:string, size:number) => measureTex(latex, size).width;

// ── Semantic LaTeX colour vocabulary: 1 variable = 1 colour across Act 2 ────
export const col = (c:Ink, s:string) => `\\textcolor{${c}}{${s}}`;
export const vHq = col(P.cyan, 'H_{q}');
export const vHkv = col(P.green, 'H_{kv}');
export const vHI = col(P.purple, 'H_{I}');
export const vDI = col(P.lightCyan, 'd_{I}');
export const vDR = col(P.orange, 'd_{R}');
export const vCj = col(P.green, 'c_{j}');
export const vCr = col(P.orange, 'c_{j}^{R}');
export const vCn = col(P.green, 'c_{j}^{N}');
export const vKj = col(P.cyan, 'k_{j}');
export const vVj = col(P.green, 'v_{j}');
export const vRj = col(P.orange, 'R_{j}');
export const vBk = col(P.purple, 'B_{k}');
export const vK = col(P.gold, 'k');
export const vAi = col(P.gold, 'A_{i}');
export const vQhat = col(P.gold, '\\hat{q}');
export const vKbar = col(P.green, '\\bar{k}^{I}_{W}');
export const vKI = col(P.lightCyan, 'k^{I}_{j}');
export const vQI = col(P.purple, 'q^{I}');
export const vXp = col(P.gold, "x'_{n-2}");

// ── Geometry & Curves ───────────────────────────────────────────────────────
/** Polyline of a circular arc (radians, 0 = +x, clockwise on screen). */
export function arc(cx:number, cy:number, r:number, a0:number, a1:number, n=48):XY[] {
  return Array.from({length:n+1}, (_, i) => {
    const q = mix(a0, a1, i/n);
    return [cx+r*Math.cos(q), cy+r*Math.sin(q)] as XY;
  });
}
/** Partial polyline: the first fraction `t` of the path, by continuous arc length (zero jitter). */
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
/** Sampled vertical S-curve as a polyline. */
export function sPath(p0:XY, p1:XY, n=28):XY[] {
  const [a, c1, c2, d] = sCtl(p0, p1);
  return Array.from({length:n+1}, (_, i) => bez(a, c1, c2, d, i/n));
}
/** Horizontal S-curve polyline. */
export function hPath(p0:XY, p1:XY, n=24):XY[] {
  const xm = (p0[0]+p1[0])/2;
  return Array.from({length:n+1}, (_, i) => bez(p0, [xm, p0[1]], [xm, p1[1]], p1, i/n));
}
/** Periodic phase in [0,1). */
export const cycle = (frame:number, period:number, offset=0) => ((frame/period+offset)%1+1)%1;
/** Deterministic pseudo-random in [0,1) for layout positions (never for motion). */
export function hash(i:number, j=0) {
  const s = Math.sin(i*127.1+j*311.7)*43758.5453;
  return ((s%1)+1)%1;
}

// ── Refined 3Blue1Brown Cinema Primitives (luminous gradients, ZERO rect/text glow) ──
/** Flat matte data block (preserved for archival warm paper cards). */
export function matteBox(g:Stage, [x, y, w, h]:Bounds, fill:Ink, a:number,
    {fillAlpha=.86, edge=P.white as Ink, st=1.25, main=true}={}) {
  if (a <= .002 || w <= 0 || h <= 0) return;
  g.poly([[x, y], [x+w, y], [x+w, y+h], [x, y+h]], {fill, line:st > 0 ? edge : undefined, st, a:clamp(a), fillAlpha, main});
}
/** Luminous adjacent-hue gradient slab with crisp 1px–1.4px highlight border (strictly glow = 0). */
export function gradBox(g:Stage, [x, y, w, h]:Bounds, fill:Ink, fill2:Ink, a:number,
    {dir='x' as 'x'|'y', fillAlpha=.88, edge=P.white as Ink, st=1.25, main=true}={}) {
  if (a <= .002 || w <= 0 || h <= 0) return;
  g.gradRect([x, y, w, h], fill, fill2, {dir, line:edge, st:Math.max(.6, st), a:clamp(a*fillAlpha), glow:0, main});
}
/** Smooth dual-layer colour cross-fade for a matte box (zero hard-cut threshold flips). */
export function crossBox(g:Stage, box:Bounds, c0:Ink, c1:Ink, t:number, a:number,
    {fillAlpha=.86, edge=P.white as Ink, st=1.25, main=true}={}) {
  const u = clamp(t);
  if (a <= .002) return;
  if (1-u > .005) matteBox(g, box, c0, a*(1-u), {fillAlpha, edge, st, main});
  if (u > .005) matteBox(g, box, c1, a*u, {fillAlpha, edge, st, main});
}
/** Smooth dual-layer gradient cross-fade between two adjacent-hue pairs (zero hard-cut flips). */
export function crossGradBox(g:Stage, box:Bounds, c0:[Ink, Ink], c1:[Ink, Ink], t:number, a:number,
    {dir='x' as 'x'|'y', fillAlpha=.88, edge=P.white as Ink, st=1.2, main=true}={}) {
  const u = clamp(t);
  if (a <= .002) return;
  if (1-u > .005) gradBox(g, box, c0[0], c0[1], a*(1-u), {dir, fillAlpha, edge, st, main});
  if (u > .005) gradBox(g, box, c1[0], c1[1], a*u, {dir, fillAlpha, edge, st, main});
}
/** Smooth dual-layer colour cross-fade for a matte dot. */
export function crossDot(g:Stage, x:number, y:number, r:number, c0:Ink, c1:Ink, t:number, a:number, main=false) {
  const u = clamp(t);
  if (a <= .002) return;
  if (1-u > .005) g.dot(x, y, r, c0, a*(1-u), main);
  if (u > .005) g.dot(x, y, r, c1, a*u, main);
}
/** Thin 1.5px Manim SurroundingRectangle framing one key formula term or cell. */
export function surroundingRect(g:Stage, [x, y, w, h]:Bounds, color:Ink, a:number, st=1.6, main=false) {
  if (a <= .002) return;
  g.rect([x, y, w, h], color, st, clamp(a), main);
}
/** Smoothly gliding 1.5px Manim SurroundingRectangle interpolating across boxes. */
export function glideRect(g:Stage, b0:Bounds, b1:Bounds, t:number, color:Ink, a:number, st=1.6, main=false) {
  const u = clamp(t);
  surroundingRect(g, [
    mix(b0[0], b1[0], u),
    mix(b0[1], b1[1], u),
    mix(b0[2], b1[2], u),
    mix(b0[3], b1[3], u),
  ], color, a, st, main);
}
/** Flat matte segmented token/block strip with smooth dual-layer spotlight cross-fading. */
export function matteStrip(g:Stage, [x, y, w, h]:Bounds, n:number, a:number,
    {baseFill=P.blue as Ink, hiFill=P.gold as Ink, baseAlpha=.24, hiAlpha=.90,
      lit=((_:number) => 0) as (i:number) => number, edge=P.white as Ink, main=true}={}) {
  if (a <= .002) return;
  const cw = w/n;
  for (let i = 0; i < n; i++) {
    const cx = x+i*cw;
    const l = clamp(lit(i));
    if (1-l > .005) matteBox(g, [cx, y, cw, h], baseFill, a*(1-l), {fillAlpha:baseAlpha, edge, st:1, main});
    if (l > .005) matteBox(g, [cx, y, cw, h], hiFill, a*l, {fillAlpha:hiAlpha, edge:P.white, st:1.4, main});
  }
}
/** Luminous gradient segmented token/block strip with sweeping base horizon and bright focal cells. */
export function gradStrip(g:Stage, [x, y, w, h]:Bounds, n:number, a:number,
    {c1=P.blue as Ink, c2=P.lightCyan as Ink, hi1=P.gold as Ink, hi2=P.orange as Ink,
      baseAlpha=.28, hiAlpha=.90, lit=((_:number) => 0) as (i:number) => number, edge=P.white as Ink, main=true}={}) {
  if (a <= .002) return;
  const cw = w/n;
  g.gradRect([x, y, w, h], c1, c2, {dir:'x', line:edge, st:1.15, a:clamp(a*baseAlpha), glow:0, main});
  const borderA = clamp(a*Math.max(baseAlpha, .48));
  if (baseAlpha < .65) g.rect([x, y, w, h], edge, 1.1, borderA, main);
  for (let i = 1; i < n; i++) g.line([x+i*cw, y, x+i*cw, y+h], edge, .95, clamp(a*mix(.42, .68, baseAlpha)));
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    if (l > .005) {
      gradBox(g, [x+i*cw, y, cw, h], hi1, hi2, a*l, {dir:'y', fillAlpha:hiAlpha, edge:P.white, st:1.35, main});
    }
  }
}
/** Crisp Manim-style horizontal curly brace (dir = +1 points down, -1 points up). */
export function braceH(g:Stage, x0:number, x1:number, y:number, dir:1|-1, color:Ink, a:number, depth=18) {
  if (a <= .002 || Math.abs(x1-x0) < 12) return;
  const xm = (x0+x1)/2, d = depth*dir, r = Math.min(14, Math.abs(x1-x0)*.18);
  const left:XY[] = [
    ...Array.from({length:8}, (_, i) => bez([x0, y], [x0, y+d*.55], [x0+r*.4, y+d*.55], [x0+r, y+d*.55], i/7)),
    [xm-r, y+d*.55],
    ...Array.from({length:8}, (_, i) => bez([xm-r, y+d*.55], [xm-r*.3, y+d*.55], [xm, y+d*.7], [xm, y+d], i/7)),
  ];
  const right:XY[] = [
    ...Array.from({length:8}, (_, i) => bez([xm, y+d], [xm, y+d*.7], [xm+r*.3, y+d*.55], [xm+r, y+d*.55], i/7)),
    [x1-r, y+d*.55],
    ...Array.from({length:8}, (_, i) => bez([x1-r, y+d*.55], [x1-r*.4, y+d*.55], [x1, y+d*.55], [x1, y], i/7)),
  ];
  g.path([...left, ...right], color, 1.8, clamp(a), false);
}
/** Crisp Manim-style vertical curly brace (dir = +1 points right, -1 points left). */
export function braceV(g:Stage, y0:number, y1:number, x:number, dir:1|-1, color:Ink, a:number, depth=16) {
  if (a <= .002 || Math.abs(y1-y0) < 12) return;
  const ym = (y0+y1)/2, d = depth*dir, r = Math.min(12, Math.abs(y1-y0)*.18);
  const top:XY[] = [
    ...Array.from({length:8}, (_, i) => bez([x, y0], [x+d*.55, y0], [x+d*.55, y0+r*.4], [x+d*.55, y0+r], i/7)),
    [x+d*.55, ym-r],
    ...Array.from({length:8}, (_, i) => bez([x+d*.55, ym-r], [x+d*.55, ym-r*.3], [x+d*.7, ym], [x+d, ym], i/7)),
  ];
  const bot:XY[] = [
    ...Array.from({length:8}, (_, i) => bez([x+d, ym], [x+d*.7, ym], [x+d*.55, ym+r*.3], [x+d*.55, ym+r], i/7)),
    [x+d*.55, y1-r],
    ...Array.from({length:8}, (_, i) => bez([x+d*.55, y1-r], [x+d*.55, y1-r*.4], [x+d*.55, y1], [x, y1], i/7)),
  ];
  g.path([...top, ...bot], color, 1.8, clamp(a), false);
}
/** Tiny 3Blue1Brown pie gauge (thin crisp ring + luminous optional gradient wedge). */
export function pieGauge(g:Stage, cx:number, cy:number, r:number, frac:number, fill:Ink, a:number,
    edge:Ink=P.white, fill2?:Ink) {
  if (a <= .002) return;
  const f = clamp(frac);
  if (f > .005) {
    const n = Math.max(8, Math.ceil(36*f));
    const pts:XY[] = [[cx, cy], ...arc(cx, cy, r-.5, -Math.PI/2, -Math.PI/2+2*Math.PI*f, n)];
    g.poly(pts, {fill, fill2, a:clamp(a), fillAlpha:.90, main:false});
  }
  g.path(arc(cx, cy, r, 0, 2*Math.PI, 40), edge, 1.4, clamp(a), false);
}
/** Crisp matte geometric ring (no glow, no heavy bezel). */
export function matteRing(g:Stage, cx:number, cy:number, r:number, t:number, color:Ink, a:number, trackAlpha=.32) {
  if (a <= .002) return;
  g.path(arc(cx, cy, r, 0, 2*Math.PI, 64), P.axis, 1.6, clamp(a)*trackAlpha, true);
  if (t > .003) {
    const q1 = -Math.PI/2+2*Math.PI*clamp(t);
    g.path(arc(cx, cy, r, -Math.PI/2, q1, 64), color, 3.2, clamp(a), true);
    g.dot(cx+r*Math.cos(q1), cy+r*Math.sin(q1), 5, color, clamp(a), true);
  }
}
/** Crisp matte travelling dot along a polyline (zero glow). */
export function pulse(g:Stage, path:XY[], u:number, color:Ink, a=1, r=5.5) {
  if (a <= .002 || u <= 0 || u >= 1) return;
  const env = clamp(u/.08)*clamp((1-u)/.08)*clamp(a);
  if (env <= .002) return;
  const [x, y] = along(path, u);
  g.dot(x, y, r, color, env);
  g.dot(x, y, r*.38, P.white, env);
}
/** Periodic stream of crisp matte pulses along a polyline. */
export function stream(g:Stage, f:number, start:number, path:XY[], period:number, count:number, color:Ink, a:number, r=5.5) {
  if (f < start || a <= .002) return;
  const env = clamp((f-start)/24)*a;
  for (let k = 0; k < count; k++) {
    const age = f-start-k*period/count;
    if (age < 0) continue;
    pulse(g, path, cycle(age, period), color, env, r);
  }
}
/** Luminous horizontal S-ribbon connecting vertical span [y0a,y0b] at x0 to [y1a,y1b] at x1. */
export function hRibbon(g:Stage, x0:number, [y0a, y0b]:[number, number], x1:number, [y1a, y1b]:[number, number],
    color:Ink, {a=1, fillAlpha=.18, fill2, line=color as Ink, st=1.1, t=1}:{a?:number; fillAlpha?:number; fill2?:Ink; line?:Ink; st?:number; t?:number}={}) {
  if (a <= .002 || t <= 0) return;
  const xm = (x0+x1)/2, n = 20, top:XY[] = [], bot:XY[] = [];
  for (let i = 0; i <= n; i++) {
    const u = clamp(t)*i/n;
    top.push(bez([x0, y0a], [xm, y0a], [xm, y1a], [x1, y1a], u));
    bot.push(bez([x0, y0b], [xm, y0b], [xm, y1b], [x1, y1b], u));
  }
  g.poly([...top, ...bot.reverse()], {fill:color, fill2, a:clamp(a), fillAlpha, main:false});
  if (st > 0) { g.path(top, line, st, clamp(a), false); g.path(bot.reverse(), line, st, clamp(a), false); }
}
/** Crisp matte check mark. */
export function check(g:Stage, x:number, y:number, s:number, color:Ink, a:number) {
  if (a <= .002) return;
  g.path([[x-s*.48, y], [x-s*.12, y+s*.36], [x+s*.54, y-s*.40]], color, 2.6, clamp(a), false);
}
/** Crisp matte X cross. */
export function cross(g:Stage, x:number, y:number, s:number, color:Ink, a:number) {
  if (a <= .002) return;
  g.line([x-s, y-s, x+s, y+s], color, 2.4, clamp(a));
  g.line([x-s, y+s, x+s, y-s], color, 2.4, clamp(a));
}
