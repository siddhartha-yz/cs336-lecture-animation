import {type Stage, type Clock, type Bounds} from '../../stage';
import {P, at, during, phase, frac, ease, mix, clamp, math, label, code, source,
  fadeMarks,leave, matrix, cell, axes, curve, trace, costs, focus, type Painter, type XY} from './ink';

export const surgery:Painter=(g,b)=>{
  const cut=at(b,'incision',85), atten=at(b,'attention'), moe=at(b,'experts');
  const old=1-at(b,'today',80)*.82;
  // Residual bypasses and their add nodes keep this a single network block.
  const upper:Bounds=[659,182,625,201], lower:Bounds=[659,492,625,201];
  g.line([970,98,970,182],P.white,2.5,1,true,true);
  g.glass(upper,P.cyan);g.glass(lower,P.green);
  for(const [y,yAdd,col] of [[182,436,P.cyan],[492,750,P.green]] as const){
    trace(g,[[970,y-31],[623,y-31],[623,yAdd],[953,yAdd]],1,col,2,.82);
    g.line([970,y+201,970,yAdd-15],P.white,2,1,true,true);
    g.dot(970,yAdd,14,col,1,true);math(g,'+',970,yAdd,25,P.white);
  }
  g.line([970,450,970,492],P.white,2,1,true,true);
  label(g,'Transformer',690,115,36,P.white,1,'left');
  math(g,'x',997,109,28);math(g,'h',1002,753,28);

  const names=['RMSNorm','SwiGLU','RoPE','GQA'], cues=['norm','gate','rope','gqa'];
  const prev=at(b,'baseline',60);
  for(let i=0;i<4;i++){
    const y=240+i*111, u=at(b,cues[i]), a=(.28+.72*Math.max(u,prev*.24))*old;
    g.rect([215,y,298,72],P.lightCyan,2,a,true);
    label(g,names[i],364,y+36,35,P.white,a);
    g.line([513,y+36,585,y+36],P.lightCyan,2,.7*a);
  }
  g.line([585,276,585,609],P.lightCyan,1.5,.68*old);
  g.line([585,436,623,436],P.lightCyan,2,.68*old);
  label(g,'Self-Attention',971,259,52);label(g,'MLP / FFN',971,568,52);
  // Two simultaneous incision fronts; the cuts run below the type.
  for(const y of [320,629]){
    const glow=cut*(1-ease((cut-.74)/.26));
    g.line([659,y,659+625*cut,y],P.gold,3.4,glow);
    if(glow>0)g.dot(659+625*cut,y,7,P.gold,glow);
  }
  const topY=279,btmY=591;
  g.line([1284,topY,1415,topY],P.cyan,2,atten,true,true);
  g.line([1284,btmY,1284+131*at(b,'second',68),btmY],P.green,2,at(b,'second'),true,true);
  label(g,'注意力替代 · Attention Alternatives',971,325,28,P.white,atten,'center',atten);
  label(g,'稀疏混合专家 · Mixture of Experts',971,635,29,P.white,moe,'center',moe);

  // The attention branch sees more positions; the lower branch routes each
  // token through one expert while the others remain physically present.
  const length=at(b,'context',95), x0=1450, side=94+40*length;
  matrix(g,[x0,topY-side/2,side,side],6,6,P.cyan,atten);
  const diag=at(b,'linear',70);
  for(let i=0;i<6;i++)cell(g,[x0,topY-side/2,side,side],6,6,i,i,P.lightCyan,diag*.95);
  math(g,'N',x0+side+28,topY,28,P.lightCyan,atten);
  const active=Math.floor(phase(b,'experts',100))%4;
  for(let i=0;i<4;i++){
    const y=505+i*58, a=(i===active?1:.2)*moe;
    g.path([[1416,btmY],[1442,btmY],[1480,y+17],[1510,y+17]],P.green,2.4,a,true);
    matrix(g,[1510,y,118,34],1,5,P.green,a);
  }
  label(g,'容量 / 算力 · Capacity / FLOPs',1510,785,26,P.green,at(b,'capacity'),'center',at(b,'capacity'));
};

