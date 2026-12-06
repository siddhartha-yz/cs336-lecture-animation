import {Clock, Stage, clamp, ease, mix, type TextRole} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, ease, mix, P};
export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void;

export function on(b: Clock, cue: string, span = 42, lag = 0) {
  return ease((b.frame - b.row.cues[cue] - lag) / span);
}

export function label(g: Stage, value: string, x: number, y: number, size = 30,
    color: string = P.white, a = 1, role: TextRole = 'formula') {
  g.text(value, x, y, size, role, {font: 'math', color, a});
}

export function anchor(g: Stage, value: string, x: number, y: number,
    color: string = P.white, a = 1) {
  label(g, value, x, y, 22, color, a, 'anchor');
}

// Data geometry and text carriers use the renderer's separate material fills.
export function tile(g: Stage, x: number, y: number, w: number, h: number,
    color: string, a = 1) {
  g.data([x - w/2, y - h/2, w, h], color, a);
}

export function cell(g: Stage, value: string, x: number, y: number, w: number,
    h: number, color: string, size = 30, a = 1) {
  g.glass([x-w/2, y-h/2, w, h], color, a);
  label(g, value, x, y, size, P.white, a);
}

export function ring(g: Stage, x: number, y: number, r: number, color: string,
    a = 1, width = 3, start = 0, end = 2*Math.PI) {
  const points: Point[] = Array.from({length: 65}, (_, i) => {
    const angle = mix(start, end, i/64);
    return [x + r*Math.cos(angle), y + r*Math.sin(angle)];
  });
  g.path(points, color, width, a, true);
}

// Speed is measured along the wire, including bends. A packet fades at both ports.
export function packet(g: Stage, points: Point[], t: number, color: string, a = 1, r = 8) {
  const lengths = points.slice(1).map(([x,y], i) => Math.hypot(x-points[i][0], y-points[i][1]));
  let travel = clamp(t)*lengths.reduce((s, d) => s+d, 0);
  const ink = a*clamp(t*12)*clamp((1-t)*12);
  for (let i=0; i<lengths.length; i++) {
    if (travel <= lengths[i]) {
      const u = lengths[i] ? travel/lengths[i] : 0;
      const x = mix(points[i][0], points[i+1][0], u);
      const y = mix(points[i][1], points[i+1][1], u);
      g.dot(x,y,r+4,color,ink*.21);
      g.dot(x,y,r,color,ink);
      g.dot(x,y,r*.36,P.white,ink);
      return;
    }
    travel -= lengths[i];
  }
}

export function wire(g: Stage, points: Point[], color: string, t: number, a = 1) {
  g.path(points,color,2.5,a,true);
  packet(g,points,t,color,a);
}

export function cross(g: Stage, x: number, y: number, r: number, a = 1) {
  g.line([x-r,y-r,x+r,y+r],P.coral,4,a);
  g.line([x-r,y+r,x+r,y-r],P.coral,4,a);
}

