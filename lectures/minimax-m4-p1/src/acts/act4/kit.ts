// Act 4 drawing kit. Every coordinate is a 1080p pixel; every motion is a float ease.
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
/** 1 → 0 over `frames`, finishing on the cue frame. */
export const off = (b:Clock, cue:string, frames=24) => 1-ease((b.frame-at(b, cue)+frames)/frames);
export const ramp = (f:number, start:number, length:number) => ease((f-start)/length);
export const lin = (f:number, start:number, length:number) => clamp((f-start)/length);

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
  const s = Math.abs(v).toFixed(decimals);
  const [whole, frac] = s.split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')+(frac ? '.'+frac : '');
}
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
/** Glass container with a centred two-line bilingual label. */
export function plaque(g:Stage, box:Bounds, color:Ink, en:string, zh:string, a=1,
    sizes:[number, number]=[28, 24], glass=.5, textColor:Ink=P.white) {
  const [x, y, w, h] = box;
  g.glass(box, color, glass*a);
  const gap = (sizes[0]+sizes[1])*.5+14;
  ink(g, en, x+w/2, y+h/2-gap/2, sizes[0], a, textColor);
  ink(g, zh, x+w/2, y+h/2+gap/2, sizes[1], a, P.gloss);
}

// ── Typeset formulas ──────────────────────────────────────────────────────────
// Latin Modern advances/ink at 128px, measured once from the bundled face, so sub- and
// superscripts sit on one shared baseline without measuring at paint time.
const GLYPHS = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~×÷≈·−→←≠∝…–—√≤≥∑↓↑";
const ADV = [42.62,35.58,47.87,106.62,64,106.62,99.58,35.58,49.79,49.79,64,99.58,35.58,42.62,35.58,64,64,64,64,64,64,64,64,64,64,64,35.58,35.58,99.58,99.58,99.58,60.42,99.58,96,90.62,92.42,97.79,87.17,83.58,100.48,96,46.21,65.79,99.58,80,117.38,96,99.58,87.17,99.58,94.21,71.17,92.42,96,96,131.58,96,96,78.21,35.58,64,35.58,71.17,96,64,64,71.17,56.83,71.17,56.83,39.17,64,71.17,35.58,39.17,67.58,35.58,106.62,71.17,64,71.17,67.58,50.18,50.43,49.79,71.17,67.58,92.42,67.58,67.58,56.83,64,35.58,64,71.17,99.58,99.58,77.06,99.58,99.58,128,128,77.06,77.06,85.76,64,128,60.42,77.06,77.06,77.06,64,64];
const ASC = [0,92,90,89,96,96,92,90,96,96,96,75,14,32,14,96,85,85,85,85,87,86,85,87,85,85,55,55,70,47,70,90,90,92,87,90,87,87,87,90,87,87,87,87,87,87,87,90,87,90,87,90,87,87,87,87,87,87,87,96,96,96,95,-14,89,57,89,57,89,57,90,58,89,84,85,89,89,57,57,57,57,57,57,57,79,57,55,55,55,55,55,96,96,96,40,64,59,61,51,35,64,64,78,63,14,36,36,95,68,68,95,90,90];
const DSC = [0,0,-54,25,7,7,3,-54,32,32,-41,11,25,-24,0,32,3,0,0,3,0,3,3,3,3,3,0,25,6,-17,6,0,1,0,1,3,0,0,0,3,0,0,3,0,0,0,0,3,0,26,3,3,0,3,3,3,0,0,0,32,32,32,-72,18,-65,1,1,1,1,1,0,26,0,0,26,0,0,0,0,1,24,24,0,1,1,1,1,1,0,26,0,32,32,32,-24,0,-5,-19,-37,-29,0,0,-2,-15,0,-33,-33,13,0,0,28,25,25];
const metric = (c:string):[number, number, number] => {
  const i = GLYPHS.indexOf(c);
  if (i >= 0) return [ADV[i], ASC[i], DSC[i]];
  return HAN.test(c) ? [128, 108, 12] : [128, 64, 16];
};
/** Advance width of a single-level string at `size`. */
export const measure = (s:string, size:number) => Array.from(s).reduce((w, c) => w+metric(c)[0], 0)*size/128;

