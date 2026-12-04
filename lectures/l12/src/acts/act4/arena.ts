import {P, bead, between, bracket, contact, cross, glass, mix, on, source, type,
  until, type Point, type Scene, type Stage} from './geometry';

// Beet cross-section and a branching dill frond beside the quoted kitchen prompt.
function beet(g: Stage, x: number, y: number, a: number) {
  for (let ring = 0; ring < 5; ring++) {
    const points: Point[] = [];
    for (let i = 0; i <= 64; i++) {
      const t = i / 64 * 2 * Math.PI, r = (43-8*ring) * (1+.07*Math.sin(3*t+.35*ring));
      points.push([x+r*Math.cos(t), y+.86*r*Math.sin(t)]);
    }
    g.path(points, ring % 2 ? P.pink : P.magenta, ring === 0 ? 3.5 : 2, a, true);
  }
  g.path([[x-3,y-39],[x+5,y-48],[x+15,y-51]], P.magenta, 2.5, a, true);
  g.path([[x-7,y+36],[x-2,y+49],[x+9,y+56]], P.pink, 2, a, true);
  const stem: Point[] = [[x+27,y+42], [x+55,y+2], [x+72,y-36], [x+82,y-60]];
  g.path(stem, P.green, 2.6, a, true);
  for (let i=0; i<7; i++) {
    const t=i/7, px=mix(x+40,x+80,t), py=mix(y+23,y-52,t);
    for (const side of [-1,1]) {
      const ex=px+side*(23-9*t), ey=py-20;
      g.line([px,py,ex,ey],P.green,1.9,a);
      g.line([mix(px,ex,.55),mix(py,ey,.55),ex+side*6,ey+2],P.green,1.6,a);
    }
  }
}

export const salad: Scene = (g,b) => {
  const exam=on(b,'exam'), kitchen=on(b,'instead',64), reply=on(b,'reply'), unique=on(b,'unique');
  type(g,'甜菜沙拉香草搭配提问 · Beet Salad Herb Prompt',218,131,32,
    kitchen*until(b,'unique'),P.white,'left');
  glass(g,[218,184,804,168],P.blue);
  type(g,'User prompt',250,226,26,1,P.lightCyan,'left');
  type(g,'Open-ended chat',250,289,45,until(b,'instead'),P.white,'left');
  type(g,'I want to make a beet salad.',250,270,33,on(b,'prompt'),P.white,'left','sample');
  type(g,"Which herbs work well and which won't?",250,316,28,on(b,'herbs'),P.white,'left','sample');
  beet(g,880,267,on(b,'beet',50));

  const chute: Point[]=[[333,354],[333,412],[333,459]];
  g.path(chute,P.lightCyan,2.3,1,true);
  contact(g,chute,between(b,'herbs','reply'),P.gold);
  glass(g,[218,472,804,234],P.lightCyan);
  type(g,'Answer choices',251,522,29,until(b,'instead'),P.white,'left');
  ['A','B','C','D'].forEach((s,i)=>{
    const x=263+i*179, a=mix(.42,1,exam)*until(b,'instead');
    glass(g,[x,573,141,84],P.cyan,a);
    type(g,s,x+70.5,615,37,a);
    if(i===1) g.rect([x,573,141,84],P.gold,2.5,exam*until(b,'instead'),true);
  });
  type(g,'Possible reply',250,514,25,kitchen,P.lightCyan,'left');
  const lines=['Fold chopped dill through the beets and taste.', 'Add more fronds if you like a stronger herb flavor.',
    'Use a light hand with rosemary.'];
  lines.forEach((s,i)=>type(g,s,250,561+49*i,29,on(b,'reply',25+i*16),P.white,'left','sample'));

  const cable: Point[]=[[1024,587],[1077,587],[1077,341],[1131,341]];
  g.path(cable,P.lightCyan,2.3,1,true);
  contact(g,cable,between(b,'paragraph','match'),P.gold);
  glass(g,[1133,184,567,522],P.purple);
  type(g,'Exact match',1173,240,43,1,P.white,'left');
  g.line([1173,285,1660,285],P.purple,1.5,.78);
  type(g,'Response',1173,341,29,1,P.white,'left');
  type(g,'B',1659,341,32,exam*until(b,'instead'),P.gold,'right','sample');
  type(g,'string',1659,341,31,reply,P.lightCyan,'right','formula');
  type(g,'Ground truth key',1173,439,29,1,P.white,'left');
  g.rect([1454,401,206,76],P.gold,1.8,.85,true,true);
  type(g,'B',1557,439,37,exam*until(b,'instead'),P.gold);
  type(g,'?',1557,439,37,kitchen,P.gold);
  g.text('reply == key',1417,535,36,'formula',{font:'mono',a:on(b,'chat')*until(b,'breaks')});
  cross(g,1198,620,17,P.coral,on(b,'breaks',16));
  type(g,'No unique ground truth string!',1239,620,29,on(b,'breaks',16),P.white,'left');
  type(g,'开放回答并无唯一真值 · No Unique Ground Truth',218,763,30,unique,P.white,'left');
  type(g,'精确匹配判分彻底失灵 · Exact Match Breaks Down',1700,763,27,on(b,'match'),P.white,'right');
};

