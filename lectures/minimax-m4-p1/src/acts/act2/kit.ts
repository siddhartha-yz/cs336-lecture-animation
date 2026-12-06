// Act 4 · Cinema v3 kit. Every coordinate is a 1080p pixel; every motion is a float ease.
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
/** Focus envelope: full ink while active, a dim context level otherwise. */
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
/** LaTeX with a 3B1B Write: stroke-then-fill over `frames`, fading in so nothing pops. */
export function tex(g:Stage, latex:string, x:number, y:number, size:number,
    {a=1, write=1, color=P.white as Ink, align='center' as 'left'|'center'|'right', glow=0, role='formula' as TextRole}={}) {
  if (a <= .002 || write <= 0) return;
  g.tex(latex, x, y, size, role, {a:clamp(a), write:clamp(write), color, align, glow:write >= 1 ? glow : 0});
}
/** Width of a LaTeX string at `size`. */
export const texW = (latex:string, size:number) => measureTex(latex, size).width;
/** Thousands separators with a fixed number of decimals (natural Arabic numerals only). */
export function fmt(v:number, decimals=0) {
  const s = Math.abs(v).toFixed(decimals);
  const [whole, frac] = s.split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')+(frac ? '.'+frac : '');
}

// ── LaTeX colour vocabulary: every symbol keeps its colour across the whole act ──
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