export type Seg = string | readonly [text:string, color?:Ink, id?:string];
type Run = {text:string; level:0|1|-1; color?:Ink; id?:string};
function parse(segs:readonly Seg[]):Run[] {
  const runs:Run[] = [];
  for (const seg of segs) {
    const [src, color, id] = typeof seg === 'string' ? [seg] : seg;
    let buf = '';
    const flush = () => { if (buf) runs.push({text:buf, level:0, color, id}); buf = ''; };
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if ((c === '_' || c === '^') && i+1 < src.length) {
        flush();
        let body:string;
        if (src[i+1] === '{') { const j = src.indexOf('}', i+2); body = src.slice(i+2, j); i = j; }
        else { body = src[i+1]; i++; }
        runs.push({text:body, level:c === '_' ? 1 : -1, color, id});
      } else buf += c;
    }
    flush();
  }
  return runs;
}
export type Typeset = {w:number; x0:number; spans:Record<string, [number, number]>};
/** Typeset `segs` with its baseline-centred x-height at `y`; returns the laid-out extents. */
export function tex(g:Stage|null, segs:readonly Seg[], x:number, y:number, size:number, a=1,
    color:Ink=P.white, align:'left'|'center'|'right'='center', role:TextRole='formula'):Typeset {
  const runs = parse(segs);
  const small = Math.max(20, .66*size);
  const sizes = runs.map(r => r.level ? small : size);
  const widths = runs.map((r, i) => measure(r.text, sizes[i]));
  // A superscript followed by a subscript (or the reverse) stacks in one column.
  const xs:number[] = [];
  let pen = 0;
  runs.forEach((r, i) => {
    const stack = i > 0 && r.level !== 0 && runs[i-1].level === -r.level && xs[i-1] !== xs[i-2];
    if (stack) { xs[i] = xs[i-1]; pen = xs[i]+Math.max(widths[i-1], widths[i]); }
    else { xs[i] = pen; pen += widths[i]; }
  });
  const w = pen;
  const x0 = x-w*({left:0, center:.5, right:1}[align]);
  // Baseline: the visual centre of a capital letter sits on y.
  const base = y+.34*size;
  const spans:Record<string, [number, number]> = {};
  runs.forEach((r, i) => {
    const cx = x0+xs[i];
    const s = sizes[i], k = s/128, chars = Array.from(r.text).filter(c => c !== ' ');
    const shift = r.level === 1 ? .24*size : r.level === -1 ? -.42*size : 0;
    if (r.id) {
      const sp = spans[r.id];
      spans[r.id] = sp ? [Math.min(sp[0], cx), Math.max(sp[1], cx+widths[i])] : [cx, cx+widths[i]];
    }
    if (g && chars.length && a > 0) {
      const A = Math.max(...chars.map(c => metric(c)[1])), D = Math.max(...chars.map(c => metric(c)[2]));
      const lead = Array.from(r.text).findIndex(c => c !== ' ');
      const lx = cx+measure(r.text.slice(0, lead), s);
      g.text(r.text.trim(), lx, base+shift-(A-D)/2*k, s, role, {a:clamp(a), color:r.color ?? color, align:'left', font:'math'});
    }
  });
  return {w, x0, spans};
}

// ── Shared roofline plane (s01–s03, s11) ─────────────────────────────────────
export type Roof = {box:Bounds; ridge:number};
/** Roof height (screen y) at normalised log-intensity u ∈ [0,1]. */
export function roofY({box:[, y, , h], ridge}:Roof, u:number) {
  const floor = y+h*.93, top = y+h*.12;
  return u < ridge ? mix(floor, top, u/ridge) : top;
}
export const roofX = ({box:[x, , w]}:Roof, u:number) => x+w*u;
export function roofline(g:Stage, R:Roof, axes:number, slope:number, roof:number, labels=1, compact=false) {
  const [x, y, w, h] = R.box;
  const s = compact ? .82 : 1;
  g.line([x, y+h, x+w+12, y+h], P.white, 2, axes, false, true);
  g.line([x, y+h, x, y-12], P.white, 2, axes, false, true);
  g.path([[x+w+12, y+h], [x+w, y+h-7], [x+w, y+h+7], [x+w+12, y+h]], P.white, 2, axes);
  const ridgeX = roofX(R, R.ridge), ridgeY = roofY(R, R.ridge);
  g.path(trace([[x, roofY(R, 0)], [ridgeX, ridgeY]], slope), P.coral, 4, slope > 0 ? 1 : 0, true);
  g.path(trace([[ridgeX, ridgeY], [x+w, ridgeY]], roof), P.green, 4, roof > 0 ? 1 : 0, true);
  g.line([ridgeX, ridgeY, ridgeX, y+h], P.axis, 1.5, .7*roof, false, true);
  if (labels <= 0) return;
  ink(g, 'Arithmetic Intensity (FLOPs/Byte) · 算术强度', x+w/2, y+h+40*s, 24*s, axes*labels, P.white);
  ink(g, 'Achieved TFLOP/s · 实测吞吐', x, y-48*s, 24*s, axes*labels, P.white, 'left');
}
