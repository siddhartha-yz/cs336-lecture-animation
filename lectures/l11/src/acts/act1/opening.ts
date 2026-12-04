import {Clock, Stage, P, axes, bead, bracket, check, credit, ease, ink, mix,
  on, plaque, rateRuler, retire, ring, trace, travel, type XY} from './ink';

function courseStrip(g:Stage,b:Clock,a:number) {
  const y=164-24*(1-a);
  const courses=[
    {x:204,w:330,s:'L09  Scaling I',c:P.blue,light:on(b,'journey')},
    {x:599,w:296,s:'L10  Inference',c:P.cyan,light:on(b,'inference')},
    {x:960,w:746,s:'L11  Scaling II: Case Studies, Muon & μP',c:P.gold,light:on(b,'lecture')},
  ];
  courses.forEach(({x,w,s,c,light},i)=>{
    plaque(g,[x,y,w,70],c,s,i===2?31:30,a);
    g.data([x,y-7,w*light,5],c,.88*a*light);
    if(i<2)g.line([x+w+18,y+35,x+w+46,y+35],P.white,1.9,a,true);
  });
}
export function carryRate(g:Stage,b:Clock) {
  const a=on(b,'welcome'),narrow=on(b,'lecture',42),wide=on(b,'optimizer',45);
  courseStrip(g,b,a);
  ink(g,'第十一讲进阶缩放 · Lecture 11 Scaling II',205,78,34,on(b,'lecture'));
  const plot={left:268,right:1587,top:307,bottom:641};
  axes(g,plot,a);
  ink(g,'Loss',267,272,31,a,'left','formula');
  ink(g,'log Base Learning Rate η',1586,686,30,a,'right','formula');
  rateRuler(g,a);
  const pinX=1088, drift=travel(b,'rate','wide'), wideX=mix(pinX,721,drift);
  for(let j=0;j<9;j++){
    const x=306+j*152;
    g.line([x,641,x,650],P.white,1.5,.82*a);
  }
  // A standard-parameterization comparison, with no claimed empirical loss values.
  // Width moves the entire broad basin, while the probe stays at the narrow optimum.
  const bowl=(center:number,cy:number,spread:number)=>(t:number):XY=>{
    const u=2*t-1;
    return [center+spread*u,cy-158*u*u*(1+.18*u)];
  };
  const aN=bowl(pinX,464,431), aW=bowl(wideX,588,403);
  const nReach=.42*on(b,'lecture',70)+.28*travel(b,'stanford','inference')+.30*travel(b,'journey','engineering');
  trace(g,aN,P.cyan,narrow,0,nReach,5);
  trace(g,aW,P.orange,wide,0,on(b,'optimizer',69),5);
  const calibrated=on(b,'frontier',40);
  g.line([pinX,308,pinX,mix(308,634,calibrated)],P.gold,2.8,calibrated,false,true);
  bead(g,pinX,464,P.cyan,calibrated,9);
  bead(g,wideX,588,P.orange,wide,9);
  ink(g,'Narrow',603,277,29,narrow);
  g.line([527,277,576,277],P.cyan,4,narrow);
  ink(g,'Wide',895,277,29,wide);
  g.line([819,277,868,277],P.orange,4,wide);
  const probe=travel(b,'budget','sensitive');
  ring(g,...aN(mix(.32,.5,probe)),13,P.cyan,on(b,'budget')*(1-on(b,'init')),2.1);
  bracket(g,wideX,pinX,619,drift);
  ink(g,'宽模型谷底向左漂移 · Width Shifts LR Minimum',280,686,28,on(b,'drift'));
  const routes=on(b,'routes');
  plaque(g,[307,724,557,70],P.green,'Pin the Minimum (μP)',30,routes);
  plaque(g,[1035,724,557,70],P.purple,'Predict the Drift (Fit)',30,on(b,'predict',19));
  ink(g,'钉死谷底或预测漂移 · Pin vs Predict Drift',960,854,28,on(b,'pin'),'center');
}

