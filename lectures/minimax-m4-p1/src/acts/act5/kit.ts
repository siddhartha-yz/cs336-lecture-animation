// Act 5 · Refined 3Blue1Brown Cinema kit (luminous adjacent-hue gradients, 3D cluster stages, restrained focal glow).
// Every coordinate is a 1080p pixel; glow is strictly 0 on all rect & text; every motion is float-eased.
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P, measureTex};
export type {Bounds, Point};
export type XY = Point;
export type Ink = string;
export type Painter = (g:Stage, b:Clock) => void;

/** Frame of a named cue. */
export const at = (b:Clock, cue:string) => {
  const f = b.row.cues[cue];
  if (f === undefined) throw Error(b.row.id+': unknown cue '+cue);
  return f;
};
/** 0 → 1 over `frames`, starting on the cue frame. */
export const on = (b:Clock, cue:string, frames=28) => ease((b.frame-at(b, cue))/frames);
/** 1 → 0 over `frames`, finishing on the cue frame. */
export const off = (b:Clock, cue:string, frames=24) => 1-ease((b.frame-at(b, cue)+frames)/frames);
/** Strictly separated swap-out: 1 → 0 finishing `gap` frames BEFORE `cue` (zero text overlap). */
export const swapOut = (b:Clock, cue:string, outFrames=22, gap=10) =>
  1-ease((b.frame-(at(b, cue)-gap-outFrames))/outFrames);
/** Strictly separated swap-in: 0 → 1 starting AT `cue` after the `gap`-frame clean breath. */
export const swapIn = (b:Clock, cue:string, inFrames=26) => ease((b.frame-at(b, cue))/inFrames);
export const ramp = (f:number, start:number, length:number) => ease((f-start)/length);
export const lin = (f:number, start:number, length:number) => clamp((f-start)/length);
export const between = (b:Clock, startCue:string, endCue:string) => {
  const s = at(b, startCue), e = at(b, endCue);
  return ease((b.frame-s)/Math.max(1, e-s));
};
/** Spotlight envelope: full ink (1.0) while active, gracefully dimmed context (0.24) otherwise. */
export const dimTo = (active:number, low=.24) => mix(low, 1, clamp(active));

const HAN = /\p{Script=Han}/u;
/** Clean serif/math ink (Latin Modern + Noto Serif SC; Han glyphs rise gently). */
export function ink(g:Stage, s:string, x:number, y:number, size:number, a=1, color:Ink=P.white,
    align:'left'|'center'|'right'='center', role:TextRole='anchor', weight:400|700=400) {
  if (a <= .002) return;
  g.text(s, x, y, size, role, {a:clamp(a), color, align, font:'math', weight,
    rise:HAN.test(s) ? clamp(4*a) : 1});
}
/** Crisp monospace for system paths (/dev/shm, py-spy, IDs). */
export function mono(g:Stage, s:string, x:number, y:number, size:number, a=1, color:Ink=P.white,
    align:'left'|'center'|'right'='center') {
  if (a <= .002) return;
  g.text(s, x, y, size, 'number', {a:clamp(a), color, align, font:'mono'});
}
/** Pure matte LaTeX with 3B1B Write stroke-then-fill animation (glow strictly 0). */
export function tex(g:Stage, latex:string, x:number, y:number, size:number,
    {a=1, write=1, color=P.white as Ink, align='center' as 'left'|'center'|'right', role='formula' as TextRole}={}) {
  if (a <= .002 || write <= 0) return;
  g.tex(latex, x, y, size, role, {a:clamp(a), write:clamp(write), color, align});
}
/** Width of a LaTeX string at `size`. */
export const texW = (latex:string, size:number) => measureTex(latex, size).width;

/** Quiet empirical figure/equation citation (no border, no pill, alpha <= 0.40). */
export function cite(g:Stage, label:string, a:number) {
  if (a <= .002) return;
  g.text(label, 1825, 58, 18, 'source', {a:clamp(a)*.40, color:P.gloss, align:'right', font:'math'});
}

// ── Act 5 colour-linked LaTeX vocabulary ────────────────────────────────────
export const col = (c:Ink, s:string) => `\\textcolor{${c}}{${s}}`;
export const vTlost = col(P.white, 'T_{\\text{lost}}');
export const vTdet = col(P.coral, 'T_{\\text{detect}}');
export const vTdiag = col(P.orange, 'T_{\\text{diagnose}}');
export const vTrest = col(P.gold, 'T_{\\text{restart}}');
export const vTrel = col(P.cyan, 'T_{\\text{reload}}');
export const vCost = col(P.lightCyan, 'p + \\alpha\\,p^{2}');
export const vRatio = col(P.gold, '\\frac{\\max}{\\text{mean}} > 1.5');
export const vKL = col(P.purple, '\\text{KL}_{\\text{bwd}}');

// ── Refined 3B1B Cinema Gradient & Vector Primitives (glow strictly 0 on rect/text) ──
export type GradPair = readonly [Ink, Ink];
export const G = Object.freeze({
  blueCyan: [P.blue, P.lightCyan] as GradPair,
  blueGreen: [P.blue, P.green] as GradPair,
  cyanGreen: [P.cyan, P.green] as GradPair,
  purpleMag: [P.purple, P.magenta] as GradPair,
  goldOrange: [P.gold, P.orange] as GradPair,
  coralOrange: [P.coral, P.orange] as GradPair,
});