export const context:Painter=(g,b)=>{
  const a=at(b,'plot',48), log=at(b,'log'), plot=at(b,'race',125);
  const X=261,Y=598,H=363,vals=[4000,128000,1e6,1e7],names=['4K','128K','1M','10M'];
  const y=(n:number)=>Y-H*Math.log(n/4000)/Math.log(1e7/4000);
  const pts:XY[]=vals.map((n,i)=>[X+42+i*158,y(n)]);
  axes(g,X,Y+22,567,H+68,.7+.3*a);
  label(g,'上下文 · Context',X,147,39,P.lightCyan,1,'left');
  math(g,'tokens  /  log N',X+32,198,25,P.white,log,'left');
  vals.forEach((n,i)=>{
    const yy=y(n),show=(i===0?1:ease((plot*3.5-i+.3)/.55));
    g.line([X-7,yy,X+7,yy],P.axis,2,log);
    math(g,names[i],X-21,yy,28,P.lightCyan,.3+.7*show,'right');
    g.dot(pts[i][0],yy,7,P.lightCyan,show,true);
  });
  trace(g,pts,plot,P.lightCyan,4.5,1,7);

  // Actual source files from this composition, not document pictograms.
  const repo=at(b,'repo'),tools=at(b,'tools');
  code(g,'src/',282,670,repo,P.lightCyan);
  g.path([[298,695],[298,762],[322,762]],P.lightCyan,1.5,.8*repo);
  g.line([298,714,322,714],P.lightCyan,1.5,.8*repo);
  code(g,'story.ts',334,714,repo);code(g,'stage.ts',334,762,repo);
  code(g,'$ git diff',567,714,tools,P.green);code(g,'$ git show',567,762,tools,P.green);

  const cost=at(b,'cost',45), n=.13+.34*during(b,'length','cross')+
    .08*during(b,'cross','linear')+.45*during(b,'pairs','devour');
  const x=990, y0=641, w=666, h=397;
  label(g,'算力 · FLOPs',x,147,39,P.white,.23+.77*cost,'left');
  axes(g,x,y0,w+47,h+32,.44+.56*cost);
  math(g,'N',x+w+36,y0+31,32,P.white,.5+.5*cost);
  costs(g,x,y0,w,h,1,.16,0);
  fadeMarks(g,leave(b));
  costs(g,x,y0,w,h,n,.3+.7*cost,at(b,'square',70));
  const retained=g.items.length;
  const xi=x+n*w;
  g.line([xi,y0+7,xi,y0-h*n*n+8],P.gold,1.4,cost,false,false,true);
  g.dot(xi,y0,5,P.gold,cost);
  g.dot(x+.47*w,y0-h*.47*.47,7,P.gold,at(b,'cross',16));
  label(g,'线性前馈 · FFN O(N)',x,724,36,P.green,.35+.65*at(b,'ffn'),'left');
  label(g,'二次注意力 · Attention O(N²)',x,783,37,P.coral,.35+.65*at(b,'pairs'),'left');
  fadeMarks(g,leave(b),retained);
};

function miniMask(g:Stage,x:number,y:number,w:number,h:number,color:string,local:number,a:number){
  // Each small mask has the same keys-on-x / queries-on-y orientation as the loupe.
  matrix(g,[x,y,w,h],4,8,color,a*(1-.82*local));
  for(let r=0;r<4;r++){
    const c=2*r;
    g.data([x+c*w/8,y+r*h/4,2*w/8,h/4],color,local*.9*a);
  }
}
export const hybridWindow:Painter=(g,b)=>{
  const carry=1-at(b,'lever',60), shift=during(b,'open','lever');
  // Pick the cost curve up at its actual position in the previous shot.
  costs(g,mix(990,295,shift),mix(641,657,shift),mix(666,395,shift),mix(397,380,shift),1,carry,carry);
  const a=.15+.85*ease(b.frame/135), local=at(b,'local',65), one=at(b,'one',50);
  const stackX=244,stackW=455,y0=157,pitch=70;
  for(let i=0;i<8;i++){
    const yy=y0+pitch*i, ink=i===0?P.gold:P.lightCyan;
    const fa=a*(i===0?1:.92), band=i===0?0:local;
    g.glass([stackX,yy,stackW,51],ink,fa);
    math(g,String(8-i),stackX-30,yy+25,25,P.white,fa,'right');
    miniMask(g,stackX+22,yy+9,168,33,ink,band,fa);
    label(g,i===0?'Global':'Local',stackX+237,yy+26,29,P.white,fa,'left');
  }
  label(g,'层栈 · Layers',stackX,108,34,P.white,a,'left');
  label(g,'7 : 1',stackX+stackW-12,758,43,P.gold,at(b,'seven'),'right');
  const targeted=mix(y0+70*4+25,y0+25,one);
  const grow=during(b,'allpairs','wall'), side=234+125*grow, cx=1027,cy=445;
  const bx=cx-side/2,by=cy-side/2,box:Bounds=[bx,by,side,side];
  g.path([[stackX+stackW,targeted],[758,targeted],[758,cy],[bx-14,cy]],
    one>.5?P.gold:P.lightCyan,2.4,a,true);
  const focusA=at(b,'lever',45);
  // A continuous band-to-dense expansion instead of swapping two matrix images.
  for(let r=0;r<9;r++)for(let c=0;c<9;c++){
    const active=clamp(1-Math.max(0,Math.abs(r-c)-1)*(1-one));
    cell(g,box,9,9,r,c,one>.5?P.gold:P.lightCyan,(.16+.73*active)*focusA);
  }
  focus(g,box,one>.5?P.gold:P.lightCyan,focusA);
  label(g,'滑动窗 · Sliding Window',cx,202,31,P.lightCyan,focusA*(1-one));
  label(g,'全局 · All Pairs',cx,202,33,P.gold,one);
  g.tex('N \\times N',cx,686,40,'formula',{color:P.gold,a:one});
  g.tex('N \\to 1\\text{M}',cx,748,32,'formula',{color:P.white,a:at(b,'length')});
  const calls=during(b,'calls','eighth'), base=674, height=365;
  label(g,'全局调用 · Global Calls',1516,202,30,P.white,a);
  g.rect([1457,base-height,118,height],P.axis,1.7,a,true,true);
  g.data([1457,base-height*(1-7*calls/8),118,height*(1-7*calls/8)],P.gold,.86*a);
  for(let i=0;i<=8;i++)g.line([1584,base-height*i/8,1594,base-height*i/8],P.axis,1.7,a);
  math(g,'8 / 8',1516,747,43,P.white,a*(1-calls));
  math(g,'1 / 8',1516,747,43,P.gold,calls);
  label(g,'残余 · O(N²)',1516,809,30,P.coral,at(b,'wall'));
};