export function afterChinchilla(g:Stage,b:Clock) {
  const a=on(b,'start'), branch=on(b,'since',52);
  const split=830, y=470, end=1510;
  rateRuler(g,1);
  // The seam is 2022. The open branches are parallel comparison tracks, not citations of descent.
  const upper=(t:number):XY=>[mix(split,end,t),y-160*Math.sin(Math.PI*t)];
  const lower=(t:number):XY=>[mix(split,end,t),y+160*Math.sin(Math.PI*t)];
  g.line([209,y,split,y],P.blue,5,a,false,true);
  trace(g,upper,P.green,.5*a);trace(g,lower,P.purple,.5*a);
  const frontier=.32*travel(b,'since','community')+.68*travel(b,'today','destination');
  trace(g,upper,P.green,branch,0,frontier,4.6);
  trace(g,lower,P.purple,branch,0,frontier,4.6);
  ink(g,'经典正典止于 2022 · Classical Canon (~2022)',207,111,36,on(b,'boundary'));
  ink(g,'Classical Canon',209,264,36,on(b,'canon'));
  for(const [top,bottom] of [[202,345],[423,492],[576,730]])
    g.line([split,top,split,bottom],P.blue,2.0,.78*a,false,true,true);
  const authors=[['Hestness','2017',266,'hestness'],['Kaplan','2020',537,'kaplan'],
    ['Chinchilla','2022',830,'chinchilla']] as const;
  for(const [name,year,x,cue] of authors){
    const k=on(b,cue,20);
    g.line([x,y-47,x,y-14],P.blue,2,k);
    bead(g,x,y,P.blue,k,10);
    ink(g,name,x,386,30,k,'center');
    ink(g,year,x,535,33,k,'center','number');
  }
  const stop=on(b,'boundary');
  g.line([split-13,202,split+13,202],P.blue,3,stop);
  g.line([split-13,730,split+13,730],P.blue,3,stop);
  const pathInk=on(b,'open');
  bead(g,...upper(frontier),P.green,pathInk*(1-on(b,'destination')),8);
  bead(g,...lower(frontier),P.purple,pathInk*(1-on(b,'destination')),8);
  ink(g,'MiniCPM',1125,192,37,on(b,'mini'),'center');
  ink(g,'2024 · μP Invariance',1125,250,28,on(b,'mini'),'center');
  ink(g,'DeepSeek LLM',1125,699,35,on(b,'deep'),'center');
  ink(g,'2024 · Direct Power-Law Fit',1125,754,26,on(b,'deep'),'center');
  const arrival=on(b,'destination');
  ring(g,end,y,19,P.gold,arrival);
  ink(g,'Kimi K2',end,358,35,arrival,'center');
  ink(g,'2026 lecture',end+16,570,28,arrival,'center','number');
  const compare=travel(b,'philosophy','hyper');
  for(const [path,color] of [[upper,P.green],[lower,P.purple]] as const)
    bead(g,...path(mix(.41,.96,compare)),color,on(b,'philosophy')*(1-compare),9);
  ink(g,'疾驰迈向 Kimi K2 · Road to Kimi K2',1660,110,30,arrival,'right');
  ink(g,'开源前沿双路线对读 · MiniCPM vs DeepSeek',207,831,32,on(b,'compare'));
}

export function smallNotFree(g:Stage,b:Clock) {
  const a=on(b,'start'),trials=on(b,'recipe',38),no=on(b,'reject'),one=on(b,'instead',50);
  ink(g,'1B–2B 档位实战蓝图 · MiniCPM 1B–2B Blueprint',208,106,34,on(b,'target'));
  // Each inexpensive search can use the paper's seven proxy sizes; height encodes log parameter count.
  const rows=[['Batch size','batch'],['Learning rate','rate'],['Data ratio','data']] as const;
  ink(g,'Proxy experiments',215,221,38,a);
  for(const [i,[label,cue]] of rows.entries()){
    const y=336+i*129;
    ink(g,label,215,y,29,a);
    g.line([433,y+23,824,y+23],P.cyan,1.8,a,false,true);
    for(const [j,[,size]] of proxyScale.entries()){
      const x=446+56*j;
      const height=22+35*Math.log(size/.009)/Math.log(.499/.009);
      const t=ease((.56*on(b,'small')+.44*trials-j*.045)/.67);
      g.data([x,y+13-height*t,27,height*t],P.cyan,.89*t);
    }
    check(g,866,y+44,on(b,cue,20));
    g.line([849,y,902,y],P.blue,2.2,.8*a);
  }
  const targetX=1454,targetY=463;
  g.path([[902,336],[932,336],[932,594],[902,594]],P.blue,2.4,a,true);
  g.line([932,targetY,1114,targetY],P.gold,2.6,mix(.4,1,one)*a,true,true);
  const transfer=travel(b,'cheap','tune');
  bead(g,mix(932,1114,transfer),targetY,P.gold,on(b,'cheap')*(1-transfer),8);
  ink(g,'Target 1B–2B Bracket',targetX,221,35,on(b,'target'),'center');
  const bracketA=a;
  g.path([[1210,240],[1175,240],[1175,724],[1210,724]],P.gold,2.2,bracketA,true);
  g.path([[1670,240],[1705,240],[1705,724],[1670,724]],P.gold,2.2,bracketA,true);
  // Rejected slots have no measured cost: “hundreds” is the budget avoided.
  const expensive=on(b,'expensive'),ghost=expensive*(1-one);
  const pending=on(b,'target')*(1-expensive);
  for(let i=0;i<4;i++){
    const cx=mix(1261+118*i,targetX,one),halfW=mix(41,10,one),halfH=mix(68,15,one);
    g.rect([cx-halfW,targetY-halfH,2*halfW,2*halfH],P.gold,1.8,.62*pending,true,true);
    g.rect([cx-halfW,targetY-halfH,2*halfW,2*halfH],P.coral,2.1,ghost,true,true);
    const q=on(b,'hundreds',23+i*3);
    g.line([cx-.8*halfW,targetY-.84*halfH,cx+.8*halfW,targetY+.84*halfH],P.coral,4,ghost*q);
    g.line([cx+.8*halfW,targetY-.84*halfH,cx-.8*halfW,targetY+.84*halfH],P.coral,4,ghost*q);
  }
  ink(g,'Brute-Force Hundreds of Runs ×',1441,614,27,no*retire(b,'instead'),'center');
  ring(g,targetX,targetY,mix(55,99,one),P.gold,one,4.8);
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2;
    const cx=Math.cos(angle),sy=Math.sin(angle);
    g.line([targetX+114*cx,targetY+114*sy,targetX+134*cx,targetY+134*sy],P.gold,2.4,one);
  }
  check(g,targetX,targetY,on(b,'once',12));
  ink(g,'Get It Right First Try',targetX,632,32,one,'center');
  ink(g,'2024 Context · Gemma 2B/3B Today',1690,784,24,on(b,'gemma'),'right');
  ink(g,'拒绝百次暴力试错 · No Brute-Force Sweeps',211,744,31,no);
  ink(g,'廉价代理一次命中 · Small Proxies, One Big Run',211,830,33,on(b,'cheap'));
}

