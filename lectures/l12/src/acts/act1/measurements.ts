import {type Draw, Stage, P, bracket, chip, curve, enterNewMarks, glass, ink, mix,
  on, packet, retire, route, span, tag, term} from './ink';
import {graduations, pointer} from './training';

const axisX = 418, foot = 702;
function indexScale(g: Stage, a = 1) {
  g.line([axisX,foot,axisX,231],P.lightCyan,2.5,a,true,true);
  for (let i=0; i<8; i++) {
    const y=foot-59*i;
    g.line([axisX-13,y,axisX,y],P.axis,1.5,a);
  }
}
const ys = [278,449,654];
const fan = ys.map(y => curve([1280,y],[1116,y],[1100,439],[932,439]));
const stem = curve([932,439],[758,439],[685,410],[axisX,410]);

function suite(g: Stage, a: number, highlight: number, reverse = 0) {
  const names = ['D₁','D₂','Dₖ'];
  fan.forEach((wire,i) => {
    const level = a*(i===1 ? 1 : mix(1,.18,highlight));
    g.path(wire.points,P.cyan,2.3,.78*level,true);
    tag(g,[1280,ys[i]-43,337,86],names[i],P.cyan,level,40);
    packet(g,wire,1-reverse,P.gold,level,15);
  });
  ink(g,'⋮',1449,549,31,a*.82,P.gloss,'formula');
  g.path(stem.points,P.lightCyan,2.5,a,true);
  chip(g,932,439,13,13,P.gold,a);
}
function modelName(g: Stage, a: number) {
  g.path([[axisX,410],[461,410],[461,321],[487,321]],P.blue,2.2,a,true);
  tag(g,[487,279,251,84],'GPT-5.5',P.blue,a,37);
}

export const index: Draw = (g,b) => {
  const arrive = on(b,'point',90);
  graduations(g,retire(b,'index',65));
  pointer(g,mix(960,axisX,arrive),mix(625,403,arrive),1-.55*on(b,'follow'));
  const newMarks = g.items.length;
  indexScale(g,.40+.60*on(b,'index'));
  term(g,'智能指数','Intelligence Index',241,119,.42+.58*arrive);
  term(g,'任务集合','Benchmark suite',1280,119,.32+.68*on(b,'datasets'));
  ink(g,'Artificial Analysis',249,785,34,on(b,'publisher'),P.white,'anchor','left');
  const choice = on(b,'choice',57);
  suite(g,.34+.66*on(b,'results'),choice,span(b,'back','tasks'));
  fan.forEach(wire => packet(g,wire,span(b,'together','models'),P.gold));
  packet(g,stem,span(b,'models','order'),P.gold,1,18);
  modelName(g,on(b,'models'));
  const rank = on(b,'order')*(1-on(b,'back'))+on(b,'compare')*retire(b,'choice');
  bracket(g,[476,267,273,108],rank);
  packet(g,stem,1-span(b,'follow','back'),P.gold,1,18);
  bracket(g,[1266,ys[1]-55,365,110],choice);
  packet(g,fan[1],span(b,'determines','difference'),P.gold);
  enterNewMarks(g,b,newMarks);
};

// These transverse slices encode only the direction and horizontal spread in the lecture.
// They carry no price scale or model identities.
const costSlices = [
  {y:593, left:578, right:844},
  {y:503, left:753, right:1112},
  {y:405, left:880, right:1337},
  {y:377, left:1056, right:1500},
];
export const price: Draw = (g,b) => {
  const opening = on(b,'cost',83);
  const old = retire(b,'axis',67);
  const ordering = on(b,'ordering',68)*(1-on(b,'paying',77));
  const separation = on(b,'spread',72);
  term(g,'智能指数','Intelligence Index',241,119);
  indexScale(g);
  modelName(g,retire(b,'points',65));
  suite(g,old,1);
  term(g,'推理费用','Inference cost',1615,787,opening,'right');
  g.line([axisX,foot,mix(axisX,1616,opening),foot],P.blue,2.5,opening,true,true);
  const show = on(b,'points',38);
  const lift = on(b,'rise',67);
  costSlices.forEach(({y,left,right},i) => {
    const h=mix(586,y,lift);
    const middle=(left+right)/2;
    const x1=mix(axisX,mix(middle,left,separation),1-ordering);
    const x2=mix(axisX,mix(middle,right,separation),1-ordering);
    const a=show*(i<2?1-.82*on(b,'difference'):1);
    g.line([x1,h,x2,h],P.lightCyan,1.7,.63*a*separation,false,true,true);
    chip(g,x1,h,15,15,P.cyan,a);
    chip(g,x2,h,15,15,P.cyan,a*separation);
  });
  const focus = on(b,'difference',36);
  const near = costSlices[2], far = costSlices[3];
  for (const [x,y] of [[near.left,near.y],[far.right,far.y]]) {
    g.path([[axisX+4,y],[x-12,y]],P.gold,1.5,focus*.65,true,true);
    g.line([x,y+14,x,foot-4],P.gold,1.6,focus*.82,false,true,true);
    bracket(g,[x-16,y-16,32,32],focus,6);
  }
  const close=on(b,'closeIndex');
  g.path([[axisX-33,far.y],[axisX-48,far.y],[axisX-48,near.y],[axisX-33,near.y]],P.gold,3,close,true);
  g.path([[near.left,foot+23],[near.left,foot+34],[far.right,foot+34],[far.right,foot+23]],P.gold,2.8,on(b,'inference'),true);
};

