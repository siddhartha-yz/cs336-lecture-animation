// Pure 3Blue1Brown matte toolkit (zero neon glow, zero slide headers, zero glass cards).
import {Clock, Stage, clamp, ease, mix, type Bounds, type Point, type TextRole} from '../../stage';
import {measureTex} from '../../tex';
import {PALETTE as P} from '../../theme/palette';
export {Clock, Stage, clamp, ease, mix, P, measureTex};
export type {Bounds, Point};
export type XY = Point;
export type Ink = string;
export type Draw = (g:Stage, b:Clock) => void;

/** Frame of a named cue from cut.json. */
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
/** Spotlight dimming: 1.0 when active, smoothly dimmed to `low` when inactive. */
export const dimTo = (active:number, low=.24) => mix(low, 1, clamp(active));

const HAN = /\p{Script=Han}/u;

/** Crisp bilingual label: Latin Modern for Latin, Noto Serif SC for Han. */
export function ink(g:Stage, s:string, x:number, y:number, size:number, a=1, color:Ink=P.white,
    align:'left'|'center'|'right'='center', role:TextRole='anchor', weight:400|700=400) {
  if (a <= .002) return;
  g.text(s, x, y, size, role, {a:clamp(a), color, align, font:'math', weight,
    rise:HAN.test(s) ? clamp(4*a) : 1});
}

/** Monospace numerals & IDs. */
export function mono(g:Stage, s:string, x:number, y:number, size:number, a=1, color:Ink=P.white,
    align:'left'|'center'|'right'='center') {
  if (a <= .002) return;
  g.text(s, x, y, size, 'number', {a:clamp(a), color, align, font:'mono'});
}

/** Pure matte LaTeX with 3B1B Write animation (glow is ALWAYS 0). */
export function tex(g:Stage, latex:string, x:number, y:number, size:number,
    {a=1, write=1, color=P.white as Ink, align='center' as 'left'|'center'|'right', role='formula' as TextRole}={}) {
  if (a <= .002 || write <= 0) return;
  g.tex(latex, x, y, size, role, {a:clamp(a), write:clamp(write), color, align});
}

export const texW = (latex:string, size:number) => measureTex(latex, size).width;

export function fmt(v:number, decimals=0) {
  const s = Math.abs(v).toFixed(decimals);
  const [whole, frac] = s.split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')+(frac ? '.'+frac : '');
}

// ── Semantic LaTeX colour vocabulary ─────────────────────────────────────────
export const col = (c:Ink, s:string) => `\\textcolor{${c}}{${s}}`;
export const vM = col(P.gold, 'm');
export const vS = col(P.cyan, 'S');
export const vSj = col(P.cyan, 'S_{j}');
export const vP = col(P.green, 'P');
export const vNe = col(P.cyan, 'n_{e}');
export const vNh = col(P.gold, 'n_{1/2}');
export const vImax = col(P.green, 'I_{\\max}');
export const vIffn = col(P.purple, 'I_{\\text{FFN}}');
export const vBeta = col(P.orange, '\\beta_{4}');
export const vC = col(P.coral, 'c');
export const vRA = col(P.lightCyan, 'R_{A}');
export const vGg = col(P.purple, 'g');
export const vBb = col(P.blue, 'b');
export const vBco = col(P.orange, 'B_{\\text{co}}');
export const vDD = col(P.coral, 'D');
export const vTA = col(P.lightCyan, 'T_{A}');
export const vTF = col(P.purple, 'T_{F}');
export const vTC = col(P.orange, 'T_{C}');

// ── Refined 3B1B Cinema geometric primitives (luminous gradients, ZERO rect glow, ZERO glass) ──
/** Luminous adjacent-hue gradient block with crisp 1px bright border (glow ALWAYS 0). */
export function grad(g:Stage, [x, y, w, h]:Bounds, fill:Ink, fill2:Ink, a=1,
    {dir='x' as 'x'|'y', fillAlpha=.90, line=P.white as Ink, st=1, main=true}:
    {dir?:'x'|'y'; fillAlpha?:number; line?:Ink; st?:number; main?:boolean}={}) {
  if (a <= .002 || w <= .2 || h <= .2) return;
  if (fillAlpha >= .99) {
    g.gradRect([x, y, w, h], fill, fill2, {dir, line, st, a:clamp(a), main});
  } else {
    g.gradRect([x, y, w, h], fill, fill2, {dir, line:'', st:0, a:clamp(a)*fillAlpha, main});
    if (line && st > 0) g.rect([x, y, w, h], line, st, clamp(a), false);
  }
}