/** Luminous smooth adjacent-hue gradient block with crisp 1px bright border (strictly glow = 0). */
export function gradBlock(g:Stage, [x, y, w, h]:Bounds, c1:Ink, c2:Ink, a:number,
    {dir='x' as 'x'|'y', line=P.white as Ink, st=1.0, fillAlpha=.90, main=true}={}) {
  if (a <= .002 || w <= .5 || h <= .5) return;
  g.gradRect([x, y, w, h], c1, c2, {dir, line, st, a:clamp(a)*fillAlpha, glow:0, main});
}
/** Smooth dual-layer color crossfade between two adjacent-hue gradient blocks (zero hard cuts). */
export function crossGrad(g:Stage, box:Bounds, pairA:GradPair, pairB:GradPair, t:number, a:number,
    {dir='x' as 'x'|'y', line=P.white as Ink, st=1.0, fillAlpha=.90, main=true}={}) {
  const u = clamp(t);
  if (1-u > .004) gradBlock(g, box, pairA[0], pairA[1], a*(1-u), {dir, line, st, fillAlpha, main});
  if (u > .004) gradBlock(g, box, pairB[0], pairB[1], a*u, {dir, line, st, fillAlpha, main});
}
/** Flat matte data block with razor-sharp 1px white stroke (Manim Rectangle, glow = 0). */
export function matte(g:Stage, [x, y, w, h]:Bounds, fill:Ink, a:number,
    {line=P.white as Ink, st=1.0, fillAlpha=.86, main=true}={}) {
  if (a <= .002 || w <= .5 || h <= .5) return;
  g.poly([[x, y], [x+w, y], [x+w, y+h], [x, y+h]], {fill, line, st, a:clamp(a), fillAlpha, main});
}
/** Smooth dual-layer color crossfade between two flat matte fills (zero hard cuts). */
export function crossMatte(g:Stage, box:Bounds, fillA:Ink, fillB:Ink, t:number, a:number,
    {line=P.white as Ink, st=1.0, fillAlpha=.86, main=true}={}) {
  const u = clamp(t);
  if (1-u > .004) matte(g, box, fillA, a*(1-u), {line, st, fillAlpha, main});
  if (u > .004) matte(g, box, fillB, a*u, {line, st, fillAlpha, main});
}
/** Hollow black-interior vector cell (like Compression is Intelligence letter/token boxes). */
export function cell(g:Stage, box:Bounds, a:number,
    {line=P.white as Ink, st=1.25, main=true, dashed=false}={}) {
  if (a <= .002 || box[2] <= .5 || box[3] <= .5) return;
  g.rect(box, line, st, clamp(a), main, dashed);
}
/** Single thin 1.5px Manim SurroundingRectangle spotlighting ONE key formula term or cell. */
export function surround(g:Stage, box:Bounds, color:Ink, a:number, st=1.5) {
  if (a <= .002) return;
  g.rect(box, color, st, clamp(a), false, false);
}
/** Smooth dual-layer color crossfade for dots (zero hard cuts; optional restrained focal glow <= 7). */
export function crossDot(g:Stage, x:number, y:number, r:number, colA:Ink, colB:Ink, t:number, a:number,
    main=true, glowB=0) {
  const u = clamp(t);
  const gb = Math.min(7, Math.max(0, glowB));
  if (1-u > .004) g.dot(x, y, r, colA, clamp(a*(1-u)), main, 0);
  if (u > .004) g.dot(x, y, r, colB, clamp(a*u), main, gb*u);
}
/** Ultra-quiet 1px horizontal reference hairlines. */
export function hGrid(g:Stage, x0:number, x1:number, ys:number[], a:number, color:Ink=P.axis) {
  if (a <= .002) return;
  for (const y of ys) g.line([x0, y, x1, y], color, 1, clamp(a)*.30);
}
/** Crisp timeline rail with arrowhead. */
export function rail(g:Stage, x0:number, x1:number, y:number, a:number, color:Ink=P.axis) {
  if (a <= .002) return;
  g.line([x0, y, x1, y], color, 1.5, clamp(a), true, true);
}
/** Authentic 3B1B circular pie gauge (luminous adjacent-hue wedge inside crisp 1.4px white ring). */
export function pieGauge(g:Stage, cx:number, cy:number, r:number, frac:number, fill:Ink, a:number,
    {fill2=undefined as Ink|undefined, bgFill=P.axis as Ink, bgFill2=undefined as Ink|undefined, bgAlpha=.18, ring=P.white as Ink, main=true}={}) {
  if (a <= .002) return;
  const al = clamp(a), f = clamp(frac);
  const fullPts = arc(cx, cy, r, 0, 2*Math.PI, 48);
  g.poly(fullPts, {fill:bgFill, fill2:bgFill2, st:0, a:al, fillAlpha:bgAlpha, main});
  if (f > .004) {
    const segs = Math.max(8, Math.ceil(48*f));
    const wedge:XY[] = [[cx, cy], ...arc(cx, cy, r, -Math.PI/2, -Math.PI/2+2*Math.PI*f, segs)];
    g.poly(wedge, {fill, fill2, st:0, a:al, fillAlpha:.90, main});
  }
  g.path(fullPts, ring, 1.4, al, main);
}
/** Clean mathematical horizontal curly brace (dir = +1 points down, -1 points up). */
export function braceH(g:Stage, x0:number, x1:number, y:number, dir:1|-1, color:Ink, a:number, st=1.6) {
  if (a <= .002 || x1-x0 < 24) return;
  const xm = (x0+x1)/2, d = 10*dir, r = Math.min(14, (x1-x0)/6);
  const pts:XY[] = [
    [x0, y], [x0+r*.3, y+d*.72], [x0+r, y+d],
    [xm-r, y+d], [xm-r*.3, y+d*1.28], [xm, y+d*2],
    [xm+r*.3, y+d*1.28], [xm+r, y+d],
    [x1-r, y+d], [x1-r*.3, y+d*.72], [x1, y],
  ];
  g.path(pts, color, st, clamp(a));
}
/** Clean mathematical vertical curly brace (dir = +1 points right, -1 points left). */
export function braceV(g:Stage, x:number, y0:number, y1:number, dir:1|-1, color:Ink, a:number, st=1.6) {
  if (a <= .002 || y1-y0 < 24) return;
  const ym = (y0+y1)/2, d = 10*dir, r = Math.min(14, (y1-y0)/6);
  const pts:XY[] = [
    [x, y0], [x+d*.72, y0+r*.3], [x+d, y0+r],
    [x+d, ym-r], [x+d*1.28, ym-r*.3], [x+d*2, ym],
    [x+d*1.28, ym+r*.3], [x+d, ym+r],
    [x+d, y1-r], [x+d*.72, y1-r*.3], [x, y1],
  ];
  g.path(pts, color, st, clamp(a));
}
/** Small matte check mark. */
export function check(g:Stage, x:number, y:number, s:number, color:Ink, a:number) {
  if (a <= .002) return;
  g.path([[x-s*.5, y], [x-s*.12, y+s*.38], [x+s*.55, y-s*.42]], color, 2.5, clamp(a), true);
}

