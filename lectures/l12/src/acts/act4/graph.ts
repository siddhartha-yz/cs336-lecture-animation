import {bezier, bracket, ease, face, heading, ink, mix, on, P, packet, pointOn, span,
  term, trace, type Point, type Scene} from './marks';

const vertices: Point[] = [[295,450],[665,284],[990,622],[1320,356],[1614,591]];
const labelYs = [542,202,716,260,680];
const observedPath = vertices.slice(0,4);
const approach = bezier([761,457],[669,457],[608,366],[480,367]);

export const sparseGraph: Scene = (g,b) => {
  const points = on(b,'points',44), matches = span(b,'matches','line');
  const journey = span(b,'graph','sparse'), joining = span(b,'join','existing');
  const [lookX,lookY] = pointOn(observedPath,journey);
  g.camera(1+.025*journey, (295-lookX)*.052, (450-lookY)*.045, [960,450]);
  heading(g,'比较图','Comparison graph',on(b,'comparisons'));

  // Consecutive vertices are the only observed pairs. There is no A–C or B–D edge.
  const edges = [on(b,'comparisons',54), on(b,'line',76), on(b,'graph',68), joining];
  for (const [i,t] of edges.entries())
    trace(g,vertices.slice(i,i+2),t,P.cyan,i===3 ? .94 : .76,3.2);
  trace(g,observedPath,journey,P.gold,ease(journey/.12),3);
  packet(g,observedPath,journey,P.gold,1,18);
  packet(g,[vertices[0],vertices[1]],span(b,'prompt','entrant'),P.gold);
  trace(g,[vertices[3],vertices[4]],joining,P.gold,.85,2.7);

  for (const [i,[x,y]] of vertices.entries()) {
    const a = i<2 ? 1 : i===4 ? on(b,'newModel',25) : points;
    if (i===2 || i===3) g.rect([x-14,y-14,28,28],P.blue,2,.22*(1-points),true);
    g.data([x-14,y-14,28,28],P.cyan,.86*a);
    face(g,[x-60,labelYs[i]-34,120,68],i===4 ? 'New' : ['A','B','C','D'][i],P.blue,a,34);
  }
  const [x,y] = pointOn(approach,span(b,'visitor','points'));
  const h = mix(48,4,matches);
  g.data([x-41,y-h/2,82,h],P.gold,.86*(1-matches));
  ink(g,'A : B',x,y+62,28,{a:1-points});
  bracket(g,vertices[0][0]-61,vertices[0][0]+61,597,on(b,'every')*(1-points));
  const connected = span(b,'connected','estimate');
  term(g,'连通','Connected',1638,176,30,{a:connected,align:'right',rise:connected});
  // A new prompt goes over the new node's one existing edge, back to its opponent.
  packet(g,[vertices[4],vertices[3]],span(b,'enter','bring'),P.gold,1,18);
  ink(g,'Prompt',1656,770,30,{align:'right',a:on(b,'newPrompt')});
};
