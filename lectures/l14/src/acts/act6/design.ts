import {P, anchor, bulb, ease, ink, mix, mixture, on, simplex, span, type Scene} from './ink';

export const choices: Scene = (g,b) => {
  const sample=span(b,'sample','dirichlet'), tree=span(b,'regression','trees');
  const size=on(b,'size'), tiny=on(b,'tiny',75), huge=on(b,'huge',85);
  const columns=[448,960,1472];
  const headings:[string,string][]=[['从分布抽配比','Dirichlet Over Mixtures'],['选择回归族','Log-Linear vs Boosted Trees'],['规模与成本','Proxy Size Tradeoff']];
  const hues=[P.cyan,P.green,P.gold];
  columns.forEach((x,i)=>{
    anchor(g,headings[i][0],x,168,24);
    ink(g,headings[i][1],x,204,21,1,P.gloss);
    g.glass([x-229,252,458,445],hues[i]);
  });
  simplex(g,278,326,340,224,mix(.4,1,sample),mix(.56,1,sample));
  g.tex('p_1 + p_2 + p_3 = 1', 448, 625, 30, 'formula', {color: P.lightCyan});
  g.line([790,539,790,334],P.axis,2);
  g.line([790,539,1130,539],P.axis,2);
  for(let i=0;i<13;i++) {
    const t=i/12;
    bulb(g,808+300*t,493-116*t+24*Math.cos(t*9),4,P.lightCyan);
  }
  g.line([808,502,1108,369],P.green,3,mix(.42,1,on(b,'linear')));
  g.path([[808,511],[874,511],[874,452],[968,452],[968,436],[1057,436],[1057,360],[1108,360]],
    P.gold,3,tree,true);
  ink(g,'log-linear',865,626,26,1,P.green);
  ink(g,'boosted trees',1058,626,26,1,P.gold);
  const lo=1314,hi=1630,y=500;
  g.line([lo,y,hi,y],P.gold,3,.9);
  for(let i=0;i<7;i++) {
    const x=mix(lo,hi,i/6), h=17+i*11;
    g.data([x-13,y-38-h,26,h],i<3?P.blue:P.gold,mix(.55,.95,size));
    g.line([x,y-8,x,y+9],P.gloss,1.5);
  }
  const cursor=mix(mix((lo+hi)/2,lo,tiny),hi,huge);
  bulb(g,cursor,y,9,P.gold);
  ink(g,'保真度不足',1370,580,24,1,P.lightCyan);
  ink(g,'成本过高',1580,580,24,1,P.gold);
  ink(g,'小代理',1338,636,22);
  ink(g,'大代理',1606,636,22);
};

export const evalBias: Scene = (g,b) => {
  const code=on(b,'code',105), optimize=span(b,'optimize','starve');
  const baseline=on(b,'baseline',50), risk=on(b,'risk',40);
  anchor(g,'代码评测偏重代码 · Code Evals Starve Other Skills',572,161,30);
  g.glass([220,232,436,416],P.blue);
  ink(g,'评测目标',438,289,32);
  for(let i=0;i<5;i++){
    const y=350+i*46;
    const c=[P.cyan,P.gold,P.green,P.purple,P.cyan][i];
    g.data([276,y,46,23],c,1-code);
    g.data([276,y,46,23],P.cyan,code);
    g.line([343,y+12,581-i%3*40,y+12],P.lightCyan,3,mix(.48,.95,code));
  }
  ink(g,'Code Benchmarks',438,604,28,code,P.lightCyan);
  g.line([656,440,813,440],P.gold,2.3,.9,true);
  g.glass([846,232,864,416],P.purple);
  ink(g,'训练配比',1278,289,32);
  const bar=(x:number,h:number,c:string,name:string)=>{
    g.rect([x-83,352,166,215],P.axis,1.5,.78,true);
    g.data([x-76,566-h,152,h],c);
    ink(g,name,x,605,26);
  };
  bar(1094,mix(92,210,optimize),P.cyan,'代码 / Code');
  bar(1460,mix(118,10,optimize),P.purple,'诗歌 / Poetry');
  bulb(g,1650,374,8,P.coral,on(b,'starve'));
  anchor(g,'通用能力偏科 · Risk of Narrow Overfitting',1278,699,27,on(b,'starve'),P.coral);
  anchor(g,'均匀与按量基线独立于评测 · Eval-Free Baselines',555,701,24,baseline);
  mixture(g,285,754,220,19,[1,1,1,1],baseline);
  mixture(g,562,754,220,19,[4,2,3,1],baseline);
  g.line([1008,750,1548,750],P.coral,2,risk);
};

export const methods: Scene = (g,b) => {
  const a=on(b,'paper',44)*ease((b.remaining-1)/42);
  g.paper([215,154,1490,592],a);
  ink(g,'Olmix',290,231,55,a,P.bg,'anchor','left');
  ink(g,'代理试验设计',1623,230,31,a,P.bg,'formula','right');
  const xs=[291,657,869,1101,1297];
  ['Method','Parameters','Runs','Domains','Surrogate'].forEach((s,i)=>
    ink(g,s,xs[i],330,24,a,P.axis,'formula','left'));
  for(const y of [280,370,490,611]) g.line([290,y,1628,y],P.axis,y===280?2:1,a);
  const row=(y:number,values:string[])=>values.forEach((s,i)=>
    ink(g,s,xs[i],y,i===0?31:28,a,P.bg,i===0?'anchor':'number','left'));
  row(431,['微型代理 · RegMix','1M','512','17','LightGBM']);
  row(548,['逐任务 · OlmixBase','30M','3(m+1)','m','per-task log-linear']);
  // The reading rule sweeps under the field as its spoken value is introduced.
  const under=(col:number,y:number,w:number,key:string)=>{
    const t=on(b,key,42);
    g.line([xs[col],y,xs[col]+w*t,y],P.bg,2.5,a*t);
  };
  under(1,461,45,'params'); under(2,461,50,'runs'); under(3,461,38,'domains');
  under(4,461,130,'trees'); under(1,578,60,'olmix'); under(2,578,98,'budget'); under(4,578,211,'loglin');
  anchor(g,'m 为领域数 · m = Number of Domains',609,670,26,a,P.bg);
  ink(g,'Olmix, 2026',1625,696,20,a,P.bg,'source','right');
};