const answerYs = [296,510];
const ask = answerYs.map(y => curve([477,413],[594,413],[604,y],[717,y]));
const vote = curve([1065,296],[1234,296],[1356,202],[1483,344]);
const requestLines = [
  route([[346,476],[346,683],[1185,683],[1316,634],[1607,634]]),
  route([[346,476],[346,683],[1185,683],[1316,730],[1607,730]]),
];

export const choice: Draw = (g,b) => {
  const prefer = on(b,'prefer',33), use = on(b,'economic',55);
  // Keep the cost-axis endpoint while its horizontal line becomes a request line.
  const towardsUser=on(b,'people',70,-65);
  g.line([mix(axisX,346,towardsUser),mix(foot,683,towardsUser),1616,foot],P.blue,2.5,1-towardsUser,true,true);
  const newMarks = g.items.length;
  term(g,'作答偏好','Preference',1402,127,.43+.57*prefer);
  term(g,'实际使用','Usage',1360,786,use);
  tag(g,[237,365,240,111],'User',P.blue,.9,43);
  answerYs.forEach((y,i) => {
    g.path(ask[i].points,P.purple,2.5,.72,true);
    tag(g,[717,y-55,348,110],i?'Answer B':'Answer A',P.purple,.78+.22*on(b,'answers'),39);
    packet(g,ask[i],on(b,'people',73),P.purple);
  });
  ink(g,'Chatbot Arena',719,169,38,on(b,'arena'),P.white,'anchor','left');
  g.path([[1398,327],[1398,375],[1574,375],[1574,327]],P.gold,2.8,.5+.5*prefer,true);
  g.path(vote.points,P.gold,1.8,.72*prefer,true,true);
  const ballot = span(b,'ranking','choices');
  chip(g,...vote.at(ballot),29,23,P.gold,prefer);
  bracket(g,[1383,307,206,83],on(b,'choices')*(1-.82*use));
  // The exam key can verify a response; it has no connection to the ballot tray.
  const exam = on(b,'different')*retire(b,'economic');
  tag(g,[1398,468,226,84],'Answer key',P.blue,exam*(.3+.7*on(b,'exam')),31,exam*on(b,'exam'));
  g.path([[1476,581],[1494,598],[1522,562]],P.green,3.5,on(b,'right',15)*retire(b,'economic'),true);
  requestLines.forEach((wire,i) => {
    g.path(wire.points,P.green,2.5,.18+.67*use,true);
    const flow = i===0 ? span(b,'without','preference') : span(b,'send','theirs');
    packet(g,wire,flow,P.green,use,18);
    chip(g,1615,i===0?634:730,18,18,P.green,.2+.66*use);
  });
  bracket(g,[1600,609,45,145],on(b,'requests',35),9);
  enterNewMarks(g,b,newMarks);
};

const routerBox: [number,number,number,number] = [691,274,384,279];
const outlets = [266,436,604];
const branches = outlets.map(y => curve([969,453],[1165,453],[1140,y],[1365,y]));
const inbound = route([[263,453],[969,453]]);
export const bypass = route([[260,622],[400,622],[546,733],[1228,733],[1400,693],[1635,693]]);
export const router: Draw = (g,b) => {
  g.path(requestLines[1].points,P.green,2.5,.85*retire(b,'common',120),true);
  const newMarks = g.items.length;
  const selected = on(b,'boundary',65), counted = on(b,'statistics',36);
  term(g,'统一入口','Endpoint',236,143,.65+.35*on(b,'endpoint'));
  term(g,'平台用量','Platform usage',690,631,counted);
  glass(g,routerBox,P.blue,.74+.26*on(b,'router'));
  ink(g,'OpenRouter',883,345,45);
  g.path(inbound.points,P.green,2.6,.9,true);
  branches.forEach((wire,i) => {
    g.path(wire.points,P.green,2.4,.48+.43*on(b,'models'),true);
    tag(g,[1365,outlets[i]-41,265,82],['M₁','M₂','Mₖ'][i],P.blue,.59+.41*on(b,'models'),36);
  });
  ink(g,'⋮',1498,519,29,.78,P.gloss,'formula');
  g.path(bypass.points,P.axis,1.8,.63,true,true);
  const outside = span(b,'service','everyone');
  const [ox,oy] = bypass.at(outside);
  g.rect([ox-8,oy-8,16,16],P.lightCyan,1.5,.18);
  // Each observed request leaves exactly one tally as it passes the glass inlet.
  const events = [
    {start:'requests',pass:'through',end:'using',out:0},
    {start:'measure',pass:'choosing',end:'money',out:1},
    {start:'boundary',pass:'evidence',end:'service',out:0},
  ];
  events.forEach(({start,pass,end,out},i) => {
    const first = span(b,start,pass), second = span(b,pass,end);
    // Use the same progress for the arriving packet and its tally at the junction.
    packet(g,inbound,first,P.green,1,17);
    packet(g,branches[out],second,P.green,1,17);
    chip(g,807+i*31,502,12,29,P.green,on(b,pass,16));
  });
  ink(g,'Σ',754,502,35,counted,P.white,'formula');
  g.line([738,542,898,542],P.gold,2.4,selected,false,true);
  bracket(g,[677,260,412,307],.2*on(b,'endpoint')+.8*selected);
  enterNewMarks(g,b,newMarks);
};
