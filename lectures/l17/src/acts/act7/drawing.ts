import {Clock, Stage, ease, mix} from '../../stage';
import {PALETTE} from '../../theme/palette';

export const P = PALETTE;
export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void;

export function phase(b: Clock, cue: string, frames = 50) {
  return ease((b.frame - b.row.cues[cue]) / frames);
}

export function caption(g: Stage, value: string, x: number, y: number, size = 26, a = 1, color: string = P.white) {
  g.text(value, x, y, size, 'anchor', {a, color});
}

export function math(g: Stage, value: string, x: number, y: number, size = 36, a = 1, color: string = P.white) {
  g.text(value, x, y, size, 'formula', {a, color, font: 'math'});
}

export function track(g: Stage, pts: Point[], color: string, a = 1, dashed = false) {
  g.path(pts, color, 2, a, true, dashed);
}

// Parameterize by arc length so the signal keeps its speed at elbows.
export function travel(g: Stage, pts: Point[], t: number, color: string, a = 1, radius = 6) {
  const lengths = pts.slice(1).map(([x,y], i) => Math.hypot(x - pts[i][0], y - pts[i][1]));
  let distance = t * lengths.reduce((sum, v) => sum + v, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (distance <= lengths[i] || i === lengths.length - 1) {
      const u = Math.min(1, distance / lengths[i]);
      g.dot(mix(pts[i][0],pts[i+1][0],u), mix(pts[i][1],pts[i+1][1],u), radius, color, a, true);
      return;
    }
    distance -= lengths[i];
  }
}

export function operator(g: Stage, x: number, y: number, w: number, name: string, color: string, a = 1, size = 29) {
  g.glass([x-w/2, y-36, w, 72], color, a);
  math(g, name, x, y, size, a);
}

export function sample(fn: (t: number) => Point, n = 48): Point[] {
  return Array.from({length: n+1}, (_,i) => fn(i/n));
}

// Each contour is a chain of cubic Bézier segments in a common engraving coordinate system.
type Cubic = [number,number,number,number,number,number];
function feather(g: Stage, x: number, y: number, scale: number, start: Point, segments: Cubic[], color: string, width: number, a: number) {
  let p = start;
  const points: Point[] = segments.flatMap(([u,v,s,h,ex,ey]) => {
    const arc = sample(t => {
      const q = 1-t;
      return [x+scale*(q**3*p[0]+3*q*q*t*u+3*q*t*t*s+t**3*ex),
        y+scale*(q**3*p[1]+3*q*q*t*v+3*q*t*t*h+t**3*ey)];
    }, 12);
    p = [ex,ey];
    return arc;
  });
  g.path(points,color,width*scale,a,true);
}

export function bird(g: Stage, x: number, y: number, scale: number, flying: boolean, a = 1) {
  const stroke = (start: Point, segments: Cubic[], ink: string, width = 2.8) =>
    feather(g,x,y,scale,start,segments,ink,width,a);
  if (flying) {
    stroke([-99,30], [[-66,10,-41,-4,-22,-10],[-36,-37,-55,-69,-65,-87],
      [-31,-74,0,-44,17,-16],[42,-29,54,-27,62,-14],[75,-14,78,-12,83,-10],
      [72,-5,64,-5,56,-3],[36,19,11,24,-18,22],[-48,31,-78,55,-96,62],
      [-84,43,-69,29,-56,19],[-70,20,-84,26,-99,30]], P.lightCyan);
    stroke([7,-15], [[28,-41,47,-65,74,-78],[65,-45,49,-23,38,-15]], P.cyan);
    stroke([-53,-72], [[-35,-42,-14,-16,8,-6]], P.blue, 2);
    stroke([-38,-55], [[-21,-34,-7,-21,11,-15]], P.blue, 2);
    g.dot(x+51*scale,y-15*scale,2.8*scale,P.white,a);
  } else {
    stroke([-89,40], [[-76,21,-47,-8,-24,-19],[-12,-25,0,-27,11,-37],
      [24,-60,55,-56,61,-33],[62,-17,54,7,37,23],[15,46,-8,48,-32,34],
      [-53,34,-70,41,-89,40]], P.cyan);
    stroke([-65,27], [[-42,-4,-18,-18,15,-18],[7,5,-20,22,-65,27]], P.lightCyan);
    for(let i=0;i<3;i++) stroke([-49+i*11,19], [[-30+i*8,9,-18+i*7,1,-6+i*5,-7]], P.blue, 1.9);
    stroke([59,-35], [[68,-35,73,-32,78,-31],[72,-26,67,-24,60,-23]], P.gold);
    g.dot(x+49*scale,y-36*scale,3.7*scale,P.white,a);
    for(const foot of [-5,12]) stroke([foot,43], [[foot+1,49,foot+2,53,foot,56],[foot-5,55,foot-10,56,foot-14,59]],P.gold,2);
    stroke([-76,64], [[-16,55,35,56,82,49]], P.green, 3.4);
  }
}

// A continuous signal and its local samples share the same support.
export function wave(g: Stage, x: number, y: number, w: number, h: number, color: string, a = 1) {
  g.path(sample(t => [x+w*t,y-h*(.60*Math.sin(2*Math.PI*t)+.32*Math.sin(6*Math.PI*t))]),color,3,a,true);
}

export function tokens(g: Stage, x: number, y: number, count: number, step: number, a: number, colors: readonly string[]) {
  for(let i=0;i<count;i++) g.data([x+i*step,y,step*.72,step*.72],colors[i%colors.length],a*.88);
}
