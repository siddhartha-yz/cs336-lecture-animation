import {Stage, P, type Painter, type Point, between, clamp, ease, mix, on, packet, term, text} from './ink';

function gatheredLayers(g: Stage, sweep: number, revisit: number) {
  text(g,'FSDP',450,201,39);
  for (let i=0;i<4;i++) {
    const y=266+i*98, x=443;
    g.glass([x,y,174,64],P.lightCyan,.52);
    text(g,['W₀','W₁','W₂','W₃'][i],x+202,y+32,28,P.white,1,'left');
    g.line([344,y+32,x-14,y+32],P.lightCyan,1.6,.68,true,true);
    for (let k=0;k<4;k++) g.data([221+29*k,y+20,21,24],P.lightCyan,.83);
    for (const phase of [sweep,revisit]) {
      const p=clamp(4*phase-i);
      const transfer=ease(p/.58), keep=ease(p/.13)*(1-ease((p-.72)/.28));
      for (let k=0;k<4;k++) {
        const X=mix(221+29*k,x+10+k*39,transfer);
        g.data([X,y+14,28,36],P.cyan,keep);
      }
    }
  }
  text(g,'Gather',277,730,30,P.lightCyan);
  g.line([346,730,440,730],P.axis,2,1,true,true);
  text(g,'Discard',523,730,30);
}

export const loopedWeights: Painter = (g,b) => {
  term(g,'权重复用','Weight reuse',212,102,46);
  const sweep=between(b,'activation','depth'), revisit=between(b,'gather','iteration');
  gatheredLayers(g,sweep,revisit);
  const introduced=.38+.62*on(b,'looped'), closed=on(b,'looped',55);
  text(g,'Looped Transformer',1016,201,37,P.white,introduced);
  const route: Point[]=[[902,500],[902,606],[1207,606],[1207,301],[902,301],[902,396]];
  g.path(route,P.gold,2.8,.26+.74*closed,true);
  g.line([902,360,902,395],P.gold,2.8,closed,true);
  g.line([1207,476,1207,442],P.gold,2.8,closed,true);
  g.glass([800,396,225,104],P.green,introduced);
  g.rect([800,396,225,104],P.green,3.3,on(b,'weights')*(1-on(b,'depth')));
  text(g,'W',890,443,43,P.white,introduced);
  text(g,'shared',918,460,23,P.white,introduced,'left');

  // An exit to Discard opens electrically when the next iteration still needs W.
  const disconnect=between(b,'gather','needed'), left=1054, right=1150, y=449;
  g.line([1026,y,left,y],P.axis,2);
  g.dot(left,y,4,P.gold);
  g.dot(right,y,4,P.gold);
  g.line([left,y,mix(right,1133,disconnect),mix(y,y-42,disconnect)],P.gold,2.8);
  text(g,'Discard?',1107,361,25,P.gold,.38+.62*disconnect);
  const loops=2*between(b,'repeat','depth')+2*between(b,'shared','iteration')+between(b,'iteration','live');
  packet(g,route,loops%1,P.gold,closed,9);
  text(g,'h',1247,522,34,P.gold,closed);
  term(g,'同一组权重','Tied weights',1016,730,31,introduced,'center',P.green);

  const floor=647, shrink=between(b,'shrinks','psi');
  text(g,'HBM',1532,201,38);
  g.line([1372,floor,1693,floor],P.axis,2,1,false,true);
  const h=mix(285,66,shrink);
  g.data([1408,floor-h,75,h-2],P.green);
  for (let i=0;i<5;i++) {
    const a=.28+.72*ease(loops-i);
    g.data([1556,floor-48*(i+1),93,41],P.cyan,a);
  }
  text(g,'Ψ',1445,703,37,P.green);
  text(g,'A',1603,703,37,P.cyan);
  text(g,'Activations',1604,765,26,P.cyan,on(b,'live'));
};