// ── Geometry ────────────────────────────────────────────────────────────────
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
/** Vertical S-curve control points (the 3B1B zoom-ribbon shape). */
export function sCtl(p0:XY, p1:XY):[XY, XY, XY, XY] {
  const ym = (p0[1]+p1[1])/2;
  return [p0, [p0[0], ym], [p1[0], ym], p1];
}
/** Sampled S-curve as a polyline. */
export function sPath(p0:XY, p1:XY, n=28):XY[] {
  const [a, c1, c2, d] = sCtl(p0, p1);
  return Array.from({length:n+1}, (_, i) => bez(a, c1, c2, d, i/n));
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

// ── Part 3 interval bars ────────────────────────────────────────────────────
/**
 * A gradient interval bar split into `n` cells. `lit(i)` ∈ [0,1] raises a cell from the
 * dim teal base to a bright glowing focus; `a` scales everything.
 */
export function intervals(g:Stage, [x, y, w, h]:Bounds, n:number, a:number,
    {c1=P.blue as Ink, c2=P.green as Ink, hi1=P.cyan as Ink, hi2=P.green as Ink, base=.34, lit=((_:number) => 0) as (i:number) => number, glow=12, edge=P.white as Ink}={}) {
  if (a <= 0) return;
  const cw = w/n;
  g.gradRect([x, y, w, h], c1, c2, {a:a*base, line:edge, st:1.25});
  for (let i = 1; i < n; i++) g.line([x+i*cw, y, x+i*cw, y+h], edge, 1, .55*a);
  for (let i = 0; i < n; i++) {
    const l = clamp(lit(i));
    if (l > .01) g.gradRect([x+i*cw, y, cw, h], hi1, hi2, {a:a*l, line:P.white, st:1.5, glow:glow*l});
  }
}
/** A circular progress dial (track + glowing arc + ticks). */
export function dial(g:Stage, cx:number, cy:number, r:number, t:number, color:Ink, a:number, lit:number) {
  if (a <= 0) return;
  g.path(arc(cx, cy, r, 0, 2*Math.PI, 72), P.axis, 5, .7*a, true);
  for (let i = 0; i < 24; i++) {
    const q = -Math.PI/2+i*Math.PI/12, r0 = r+8, r1 = r+(i%6 ? 13 : 18);
    g.line([cx+r0*Math.cos(q), cy+r0*Math.sin(q), cx+r1*Math.cos(q), cy+r1*Math.sin(q)], P.gloss, 1.5, .45*a);
  }
  if (t > .002) {
    const q1 = -Math.PI/2+2*Math.PI*.86*clamp(t);
    g.path(arc(cx, cy, r, -Math.PI/2, q1, 64), color, 8, a*mix(.55, 1, lit), true, false, 14*lit);
    g.dot(cx+r*Math.cos(q1), cy+r*Math.sin(q1), 9, color, a, true, 10*lit);
    g.dot(cx+r*Math.cos(q1), cy+r*Math.sin(q1), 3.5, P.white, a);
  }
}
/** Small check mark. */
export function check(g:Stage, x:number, y:number, s:number, color:Ink, a:number) {
  if (a <= 0) return;
  g.path([[x-s*.5, y], [x-s*.12, y+s*.38], [x+s*.55, y-s*.42]], color, 3, a, true);
}
/** Small X cross. */
export function cross(g:Stage, x:number, y:number, s:number, color:Ink, a:number) {
  if (a <= 0) return;
  g.line([x-s, y-s, x+s, y+s], color, 3, a, false, false, false, 8);
  g.line([x-s, y+s, x+s, y-s], color, 3, a, false, false, false, 8);
}
/** Periodic stream of glowing packets along a polyline. */
export function stream(g:Stage, f:number, start:number, path:XY[], period:number, count:number, color:Ink, a:number, r=7) {
  if (f < start || a <= 0) return;
  const env = clamp((f-start)/24)*a;
  for (let k = 0; k < count; k++) {
    const age = f-start-k*period/count;
    if (age < 0) continue;
    packet(g, path, cycle(age, period), color, env, r);
  }
}

// ── Act 2 extras ────────────────────────────────────────────────────────────
/** Horizontal S-ribbon: a filled band from span [y0a,y0b] at x0 to span [y1a,y1b] at x1. */
export function hRibbon(g:Stage, x0:number, [y0a, y0b]:[number, number], x1:number, [y1a, y1b]:[number, number],
    color:Ink, {a=1, fillAlpha=.22, line=color as Ink, st=1.2, t=1, glow=0, fill2}:{a?:number; fillAlpha?:number; line?:Ink; st?:number; t?:number; glow?:number; fill2?:Ink}={}) {
  if (a <= 0 || t <= 0) return;
  const xm = (x0+x1)/2, n = 20, top:XY[] = [], bot:XY[] = [];
  for (let i = 0; i <= n; i++) {
    const u = t*i/n;
    top.push(bez([x0, y0a], [xm, y0a], [xm, y1a], [x1, y1a], u));
    bot.push(bez([x0, y0b], [xm, y0b], [xm, y1b], [x1, y1b], u));
  }
  g.poly([...top, ...bot.reverse()], {fill:color, fill2, a, fillAlpha, glow});
  if (st > 0) { g.path(top, line, st, a, false, false, glow); g.path(bot.reverse(), line, st, a, false, false, glow); }
}
/** Horizontal S-curve polyline. */
export function hPath(p0:XY, p1:XY, n=24):XY[] {
  const xm = (p0[0]+p1[0])/2;
  return Array.from({length:n+1}, (_, i) => bez(p0, [xm, p0[1]], [xm, p1[1]], p1, i/n));
}
/** Chapter card shared by act openers. */
export function chapter(g:Stage, f:number, a:number, act:string, zh:string, en:string, ref:string) {
  if (a <= 0) return;
  const L = 430*ramp(f, 0, 50);
  g.line([960-L, 470, 960+L, 470], P.gold, 2.5, a, false, false, false, 10);
  ink(g, act, 960, 330, 104, a*ramp(f, 4, 30), P.white, 'center', 'anchor');
  ink(g, ref, 960, 410, 30, a*ramp(f, 20, 30), P.gold, 'center', 'source');
  ink(g, zh, 960, 530, 44, a*ramp(f, 30, 30), P.white);
  ink(g, en, 960, 600, 30, a*ramp(f, 40, 30), P.gloss);
}