/** Flat matte data block with crisp 1.25px stroke (kept for neutral reference bars). */
export function matte(g:Stage, [x, y, w, h]:Bounds, fill:Ink, a=1,
    {fillAlpha=.84, line=P.white as Ink, st=1.25, main=true}:
    {fillAlpha?:number; line?:Ink; st?:number; main?:boolean}={}) {
  if (a <= .002 || w <= .2 || h <= .2) return;
  g.poly([[x, y], [x+w, y], [x+w, y+h], [x, y+h]], {fill, line, st, a:clamp(a), fillAlpha, main});
}

/** Segmented luminous gradient interval bar (glow ALWAYS 0 on all rects). */
export function intervals(g:Stage, [x, y, w, h]:Bounds, n:number, a:number,
    {c1=P.blue as Ink, c2=P.lightCyan as Ink, hi1=P.cyan as Ink, hi2=P.green as Ink,
      base=.28, lit=((_:number) => 0) as (i:number) => number, edge=P.white as Ink}={}) {
  if (a <= .002 || w <= .2 || h <= .2) return;
  const cw = w/n;
  grad(g, [x, y, w, h], c1, c2, a, {fillAlpha:base, line:edge, st:1, main:true});
  for (let i = 1; i < n; i++) g.line([x+i*cw, y, x+i*cw, y+h], edge, 1, .45*a);
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    if (l > .01) grad(g, [x+i*cw, y, cw, h], hi1, hi2, a*l, {fillAlpha:.92, line:edge, st:1, main:true});
  }
}

/** Circular utilization dial (crisp arc with zero neon wash; optional subtle tip dot glow <= 7). */
export function dial(g:Stage, cx:number, cy:number, r:number, t:number, color:Ink, a:number,
    lit:number, dotGlow=0) {
  if (a <= .002) return;
  g.path(arc(cx, cy, r, 0, 2*Math.PI, 72), P.axis, 4.5, .62*a, true);
  for (let i = 0; i < 24; i++) {
    const q = -Math.PI/2+i*Math.PI/12, r0 = r+7, r1 = r+(i%6 ? 11 : 15);
    g.line([cx+r0*Math.cos(q), cy+r0*Math.sin(q), cx+r1*Math.cos(q), cy+r1*Math.sin(q)], P.gloss, 1.3, .42*a);
  }
  if (t > .002) {
    const q1 = -Math.PI/2+2*Math.PI*.86*clamp(t);
    g.path(arc(cx, cy, r, -Math.PI/2, q1, 64), color, 7, a*mix(.6, 1, lit), true);
    const dg = Math.min(7, Math.max(0, dotGlow));
    g.dot(cx+r*Math.cos(q1), cy+r*Math.sin(q1), 7.5, color, a, true, dg);
    g.dot(cx+r*Math.cos(q1), cy+r*Math.sin(q1), 3, P.white, a);
  }
}

/** Focal moving hero dot / crossover bead with restrained accent glow (5..7 max). */
export function heroDot(g:Stage, x:number, y:number, r:number, color:Ink, a=1,
    {core=P.white as Ink, glow=6, main=true}:{core?:Ink; glow?:number; main?:boolean}={}) {
  if (a <= .002) return;
  const gClamped = Math.min(7, Math.max(0, glow));
  g.dot(x, y, r, color, clamp(a), main, gClamped);
  g.dot(x, y, Math.max(2.6, r*.36), core, clamp(a));
}

/** Crisp unfilled Manim SurroundingRectangle spotlighting a key formula term or cell. */
export function surround(g:Stage, box:Bounds, color:Ink=P.gold, a=1,
    {st=1.6, dashed=false, main=false}:{st?:number; dashed?:boolean; main?:boolean}={}) {
  if (a <= .002) return;
  g.rect(box, color, st, clamp(a), main, dashed);
}

/** Horizontal curly brace pointing up (`dir=-1`) or down (`dir=1`). */
export function braceH(g:Stage, x0:number, x1:number, y:number, dir:1|-1, color:Ink=P.gloss, a=1) {
  if (a <= .002 || x1 <= x0+8) return;
  const xm = (x0+x1)/2, d = 10*dir, r = Math.min(12, (x1-x0)/6);
  const pts:XY[] = [
    [x0, y],
    [x0+r*.4, y+d*.72],
    [x0+r, y+d*.85],
    [xm-r, y+d*.85],
    [xm-r*.3, y+d*1.05],
    [xm, y+d*1.55],
    [xm+r*.3, y+d*1.05],
    [xm+r, y+d*.85],
    [x1-r, y+d*.85],
    [x1-r*.4, y+d*.72],
    [x1, y],
  ];
  g.path(pts, color, 1.8, clamp(a), false);
}

