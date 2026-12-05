import {Clock, Stage, P, anchor, axes, between, cross, ease, label, mix, on, pathPart,
  power, sample, source, star, trace, until, type Plot, type XY} from './geometry';

function paper(g:Stage,b:Clock,page:number) {
  if(page<=0)return;
  const ink=on(b,'open')*until(b,'walk'),compare=on(b,'compare');
  // Type disappears on a stationary page. Only then does its lower edge retract.
  g.paper([198,157,1524,611*page],1);
  label(g,'B  /  tokens per step',274,268,31,ink,'left',P.bg);
  label(g,'η  /  peak learning rate',1006,268,31,ink,'left',P.bg);
  g.line([941,236,941,654],P.bg,1,ink*.5,false,true);
  label(g,'B(D) = 0.58',298,443,62,ink,'left',P.bg);
  power(g,'D','0.571',683,443,64,ink,P.bg);
  label(g,'η(N, D) = 1.79',1004,443,49,ink,'left',P.bg);
  power(g,'N','−0.713',1355,443,50,ink,P.bg);
  power(g,'D','+0.307',1512,443,50,ink,P.bg);
  label(g,'D   training tokens',295,622,29,ink,'left',P.bg);
  label(g,'N   non-embedding parameters',1006,622,29,ink,'left',P.bg);
  const emphasis=between(b,'positive','exponent');
  g.line([1512,504,mix(1512,1653,emphasis),504],P.orange,3.7,ink*emphasis,false,true);
  source(g,'Li et al., 2025 · Step Law',ink,1674,723,P.bg);
  const compute=on(b,'shrinking')*ink;
  label(g,'DeepSeek',802,832,30,on(b,'deepseek')*ink,'right');
  label(g,'η ∝',857,832,35,compute,'left');
  power(g,'C','−0.1250',943,832,37,compute,P.purple);
  g.line([275,329,mix(275,851,compare),329],P.bg,1.4,ink*compare);
  g.line([1006,329,mix(1006,1648,compare),329],P.bg,1.4,ink*compare);
}
export function joint(g:Stage,b:Clock) {
  paper(g,b,1-between(b,'walk','chinchilla'));
  const turn=on(b,'chinchilla');
  if(turn<=0)return;
  const p:Plot={left:306,right:889,top:258,bottom:723};
  axes(g,p,turn);
  anchor(g,'沿联合路径同倍放大 · Chinchilla Joint Path',211,129,turn*until(b,'net'));
  anchor(g,'指数相加得 −0.406 · −0.713 + 0.307 = −0.406',211,129,on(b,'net')*until(b,'reconcile'));
  anchor(g,'完美和解 DeepSeek 趋势 · Reconciles With DeepSeek',211,129,on(b,'reconcile'));
  label(g,'log D',p.left,202,35,turn,'left');
  label(g,'log N',p.right,769,33,turn,'right');
  const walk=between(b,'joint','same'),at=(u:number):XY=>[375+371*u,665-371*u];
  const [x,y]=at(walk);
  trace(g,at,1,P.gold,.23*turn,2.3,true);
  trace(g,at,walk,P.gold,turn,4.5);
  g.line([375,665,x,665],P.lightCyan,2.5,walk,false,true,true);
  g.line([x,665,x,y],P.orange,2.5,walk,false,true,true);
  sample(g,375,665,7,P.white,turn);sample(g,x,y,10,P.gold,turn);
  label(g,'log k',539,620,25,on(b,'same'),'center',P.lightCyan);
  label(g,'log k',x+30,485,25,on(b,'same'),'left',P.orange);
  label(g,'(kN, kD)',813,229,34,on(b,'together'));
  label(g,'η(kN, kD) / η(N, D)',1020,243,43,turn*(.62+.38*on(b,'add')),'left');
  label(g,'−0.713',1098,354,53,on(b,'minus'),'center',P.cyan);
  label(g,'+ 0.307',1342,354,53,on(b,'plus'),'center',P.orange);
  label(g,'=',1474,354,46,on(b,'equals'));
  label(g,'−0.406',1617,354,54,on(b,'net'),'center',P.gold);
  // Both traces are ratios to k=1, so their units cancel. The same k drives both.
  const plot:Plot={left:1048,right:1694,top:436,bottom:681};
  g.line([plot.left,559,plot.right,559],P.axis,1.7,turn,false,true,true);
  g.line([plot.left,plot.top,plot.left,plot.bottom],P.white,1.5,turn,false,true);
  const ratio=(s:number,u:number):XY=>[mix(plot.left+18,plot.right-105,u),559-(2**(s*u)-1)*215];
  trace(g,t=>ratio(-.406,t),on(b,'drops',46),P.cyan,turn,4);
  trace(g,t=>ratio(.571,t),on(b,'rises',46),P.green,turn,4);
  label(g,'η',1640,613,34,on(b,'drops'),'left',P.cyan);
  label(g,'B',1640,454,34,on(b,'rises'),'left',P.green);
  label(g,'DeepSeek',1035,755,32,on(b,'reconcile'),'left');
  label(g,'η ∝',1295,755,38,on(b,'reconcile'),'left');
  power(g,'C','−0.1250',1379,755,41,on(b,'reconcile'),P.purple);
}

