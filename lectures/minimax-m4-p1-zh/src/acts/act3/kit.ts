// Act 3 · Refined 3Blue1Brown Cinema kit (luminous adjacent-hue gradients, crisp 1px-1.5px borders, zero glass, zero rect/text glow).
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
/** Ease between two cues. */
export const between = (b:Clock, first:string, last:string) =>
  ease((b.frame-at(b, first))/Math.max(1, at(b, last)-at(b, first)));
/** Spotlight dimming envelope: active = 1.0, inactive neighbors = 0.24..0.30. */
export const dimTo = (active:number, low=.26) => mix(low, 1, clamp(active));
/** Smooth staircase: integer plateaus joined by eased steps (continuous, no rounding). */
export const stairs = (u:number) => u-Math.sin(2*Math.PI*u)/(2*Math.PI);

const HAN = /\p{Script=Han}/u;
/** Crisp bilingual label: Latin Modern for Latin, Noto Serif SC for Han. */
export function ink(g:Stage, s:string, x:number, y:number, size:number, a=1, color:Ink=P.white,
    align:'left'|'center'|'right'='center', role:TextRole='anchor', weight:400|700=400) {
  if (a <= .002) return;
  g.text(s, x, y, size, role, {a:clamp(a), color, align, font:'math', weight,
    rise:HAN.test(s) ? clamp(4*a) : 1});
}
/** Smooth two-layer color crossfade for text (zero threshold jumps). */
export function crossInk(g:Stage, s:string, x:number, y:number, size:number, a:number,
    cFrom:Ink, cTo:Ink, t:number, align:'left'|'center'|'right'='center', role:TextRole='anchor', weight:400|700=400) {
  if (a <= .002) return;
  const u = clamp(t);
  if (1-u > .003) ink(g, s, x, y, size, a*(1-u), cFrom, align, role, weight);
  if (u > .003) ink(g, s, x, y, size, a*u, cTo, align, role, weight);
}
/** Monospace digits & identifiers. */
export function mono(g:Stage, s:string, x:number, y:number, size:number, a=1, color:Ink=P.white,
    align:'left'|'center'|'right'='center') {
  if (a <= .002) return;
  g.text(s, x, y, size, 'number', {a:clamp(a), color, align, font:'mono'});
}
/** Smooth two-layer color crossfade for monospace labels. */
export function crossMono(g:Stage, s:string, x:number, y:number, size:number, a:number,
    cFrom:Ink, cTo:Ink, t:number, align:'left'|'center'|'right'='center') {
  if (a <= .002) return;
  const u = clamp(t);
  if (1-u > .003) mono(g, s, x, y, size, a*(1-u), cFrom, align);
  if (u > .003) mono(g, s, x, y, size, a*u, cTo, align);
}
/** Crisp matte LaTeX with 3B1B Write animation (zero glow). */
export function tex(g:Stage, latex:string, x:number, y:number, size:number,
    {a=1, write=1, color=P.white as Ink, align='center' as 'left'|'center'|'right', role='formula' as TextRole}={}) {
  if (a <= .002 || write <= 0) return;
  g.tex(latex, x, y, size, role, {a:clamp(a), write:clamp(write), color, align});
}
/** Width of a LaTeX string at `size`. */
export const texW = (latex:string, size:number) => measureTex(latex, size).width;
/** Thousands separators with fixed decimals (natural Arabic numerals only). */
export function fmt(v:number, decimals=0) {
  const s = Math.abs(v).toFixed(decimals);
  const [whole, frac] = s.split('.');
  return (v < 0 ? '−' : '')+whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')+(frac ? '.'+frac : '');
}