/** Vertical curly brace pointing left (`dir=-1`) or right (`dir=1`). */
export function braceV(g:Stage, x:number, y0:number, y1:number, dir:1|-1, color:Ink=P.gloss, a=1) {
  if (a <= .002 || y1 <= y0+8) return;
  const ym = (y0+y1)/2, d = 10*dir, r = Math.min(12, (y1-y0)/6);
  const pts:XY[] = [
    [x, y0],
    [x+d*.72, y0+r*.4],
    [x+d*.85, y0+r],
    [x+d*.85, ym-r],
    [x+d*1.05, ym-r*.3],
    [x+d*1.55, ym],
    [x+d*1.05, ym+r*.3],
    [x+d*.85, ym+r],
    [x+d*.85, y1-r],
    [x+d*.72, y1-r*.4],
    [x, y1],
  ];
  g.path(pts, color, 1.8, clamp(a), false);
}

/** Quiet 3B1B coordinate axes with ultra-subtle horizontal hairlines. */
export function axes(g:Stage, ox:number, oy:number, pw:number, ph:number, a=1,
    {gridLines=4, axisColor=P.white as Ink, gridColor=P.axis as Ink, main=true}:
    {gridLines?:number; axisColor?:Ink; gridColor?:Ink; main?:boolean}={}) {
  if (a <= .002) return;
  for (let i = 1; i <= gridLines; i++) {
    const gy = oy-ph*(i/gridLines);
    g.line([ox, gy, ox+pw, gy], gridColor, 1, .18*a);
  }
  g.line([ox, oy, ox+pw+12, oy], axisColor, 1.8, .82*a, false, main);
  g.line([ox, oy, ox, oy-ph-12], axisColor, 1.8, .82*a, false, main);
  g.path([[ox+pw+12, oy], [ox+pw+2, oy-5], [ox+pw+2, oy+5], [ox+pw+12, oy]], axisColor, 1.5, .82*a);
  g.path([[ox, oy-ph-12], [ox-5, oy-ph-2], [ox+5, oy-ph-2], [ox, oy-ph-12]], axisColor, 1.5, .82*a);
}

// ── Curves, arcs & crisp matte travelling pulses ─────────────────────────────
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

/** Crisp matte travelling data bead (zero halo/glow). */
export function bead(g:Stage, path:XY[], u:number, color:Ink, a=1, r=5.5) {
  if (a <= .002 || u <= 0 || u >= 1) return;
  const env = clamp(u/.08)*clamp((1-u)/.08)*a;
  if (env <= .002) return;
  const [x, y] = along(path, u);
  g.dot(x, y, r, color, env);
  g.dot(x, y, r*.36, P.white, env);
}

export const cycle = (frame:number, period:number, offset=0) => ((frame/period+offset)%1+1)%1;

/** Looping matte bead stream along `path`, starting on frame `start`. */
export function stream(g:Stage, f:number, start:number, path:XY[], period:number, count:number,
    color:Ink, a:number, r=5.5) {
  if (f < start || a <= .002) return;
  const env = clamp((f-start)/24)*a;
  for (let k = 0; k < count; k++) {
    const age = f-start-k*period/count;
    if (age < 0) continue;
    bead(g, path, cycle(age, period), color, env, r);
  }
}

export function hash(i:number, j=0) {
  const s = Math.sin(i*127.1+j*311.7)*43758.5453;
  return ((s%1)+1)%1;
}

export function check(g:Stage, x:number, y:number, s:number, color:Ink, a:number) {
  if (a <= .002) return;
  g.path([[x-s*.5, y], [x-s*.12, y+s*.38], [x+s*.55, y-s*.42]], color, 2.8, clamp(a), false);
}

export function cross(g:Stage, x:number, y:number, s:number, color:Ink, a:number) {
  if (a <= .002) return;
  g.line([x-s, y-s, x+s, y+s], color, 2.6, clamp(a));
  g.line([x+s, y-s, x-s, y+s], color, 2.6, clamp(a));
}

export const C_ATT = P.lightCyan, C_FFN = P.purple, C_COMM = P.orange;
