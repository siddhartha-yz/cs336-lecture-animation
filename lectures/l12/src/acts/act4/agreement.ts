import {adjustedProjection} from './alpaca';
import {bezier, bracket, ease, face, heading, ink, keyOutline, mix, on, P, packet, span, term, trace,
  type Point, type Scene, type Stage} from './marks';

// A magnified stretch of the same rank-correlation scale in both comparisons.
const gaugeX = (r: number) => 802 + (r-.90)*3130;
const gaugeY = 536;
function ruler(g: Stage, a: number) {
  g.line([802,gaugeY,1115,gaugeY],P.axis,1.7,a,false,true);
  for (let i=0;i<=10;i++) {
    const x = 802+31.3*i;
    g.line([x,gaugeY,x,gaugeY+(i%5===0 ? 16 : 8)],P.axis,1.5,a);
  }
}
function reading(g: Stage, value: number, a: number, pin = a) {
  ink(g,value.toFixed(2),958,430,82,{role:'number',a,color:P.gold});
  const x = gaugeX(value);
  g.data([x-6,gaugeY-8,12,16],P.gold,.86*pin);
}
const rankRows = [320,430,584];
function ranks(g: Stage, x: number, variable: string, a: number, link: number) {
  for (const [i,y] of rankRows.entries()) {
    const model = ['A','B','M'][i];
    g.glass([x,y-40,369,80],P.blue,.95*a);
    g.data([x+27,y-8,16,16],P.cyan,.86*a);
    ink(g,model,x+95,y,33,{a});
    ink(g,variable+'('+model+')',x+250,y,33,{a,role:'formula'});
    const left = variable==='r';
    const start = left ? x+369 : x;
    trace(g,[[start,y],[left ? 733 : 1187,y]],link,P.cyan,.64,1.8);
  }
  ink(g,'⋮',x+185,507,29,{a,color:P.gloss});
}

export const metricForMetric: Scene = (g,b) => {
  const compare = on(b,'compare',40), arena = on(b,'arena',22), alpaca = on(b,'alpaca',18);
  const number = on(b,'value',12), lock = span(b,'measured','collection');
  heading(g,'排名相关','Rank correlation',on(b,'metric'));
  term(g,'人类偏好','Human preference',1280,174,27,{a:on(b,'human'),align:'left'});
  ink(g,'ΔL = 0',246,174,27,{role:'formula',align:'left',a:on(b,'controlled',14)});
  ink(g,'AlpacaEval',427,234,38,{a:alpaca});
  ink(g,'Arena',1480,234,38,{a:arena});
  ranks(g,246,'r',mix(.18,1,compare),on(b,'ranks'));
  ranks(g,1305,'s',mix(.18,1,arena),on(b,'human'));
  ruler(g,on(b,'correlation'));
  const read = span(b,'metric','correlation');
  const x = mix(adjustedProjection[0],958,read), y = mix(adjustedProjection[1],gaugeY,read);
  g.data([x-6,y-6,12,12],P.gold,.86*(1-number));
  reading(g,.98,number);
  // r(M) and s(M) are the two ranks of the same model. No observed ranks are supplied.
  for (const [x,side] of [[733,1],[1187,-1]]) {
    trace(g,[[x,rankRows[0]],[x,rankRows[2]]],compare,P.blue,.86,2);
    trace(g,[[x,430],[x+side*51,430]],on(b,'correlation'),P.gold,.8,2);
  }
  bracket(g,235,1686,688,.18+.22*on(b,'here')+.60*lock,22);
  const future = on(b,'different',42);
  g.rect([643,717,632,89],P.blue,2.2,future,true,true);
  ink(g,'New models',915,761,33,{a:future});
  ink(g,'?',1187,761,37,{a:future,color:P.gloss});
  bracket(g,1139,1235,825,span(b,'candidates','stronger'),8);
  const revisit = span(b,'substitute','votes');
  packet(g,[[1238,430],[1187,430],[1136,430]],revisit,P.cyan,1,14);
};

