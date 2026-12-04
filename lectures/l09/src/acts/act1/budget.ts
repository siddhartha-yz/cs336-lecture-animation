import {Stage, Clock, P, appear, axes, ease, glass, mix, retire, ring, sample, text, trace, travel, type XY} from './geometry';

function courseStrip(g:Stage,b:Clock) {
  const y=143-18*(1-appear(b,'welcome')), start=.40+.60*appear(b,'welcome');
  const entries=[
    {x:216,w:382,title:'L09  Scaling Laws I',color:P.gold,on:appear(b,'lecture')},
    {x:666,w:327,title:'L10  Inference',color:P.cyan,on:appear(b,'inference')},
    {x:1062,w:642,title:'L11  Scaling Laws II: μP & Optimizers',color:P.purple,on:appear(b,'advanced')},
  ];
  for(const [i,s] of entries.entries()){
    glass(g,[s.x,y,s.w,78],s.color,start);
    // The course strip stays legible while its word-timed contact moves to the next lecture.
    text(g,s.title,s.x+s.w/2,y+39,29,start);
    g.data([s.x,y-7,s.w*s.on,5],s.color,.86*s.on);
    if(i<2)g.line([s.x+s.w+20,y+39,entries[i+1].x-20,y+39],P.white,2,start,true);
  }
  const next=travel(b,'inference','next');
  sample(g,mix(622,642,next),y+39,P.cyan,Math.sin(Math.PI*next),4);
  for(const [cue,x,w] of [['mu',1397,54],['optimizers',1491,166]] as const){
    const on=appear(b,cue,19)*retire(b,'premise');
    g.line([x,y-13,x+w*on,y-13],P.purple,3,on);
  }
}
function systemsRecap(g:Stage,b:Clock,a:number) {
  if(a<=0)return;
  const system=appear(b,'systems'), course=appear(b,'scaling'), inquiry=appear(b,'premise');
  text(g,'Stanford',228,300,55,a*appear(b,'stanford',18),'left');
  text(g,'CS336',464,300,55,a*appear(b,'course',18),'left');
  text(g,'Lecture 9',228,376,40,a*appear(b,'lecture',18),'left');
  text(g,'Pillar 3 · Scaling Laws',1046,306,40,a*appear(b,'lecture'),'left');
  // The review is a distributed tensor, partitioned on four devices. Its partition bus
  // leads the eye to the data-size/error axes of the new pillar.
  for(let i=0;i<4;i++){
    const x=234+156*i, y=485;
    glass(g,[x,y,112,100],P.cyan,a);
    for(let r=0;r<3;r++)for(let c=0;c<4;c++){
      const color=r===i%3?P.lightCyan:P.blue;
      g.data([x+13+22*c,y+14+r*26,16,20],color,.85*a);
    }
    g.line([x+56,y+100,x+56,646],P.cyan,2.4,a);
    const t=travel(b,'recap','systems');
    g.dot(x+56,mix(593,642,t),4.7,P.gold,a*system);
  }
  g.line([290,646,758,646],P.cyan,3.5,a,false,true);
  text(g,'Distributed Systems',525,704,30,a);
  axes(g,{left:1108,right:1670,top:416,bottom:665},a);
  const curve=(t:number):XY=>[1136+486*t,451+140*(1-Math.exp(-2.7*t))];
  const u=mix(.29,1,travel(b,'scaling','scenario'));
  trace(g,curve,P.gold,.9*a,0,u);
  sample(g,...curve(u),P.gold,course*a,9);
  text(g,'Error',1076,420,25,a,'right');
  text(g,'Scale',1643,704,28,a);
  text(g,'课程三讲脉络 · Scaling → Inference → μP',960,794,34,a*appear(b,'welcome'));
  ringSignal(g,960,522,course*a,travel(b,'systems','inference'));
  g.line([849,522,903,522],P.lightCyan,2.4,a);
  g.line([1017,522,1062,522],P.gold,2.4,a,true);
  text(g,'?',960,522,35,a*inquiry);
  const pivot=appear(b,'scenario')*retire(b,'chips');
  const hand=travel(b,'suppose','friend');
  ring(g,...curve(u),mix(13,22,hand),P.gold,pivot);
}
function ringSignal(g:Stage,x:number,y:number,a:number,t:number){
  const d=mix(24,54,t);
  g.path([[x-d,y],[x,y-d],[x+d,y],[x,y+d],[x-d,y]],P.gold,2.6,a,true);
}

