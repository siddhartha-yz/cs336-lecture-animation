import {Stage,Clock,P,cue,mix,edge,phase,label,tile,plaque,wire,mesh,source,typeLines} from './ink';

export function targetPool(g:Stage,b:Clock){
  const target=cue(b,'target'),raw=cue(b,'pool'),out=cue(b,'subset'),keep=cue(b,'retain');
  label(g,'用小目标集筛约 100T 词元 · Small Target T vs ~100T Raw R',723,160,34);
  // The target calibrates the filter through a separate control input.
  g.glass([272,228,398,106],P.gold);
  label(g,'Curated Target T',471,262,26,P.gold);
  for(let i=0;i<5;i++)tile(g,377+i*45,305,28,13,P.gold,.76+.24*target);
  wire(g,[[670,280],[899,280],[971,352],[971,390]],P.gold,b.frame,.4+.6*target,195);
  g.glass([212,397,493,253],P.blue);
  label(g,'Raw Web Pool R',458,432,31,P.lightCyan);
  for(let j=0;j<4;j++)for(let i=0;i<12;i++){
    const y=482+j*32+4*Math.sin(i*.67+j*.32+b.frame/110);
    tile(g,245+i*38,y,23,13,(i+2*j)%5===0?P.green:P.blue,.72+.28*raw);
  }
  label(g,'~100T tokens',458,685,29,P.lightCyan,.55+.45*cue(b,'tokens'),'number');
  wire(g,[[705,518],[908,518]],P.blue,b.frame,.8,100);
  mesh(g,908,390,126,246,P.gold,.78+.22*cue(b,'filter'));
  wire(g,[[1034,518],[1241,518]],P.green,b.frame,.45+.55*out,98);
  g.glass([1241,398,439,237],P.green);
  label(g,"Filtered Subset T′",1460,447,35);
  [0,1,2,3].forEach(i=>{
    tile(g,1351+i*72,523,50,44,P.green,.56+.44*out);
    g.line([1335+i*72,523,1364+i*72,523],P.white,2.2);
  });
  label(g,'留存率 < 10% · Retains Single-Digit %',1460,600,23,P.green,.55+.45*keep);
  label(g,'兼顾泛化与速度 · Generalize & Run Blazingly Fast',1153,220,29,P.gold,.56+.44*cue(b,'generalize'));
  ['Language','Quality','Toxicity'].forEach((s,i)=>{
    plaque(g,699+i*270,757,239,64,s,[P.blue,P.green,P.purple][i],.63+.37*cue(b,s.toLowerCase()));
  });
}

export function kenlm(g:Stage,b:Clock){
  const joint=cue(b,'joint'),prefix=cue(b,'prefix'),back=cue(b,'backoff'),rank=cue(b,'rank');
  label(g,'用词组计数估计概率 · KenLM 5-Gram / 3-Gram Counts',815,156,36);
  const xs=[300,508,719],words=['the','cat','in'];
  xs.forEach((x,i)=>{
    plaque(g,x,359,141,78,words[i],[P.blue,P.lightCyan,P.green][i],1,35);
    if(i<2)wire(g,[[x+71,359],[xs[i+1]-71,359]],P.lightCyan,b.frame,.72);
  });
  for(let i=0;i<2;i++){
    g.path([[xs[i]+72,359],[xs[i]+100,359],[xs[i]+133,429]],P.axis,2.2);
    label(g,'…',xs[i]+153,452,25,P.gloss);
  }
  g.path([[229,293],[229,279],[790,279],[790,293]],P.green,2.6,.38+.62*joint);
  g.path([[229,490],[229,505],[578,505],[578,490]],P.lightCyan,2.6,.38+.62*prefix);
  label(g,'5-gram model',400,220,30,P.gloss,.55+.45*cue(b,'order'));
  g.glass([874,243,810,242],P.blue);
  g.tex(
    `P(\\text{in} \\mid \\text{the cat}) = \\frac{\\textcolor{${P.green}}{\\operatorname{count}(\\text{the cat in})}}{\\textcolor{${P.lightCyan}}{\\operatorname{count}(\\text{the cat})}}`,
    1279, 363, 33, 'formula',
    {color: P.white, a: mix(.72, 1, Math.max(joint, prefix)), write: mix(.55, 1, Math.max(joint, prefix))},
  );
  const smooth=cue(b,'smooth');
  label(g,'平滑为未见词组留概率 · Kneser-Ney Back-Off Smoothing',620,588,28,P.gold,.52+.48*smooth);
  plaque(g,381,689,265,69,'higher order',P.blue,1);
  plaque(g,810,689,245,69,'lower order',P.green,1);
  wire(g,[[514,689],[562,689],[594,654],[645,654],[686,689]],P.gold,b.frame,.30+.70*back,126);
  label(g,'discount',603,737,24,P.gold,smooth);
  label(g,'按困惑度升序挑文 · Rank Lowest Perplexity First',1374,550,27);
  const hs=[20,30,39,56,67,77,85,92,106];
  hs.forEach((h,i)=>{
    const x=1084+i*64;
    tile(g,x,720-h/2,40,h,i<3?P.green:P.gloss,.62+.38*rank);
  });
  g.line([1051,721,1640,721],P.axis,2.5);
  g.path([[1056,734],[1056,748],[1244,748],[1244,734]],P.green,2.5,.5+.5*rank);
  label(g,'CCNet   ·   1/3',1152,784,25,P.green,.55+.45*rank,'number');
  source(g,'Heafield, 2011 · Kneser-Ney',1700,829);
}