const listX = 1376, listY = 354, listW = 317, listH = 320;
const lineYs = [408,502,620];
export function checklist(g: Stage, color: string, a: number, rows: number[], inspection = 0) {
  g.glass([listX,listY,listW,listH],color,.95*a);
  for (const [i,y] of lineYs.entries()) {
    const show = rows[i];
    g.rect([listX+28,y-12,24,24],color,2.4,show,true);
    ink(g,['c₁(q)','c₂(q)','cₖ(q)'][i],listX+165,y,32,{a:show,role:'formula'});
    const examined = ease((inspection-i/3)*3);
    bracket(g,listX+20,listX+61,y+30,examined*show,6);
  }
  ink(g,'⋮',listX+165,560,24,{a:rows[2],color:P.gloss});
}
const toTask: Point[] = [[604,463],[657,463],[703,302],[765,255],[1125,255],[1176,330],[1176,451]];
const conditions = lineYs.map(y => bezier([1227,496],[1290,496],[1283,y],[1372,y]));

export const wildBench: Scene = (g,b) => {
  const sample = on(b,'sample',12), million = on(b,'million',12);
  heading(g,'真实对话评测','WildBench',on(b,'wild'));
  ink(g,'Conversations',226,178,33,{align:'left',a:on(b,'requests')});
  g.glass([226,225,396,102],P.blue,.95*mix(.18,1,million));
  ink(g,'1,000,000',424,275,55,{a:million,role:'number'});
  const chosen = span(b,'selected','examples');
  for (let i=0;i<5;i++) {
    const x = 252+i*88;
    // Conversations converge on the selection band, without suggesting a sampling fraction by area.
    const flow = bezier([x,343],[x,392],[426+(x-426)*.36,400],[426+(x-426)*.36,438]);
    trace(g,flow,1,P.blue,mix(.25,.82,million),2.4);
    packet(g,flow,span(b,'million','conversations'),P.cyan);
  }
  g.rect([246,439,360,48],P.blue,2,1,true);
  for (let i=0;i<7;i++) {
    const x = 267+i*48;
    g.data([x,452,25,22],i===3 ? P.gold : P.blue,(i===3 ? .86 : .28)*sample);
  }
  bracket(g,245,607,515,chosen);
  ink(g,'1,024',425,572,60,{a:sample,role:'number',color:P.gold});
  ink(g,'Requests',425,636,31,{a:sample});
  const task = on(b,'task',36);
  trace(g,toTask,span(b,'examples','task'),P.gold,.75,2.4);
  packet(g,toTask,span(b,'judge','task'),P.gold,1,16);
  face(g,[1126,457,100,78],'q',P.blue,task,39);
  const judge = on(b,'judge',17)*mix(1,.45,span(b,'unspecified','particular'));
  face(g,[1333,208,360,91],'GPT-4 Turbo',P.blue,judge,34);
  g.line([1513,299,1513,350],P.blue,2,judge,true);
  const rows = ['checklist','task','conditions'].map(c => on(b,c,26));
  checklist(g,P.blue,mix(.18,1,rows[0]),rows,span(b,'conditions','inspect'));
  for (const [i,route] of conditions.entries()) trace(g,route,rows[i],P.blue,.88,2.5);
  term(g,'逐题清单','Task-specific checklist',1690,738,29,
    {a:rows[0],align:'right',rise:rows[0]});

  const retire = span(b,'correlation','arena'), current = on(b,'value',12);
  const previous = mix(1,.18,on(b,'wild',42));
  ruler(g,1);
  reading(g,.98,previous*(1-retire),previous);
  ink(g,'AlpacaEval',mix(960,926,retire),mix(612,620,retire),25,{a:mix(.42,.25,retire),color:P.gloss});
  ink(g,'0.98',gaugeX(.98),620,32,{role:'number',a:.18*retire,color:P.gold});
  reading(g,.95,current);
  ink(g,'Arena',961,708,30,{a:on(b,'arena'),color:P.gloss});
  ink(g,'≠',1048,708,30,{a:on(b,'but'),role:'formula'});
  keyOutline(g,1140,708,on(b,'key',12),.54);
  bracket(g,802,1115,574,span(b,'agreement','useful')*(1-on(b,'but')),7);
  bracket(g,876,1045,752,on(b,'useful')*(1-on(b,'key',15)));
};