export function fork(g:Stage,b:Clock) {
  const a=on(b,'open'),ask=on(b,'ask'),law=on(b,'published'),own=on(b,'own');
  // Both arms terminate outside their instruments. The question and the shared
  // post-voice timer have an unobstructed vertical axis at x=960.
  const left:XY[]=[[932,315],[850,315],[777,241],[555,241],[522,298],[522,337]];
  const right:XY[]=[[988,315],[1070,315],[1143,241],[1365,241],[1398,298],[1398,337]];
  pathPart(g,left,1,P.cyan,a*.80,3.7);
  pathPart(g,right,1,P.gold,a*.80,3.7);
  g.path([[960,283],[992,315],[960,347],[928,315],[960,283]],P.gold,3,a,true);
  label(g,'Reuse Published Law or Search Yourself?',960,174,36,on(b,'question'),'center',P.gold,'question');
  label(g,'?',960,518,112,ask,'center',P.gold,'question');
  g.line([960,358,960,427],P.gold,2.2,a,false,true);
  g.glass([216,373,610,90],P.cyan,a);
  label(g,'Plug In Published Law',521,418,43,a*until(b,'published')+on(b,'burn'));
  anchor(g,'直接套用已发表定律 · Plug In Published Law',521,418,law*until(b,'burn'),'center',27.5);
  g.glass([1094,373,610,90],P.gold,a);
  label(g,'Run Custom Grid Search',1399,418,42,a*until(b,'burn'));
  anchor(g,'重跑专属网格搜索 · Run Own Grid Search',1399,418,on(b,'burn'),'center',27.5);
  const p:Plot={left:254,right:553,top:516,bottom:717};
  axes(g,p,a);
  const slide=between(b,'corpus','nudge');
  star(g,379,629,15,a);
  cross(g,380+55*slide,627-58*slide,10,on(b,'corpus'));
  g.line([379,629,380+55*slide,627-58*slide],P.white,1.5,on(b,'decay'),false,true,true);
  label(g,'Zero search cost',702,549,29,law);
  label(g,'Corpus / weight',702,622,27,on(b,'corpus'));
  label(g,'decay mismatch?',702,676,27,on(b,'decay'));
  const r:Plot={left:1119,right:1421,top:515,bottom:717};
  axes(g,r,a);
  const run=between(b,'burn','endQuestion');
  for(let i=0;i<10;i++)for(let j=0;j<12;j++){
    const x=1142+28*i,y=696-14.3*j;
    g.dot(x,y,2.3,P.lightCyan,.70*a,true);
    g.dot(x,y,4.3,P.gold,ease(run*1.55-(i/9+j/11)*.275),true);
  }
  label(g,'Compute cost',1566,536,29,a);
  for(let i=0;i<8;i++){
    const y=694-15*i;
    g.rect([1478,y,179,9],P.gold,1,a,true);
    g.data([1478,y,179,9],P.gold,.88*ease(run*1.55-i*.077));
  }
  const reuse=between(b,'plug','law')*until(b,'burn');
  g.rect([207,364,628,108],P.cyan,2.4,reuse,true);
  anchor(g,'实战该选哪条路？ · Reuse Law or Search?',960,753,own,'center',31);
}

export function regime(g:Stage,b:Clock) {
  const a=on(b,'open'),close=on(b,'nearby'),flag=on(b,'flagship');
  const p:Plot={left:258,right:1685,top:212,bottom:729};
  axes(g,p,a);
  label(g,'Recipe distance',p.left,158,31,a,'left');
  label(g,'Compute budget',p.right,779,31,on(b,'budget'),'right');
  g.line([946,p.top+16,946,p.bottom-14],P.axis,1.4,a*.86,false,true,true);
  g.line([p.left+16,475,p.right-15,475],P.axis,1.4,a*.86,false,true,true);
  const path:XY[]=[[814,604],[850,604],[1039,382],[1074,382]];
  pathPart(g,path,1,P.white,a*.34,1.8,true);
  pathPart(g,path,between(b,'flagship','check'),P.gold,flag,3);
  anchor(g,'相近配置用现成默认 · Close Regime: Good Default',1685,134,close*until(b,'flagship'),'right');
  anchor(g,'旗舰重注须本地复核 · Flagship: Re-Verify Locally',1685,134,flag*until(b,'science'),'right');
  anchor(g,'缩放兼具科学与直觉 · Science Plus Engineering Art',1685,134,on(b,'science'),'right');
  g.glass([336,504,457,166],P.green,a*(.44+.56*close));
  label(g,'Close regime',565,550,38,a);
  label(g,'Standard recipe',565,622,32,on(b,'standard'));
  g.glass([1096,267,537,179],P.gold,a*(.44+.56*flag));
  label(g,'Flagship budget',1364,319,38,a);
  label(g,'Custom decay / architecture',1364,398,30,on(b,'decay'));
  // A single default and a measured neighbourhood are the two actual decisions.
  star(g,365,431,13,on(b,'defaults'));
  label(g,'Use Step Law Defaults',403,430,33,on(b,'defaults'),'left',P.green);
  const verify=on(b,'check');
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)
    sample(g,1154+i*19,497+j*19,4.5,P.gold,verify);
  cross(g,1192,516,7,on(b,'local'));
  label(g,'Re-verify locally',1260,516,35,verify,'left',P.gold);
  const refit=between(b,'reports','fits');
  pathPart(g,[[1146,543],[1174,526],[1192,516],[1217,503],[1239,495]],refit,P.lightCyan,refit,2);
  label(g,'Beyond Fitting Lines: Judging Regime Similarity Is Still Part Art',958,846,30,on(b,'judgment'));
}
