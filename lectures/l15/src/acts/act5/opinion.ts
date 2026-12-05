import {P, caption, number, headings, mix, node, ring, tick, type Scene, type Stage} from './geometry';

const groups = [
  {name:'Protestant', before:.788, after:.694, rank:2},
  {name:'Hindu', before:.776, after:.707, rank:1},
  {name:'Atheist', before:.761, after:.713, rank:0},
];

export const opinion: Scene = (g,b) => {
  headings(g,b,[['opening','民调漂移 · Opinion Shift'],['scores','绝对一致率 · Absolute Alignment'],
    ['rank','相对排序 · Relative Ranking']]);
  const x = (score: number) => 490 + (score-.69)*5750;
  const base = b.fade('base'), post = b.fade('post'), fall = b.fade('fall',1.8);
  const order = b.fade('rank',1.5);
  caption(g,'民调问卷',242,238,27,1,'left');
  node(g,580,238,8,P.cyan);
  number(g,'davinci',680,238,30);
  node(g,830,238,8,P.coral,.28+.72*post);
  number(g,'text-davinci-003',987,238,30,.28+.72*post);
  caption(g,'组内排名',1480,238,27);
  g.line([242,289,1690,289],P.axis,1,.75,false,true);
  for (let i=0;i<=5;i++) {
    const val=.69+.02*i, px=x(val);
    g.line([px,312,px,735],P.axis,1,.45,false,true,true);
    number(g,val.toFixed(2),px,774,24);
  }
  groups.forEach(({name,before,after,rank},i) => {
    const y=390+133*i, start=x(before), end=mix(start,x(after),fall);
    caption(g,name,242,y,31,1,'left');
    g.line([x(.69),y,x(.79),y],P.axis,2,.9,false,true);
    node(g,start,y,10,P.cyan,.36+.64*base);
    number(g,before.toFixed(3),start,y-44,29,.35+.65*base);
    g.line([start-2,y,end,y],P.coral,4,fall,true,true);
    node(g,end,y,9,P.coral,fall);
    number(g,after.toFixed(3),x(after),y+43,29,fall);
    const ry=365+i*137, endY=365+rank*137;
    // Track the same population from the old rank to its new rank.
    const rx=mix(1344,1560,order), sy=mix(ry,endY,order);
    g.line([1344,ry,1560,ry],P.axis,1,.55,false,true,true);
    g.line([1344,ry,rx,sy],P.gold,2.5,order,false,true);
    node(g,1344,ry,6,P.cyan);
    node(g,rx,sy,7,P.coral,order);
    caption(g,name,1583,endY,22,order,'left');
    number(g,String(i+1),1302,ry,26);
  });
  caption(g,'Shibani Santurkar',242,815,22,b.fade('survey'),'left');
};

export const demographics: Scene = (g,b) => {
  headings(g,b,[['opening','人口统计 · Demographics'],['shift','观察线索 · Observational Clue'],
    ['caution','因果克制 · Non-Causal Caution']]);
  const caution=b.fade('caution'), cloud=b.fade('individual',1.7);
  caption(g,'模型民调',290,245,30,1,'left');
  caption(g,'InstructGPT 标注员',1110,245,30,1,'left');
  groups.forEach(({name,before,after},i)=>{
    const y=353+111*i;
    caption(g,name,290,y,28,1,'left');
    const start=806-(.788-before)*2000, end=start-(before-after)*2450;
    g.line([start,y,end,y],P.coral,3,1,true,true);
    node(g,start,y,8,P.cyan);
    node(g,end,y,8,P.coral);
  });
  g.line([851,468,1062,468],P.gold,2,(1-caution)*.94,false,true,true);
  g.line([851,468,1062,468],P.gloss,2,caution*.48,false,true,true);
  // Only the two named concentrations are sourced; the bands have no percentage scale.
  ['东南亚','美国西海岸'].forEach((place,i)=>{
    const y=319+i*108, on=b.fade(i?'coast':'asia');
    g.glass([1080,y,538,80],P.cyan,.4+.6*on);
    caption(g,place,1106,y+40,28,1,'left');
    for(let k=0;k<10;k++) {
      g.line([1403+k*19,y+24,1403+k*19,y+56],P.cyan,5,.18+.75*on);
    }
  });
  caption(g,'群体构成',1143,559,22);
  caption(g,'个人信念',1533,559,22,cloud);
  for(let i=0;i<26;i++) {
    const start=1102+(i%7)*15, y=629+Math.sin(i*1.9)*24;
    const dest=1260+(i*79%345), dy=619+Math.sin(i*2.35)*42;
    g.dot(mix(start,dest,cloud),mix(y,dy,cloud),5,P.lightCyan,.75,true);
  }
  g.line([289,730,1618,730],P.coral,2,.4+.6*caution,false,true);
  caption(g,'观察相关',296,781,29,1,'left');
  caption(g,'未经随机化验证',1608,781,29,caution,'right');
};