// ── Semantic LaTeX color vocabulary (consistent across all 12 scenes) ────────
export const col = (c:Ink, s:string) => `\\textcolor{${c}}{${s}}`;
export const vT = col(P.purple, 't');
export const vH = col(P.cyan, 'h');
export const vW = col(P.green, 'w');
export const vTheta = col(P.gold, '\\theta_{j}');
export const vHi = col(P.blue, 'h_{i}');
export const vZ = col(P.lightCyan, 'z_{i}');
export const vEm = col(P.gold, 'e_{m}');
export const vMuon = col(P.gold, '\\text{Muon}');
export const vAdam = col(P.lightCyan, '\\text{AdamW}');
export const vSigma = col(P.lightCyan, '\\sigma');
export const vS = col(P.cyan, 's_{i,e}');
export const vBe = col(P.orange, 'b_{e}');
export const vGate = col(P.gold, 'g_{i,e}');
export const vBlk = col(P.green, 'B');
export const vCB = col(P.green, 'c_{B}');

// ── Refined 3B1B Cinema Vector Primitives (smooth adjacent-hue gradients, zero glow on rects, zero glass) ──
/** Flat matte solid data rectangle with crisp 1px-1.5px stroke (Manim / 3B1B block). */
export function matteBox(g:Stage, [x, y, w, h]:Bounds, fill:Ink, a=1,
    {line=P.white as Ink, st=1.25, fillAlpha=.86, main=true}={}) {
  if (a <= .002 || w <= .2 || h <= .2) return;
  g.poly([[x, y], [x+w, y], [x+w, y+h], [x, y+h]], {fill, line, st, a:clamp(a), fillAlpha, main});
}
/** Jewel-like luminous gradient rectangle (zero glow, zero glass, crisp 1px-1.5px border). */
export function gradBox(g:Stage, [x, y, w, h]:Bounds, fill:Ink, fill2:Ink, a=1,
    {dir='y' as 'x'|'y', line=P.white as Ink, st=1.25, fillAlpha=1, main=true}={}) {
  if (a <= .002 || w <= .2 || h <= .2) return;
  if (fillAlpha < .99 && dir === 'y') {
    g.poly([[x, y], [x+w, y], [x+w, y+h], [x, y+h]], {fill, fill2, line, st, a:clamp(a), fillAlpha, main});
  } else {
    g.gradRect([x, y, w, h], fill, fill2, {dir, line, st, a:clamp(a)*fillAlpha, main});
  }
}
/** Smooth two-layer color crossfade between two matte data boxes. */
export function crossMatteBox(g:Stage, box:Bounds, fillFrom:Ink, fillTo:Ink, t:number, a=1,
    {line=P.white as Ink, st=1.25, fillAlpha=.86, main=true}={}) {
  if (a <= .002) return;
  const u = clamp(t);
  if (1-u > .003) matteBox(g, box, fillFrom, a*(1-u), {line, st, fillAlpha, main});
  if (u > .003) matteBox(g, box, fillTo, a*u, {line, st, fillAlpha, main});
}
/** Smooth two-layer crossfade between two luminous adjacent-hue gradient boxes (zero hard cuts). */
export function crossGradBox(g:Stage, box:Bounds, from:readonly [Ink, Ink], to:readonly [Ink, Ink], t:number, a=1,
    {dir='y' as 'x'|'y', line=P.white as Ink, st=1.25, fillAlpha=1, main=true}={}) {
  if (a <= .002) return;
  const u = clamp(t);
  if (1-u > .003) gradBox(g, box, from[0], from[1], a*(1-u), {dir, line, st, fillAlpha, main});
  if (u > .003) gradBox(g, box, to[0], to[1], a*u, {dir, line, st, fillAlpha, main});
}
/** Thin 1.5px Manim SurroundingRectangle lightly spotlighting one key cell or formula term. */
export function surround(g:Stage, box:Bounds, color:Ink=P.gold, a=1, {st=1.6, dashed=false, main=false}={}) {
  if (a <= .002) return;
  g.rect(box, color, st, clamp(a), main, dashed);
}
/** Matte segmented bar (like 3B1B entropy & token strips): dim inactive cells, crisp active cells. */
export function matteIntervals(g:Stage, [x, y, w, h]:Bounds, n:number, a:number,
    {baseFill=P.blue as Ink, hiFill=P.cyan as Ink, baseAlpha=.24, hiAlpha=.88,
      lit=((_:number) => 0) as (i:number) => number, edge=P.white as Ink, main=true}={}) {
  if (a <= .002 || n <= 0) return;
  const cw = w/n;
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    const cell:Bounds = [x+i*cw, y, cw, h];
    if (1-l > .003) matteBox(g, cell, baseFill, a*(1-l), {line:edge, st:1, fillAlpha:baseAlpha, main});
    if (l > .003) matteBox(g, cell, hiFill, a*l, {line:edge, st:1.25, fillAlpha:hiAlpha, main});
  }
}
/** Luminous adjacent-hue gradient segmented bar (zero glow, crisp 1px cell dividers). */
export function gradIntervals(g:Stage, [x, y, w, h]:Bounds, n:number, a:number,
    {c1=P.blue as Ink, c2=P.lightCyan as Ink, hi1=P.cyan as Ink, hi2=P.green as Ink, dir='y' as 'x'|'y',
      base=.34, hi=.92, lit=((_:number) => 0) as (i:number) => number, edge=P.white as Ink, main=true}={}) {
  if (a <= .002 || n <= 0) return;
  const cw = w/n;
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    const cell:Bounds = [x+i*cw, y, cw, h];
    if (1-l > .003) {
      gradBox(g, cell, c1, c2, a*(1-l), {dir, line:edge, st:1, fillAlpha:base, main});
    }
    if (l > .003) {
      gradBox(g, cell, hi1, hi2, a*l, {dir, line:edge, st:1.25, fillAlpha:hi, main});
    }
  }
}
/** Minimalist circular pie gauge (3B1B p1_10.png style: gradient sector + crisp 1.35px white rim). */
export function pieGauge(g:Stage, cx:number, cy:number, r:number, frac:number, fill:Ink, a:number,
    {fill2, rim=P.white as Ink, main=false}:{fill2?:Ink; rim?:Ink; main?:boolean}={}) {
  if (a <= .002) return;
  const u = clamp(frac);
  // Subtle dark-axis base disk + crisp circular rim.
  const circle = arc(cx, cy, r, 0, 2*Math.PI, 48);
  g.poly(circle.slice(0, -1), {fill:P.axis, a:a*.22, fillAlpha:1, main:false});
  if (u > .005) {
    const segs = Math.max(8, Math.ceil(36*u));
    const wedge:XY[] = [[cx, cy], ...arc(cx, cy, r, -Math.PI/2, -Math.PI/2+2*Math.PI*u, segs)];
    g.poly(wedge, {fill, fill2, a, fillAlpha:.92, main});
  }
  g.path(circle, rim, 1.35, a, main);
}
/** Smooth Manim horizontal curly brace below (dir=1) or above (dir=-1) a span [x0, x1] at y. */
export function hBrace(g:Stage, x0:number, x1:number, y:number, dir:1|-1, depth:number, color:Ink, a=1, st=1.6) {
  if (a <= .002 || x1-x0 < 12) return;
  const xm = (x0+x1)/2, d = dir*depth, yMid = y+d*.55, yTip = y+d;
  g.bezier([x0, y], [x0, yMid], [xm, yMid*.5+y*.5], [xm, yTip], color, {st, a});
  g.bezier([x1, y], [x1, yMid], [xm, yMid*.5+y*.5], [xm, yTip], color, {st, a});
}
/** Smooth Manim vertical curly brace left (dir=-1) or right (dir=1) of span [y0, y1] at x. */
export function vBrace(g:Stage, x:number, y0:number, y1:number, dir:1|-1, depth:number, color:Ink, a=1, st=1.6) {
  if (a <= .002 || y1-y0 < 12) return;
  const ym = (y0+y1)/2, d = dir*depth, xMid = x+d*.55, xTip = x+d;
  g.bezier([x, y0], [xMid, y0], [xMid*.5+x*.5, ym], [xTip, ym], color, {st, a});
  g.bezier([x, y1], [xMid, y1], [xMid*.5+x*.5, ym], [xTip, ym], color, {st, a});
}