function lattice(g:Stage,b:Clock,a:number){
  if(a<=0)return;
  const x=232,y=351,w=654,h=318, visible=appear(b,'chips',24);
  // Shared edges make exactly 100 × 100 filled silicon cells with 198 internal rulings.
  // The wider gutters every ten cells let the eye count both dimensions at 1080p.
  g.data([x,y,w,h],P.cyan,.86*a);
  for(let i=1;i<100;i++){
    const xx=x+w*i/100, yy=y+h*i/100;
    g.line([xx,y,xx,y+h],P.white,1,a*.83);
    g.line([x,yy,x+w,yy],P.white,1,a*.83);
    if(i%10===0){
      g.line([xx,y,xx,y+h],P.bg,2.5,a);
      g.line([x,yy,x+w,yy],P.bg,2.5,a);
    }
  }
  text(g,'100 × 100 = 10,000',232,288,43,a,'left');
  text(g,'NVIDIA',886,293,30,appear(b,'nvidia')*retire(b,'b200'),'right');
  text(g,'NVIDIA B200',886,293,30,appear(b,'b200'),'right');
  const cal=appear(b,'month',24),day=737;
  g.line([x,day,x+w,day],P.gold,2.4,cal,false,true);
  for(let i=0;i<30;i++){
    const xx=x+w*i/29;
    g.line([xx,day-((i===0||i===29)?14:6),xx,day+8],P.gold,1.8,cal);
  }
  sample(g,x,day,P.gold,cal,8);
  text(g,'Day 1',x,783,26,cal,'left');
  text(g,'30-Day Calendar',x+w/2,783,28,cal);
  text(g,'Day 30',x+w,783,26,cal,'right');
  text(g,'万卡月度预算 · 10,000 B200 · 1 Month',232,842,29,visible*cal,'left');
}

export function borrowedMonth(g:Stage,b:Clock) {
  courseStrip(g,b);
  const handover=appear(b,'chips',24),ready=appear(b,'ready'),corpus=appear(b,'dataset');
  systemsRecap(g,b,1-handover);
  lattice(g,b,handover);
  const blueprint=appear(b,'task'), model=appear(b,'model');
  // An empty receiving outline is available as soon as the budget exists. The speaker
  // names its owner, infrastructure, then corpus, in that order.
  // Read a ten-by-ten tile at physical scale while the card type and loan term
  // are being named. Its outline folds out to become the model blueprint.
  const detail=handover*(1-blueprint);
  if(detail>0){
    const gx=1248,gy=309,pitch=25;
    text(g,'10 × 10',1370,254,30,detail);
    for(let r=0;r<10;r++)for(let c=0;c<10;c++){
      g.data([gx+c*pitch,gy+r*pitch,17,17],P.cyan,.86*detail);
    }
    g.rect([gx-17,gy-17,276,276],P.lightCyan,2,detail,true);
    g.path([[887,510],[980,510],[1059,429],[gx-36,429]],P.lightCyan,2.3,detail,true);
  }
  glass(g,[1080,534,608,144],P.gold,blueprint);
  g.rect([1080,534,608,144],P.gold,2,blueprint*(1-model),true,true);
  text(g,'Open-Source LLM',1384,606,48,model);
  const feeds=[
    {x:1038,w:302,name:'Distributed Infra',a:appear(b,'infra'),ok:ready},
    {x:1402,w:303,name:'Pretraining Corpus',a:appear(b,'pretrain'),ok:corpus},
  ];
  for(const s of feeds){
    const cx=s.x+s.w/2;
    glass(g,[s.x,304,s.w,117],P.green,s.a);
    text(g,s.name,cx,339,27,s.a);
    text(g,'Ready',cx,389,25,s.ok);
    g.path([[cx,421],[cx,467],[1384,467],[1384,516]],P.green,3,s.a,true);
    sample(g,cx,mix(429,467,s.ok),P.green,s.ok,6);
  }
  text(g,'基础设施就位 · Infra & Corpus Ready',1382,783,29,appear(b,'pretrain',18));
}

