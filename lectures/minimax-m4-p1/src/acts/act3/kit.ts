// Act 3 · Cinema v3 kit (copied from the approved Act 4 kit). Every coordinate is a 1080p pixel; every motion is a float ease.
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
  return (v < 0 ? '−' : '')+whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')+(frac ? '.'+frac : '');
}

// ── LaTeX colour vocabulary: every symbol keeps its colour across the whole act ──
export const col = (c:Ink, s:string) => `\\textcolor{${c}}{${s}}`;
// 3.1–3.4 vision: the three RoPE axes keep their colours from the head bar to the lattice.
export const vT = col(P.purple, 't');
export const vH = col(P.cyan, 'h');
export const vW = col(P.green, 'w');
export const vTheta = col(P.gold, '\\theta_{j}');
export const vHi = col(P.blue, 'h_{i}');
export const vZ = col(P.lightCyan, 'z_{i}');
export const vEm = col(P.gold, 'e_{m}');
// 3.5–3.6 optimiser: Muon gold, AdamW light cyan, singular values light cyan, M4 coral.
export const vMuon = col(P.gold, '\\text{Muon}');
export const vAdam = col(P.lightCyan, '\\text{AdamW}');
export const vSigma = col(P.lightCyan, '\\sigma');
// 3.7–3.9 routing: affinity cyan, bias orange, gate gold, visual block green.
export const vS = col(P.cyan, 's_{i,e}');
export const vBe = col(P.orange, 'b_{e}');
export const vGate = col(P.gold, 'g_{i,e}');
export const vBlk = col(P.green, 'B');
export const vCB = col(P.green, 'c_{B}');
// 3.10–3.11 precision & drafting: FP4 gold, FP8 cyan, BF16 light cyan, DSpark green, MTP light cyan.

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
/** Horizontal S-curve control points (lanes that flow left → right). */
export function hCtl(p0:XY, p1:XY):[XY, XY, XY, XY] {
  const xm = (p0[0]+p1[0])/2;
  return [p0, [xm, p0[1]], [xm, p1[1]], p1];
}
/** Sampled S-curve as a polyline. */
export function sPath(p0:XY, p1:XY, n=28):XY[] {
  const [a, c1, c2, d] = sCtl(p0, p1);
  return Array.from({length:n+1}, (_, i) => bez(a, c1, c2, d, i/n));
}
/** Sampled horizontal S-curve as a polyline. */
export function hPath(p0:XY, p1:XY, n=28):XY[] {
  const [a, c1, c2, d] = hCtl(p0, p1);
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
/** Vector X mark centred on (x, y), drawn stroke by stroke over `t`. */
export function cross(g:Stage, x:number, y:number, s:number, color:Ink, a=1, t=1) {
  if (a <= 0 || t <= 0) return;
  const u = clamp(2*t), v = clamp(2*t-1);
  g.line([x-s, y-s, mix(x-s, x+s, u), mix(y-s, y+s, u)], color, 4, a);
  if (v > 0) g.line([x+s, y-s, mix(x+s, x-s, v), mix(y-s, y+s, v)], color, 4, a);
}
/** A strike-through drawn left → right over `t`. */
export function strike(g:Stage, x0:number, x1:number, y:number, t:number, a=1, color:Ink=P.coral) {
  if (t <= 0 || a <= 0) return;
  g.line([x0, y, mix(x0, x1, clamp(t)), y], color, 3.5, a);
}
/** Straight arrow from p to q drawn progressively over `t` (head only once complete). */
export function arrow(g:Stage, p:XY, q:XY, t:number, color:Ink, a=1, st=2.5, dashed=false) {
  if (t <= 0 || a <= 0) return;
  const u = clamp(t);
  g.line([p[0], p[1], mix(p[0], q[0], u), mix(p[1], q[1], u)], color, st, a, u > .98, false, dashed);
}
