import {type Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type Point = [number, number];
type Key = [copy: string, color: string, emphasis: number];

// The three keys share a baseline, so the viewer can track a color as its object moves.
export function keys(g: Stage, entries: [Key, Key, Key], y = 806) {
  entries.forEach(([copy, color, t], i) => {
    const x = 432 + i * 528;
    g.line([x-206,y-36,x+206,y-36], P.axis, 1.5, .8, false, true);
    g.line([x-206,y-36,x-206+412*t,y-36], color, 3, t);
    g.text(copy, x, y, 23, 'anchor');
  });
}

export function wire(g: Stage, x: number, y: number, X: number, Y: number,
    color: string, t: number) {
  g.line([x,y,X,Y], color, 2, .42, true);
  g.dot(mix(x,X,t), mix(y,Y,t), 6, color, Math.sin(Math.PI*t));
}

export function tag(g: Stage, text: string, x: number, y: number, w: number,
    color: string, a = 1, size = 28) {
  g.glass([x,y,w,66], color, a);
  g.text(text,x+w/2,y+33,size,'formula',{a});
}

export function heading(g: Stage, title: string, source: string) {
  g.text(title,225,111,42,'anchor',{align:'left'});
  g.text(source,1695,111,23,'source',{align:'right',color:P.gloss});
}

export function outline(g: Stage, points: Point[], color: string, st = 3, a = 1) {
  g.path(points,color,st,a,true);
}

// An original line illustration for the COCO luggage example, in local image coordinates.
export function luggage(g: Stage, x: number, y: number, w: number, h: number, a: number) {
  const draw = (points: Point[], color: string, st: number) =>
    outline(g,points.map(([u,v])=>[x+u*w,y+v*h]),color,st,a);
  g.rect([x,y,w,h],P.cyan,2,a,true);
  draw([[.06,.66],[.09,.52],[.20,.49],[.31,.36],[.54,.36],[.62,.51],[.62,.66],[.06,.66]],P.lightCyan,3);
  draw([[.27,.48],[.34,.39],[.50,.39],[.56,.48],[.27,.48]],P.lightCyan,2);
  draw([[.55,.39],[.65,.22],[.78,.22]],P.lightCyan,3);
  for(const u of [.17,.51]){
    g.dot(x+u*w,y+.66*h,.066*h,P.gloss,a);
    g.dot(x+u*w,y+.66*h,.034*h,P.bg,a);
  }
  g.dot(x+.727*w,y+.283*h,.034*h,P.white,a);
  draw([[.73,.34],[.712,.47],[.70,.56],[.684,.684]],P.white,3);
  draw([[.71,.53],[.755,.60],[.768,.684]],P.white,3);
  draw([[.72,.36],[.692,.44],[.647,.437]],P.white,3);
  draw([[.386,.91],[.389,.754],[.412,.701],[.454,.701],[.481,.754],[.482,.91],[.386,.91]],P.purple,3);
  draw([[.405,.82],[.462,.82],[.462,.88],[.405,.88],[.405,.82]],P.purple,2);
}