export function whichRun(g:Stage,b:Clock) {
  const open=appear(b,'big',76),arch=appear(b,'architecture',62),hyper=appear(b,'hyper',62);
  const risk=appear(b,'risk'),price=appear(b,'millions',52);
  const baseline=appear(b,'literature'),frontier=appear(b,'frontier'),scaling=appear(b,'scaling',48);
  // Pick up the exact blueprint perimeter before it opens into the two working surfaces.
  g.rect([mix(1080,218,open),mix(534,236,open),mix(608,1490,open),mix(144,490,open)],
    P.gold,2,1-open,true);
  text(g,'Open-Source LLM',1384,606,48,retire(b,'big'));
  const a=appear(b,'start',40);
  text(g,'Transformer',220,160,44,a,'left');
  const ratio=1+.52*arch-.21*appear(b,'serious',65), w=337/ratio,h=250*ratio;
  const cx=399,cy=444;
  // L × d remains constant. Each depth slice contains attention and feed-forward weights.
  for(let layer=0;layer<7;layer++){
    const y=cy-h/2+layer*h/7, left=cx-w/2;
    glass(g,[left,y,w,h/7-5],P.blue,a);
    for(let j=0;j<6;j++){
      const dx=w/10;
      g.data([left+w*.07+j*dx,y+7,dx*.65,(h/7-19)],j<3?P.cyan:P.green,.86*a);
    }
    g.line([left+w*.73,y+h/14-2,left+w*.90,y+h/14-2],P.white,2.1,a);
  }
  const controls=['Depth L','Width d','LR η','Batch B','Optimizer'];
  const controlText=appear(b,'choices',24);
  const phase=[arch,arch,hyper,appear(b,'choices',48),appear(b,'copy',48)];
  const values=[ratio.toFixed(2)+'×',(1/ratio).toFixed(2)+'×',
    hyper<.5?'η₁':'η₂',phase[3]<.5?'B₀':'B₁',phase[4]<.5?'SGD':'AdamW'];
  for(const [i,name] of controls.entries()){
    const y=265+i*79,t=phase[i];
    text(g,name,606,y,26,controlText,'left');
    text(g,values[i],952,y,26,controlText,'right',P.white,'number');
    g.line([608,y+41,949,y+41],P.axis,2,a);
    const frac=[.40+.42*t,.74-.38*t,.39+.22*t,.48+.14*t,.31+.35*t][i];
    g.data([608+327*frac,y+33,14,16],i<2?P.cyan:P.gold,.88*a);
  }
  text(g,'Multi-Million-$ Risk',230,689,30,risk,'left');
  g.rect([230,730,719,26],P.coral,1.6,a,true);
  g.data([230,730,719*(.10+.19*appear(b,'single')+.60*price),26],P.coral,.86*risk);
  text(g,'百万美元单次押注 · Multi-Million-$ Run',230,817,32,price,'left');
  const L=1070,R=1707,Y=684;
  axes(g,{left:L,right:R,top:211,bottom:Y},a);
  text(g,'Model Performance',L,157,34,a,'left');
  const lineY=468,targetY=286;
  g.line([L+20,lineY,R-8,lineY],P.blue,3.4,a*mix(.36,1,baseline),false,true);
  g.items.push({kind:'rect',box:[L+42,targetY-24,R-L-64,48],fill:P.gold,st:0,
    a:.30*appear(b,'target'),main:true});
  g.rect([L+42,targetY-24,R-L-64,48],P.gold,2+1.3*appear(b,'beat'),frontier,true,true);
  text(g,'Frontier SOTA Target',R-24,targetY-64,28,frontier,'right');
  text(g,'Literature Baseline',L+25,lineY-45,29,baseline,'left');
  for(let i=0;i<3;i++){
    const x=L+90+i*155, top=563-22*i;
    const copied=appear(b,'baseline',38+i*11);
    g.rect([x,mix(Y,top,copied),82,(Y-top)*copied],P.blue,2.2,copied,true,true);
    const repeat=appear(b,'repeat',29+i*10);
    g.line([x,top-9,x+82*repeat,top-9],P.cyan,2.4,repeat,false,false,true);
  }
  const probe=(t:number):XY=>[L+68+462*t,625-268*t*t];
  trace(g,probe,P.gold,scaling,0,scaling,4);
  sample(g,...probe(scaling),P.gold,scaling,10);
  text(g,'文献基线天花板 · Literature Baseline',R,778,30,baseline*retire(b,'engage'),'right');
  text(g,'突破前沿靠缩放 · Beat SOTA via Scaling',R,778,30,appear(b,'engage'),'right');
}