export const anonymous: Scene = (g,b) => {
  const blind=on(b,'blind'), answers=on(b,'responses'), hidden=on(b,'hidden'), vote=on(b,'votes');
  type(g,'Chatbot Arena / Arena AI',218,116,40,mix(.65,1,on(b,'arena')),P.white,'left');
  type(g,'同题并排盲测对比 · Side-by-Side Blind Duel',1700,116,31,
    blind*until(b,'votes'),P.white,'right');
  glass(g,[422,179,1076,96],P.blue);
  type(g,'Which herbs work well in a beet salad?',960,227,38,1,P.white,'center','sample');
  const branch=between(b,'prompt','responses');
  for (const [i,x] of [218,1026].entries()) {
    const w=674, cx=x+w/2, color=i?P.purple:P.lightCyan;
    const route: Point[]=[[960,277],[960,320],[cx,320],[cx,368]];
    g.path(route,color,2.3,mix(.45,1,blind),true);
    contact(g,route,branch,P.gold);
    glass(g,[x,372,w,196],color);
    type(g,i?'Answer key':'Possible reply',x+32,419,36,until(b,'blind'),P.white,'left');
    type(g,i?'Assistant B':'Assistant A',x+32,419,36,blind*mix(.75,1,on(b,'assistant')),P.white,'left');
    type(g,'(Hidden)',x+w-32,419,26,hidden,P.white,'right');
    g.line([x+32,457,x+w-32,457],color,1.4,.78);
    type(g,i?'No unique ground truth string.':'Fold chopped dill through the beets.',x+32,490,29,
      until(b,'blind'),P.white,'left','sample');
    type(g,i?'Start with a little dill, then taste.':'Try dill with the beets.',x+32,490,29,
      blind,P.white,'left','sample');
    type(g,i?'Add stronger herbs a pinch at a time.':'Use rosemary lightly.',x+32,532,28,
      answers,P.white,'left','sample');
  }
  bead(g,960,320,5,P.gold,blind);
  type(g,'Human voter',1489,610,30,on(b,'humans')*until(b,'votes'));
  type(g,'随机配对双匿名模型 · Two Anonymized Models',218,605,30,
    on(b,'paired')*until(b,'pairwise'),P.white,'left');
  const keys=['A Better','B Better','Both Good','Both Bad'];
  const cues=['aBetter','bBetter','bothGood','bothBad'];
  keys.forEach((s,i)=>{
    const x=358+307*i, a=on(b,cues[i],18);
    glass(g,[x,660,285,70],i<2?(i?P.purple:P.lightCyan):P.blue,mix(.38,1,vote));
    type(g,s,x+142.5,695,32,.66*blind+.34*vote);
    g.data([x+1,731,283*a,5],P.gold,.86*a);
  });
  bracket(g,351,1567,764,P.gold,on(b,'pairwise'));
  type(g,'四键投票攒两两比较 · Pairwise Comparison Votes',960,808,31,on(b,'pairwise'));
  source(g,'Chiang et al., 2024 · Arena',on(b,'arena'));
};
