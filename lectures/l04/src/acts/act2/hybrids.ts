import {P, Stage, type Scene, type Pt, beat, between, text, term, bracket, vector,
  trace, bar, causalTiles, ease, clamp, mix} from './ink';

// Replotted measurements (not generated trajectories). These panels appear in
// Stanford CS336's lecture_04.pdf, pp. 8, 10, 11:
// https://github.com/stanford-cs336/lectures/blob/main/lecture_04.pdf
// Nano scores & single-H200 throughput: research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3-Nano-Technical-Report.pdf
// Qwen scores: huggingface.co/Qwen/Qwen3-Next-80B-A3B-Thinking (Thinking comparison).
const nanoScores=[
  ['Nemotron 3 Nano',68.2,P.green],['Qwen3-30B-A3B Thinking',66.0,P.cyan],['GPT-OSS-20B',61.0,P.purple],
] as const;
const qwenScores=[
  ['Qwen3-Next-80B-A3B',87.8,P.purple],['Qwen3-32B Thinking',72.9,P.cyan],['Gemini 2.5 Flash Thinking',72.0,P.gold],
] as const;
function scores(g:Stage, data:readonly (readonly [string,number,string])[], series:string, reveals:readonly number[]) {
  const x=930,w=742;
  text(g,series,x,181,34,P.white,reveals[0],'left','anchor');
  for(let i=0;i<data.length;i++){
    const [model,value,color]=data[i],y=225+i*63;
    const u=reveals[i],width=w*value/100;
    g.glass([x,y,Math.max(1,u*width),47],color,u);
    const a=ease((u-.78)/.22);
    text(g,model,x+21,y+24,27,P.white,a,'left','anchor');
    text(g,value.toFixed(1),x+width+15,y+24,29,color,a,'left','number');
  }
}
function stackRow(g:Stage,x:number,y:number,w:number,h:number,label:string,col:string,a:number){
  g.glass([x,y,w,h],col,a);
  text(g,label,x+w/2,y+h/2,31,P.white,a);
}
// The first seven real layers of Nano, plus a miniature index of the entire 52-layer stack.
const unit=['M','E','M','E','M','A','E'] as const;
const nanoPattern=[...Array(5).fill(unit).flat(),...'MEMEME',...'MAE',...'MEMEMEME'] as string[];
const mixerColor=(k:string)=>k==='M'?P.green:k==='A'?P.gold:P.blue;
function stateAndCache(g:Stage,x:number,t:number,a:number) {
  if(a<=0)return;
  term(g,'定长状态','Recurrent State',x,225,32,a,'left',P.green);
  bracket(g,x,291,292,122,a,P.green);
  for(let i=0;i<3;i++)for(let j=0;j<7;j++)
    bar(g,x+12+j*39,304+i*34,32,25,P.green,a*(.32+.68*((j+2*i)%5+1)/5));
  term(g,'历史键值','KV Cache',x,516,32,a,'left',P.cyan);
  for(let j=0;j<14;j++){
    const u=ease((t*14-j+.8)/1.8);
    for(let k=0;k<2;k++) bar(g,x+j*44,582+k*38,38,32,k?P.lightCyan:P.cyan,u*a);
  }
}
export const nemotron:Scene=(g,b)=>{
  const core=beat(b,'core'),stack=beat(b,'layers',95),attn=beat(b,'attn',66);
  const bench=beat(b,'bench',80),rate=beat(b,'rate',58);
  const x=311,y=230;
  text(g,'Nemotron 3 Nano',230,130,54,P.white,1,'left','anchor');
  text(g,'30B-A3B',244,184,27,P.green,1,'left');
  unit.forEach((k,i)=>{
    const name=k==='M'?'Mamba-2':k==='A'?'Softmax Attention':'MoE';
    const a=(k==='M'?.54+.46*core:k==='A'?.18+.82*attn:.26+.54*stack);
    stackRow(g,x,y+i*65,360,53,name,mixerColor(k),a);
  });
  g.path([[x+374,y],[x+393,y],[x+393,y+443],[x+374,y+443]],P.white,2,stack,true);
  text(g,'×5',x+441,y+218,37,P.white,stack);
  for(let i=0;i<nanoPattern.length;i++){
    const k=nanoPattern[i];bar(g,224,222+i*10,41,7,mixerColor(k),.48+.48*stack);
  }
  const cursor=between(b,'core','attn');
  vector(g,194,226+cursor*334,22,0,P.white,.6,2.4);
  term(g,'混合层栈','Hybrid Layers',x+163,771,32,1,'center',P.green);
  stateAndCache(g,949,Math.max(.22,between(b,'state','bench')),1-bench);
  scores(g,nanoScores,'LiveCodeBench v6  ·  %',[bench,beat(b,'qwen',28),beat(b,'oss',28)]);
  // One published workload, not an invented "throughput vs. length" curve.
  term(g,'相对吞吐','Output tokens/s/GPU',930,490,31,bench);
  text(g,'H200  ·  8K input / 16K output',930,538,26,P.white,bench,'left');
  const by=748;
  g.line([943,by+1,1696,by+1],P.axis,2,bench,false,true);
  const vals=[3.3,1,1.5];
  for(let i=0;i<3;i++){
    const [,,c]=nanoScores[i],xc=1015+i*284,h=136*vals[i]/3.3;
    g.rect([xc-51,by-h,102,h],c,1.6,.20*bench*(1-rate),true);
    bar(g,xc-51,by-h*rate,102,h*rate,c,rate);
    text(g,vals[i].toFixed(1)+'×',xc,by-h-30,32,c,rate);
    text(g,['Nano','Qwen3','GPT-OSS'][i],xc,by+35,28,P.white,bench);
  }
};

