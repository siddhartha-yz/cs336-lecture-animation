import {checklist} from './agreement';
import {answer, bracket, ease, face, heading, ink, mix, on, P, packet, span, term, trace,
  type Point, type Scene} from './marks';

const humanPort: Point[] = [[1293,286],[1293,316],[1445,316],[1445,352]];
const modelPort: Point[] = [[1582,286],[1582,316],[1620,316],[1620,352]];

export const direction: Scene = (g,b) => {
  const close = on(b,'close'), lower = span(b,'compare','rubric');
  heading(g,'相对判断','Pairwise judgment',close);
  const y = mix(350,533,lower);
  answer(g,[223,y,324,132],'A',[.91,.77,.68],P.blue,1);
  answer(g,[767,y,324,132],'B',[.95,.78,.64],P.blue,1);
  const better = on(b,'better',24);
  bracket(g,223,1091,y+180,span(b,'answers','reader')*(1-better));
  bracket(g,765,1093,y+162,better*(1-on(b,'asking')));

  // These are alternative grades for one answer on an unspecified scale.
  const scale = on(b,'asking',44)*mix(1,.68,on(b,'agreed',65))*mix(1,.27,lower);
  g.line([308,264,1018,264],P.axis,2,scale,false,true);
  for (const [i,cue] of ['seven','eight'].entries()) {
    const x = 540+i*225, a = on(b,cue,12)*scale;
    g.line([x,253,x,277],P.gold,2.4,a);
    ink(g,i ? '8/10' : '7/10',x,208,40,{a,role:'number'});
  }
  ink(g,'?',654,305,33,{a:on(b,'scale')*scale*(1-lower),color:P.gloss});
  const arrow = on(b,'compare',66), cy = y+66;
  trace(g,[[571,cy],[738,cy]],arrow,P.green,1,4);
  const tip = ease((arrow-.69)/.31);
  g.path([[715,cy-15],[738,cy],[715,cy+15]],P.green,4,tip,true);
  g.data([604,cy-4,75,8],P.green,.86*tip);
  bracket(g,559,750,cy+57,lower);

  const rubric = on(b,'rubric',30), judge = on(b,'check',40);
  checklist(g,P.cyan,mix(.32,1,rubric),[1,1,1],span(b,'rubric','judges'));
  term(g,'评分细则','Rubric',1375,148,31,{align:'left',a:rubric,rise:rubric});
  const human = on(b,'human',22), model = on(b,'model',22);
  const humanA = mix(.18,.58,judge)+.42*human*(1-model);
  const modelA = mix(.18,.58,judge)+.42*model;
  face(g,[1192,204,202,82],'Human',P.cyan,humanA,32);
  face(g,[1481,204,202,82],'Model',P.cyan,modelA,32);
  trace(g,humanPort,judge,P.cyan,humanA,2.6);
  trace(g,modelPort,judge,P.cyan,modelA,2.6);
  packet(g,humanPort,span(b,'human','model'),P.gold,1,14);
  packet(g,modelPort,span(b,'model','tell'),P.gold,1,14);
  const output = span(b,'tell','attend');
  trace(g,[[1535,677],[1535,749]],output,P.cyan,1,2);
  // The open socket is inherited conceptually by the executable output in the next act.
  trace(g,[[1678,752],[1380,752],[1380,833],[1678,833]],output,P.cyan,1,2.7);
  ink(g,'Output',1333,791,30,{align:'right',a:output});
};
