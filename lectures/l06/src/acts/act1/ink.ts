import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, clamp, ease, mix, P};
export type Painter = (g: Stage, b: Clock) => void;
export type Pt = [number, number];
type Align = 'left' | 'center' | 'right';
export const enter = (b: Clock, cue: string, span=20, delay=0) =>
  ease((b.frame - b.row.cues[cue] - delay) / span);
// Clear the old inscription BEFORE its replacement's spoken onset. Never
// cross-fade two different words in the same patch of the canvas.
export const leave = (b: Clock, cue: string, span=14) => 1-enter(b,cue,span,-span-2);
export const phase = (b: Clock, cue: string, period: number) =>
  Math.max(0, b.frame - b.row.cues[cue]) % period / period;
export const context = (v: number) => mix(.18, 1, v);

function type(g: Stage, value: string, x: number, y: number, size: number, role: TextRole,
  ink: string, a: number, align: Align, font: 'math' | 'mono') {
  const han = /\p{Script=Han}/u.test(value);
  g.text(value, x, y, size, role, {font, color: ink, a, align, rise: han ? Math.min(1, a * 3) : 1});
}
export function label(g: Stage, value: string, x: number, y: number, size=32,
  ink: string=P.white, a=1, align: Align='left') {
  type(g, value, x, y, size, 'anchor', ink, a, align, 'math');
}
export function math(g: Stage, value: string, x: number, y: number, size=38,
  ink: string=P.white, a=1, align: Align='left') {
  type(g, value, x, y, size, 'formula', ink, a, align, 'math');
}
export function code(g: Stage, value: string, x: number, y: number, size=25,
  ink: string=P.white, a=1, align: Align='left') {
  type(g, value, x, y, size, 'sample', ink, a, align, 'mono');
}
export function tracePoint(points: Pt[], t: number): Pt {
  const lengths = points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0], y-points[i][1]));
  let d = clamp(t)*lengths.reduce((a,b)=>a+b,0);
  for (let i=0;i<lengths.length;i++) {
    if (d<=lengths[i] || i===lengths.length-1) {
      const u=lengths[i] ? d/lengths[i] : 0;
      return [mix(points[i][0],points[i+1][0],u),mix(points[i][1],points[i+1][1],u)];
    }
    d-=lengths[i];
  }
  return points[0];
}
export function packet(g: Stage, pts: Pt[], t: number, color: string, a=1, r=5) {
  if (a<=0) return;
  const [x,y]=tracePoint(pts,t);
  g.dot(x,y,r+4,color,.18*a);
  g.dot(x,y,r,color,a);
}
export function rail(g: Stage, x: number, y: number, w: number, ink: string, a=1) {
  g.path([[x,y-9],[x,y],[x+w,y],[x+w,y-9]],ink,2,a,true);
}