export const qwen:Scene=(g,b)=>{
  const base=beat(b,'model'),family=beat(b,'family'),ratio=beat(b,'ratio',42);
  const three=between(b,'three','one'),attn=beat(b,'one',40),bench=beat(b,'bench',75);
  const speed=between(b,'speed','length'),final=beat(b,'length',55);
  text(g,'Qwen3-Next',225,128,53,P.white,1,'left','anchor');
  text(g,'/  Qwen 3.5',555,131,44,P.white,family,'left','anchor');
  const x=288,w=411,h=73,dy=101,y=264;
  for(let i=0;i<4;i++){
    const k=i===3?attn:ease((three*3.3-i)/1.25);
    stackRow(g,x,y+i*dy,w,h,i===3?'Full Attention':'Gated DeltaNet',i===3?P.gold:P.purple,.26+.74*k);
  }
  g.path([[x-18,y],[x-37,y],[x-37,y+2*dy+h],[x-18,y+2*dy+h]],P.purple,3,ratio,true);
  text(g,'3',x-76,y+dy+h/2,56,P.purple,ratio);
  g.path([[x-18,y+3*dy],[x-37,y+3*dy],[x-37,y+3*dy+h],[x-18,y+3*dy+h]],P.gold,3,attn,true);
  text(g,'1',x-76,y+3*dy+h/2,56,P.gold,attn);
  term(g,'混合配比','3 : 1 Hybrid',490,757,37,ratio,'center',P.white);
  if(bench<1){
    const a=1-bench;
    g.tex('\\gamma_t (I - \\beta_t k_t k_t^\\top)',1066,301,42,'formula',{color:P.purple,a,align:'left'});
    bracket(g,1051,363,378,120,a,P.purple);
    for(let j=0;j<8;j++)for(let i=0;i<3;i++){
      const height=18+11*Math.cos(i*1.1+j*.68+base*.6);
      bar(g,1066+j*43,376+i*33+29-height,34,height,P.purple,a*.83);
    }
    g.tex('\\operatorname{Softmax}(Q K^\\top)',1082,618,34,'formula',{color:P.gold,a:a*(.36+.64*attn),align:'left'});
    causalTiles(g,1489,465,198,4,attn,.63*a);
  }
  scores(g,qwenScores,'AIME 2025  ·  %',[bench,beat(b,'quality',32),beat(b,'closed',32)]);
  term(g,'解码加速','Decode Speedup',930,486,33,bench);
  text(g,'Qwen3-32B = 1×',930,535,27,P.white,bench,'left');
  // The six marker heights are read from the authors' normalized decode plot
  // (4K..128K), not prefill rates. Only round approximate multiples are annotated.
  const vals=[3.3,4.9,8.1,10.0,10.2,11.1],lens=['4K','8K','16K','32K','64K','128K'];
  const bx=966,by=754,sw=113;
  g.line([bx-4,by,bx+6*sw,by],P.axis,2,bench,false,true);
  g.line([bx-4,by-13,bx+6*sw,by-13],P.white,1.5,bench*.7,false,false,true);
  for(let i=0;i<6;i++){
    const u=ease((speed*6.6-i)/1.3);
    const end=i===5?Math.max(u,final):u;
    const h=vals[i]*13;
    g.rect([bx+17+i*sw,by-h,61,h],P.green,1.6,.20*bench*(1-end),true);
    bar(g,bx+17+i*sw,by-h*end,61,h*end,P.green,end);
    text(g,lens[i],bx+47+i*sw,by+31,26,P.white,bench);
    if(i===0||i===3||i===5)
      text(g,'≈'+Math.round(vals[i])+'×',bx+47+i*sw,by-h-23,27,P.green,end);
  }
};