export function sweep(g:Stage,b:Clock) {
  const x=217,end=1703,naive=appear(b,'naive'),restore=appear(b,'instead',85);
  const zoom=appear(b,'runTwo',100)*(1-restore);
  const unit=mix(1150,393,zoom),wall=x+unit;
  const small=appear(b,'small',56), predict=appear(b,'predict',68),cheap=appear(b,'cheap');
  const gold=appear(b,'land',22), a=appear(b,'scaling');
  const y1=323,y2=589,h=84;
  text(g,'Compute Budget',x,124,42,a,'left');
  text(g,'1-Month Budget Wall',wall,190,29,a);
  g.path([[x,234],[x,242],[wall,242],[wall,234]],P.gold,2.2,a,true);
  for(const [top,bottom] of [[311,421],[576,708]])
    g.line([wall,top,wall,bottom],P.gold,2.4+1.7*appear(b,'budget'),a,false,true);
  // A uniform change of scale on BOTH tracks brings runs 3 and 4 into view.
  // While zooming, clip to the same finite instrument, including the labels.
  for(const y of [y1+h+20,y2+h+20])g.line([x,y,end,y],P.axis,2.2,a,true,true);
  // Each budget tile is a day of the same B200 fleet. Days and runs rescale together.
  const calendar=appear(b,'paradigm',30),booked=travel(b,'paradigm','labs');
  for(let i=0;i<30;i++){
    const xx=x+unit*i/30;
    const allocated=ease((booked-i/40)/.25);
    g.data([xx,719,unit/30-2,22],P.gold,.86*calendar*allocated);
  }
  const span=.91, quiet=1-.60*restore;
  const runs=['runOne','runTwo','runThree','runFour'];
  for(const [i,cue] of runs.entries()){
    const fired=appear(b,cue,36),left=x+i*unit*span+3;
    const available=Math.max(0,Math.min(unit*span-7,end-left));
    if(available<=0)continue;
    const aa=i===0?a:naive;
    g.rect([left,y1,available,h],P.coral,1.7,aa*(i<2?.78:.89)*quiet,true,true);
    const ww=available*fired;
    if(i<2&&ww>0)g.data([left,y1,ww,h],P.coral,.85*fired*quiet);
    if(i>=2)g.line([left,y1+h-8,left+ww,y1+h-8],P.coral,2.3+2*appear(b,'waste'),fired*quiet,false,false,true);
    const labelA=ease((available-138)/35)*aa*(i===0?1:fired);
    text(g,['Run 1 · η₁','Run 2 · η₂','Run 3 · η₃','Run 4 · η₄'][i],left+available/2,278,27,labelA);
  }
  text(g,'全规模盲扫浪费 · Naive Full-Scale Sweep',x,472,32,naive*retire(b,'instead'),'left');
  text(g,'Scaling-Law Workflow',x,531,33,a,'left');
  const miniW=.068*unit,fullX=x+.087*unit;
  for(let i=0;i<6;i++){
    const xx=x+miniW*i/6,ht=[30,42,36,61,47,50][i];
    const active=ease((small-.07*i)/.58);
    g.data([xx,y2+h-ht,miniW/6-1.4,ht],i===3?P.green:P.cyan,.87*active);
    if(i===3)g.line([xx+miniW/13,y2+h-ht-24,xx+miniW/13,y2+h-ht-8],P.green,2.6,cheap*appear(b,'lock'),true);
  }
  g.rect([fullX,y2,unit*.90,h],P.gold,2,a*mix(.66,1,appear(b,'rule')),true,true);
  const beam=travel(b,'project','choices');
  g.line([fullX,y2+h*.55,fullX+unit*.90*predict,y2+h*.55],P.gold,2.7,predict*(1-beam),true);
  ring(g,fullX+unit*.90,y2+h*.55,11,P.gold,appear(b,'large')*retire(b,'naive'));
  g.data([fullX,y2,unit*.90*beam,h],P.gold,.88*appear(b,'project',18));
  g.line([fullX+unit*.90,y2,fullX+unit*.90,y2+h],P.white,2.3,gold);
  text(g,'小规模廉价调优 · Small-Scale Optimization',x,786,30,appear(b,'tune'),'left');
  text(g,'跨尺度外推规则 · Predictive Extrapolation',end,834,30,predict,'right');
}