export const flash:Painter=(g,b)=>{
  // Only the left leaf is the paper: the throughput comparison at right
  // belongs to the lecture, not to a benchmark in Dao et al.'s Algorithm 1.
  const x=171,y=155,w=820,h=578;
  g.paper([x,y,w,h]);
  label(g,'FlashAttention',225,220,51,P.bg,1,'left');
  label(g,'Algorithm 1',935,220,27,P.bg,.85,'right');
  g.line([225,266,935,266],P.axis,1.4);
  label(g,'HBM',344,331,36,P.bg);label(g,'SRAM',770,331,36,P.bg);
  const bx=247,by=382,colors=[P.cyan,P.lightCyan,P.green];
  const tilt=at(b,'tiling',45), walk=phase(b,'tiling',130);
  const tile=Math.floor(walk)%5, step=frac(walk);
  for(let i=0;i<3;i++){
    const xx=bx+i*80;
    matrix(g,[xx,by,46,156],5,2,colors[i],1,.82);
    cell(g,[xx,by,46,156],5,1,i?(Math.floor(walk/5)%5):tile,0,P.gold,tilt);
    math(g,['Q','K','V'][i],xx+23,580,32,P.bg);
  }
  g.line([487,459,651,459],P.bg,2,.9,true);
  const px=mix(503,637,step);
  matrix(g,[px-12,447,24,24],2,2,P.gold,tilt*Math.sin(Math.PI*step));
  const chip:Bounds=[664,376,212,166];
  g.rect(chip,P.bg,2.5,1,true);
  for(let i=0;i<9;i++){
    g.line([650,389+i*17,664,389+i*17],P.bg,2);
    g.line([876,389+i*17,890,389+i*17],P.bg,2);
  }
  matrix(g,[723,410,94,94],4,4,P.blue,.9);
  cell(g,[723,410,94,94],4,4,Math.floor(walk)%4,Math.floor(walk/4)%4,P.gold,tilt);
  g.tex('S_{ij} = Q_i K_j^\\top',770,584,34,'formula',{color:P.bg});
  // This intermediate score tile stays on chip. Only block-size results travel.
  g.tex('Q_i, K_j, V_j',330,651,30,'formula',{color:P.bg,a:at(b,'flash')});
  source(g,'Dao et al., 2022',936,694,P.bg);

  const torch=at(b,'torch'),rate=at(b,'rate',42),fast=at(b,'fast',44),doubled=at(b,'double',45);
  label(g,'常数因子 · Constant Factors',1100,198,39,P.white,1,'left');
  label(g,'PyTorch',1100,303,35,P.blue,.48+.52*torch,'left');
  // CS336's A100 forward+backward plot at 1K: 40 vs 92 TFLOP/s.
  const barX=1102,unit=197;
  label(g,'A100 · Forward + Backward',1100,254,25,P.white,at(b,'constant'),'left');
  g.rect([barX,350,unit,39],P.blue,1.6,.45,true);
  g.data([barX,350,unit*(.18+.82*rate),39],P.blue,.85);
  math(g,'30–40 TFLOP/s',barX+unit+20,370,30,P.white,rate,'left');
  label(g,'FlashAttention',1100,455,35,P.green,.48+.52*fast,'left');
  g.rect([barX,500,2*unit,39],P.green,1.6,.45,true);
  g.data([barX,500,unit*(.18+fast*.82+doubled*(92/40-1)),39],P.green,.89);
  math(g,'>2×',1577,519,40,P.green,doubled,'left');

  const reach=at(b,'long',60),wall=at(b,'wall'),oom=at(b,'oom');
  const yy=694;
  g.line([1100,yy,1670,yy],P.axis,2,1,true,true);
  g.line([1100,yy-11,1290,yy-11],P.blue,4,oom);
  g.line([1290,yy-24,1290,yy+3],P.coral,4,oom);
  label(g,'OOM',1290,644,27,P.coral,oom);
  g.line([1100,yy+10,1100+502*reach,yy+10],P.green,4,reach);
  g.data([1600,yy-100*wall,12,100*wall+1],P.coral,.90*wall);
  math(g,'5M–10M',1600,748,31,P.coral,at(b,'million'));
  g.tex('O(N^2)',1607,565,33,'formula',{color:P.coral,a:wall});
  math(g,'N',1689,yy,27,P.white,.9);
};
