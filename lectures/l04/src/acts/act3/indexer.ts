import {P, between, bracket, clamp, ease, focus, math, mix, on, term, throat, trace, type Draw, type Point} from './ink';
import {M, causalGrid, center, circuit, heads, histogram, keyPairs, score, scores, selected, tape} from './cache';

export const architecture:Draw=(g,b)=>{
  const move=ease((b.frame-26)/(b.row.cues.name-26)),cx=mix(1320,960,move),w=mix(706,1432,move);
  const deploy=on(b,'index',40),scan=between(b,'sweep','gate'),pick=on(b,'gate',48);
  // Unfold the little two-storey instrument from the previous shot. Its
  // outline stays in place while the new query sends a wave across the tape.
  const replay=1-between(b,'name','keep');
  term(g,'稀疏注意力','DeepSeek Sparse Attention',cx-w/2,112,41,on(b,'dsa',39));
  math(g,'DSA',cx+w/2,112,38,P.lightCyan,on(b,'name',27),'right');
  circuit(g,cx,w,{
    index:Math.max(replay,deploy),scan:Math.max(replay,scan),
    select:Math.max(replay,pick),gather:Math.max(replay,between(b,'winners','selected')),
    mix:Math.max(replay,on(b,'exact',38)),
  },1,move);
  const q=on(b,'query',25);
  if(q){
    const x=198;
    g.tex('q_t',x-12,400,36,'formula',{color:P.lightCyan,a:q,align:'right'});
    g.line([x,400,cx-w/2-6,400],P.lightCyan,2.5,q,true);
  }
};

export const mechanics:Draw=(g,b)=>{
  const project=between(b,'project','narrow'),fp8=on(b,'fp8',32);
  const dots=on(b,'dot',38),relu=on(b,'relu',48),weights=on(b,'weights',54),sum=on(b,'sum',40);
  const z=keyPairs[selected[0]],rectified=z.map(v=>Math.max(0,v));
  const fmt=(v:number)=>String(v).replace('-','−');
  const a=focus(project);
  g.tex('I_{tj} = \\sum_h w_{th} \\operatorname{ReLU}(q_{th}^{I} \\cdot k_j^{I})',960,114,48,'formula');
  term(g,'低维投影','FP8 projection',196,236,33);
  term(g,'整流','ReLU',936,236,33,focus(dots));
  term(g,'查询权重','Head weights',1381,236,32,focus(weights));
  // Two ribbons narrow in dimension, not precision of the cached V vectors.
  [337,464].forEach((y,r)=>{
    const base=198,w=241,sign=r?1:-1;
    g.tex(r?'h_j':'h_t',base-13,y,30,'formula',{color:P.white,align:'right'});
    for(let i=0;i<16;i++){
      const height=21+((i*7+r*5)%12)*2.4;
      g.data([base+i*w/16,y-height/2,w/16-2.5,height],r?P.blue:P.cyan,1);
    }
    for(let i=0;i<5;i++)trace(g,[[base+w+6,y+(i-2)*10],[579,y+(i-2)*3.7]],
      focus(project),P.lightCyan,1.65,.56);
    g.glass([588,y-26,146,52],P.blue,a);
    g.tex(r?'k_j^I':'q_{th}^I',661,y,32,'formula',{color:P.white,a});
    trace(g,[[746,y],[775,y],[811,y-sign*36],[829,400]],project,P.lightCyan,2.3,a);
  });
  g.dot(829,400,5,P.lightCyan,a,true);
  g.line([839,400,921,400],P.lightCyan,2.2,dots,true,true);
  math(g,'(−2, 4)',841,454,24,P.white,dots);
  math(g,'7168  →  128',199,546,30,P.lightCyan,a,'left');
  math(g,'FP8',735,546,33,P.lightCyan,fp8,'right');
  const ox=1084,oy=457,dx=37,dy=36;
  g.line([ox-118,oy,ox+191,oy],P.axis,1.7,1,true,true);
  g.line([ox,oy+92,ox,oy-157],P.axis,1.7,1,true,true);
  const raw:Point[]=[[ox-101,oy+98],[ox+155,oy-151]];
  g.path(raw,P.lightCyan,2,focus(dots)*(1-.76*relu),true,true);
  trace(g,[[ox-105,oy],[ox,oy],[ox+155,oy-151]],relu,P.green,4.4,1);
  z.forEach((v,i)=>{
    const value=mix(v,Math.max(0,v),relu),x=ox+v*dx,y=oy-value*dy;
    g.dot(x,y,8,i?P.green:P.gold,dots,true);
    math(g,fmt(v),x+(i?18:-15),oy+33,24,P.white,dots,i?'left':'right');
  });
  g.tex('0 \\times \\exp',1298,547,27,'formula',{color:P.green,a:on(b,'zero',24),align:'right'});
  g.tex('h_t \\to w_t',1390,288,26,'formula',{color:P.lightCyan,a:on(b,'learned',32),align:'left'});
  heads.forEach((w,h)=>math(g,w.toFixed(2)+' × '+fmt(rectified[h]),1390,337+h*90,38,P.white,weights,'left'));
  g.line([1392,477,1680,477],P.axis,1.6,weights);
  g.tex('I_{tj} = '+score(z).toFixed(2),1390,527,36,'formula',{color:P.gold,a:sum,align:'left'});
  const base=769,x=205,w=1498;
  g.line([x,base+1,x+w,base+1],P.axis,1.7,1,false,true);
  histogram(g,x,w,base,151,scores,.26+.74*sum,mix(.12,1,between(b,'dot','scores')));
  const X=center(x,w,selected[0]),h=151*score(z)/4.5;
  g.data([X-w/M*.35,base-h,w/M*.70,h],P.gold,sum);
  term(g,'位置分数','Index scores',x,815,27);
  math(g,'j',x+w,815,28,P.white,1,'right');
  // Open the exact rail seen at the end of the previous shot. Its lettering
  // clears before the circuit and formula behind it become legible.
  if(b.frame<154){
    const pull=ease((b.frame-26)/97),clear=1-ease((b.frame-58)/75);
    for(const m of g.items)m.a*=(m.kind==='text'||m.kind==='tex')?ease((b.frame-71)/71):ease((b.frame-30)/91);
    const xx=mix(244,190,pull),yy=mix(377,193,pull),ww=mix(1432,1540,pull);
    g.glass([xx,yy,ww,48],P.blue,clear);
    term(g,'闪电索引器','Lightning Indexer',xx+ww/2,yy+24,30,1-ease((b.frame-35)/49),'center');
  }
};