// ── Curves & Motion ─────────────────────────────────────────────────────────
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
/** Horizontal S-curve control points. */
export function hCtl(p0:XY, p1:XY):[XY, XY, XY, XY] {
  const xm = (p0[0]+p1[0])/2;
  return [p0, [xm, p0[1]], [xm, p1[1]], p1];
}
/** Sampled vertical S-curve as a polyline. */
export function sPath(p0:XY, p1:XY, n=28):XY[] {
  const [a, c1, c2, d] = sCtl(p0, p1);
  return Array.from({length:n+1}, (_, i) => bez(a, c1, c2, d, i/n));
}
/** Sampled horizontal S-curve as a polyline. */
export function hPath(p0:XY, p1:XY, n=28):XY[] {
  const [a, c1, c2, d] = hCtl(p0, p1);
  return Array.from({length:n+1}, (_, i) => bez(a, c1, c2, d, i/n));
}
/** Crisp travelling data pulse with subtle short afterimage (zero glow; focal glow reserved for 1 hero bead/scene). */
export function packet(g:Stage, path:XY[], u:number, color:Ink, a=1, r=5.5, glow=0) {
  if (a <= .002 || u <= 0 || u >= 1) return;
  for (const [lag, rad, op] of [[.028, .68, .38], [0, 1, 1]]) {
    const t = u-lag, env = clamp(t/.07)*clamp((1-u)/.07)*a;
    if (env <= .002) continue;
    const [x, y] = along(path, t);
    g.dot(x, y, r*rad, color, env*op, false, lag ? 0 : glow);
    if (!lag) g.dot(x, y, r*.36, P.white, env);
  }
}
/** Periodic phase in [0, 1). */
export const cycle = (frame:number, period:number, offset=0) => ((frame/period+offset)%1+1)%1;
/** Deterministic pseudo-random in [0, 1) for static layout choices (never for motion). */
export function hash(i:number, j=0) {
  const s = Math.sin(i*127.1+j*311.7)*43758.5453;
  return ((s%1)+1)%1;
}
/** Clean vector check mark. */
export function check(g:Stage, x:number, y:number, s:number, color:Ink, a:number) {
  if (a <= .002) return;
  g.path([[x-s*.48, y], [x-s*.12, y+s*.36], [x+s*.52, y-s*.4]], color, 2.6, a, true);
}
/** Vector X mark drawn stroke by stroke over `t`. */
export function cross(g:Stage, x:number, y:number, s:number, color:Ink, a=1, t=1) {
  if (a <= .002 || t <= 0) return;
  const u = clamp(2*t), v = clamp(2*t-1);
  g.line([x-s, y-s, mix(x-s, x+s, u), mix(y-s, y+s, u)], color, 3, a);
  if (v > 0) g.line([x+s, y-s, mix(x+s, x-s, v), mix(y-s, y+s, v)], color, 3, a);
}
/** Crisp strike-through drawn left → right over `t`. */
export function strike(g:Stage, x0:number, x1:number, y:number, t:number, a=1, color:Ink=P.coral) {
  if (t <= 0 || a <= .002) return;
  g.line([x0, y, mix(x0, x1, clamp(t)), y], color, 2.8, a);
}
/** Straight arrow drawn progressively over `t` (head appears cleanly at completion). */
export function arrow(g:Stage, p:XY, q:XY, t:number, color:Ink, a=1, st=2.2, dashed=false) {
  if (t <= 0 || a <= .002) return;
  const u = clamp(t);
  g.line([p[0], p[1], mix(p[0], q[0], u), mix(p[1], q[1], u)], color, st, a, u > .98, false, dashed);
}