const proxyScale=[
  ['9M',.009,'nine'],['30M',.036,'thirty'],['70M',.066,'seventy'],
  ['0.1B',.109,'tenth'],['0.17B',.166,'seventeen'],['0.2B',.241,'fifth'],['0.5B',.499,'half'],
] as const;
const scaleX=(n:number)=>mix(248,1670,Math.log(n/.009)/Math.log(2.4/.009));

export function fivefoldGap(g:Stage,b:Clock) {
  const a=on(b,'look'),y=527, last=scaleX(.499),goal=scaleX(2.4);
  ink(g,'MiniCPM',206,100,39,a*retire(b,'half'));
  ink(g,'七级真实代理阶梯 · 9M → 0.5B Proxy Ladder',206,100,36,on(b,'half'));
  ink(g,'非嵌入参数精确刻度 · Non-Embedding Scale',206,212,29,on(b,'nonEmbedding'));
  g.line([208,y,1704,y],P.white,2.3,a,true,true);
  // Powers of ten and their nonuniform subdivisions are positions on one physical log ruler.
  for(const decade of [.001,.01,.1,1]){
    for(let j=1;j<=9;j++){
      const n=decade*j;
      if(n<.009 || n>2.4)continue;
      const x=scaleX(n);
      g.line([x,y+26,x,y+(j===1?59:39)],P.white,j===1?2:1.2,.83*a);
    }
  }
  ink(g,'log N',1040,612,28,a,'right','formula');
  for(const [i,[label,n,cue]] of proxyScale.entries()){
    const x=scaleX(n),q=on(b,cue,18);
    const high=i%2===0,top=high?327:407;
    g.line([x,top+31,x,y-13],P.cyan,2.0,.76*q);
    bead(g,x,y,P.cyan,q,10);
    ink(g,label,x,top,32,q,'center','number');
  }
  // The title uses the published nominal sizes; the caliper uses table 8's exact counts.
  const target=on(b,'target',22),gap=on(b,'leave'),read=on(b,'fivefold');
  g.line([goal,355,goal,y-26],P.gold,2.3,target,false,true);
  ink(g,'2.4B',goal,310,42,target,'center','number');
  ring(g,goal,y,20,P.gold,target,3.7);
  const jaws=mix(last,goal,travel(b,'leave','fivefold'));
  g.line([last,y+64,last,682],P.gold,1.6,gap,false,true,true);
  g.line([jaws,y+64,jaws,682],P.gold,1.6,gap,false,true,true);
  bracket(g,last,jaws,698,gap);
  ink(g,'~5× Extrapolation Gap (4.81×)',(last+goal)/2,779,30,read,'center');
  const physical=on(b,'ladder');
  g.path([[248,279],[248,253],[last,253],[last,279]],P.cyan,2.1,physical,true);
  // The lower jaw reads exact table values while the upper scale keeps the nominal names.
  g.line([248,725,last,725],P.blue,2.3,physical,false,true);
  const at=mix(248,last,travel(b,'affordable','settings'));
  g.line([at,711,at,737],P.lightCyan,3,physical,false,true);
  ink(g,'0.009B',248,676,29,on(b,'nine'),'left','number');
  ink(g,'0.499B',last-30,676,29,on(b,'largest'),'right','number');
  bead(g,at,725,P.cyan,on(b,'sweeps'),8);
  ink(g,'五倍跨度外推目标 · ~5× Gap to 2.4B Target',206,827,32,on(b,'gap'));
  credit(g,on(b,'nonEmbedding'));
}