export const bounded:Draw=(g,b)=>{
  const sel=on(b,'topk',44),k=on(b,'bound',32);
  // A logarithmic ruler keeps all three context lengths legible. The five
  // packets are sample addresses, not five adjacent tokens or the value of K.
  const u=between(b,'window','fixed'),v=between(b,'length','stretch');
  const x=230,w0=460,w1=858,w2=1460;
  const w=mix(mix(w0,w1,u),w2,v),y=195;
  term(g,'历史长度','Context length',x,112,38);
  g.tex('\\log_2 N',1690,112,30,'formula',{color:P.lightCyan,align:'right'});
  tape(g,x,y,w,53,1,sel);
  for(const [i,ww] of [w0,w1,w2].entries()){
    const X=x+ww;g.line([X,157,X,184],P.axis,1.6);
    math(g,['32K','128K','1M'][i],X,143,28,P.white,[1,focus(u),focus(v)][i]);
  }
  const pan=ease((b.frame-26)/(b.row.cues.score-26));
  const settled=ease((pan-.85)/.15);
  const gx=960,gy=420,slotW=548,destY=574,ga=focus(sel)*settled;
  // Scores, not a second copy of the cache, feed the gate. Preserve their
  // addresses as the histogram moves from the bottom of the indexer shot.
  const srcBase=337;
  for(const [j,i] of selected.entries()){
    const X=center(x,w,i),neck=gx+(j-2)*35,dest=gx+(j-2)*99;
    trace(g,[[X,srcBase],[X,srcBase+22],[gx+(j-2)*61,gy-8]],sel,P.gold,2.0,1,3.4);
    trace(g,[[neck,gy+68],[dest,destY-14]],between(b,'gather','cached'),P.gold,2,1,4);
    g.glass([dest-42,destY,84,51],P.gold,ga);
    g.tex(['j_1','j_2','\\dots','j_{K-1}','j_K'][j],dest,destY+25,25,'formula',{color:P.white,a:ga});
  }
  throat(g,gx,gy,307,ga);
  bracket(g,gx-slotW/2,gx+slotW/2,destY+74,P.gold,ga);
  g.tex('K = 2048',gx+slotW/2+41,destY+50,36,'formula',{color:P.gold,a:k,align:'left'});
  const ex=on(b,'exact',54),mixA=on(b,'mix',37);
  g.glass([gx-slotW/2,701,slotW,80],P.green,focus(ex)*settled);
  g.tex('\\text{BF16} \\cdot \\operatorname{Softmax}(z[S])\\, V[S]',gx,741,29,'formula',{color:P.white,a:focus(ex)*settled});
  g.line([gx,655,gx,693],P.green,2.2,ex,true,true);
  const arrowX=x+292,gatherY=destY+25,gather=on(b,'gather',30);
  term(g,'按需抽取','Gather',arrowX-30,gatherY,31,gather,'right');
  g.line([arrowX,gatherY,gx-slotW/2-14,gatherY],P.lightCyan,1.8,gather,true);
  g.tex('O(Kd)',gx+slotW/2+41,726,38,'formula',{color:P.green,a:mixA,align:'left'});
  math(g,'per decode mix',gx+slotW/2+41,773,26,P.white,mixA,'left');
  if(b.frame<130){
    for(const m of g.items)m.a*=(m.kind==='text'||m.kind==='tex')?ease((b.frame-26)/58):ease((b.frame-18)/83);
  }
  const sx=mix(205,x,pan),sw=mix(1498,w,pan),base=mix(769,328,pan),height=mix(151,67,pan);
  g.line([sx,base+1,sx+sw,base+1],P.axis,1.7,1,false,true);
  histogram(g,sx,sw,base,height,scores,1,1,sel);
  const X=center(sx,sw,selected[0]),bh=height*scores[selected[0]]/4.5;
  g.data([X-sw/M*.35,base-bh,sw/M*.7,bh],P.gold,1-sel);
  if(!pan){
    const a=1-ease(b.frame/26);
    term(g,'位置分数','Index scores',205,815,27,a);math(g,'j',1703,815,28,P.white,a,'right');
  }
};

