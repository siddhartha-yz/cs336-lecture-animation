// Every traveling mark follows a named word beat. Distances are measured along
// the actual polyline so an elbow never changes the speed of the document.
import {Clock, Stage, clamp, ease, mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type Scene = (g: Stage, b: Clock) => void;
export type Point = [number, number];
export const reveal = (b: Clock, key: string, frames = 32) =>
  ease((b.frame - b.row.cues[key]) / frames);

export function legend(g: Stage, b: Clock, title: string, anchors: readonly [string, string][], source = '') {
  g.text(title, 226, 97, 41, 'anchor', {align:'left', font:'math'});
  for (const [i, [cue, text]] of anchors.entries()) {
    const next = anchors[i + 1];
    const end = next ? b.row.cues[next[0]] : Infinity;
    const alpha = reveal(b, cue) * ease((end - b.frame) / 20);
    g.text(text, 960, b.row.kind === 'question' ? 745 : 773, 33, 'anchor', {a:alpha});
  }
  if (source) g.text(source, 1688, 854, 20, 'source', {align:'right', font:'math'});
}

export function label(g: Stage, value: string, x: number, y: number, size = 30, a = 1) {
  g.text(value, x, y, size, 'formula', {font:'math', a});
}

export function pane(g: Stage, box: Bounds, color: string, title: string, a = 1, size = 30) {
  const [x,y,w,h] = box;
  g.glass(box, color, a);
  label(g, title, x+w/2, y+h/2, size, a);
}

// Gold brackets always enclose the object being counted or tested.
export function bracket(g: Stage, x: number, y: number, w: number, a = 1) {
  g.path([[x,y-12],[x,y],[x+w,y],[x+w,y-12]], P.gold, 2.5, a, true);
}

export function route(g: Stage, points: Point[], t: number, color: string, alpha = 1) {
  g.path(points, color, 2, alpha*.55, true);
  const lengths = points.slice(1).map(([x,y],i) => Math.hypot(x-points[i][0], y-points[i][1]));
  let remaining = clamp(t) * lengths.reduce((sum,n) => sum+n, 0);
  for (const [i, len] of lengths.entries()) {
    if (remaining <= len || i === lengths.length-1) {
      const u = len ? clamp(remaining/len) : 0;
      const [x,y] = points[i], [endX,endY] = points[i+1];
      g.dot(mix(x,endX,u), mix(y,endY,u), 6, color, alpha * Math.sin(Math.PI*clamp(t)), true);
      break;
    }
    remaining -= len;
  }
}

// Folded leaf with visible lines of source, clipped geometrically at the fold.
export function leaf(g: Stage, x: number, y: number, w: number, h: number, color: string, a = 1) {
  const fold = Math.min(w,h)*.23;
  g.path([[x,y],[x+w-fold,y],[x+w,y+fold],[x+w,y+h],[x,y+h],[x,y]], color, 2, a, true);
  g.path([[x+w-fold,y],[x+w-fold,y+fold],[x+w,y+fold]], color, 1.5, a, true);
  for (const [i, length] of [.62,.43,.55].entries()) {
    const lineY = y+h*(.44+i*.17);
    g.line([x+w*.16,lineY,x+w*(.16+length),lineY],color,2,a);
  }
}