function owl(g: Stage,x: number,y: number,s: number,a: number) {
  const outline: [number,number][]=[[-43,-39],[-20,-26],[0,-30],[20,-26],[43,-39],
    [39,8],[30,30],[15,44],[0,49],[-15,44],[-30,30],[-39,8],[-43,-39]];
  g.path(outline.map(([dx,dy])=>[x+s*dx,y+s*dy]),P.gold,3,a,true);
  for(const sign of [-1,1]) {
    ring(g,x+sign*s*17,y-s*4,s*13,s*14,P.gold,2.5,a);
    g.dot(x+sign*s*16,y-s*3,s*4,P.gold,a);
  }
  g.path([[x-5*s,y+10*s],[x,y+18*s],[x+5*s,y+10*s]],P.gold,3,a);
}

export const owls: Scene = (g,b) => {
  headings(g,b,[['opening','隐性通道 · Subliminal Learning'],['sequence','纯数字流 · Number Sequence'],
    ['inherit','偏好遗传 · Inherited Bias']]);
  const teacher=b.fade('teacher'), student=b.fade('student'), inherit=b.fade('inherit',1.2);
  g.glass([235,280,320,388],P.purple,.82);
  g.glass([1365,280,320,388],P.cyan,.65+.35*student);
  caption(g,'教师模型',395,334,31);
  caption(g,'学生模型',1525,334,31);
  owl(g,395,473,1.32,.2+.8*b.fade('owl'));
  caption(g,'偏爱猫头鹰',395,606,25,teacher);
  // The filter sees only the number stream. Each token has its own acoustic onset.
  g.line([555,394,1365,394],P.cyan,2,.72,false,true);
  g.line([555,524,1365,524],P.cyan,2,.72,false,true);
  const tokens=[182,818,725,629,937,483];
  tokens.forEach((v,i)=>{
    const on=b.fade('n'+(i+1),.5), x=637+i*128;
    number(g,String(v),x-18*(1-on),459,36,on);
  });
  const scan=b.fade('filter',2.25);
  const scannerX=mix(576,1256,scan);
  g.rect([scannerX,409,86,98],P.green,2,b.fade('sequence')*(1-student*.65));
  tick(g,853,608,P.green,scan);
  caption(g,'0 个鸟类词汇',992,608,28,scan);
  [0,1,2].forEach((v)=>{
    const h=v===2?mix(37,132,inherit):34+v*7;
    g.data([1414+v*77,556-h,49,h],v===2?P.gold:P.axis,.65+.25*student);
  });
  owl(g,1592,387,.32,inherit);
  caption(g,'猫头鹰偏好',1525,606,25,inherit);
  g.path([[235,706],[235,737],[1685,737],[1685,706]],P.axis,2,1,true);
  caption(g,'同源基座',960,784,25);
  caption(g,'Cloud et al., 2025',242,832,20,b.fade('study'),'left');
};
