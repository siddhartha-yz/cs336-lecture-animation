import {Clock, Stage, ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export {Clock, Stage, P, ease, mix};
export type Point = [number, number];
export type Painter = (g: Stage, b: Clock) => void;

// A fixed word onset and a separate drawing duration keep long transformations legible.
export function motion(b: Clock, cue: string, frames = 48) {
  return b.fade(cue, frames / 60);
}

export function caption(g: Stage, text: string, x: number, y: number, size = 30,
  color: string = P.white, a = 1) {
  g.text(text, x, y, size, 'anchor', {color, a});
}

export function formula(g: Stage, text: string, x: number, y: number, size = 42,
  color: string = P.white, a = 1) {
  g.text(text, x, y, size, 'formula', {color, a, font: 'math'});
}

export function line(g: Stage, p: Point, q: Point, color: string, a = 1, width = 2) {
  g.line([...p, ...q], color, width, a, false, true);
}

// Typeset the model and the provenance at opposite ends of the same rule.
export function register(g: Stage, name: string, detail: string) {
  g.text(name, 196, 113, 34, 'anchor', {align: 'left'});
  g.text(detail, 1724, 115, 23, 'source', {align: 'right', color: P.gloss});
  g.line([196, 162, 1724, 162], P.axis);
}

export function anchor(g: Stage, label: string, x: number, y: number, ink: string, size = 26) {
  caption(g, label, x, y, size);
  line(g, [x - 31, y + 34], [x + 31, y + 34], ink, 1, 3);
}

export function grid(g: Stage, x: number, y: number, w: number, h: number,
  cols: number, rows: number, color: string, a: number, stroke = 1.6) {
  g.rect([x, y, w, h], color, stroke, a, true);
  for (let i = 1; i < cols; i++)
    line(g, [x + w*i/cols, y], [x + w*i/cols, y+h], color, a, stroke);
  for (let j = 1; j < rows; j++)
    line(g, [x, y + h*j/rows], [x+w, y + h*j/rows], color, a, stroke);
}

export function circle(g: Stage, x: number, y: number, r: number, ink: string, a = 1, stroke = 2) {
  const pts: Point[] = Array.from({length: 49}, (_, i) => {
    const angle = 2 * Math.PI * i / 48;
    return [x + r*Math.cos(angle), y + r*Math.sin(angle)];
  });
  g.path(pts, ink, stroke, a, true);
}

// The river and ridgelines are parametrized in picture coordinates so crops of
// different aspect ratios contain the same scene without resampling another asset.
export function landscape(g: Stage, x: number, y: number, w: number, h: number, a = 1) {
  const map = (u: number, v: number): Point => [x+w*u, y+h*v];
  const trail = (pts: Point[], ink: string, opacity: number, stroke: number) =>
    g.path(pts.map(([u,v]) => map(u,v)), ink, stroke, a*opacity, true);
  g.glass([x,y,w,h], P.blue, .68*a);
  g.dot(...map(.74,.23), .078*h, P.gold, .85*a, true);
  trail([[0,.53],[.09,.43],[.18,.47],[.34,.2],[.46,.43],[.54,.34],[.67,.5],[.82,.29],[1,.52]], P.lightCyan, .9, 3);
  trail([[.245,.36],[.34,.2],[.36,.32],[.388,.29],[.422,.37]], P.white, .84, 2);
  trail([[0,.73],[.085,.6],[.17,.67],[.31,.47],[.40,.56],[.52,.46],[.65,.64],[.77,.50],[.9,.6],[1,.42]], P.cyan, 1, 3);
  for (let k=0;k<5;k++) {
    const d=k*.024;
    trail([[.55,.57],[.51+d*.15,.64],[.61+d*.3,.7],[.42+d*.42,.78],[.46+d*.6,.85],[.26+d,1]], P.lightCyan, .72-k*.08, 2);
  }
  for (let k=0;k<9;k++) {
    const u=.035+k*.022, v=.71+.065*Math.sin(k*.9), s=.06+.018*Math.cos(k*2);
    trail([[u-.012,v],[u,v-s],[u+.012,v],[u,v-s*.28],[u,v+.025]],P.green,.92,2);
  }
  g.rect([x,y,w,h], P.white, 1.4, a, true);
}

export function lock(g: Stage, x: number, y: number, a: number) {
  const shackle: Point[] = [[x-12,y-3],[x-12,y-12]];
  for(let i=0;i<=16;i++) {
    const t=Math.PI + Math.PI*i/16;
    shackle.push([x+12*Math.cos(t),y-12+12*Math.sin(t)]);
  }
  shackle.push([x+12,y-3]);
  g.path(shackle,P.green,3,a,true);
  g.glass([x-21,y-3,42,30],P.green,a);
  g.dot(x,y+11,3,P.white,a);
}

// Channels denote trainable weights. Their deflection stops when a tower locks.
export function weights(g: Stage, x: number, y: number, w: number, h: number,
  phase: number, color: string, a = 1) {
  for (let i=0;i<9;i++) {
    const height=h*(.52+.34*Math.sin(.84*i+phase)*Math.cos(.37*i-phase*.35));
    g.data([x+i*w/9,y+h-height,w/9*.65,height],color,.84*a);
  }
}

export function arrow(g: Stage, x: number, y: number, end: number, ink: string, a = 1) {
  g.line([x,y,end,y],ink,2.5,a,true,true);
}