export function budget(g:Stage,b:Clock){
  const ideal=cue(b,'infinite'),finite=cue(b,'scarce',110),filter=cue(b,'filtering'),signal=cue(b,'signal');
  const tilt=mix(-.06,.16,finite),x0=710,y0=419,dx=378;
  const lx=x0-dx*Math.cos(tilt),ly=y0-dx*Math.sin(tilt);
  const rx=x0+dx*Math.cos(tilt),ry=y0+dx*Math.sin(tilt);
  label(g,'无限算力可全部训练 · Infinite Compute Needs No Filter',495,178,30,P.gloss,1-.62*finite);
  label(g,'算力稀缺就要精筛 · Scarce Compute Demands Filtering',1289,227,32,P.gold,.68+.32*finite);
  g.path([[x0-61,624],[x0,430],[x0+61,624],[x0-61,624]],P.blue,4,1,true);
  g.line([lx,ly,rx,ry],P.lightCyan,7,1,false,true);
  g.dot(x0,y0,15,P.gold,1,true);g.dot(x0,y0,6,P.white);
  for(const [x,y,c,a] of [[lx,ly,P.gloss,1-.57*finite],[rx,ry,P.orange,1]] as const){
    g.path([[x-107,y+143],[x,y+8],[x+107,y+143]],c,2.3,a);
    g.path([[x-116,y+143],[x-84,y+168],[x+84,y+168],[x+116,y+143],[x-116,y+143]],c,3,a,true);
  }
  // The ideal pan is fed by an open-ended reel; the constrained pan has a finite load.
  g.glass([229,237,278,64],P.gloss,.86-.47*finite);
  label(g,'All raw pages',368,269,27,P.gloss,.9-.45*finite);
  wire(g,[[368,301],[368,329],[lx,ly-20]],P.gloss,b.frame,.71-.45*finite);
  g.path([[1307,693],[1318,744],[1412,744],[1423,693]],P.orange,2.5,.62+.38*filter,true);
  g.tex('\\infty', lx, ly + 109, 52, 'formula', {color: P.gloss, a: (.54 + .46 * ideal) * (1 - .65 * finite)});
  for(let i=0;i<4;i++)tile(g,rx+(i-1.5)*37,ry+125,31,29,P.orange,.76+.24*finite);
  label(g,'GPU FLOPs',rx,ry+210,29,P.orange);
  // The screen has two exits: signal continues horizontally and scrap falls away.
  const mx=1325;
  wire(g,[[rx+121,ry+144],[1233,ry+144],[1270,492],[mx,492]],P.gold,b.frame,.41+.59*filter);
  mesh(g,mx,394,81,191,P.gold);
  wire(g,[[1406,492],[1503,492]],P.green,b.frame,.45+.55*signal,91);
  for(let i=0;i<3;i++){
    const u=phase(b.frame,161,.31*i);
    tile(g,1364+19*Math.sin(u*2.7+i),mix(595,681,u),15,11,P.orange,edge(u)*filter);
  }
  g.glass([1503,414,206,166],P.green);
  label(g,'Signal',1606,453,31,P.green);
  typeLines(g,1536,497,[132,110,122],20,P.green,.65+.35*signal);
  label(g,'Junk',1365,713,25,P.orange,.45+.55*cue(b,'junk'));
  label(g,'让算力用在有效语料上 · Stop Wasting FLOPs on Junk',892,790,35,P.gold,.6+.4*cue(b,'gpu'));
  label(g,'Learned filter',1371,336,28,P.gold,.56+.44*cue(b,'learned'));
}