// ── Curves & Crisp Matte Travelling Dots ────────────────────────────────────
export function arc(cx:number, cy:number, r:number, a0:number, a1:number, n=48):XY[] {
  return Array.from({length:n+1}, (_, i) => {
    const q = mix(a0, a1, i/n);
    return [cx+r*Math.cos(q), cy+r*Math.sin(q)] as XY;
  });
}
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
export function bez(p0:XY, c1:XY, c2:XY, p1:XY, t:number):XY {
  const u = 1-t;
  return [u*u*u*p0[0]+3*u*u*t*c1[0]+3*u*t*t*c2[0]+t*t*t*p1[0],
    u*u*u*p0[1]+3*u*u*t*c1[1]+3*u*t*t*c2[1]+t*t*t*p1[1]];
}
export function bezPts(p0:XY, c1:XY, c2:XY, p1:XY, n=28):XY[] {
  return Array.from({length:n+1}, (_, i) => bez(p0, c1, c2, p1, i/n));
}
export function hPath(p0:XY, p1:XY, n=28):XY[] {
  const xm = (p0[0]+p1[0])/2;
  return bezPts(p0, [xm, p0[1]], [xm, p1[1]], p1, n);
}
export function sCtl(p0:XY, p1:XY):[XY, XY, XY, XY] {
  const ym = (p0[1]+p1[1])/2;
  return [p0, [p0[0], ym], [p1[0], ym], p1];
}
export function sPath(p0:XY, p1:XY, n=28):XY[] {
  const [a, c1, c2, d] = sCtl(p0, p1);
  return bezPts(a, c1, c2, d, n);
}
export const cycle = (frame:number, period:number, offset=0) => ((frame/period+offset)%1+1)%1;
/** Crisp travelling dot with optional restrained focal glow (clamped <= 7). */
export function pulseDot(g:Stage, path:XY[], u:number, color:Ink, a=1, r=5.5, glow=0) {
  if (a <= .002 || u <= 0 || u >= 1) return;
  const env = clamp(u/.08)*clamp((1-u)/.08)*clamp(a);
  if (env <= .002) return;
  const [x, y] = along(path, u);
  const gl = Math.min(7, Math.max(0, glow));
  g.dot(x, y, r, color, env, false, gl*env);
  g.dot(x, y, r*.38, P.white, env);
}
/** Looping stream of travelling dots along a path (optional restrained focal glow <= 7). */
export function streamDots(g:Stage, f:number, start:number, path:XY[], period:number, count:number,
    color:Ink, a:number, r=5.5, glow=0) {
  if (f < start || a <= .002) return;
  const env = clamp((f-start)/24)*a;
  for (let k = 0; k < count; k++) {
    const age = f-start-k*period/count;
    if (age < 0) continue;
    pulseDot(g, path, cycle(age, period), color, env, r, glow);
  }
}