// Wang et al., A Systematic Analysis of Hybrid Linear Attention,
// arxiv.org/pdf/2507.06457, App. E Table 7; Transformer reference: App. C.
// The paper compares HGRN-2 here, not Mamba-2. In particular, the last
// Gated DeltaNet point rebounds slightly. Preserve the published observations.
const ratioData=[
  {name:'Gated DeltaNet',color:P.gold,values:[.436,.425,.352,.341,.356]},
  {name:'HGRN-2',color:P.cyan,values:[.395,.434,.368,.303,.203]},
] as const;
export const sweep:Scene=(g,b)=>{
  const start=beat(b,'sweep',55),baseline=beat(b,'baseline',35);
  const low=between(b,'low','near'),middle=between(b,'turn','down'),end=beat(b,'edge',57);
  // Equal-spaced discrete experimental settings, just as in the published panel.
  const read=clamp((1.02*low+1.98*middle+end)/4);
  const card:[number,number,number,number]=[184,112,1552,688];
  g.paper(card,1);
  term(g,'混合比例','Hybrid Ratio Sweep',266,183,44,1,'left',P.bg);
  text(g,'RULER recall',288,270,31,P.bg,1,'left');
  const X=[366,615,864,1113,1362,1611],top=324,base=671;
  const pos=(v:number)=>base-(v-.10)/.40*(base-top);
  for(const val of [.1,.2,.3,.4,.5]){
    const y=pos(val);g.line([X[0]-9,y,X[5]+3,y],P.axis,1,.39);
    text(g,val.toFixed(1),X[0]-20,y,25,P.bg,1,'right','number');
  }
  vector(g,X[0],base,0,-(base-top)-10,P.bg,1,2);
  g.line([X[0],base,X[5]+10,base],P.bg,2,1,false,true);
  const baseY=pos(.423);
  g.line([X[0],baseY,X[5],baseY],P.bg,2,.36+.64*baseline,false,true,true);
  g.dot(X[0],baseY,6,P.bg,baseline,true);
  // Key the dashed reference in the legend, outside both curves and the moving guide.
  g.line([545,252,610,252],P.bg,2,baseline,false,false,true);
  text(g,'Full attention · 0.423',627,252,25,P.bg,baseline,'left');
  const labels=['Full · 0%','3 : 1','6 : 1','12 : 1','24 : 1','Pure · 100%'];
  for(let j=0;j<X.length;j++){
    g.line([X[j],base,X[j],base+7],P.bg,1.7,1);
    text(g,labels[j],X[j],base+33,27,P.bg,j===0||j===5?1:.34+.66*start);
  }
  term(g,'循环 : 全量','Linear : Full',920,754,27,1,'center',P.bg);
  text(g,'ByteDance Seed & UCSC',1686,768,20,P.bg,1,'right','source');
  const survey=between(b,'sweep','pure');
  if(survey>0){
    const x=mix(X[0],X[5],survey);
    g.line([x,top,x,base],P.axis,1.4,.6*(1-beat(b,'models',32)),false,false,true);
  }
  for(let q=0;q<ratioData.length;q++){
    const {name,color,values}=ratioData[q],lx=938+q*367;
    g.line([lx,252,lx+65,252],P.bg,8,1);
    g.line([lx,252,lx+65,252],color,4.7,1);
    text(g,name,lx+82,252,30,P.bg,1,'left');
    const pts:Pt[]=values.map((v,j)=>[X[j+1],pos(v)]);
    // A paper figure is readable from the outset. Subsequent words pick
    // observations out of the figure instead of leaving an empty axis for 17 s.
    g.path(pts,P.bg,4,.32,true);
    g.path(pts,color,2.4,.58,true);
    for(const [x,y] of pts)g.dot(x,y,4.3,P.bg,.48,true);
    // Reveal the same x interval for both series rather than measuring screen length.
    for(let j=0;j<4;j++){
      const u=clamp(read*4-j);
      if(u<=0)break;
      const [x,y]=pts[j],nx=mix(x,pts[j+1][0],u),ny=mix(y,pts[j+1][1],u);
      g.line([x,y,nx,ny],P.bg,8,1,false,true);g.line([x,y,nx,ny],color,4.5,1,false,true);
    }
    pts.forEach(([x,y],i)=>{
      const a=i===0?beat(b,'low',25):clamp((read*4-i+.12)/.12);
      g.dot(x,y,7.3,P.bg,a,true);g.dot(x,y,4.6,color,a,true);
    });
    text(g,values[4].toFixed(3),X[5]-14,pos(values[4])+(q?27:24),25,P.bg,end,'right','number');
  }
};