export const quadratic:Draw=(g,b)=>{
  const scan=between(b,'open','quad'),quad=on(b,'quad',30),constant=on(b,'constant',46);
  const idx=between(b,'dim','tiny'),newMix=between(b,'drop','nk');
  const gx=248,gy=164,sz=256;
  causalGrid(g,gx,gy,sz,14,.12+.88*scan,P.blue);
  const pair=between(b,'order','product'),cell=sz/14;
  for(let j=0;j<11;j++){
    const hit=clamp(pair*11-j);
    g.data([gx+j*cell+1,gy+10*cell+1,cell-2,cell-2],P.lightCyan,hit);
  }
  math(g,'j',gx+sz+18,gy-13,25,P.white);math(g,'t',gx-22,gy+sz-10,27,P.white);
  term(g,'因果配对','Causal pairs',211,101,36);
  const f=focus(quad);
  g.tex('1 + 2 + \\cdots + N',670,216,40,'formula',{color:P.lightCyan,align:'left'});
  g.tex('\\frac{N(N + 1)}{2}',670,302,42,'formula',{color:P.white,a:focus(scan),align:'left'});
  g.tex('q_t \\cdot k_j',670,388,30,'formula',{color:P.lightCyan,a:on(b,'order',42),align:'left'});
  g.line([1093,296,1196,296],P.gold,2.4,f,true,true);
  g.tex('O(N^2)',1432,293,68,'formula',{color:P.gold,a:f});
  term(g,'索引扫描','Indexer scan',1432,376,29,f,'center');
  // Ideal MAC areas, same latent MLA layout on both sides (no speedup or price
  // inferred). Config: huggingface.co/deepseek-ai/DeepSeek-V3.2/blob/main/config.json
  // Full = 128 heads * (576 score + 512 value); index = 64 * 128.
  const N=32768,K=2048,pairs=N*(N+1)/2,kept=N*K-K*(K-1)/2;
  const h=208,fullW=530,y=751,xL=232,xR=1046;
  const hi=h*(64*128)/(128*(576+512)),hv=h*kept/pairs;
  term(g,'稠密','Dense MLA',xL,485,32);
  math(g,'DSA',xR,485,34,P.white,1,'left');
  math(g,'MACs  ·  N = 32K, K = 2048',1726,487,26,P.lightCyan,1,'right');
  g.data([xL,y-h,fullW,h],P.coral,.88);
  g.tex('O(N^2 d)',xL+fullW*.5,y+46,36,'formula',{color:P.white});
  g.rect([xR,y-h,fullW,h],P.axis,1.4,focus(constant),true,true);
  const iHeight=mix(h,hi,idx),vHeight=hv*newMix;
  g.data([xR,y-iHeight,fullW,iHeight],P.lightCyan,focus(constant));
  if(vHeight>.01)g.data([xR,y-iHeight-vHeight,fullW,vHeight],P.green,newMix);
  g.tex('c_i N^2',xR,800,34,'formula',{color:P.lightCyan,a:constant,align:'left'});
  g.tex('+\\; O(NKd)',xR+146,800,34,'formula',{color:P.green,a:focus(newMix),align:'left'});
};
