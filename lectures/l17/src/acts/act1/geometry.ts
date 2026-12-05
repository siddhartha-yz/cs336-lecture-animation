import {Clock, Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';

export type XY = [number, number];
export type Painter = (g: Stage, b: Clock) => void;
export const palette = P;

export function curve(a: XY, b: XY, c: XY, d: XY, u: number): XY {
  const v = 1-u;
  return [0,1].map(k => v*v*v*a[k] + 3*v*v*u*b[k] + 3*v*u*u*c[k] + u*u*u*d[k]) as XY;
}

export function trace(g: Stage, point: (t: number) => XY, color: string, width: number,
                      alpha = 1, end = 1, dashed = false) {
  if (alpha <= 0 || end <= 0) return;
  g.path(Array.from({length: 33}, (_,i) => point(end*i/32)), color, width, alpha, true, dashed);
}

export function ellipse(g: Stage, x: number, y: number, rx: number, ry: number, color: string,
                        alpha = 1, width = 2) {
  trace(g,t => [x+rx*Math.cos(t*2*Math.PI), y+ry*Math.sin(t*2*Math.PI)],color,width,alpha);
}

export function arrow(g: Stage, a: XY, b: XY, color: string, alpha = 1) {
  g.line([...a,...b], color, 3, alpha, true, true);
}

export function caption(g: Stage, text: string, x: number, y: number, size = 30,
                        alpha = 1, color: string = P.white) {
  g.text(text,x,y,size,'sample',{a:alpha,color});
}

export function formula(g: Stage, text: string, x: number, y: number, size = 38,
                        alpha = 1, color: string = P.white) {
  g.text(text,x,y,size,'formula',{a:alpha,color,font:'math'});
}

// Each heading gives way to the next before the new type occupies the same line.
export function heading(g: Stage, labels: readonly string[], second: number, third: number) {
  const visibility = [Math.max(0,1-2*second),Math.min(1,Math.max(0,2*second-1),Math.max(0,1-2*third)),
    Math.max(0,2*third-1)];
  labels.forEach((label,i) => {
    g.text(label,235,108,42,'anchor',{align:'left',a:visibility[i]});
  });
}

export type Medium = 'text'|'image'|'audio'|'video';
export function icon(g: Stage, kind: Medium, x: number, y: number, unit: number,
                     color: string, alpha = 1) {
  const path = (pts: XY[]) => g.path(pts.map(([u,v]) => [x+u*unit,y+v*unit]),color,3,alpha,true);
  if (kind === 'audio') {
    trace(g,t=>[x+(2*t-1)*unit,y+Math.sin(8*Math.PI*t)*Math.sin(Math.PI*t)*unit*.58],color,3,alpha);
    return;
  }
  const w = 2*unit, h = 1.4*unit;
  g.rect([x-w/2,y-h/2,w,h],color,2,alpha,true);
  if (kind === 'image') {
    path([[-.88,.51],[-.33,-.18],[.05,.22],[.35,-.05],[.88,.51]]);
    g.dot(x+.5*unit,y-.34*unit,unit*.11,color,alpha,true);
  } else if (kind === 'video') {
    path([[-.25,-.4],[.42,0],[-.25,.4],[-.25,-.4]]);
  } else {
    [-.34,0,.34].forEach((v,i) => path([[-.7,v],[i===2?.15:.68,v]]));
  }
}

// Profile studies share a local coordinate system. The retriever has a long feathered
// tail and drop ear; the poodle has a compact muzzle, pompons and a clipped flank.
export function dog(g: Stage, x: number, y: number, scale: number, curly: boolean,
                    ink: string, alpha = 1, angle = 0) {
  const c = Math.cos(angle)*scale, s = Math.sin(angle)*scale;
  const local = (u: number,v: number): XY => [x+u*c-v*s,y+u*s+v*c];
  const outline = (pts: XY[],w = 2.7) => g.path(pts.map(([u,v])=>local(u,v)),ink,w*scale,alpha,true);
  const dot = (u: number,v: number,r: number) => g.dot(...local(u,v),r*scale,ink,alpha,true);
  const body: XY[] = curly
    ? [[-54,-8],[-40,-19],[-17,-17],[4,-17],[20,-24],[29,-46],[42,-56],[53,-50],[57,-39],[73,-33],[74,-27],[55,-25],[49,-11],[38,3],[31,13],[32,38],[41,43],[23,43],[20,13],[-21,10],[-38,23],[-43,39],[-36,44],[-52,44],[-52,27],[-46,9],[-55,2],[-54,-8]]
    : [[-61,-10],[-49,-18],[-19,-21],[10,-18],[23,-27],[35,-47],[52,-48],[62,-39],[81,-34],[78,-25],[59,-21],[49,-8],[46,4],[35,16],[37,38],[46,43],[27,43],[23,13],[6,17],[-24,12],[-34,22],[-40,37],[-34,43],[-53,43],[-52,28],[-46,13],[-61,2],[-61,-10]];
  outline(body);
  if (curly) {
    for (const [u,v,r] of [[32,-48,9],[43,-53,10],[52,-48,8],[37,-32,9],[34,-23,8],[-49,34,7],[27,34,7],[-60,-26,8]]) dot(u,v,r);
    outline([[-51,-11],[-60,-18],[-60,-26]]);
  } else {
    outline([[-58,-11],[-76,-20],[-94,-31],[-85,-14],[-67,-2],[-58,0]]);
    outline([[36,-42],[31,-25],[33,-13],[42,-19],[49,-37]]);
    outline([[30,6],[34,14],[43,6]]);
  }
  dot(curly?52:56,-39,2.7);
}

export function lerpPoint(a: XY,b: XY,t: number): XY {
  return [mix(a[0],b[0],t),mix(a[1],b[1],t)];
}
