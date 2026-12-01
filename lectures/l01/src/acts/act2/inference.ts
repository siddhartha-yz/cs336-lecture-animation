import type {Shot} from '../../timeline';
import {Clock,Stage,P,beat,ease,mix,phase,spot,label,math,block,wire,arrow,trace,packet,tick} from './marks';

const apps=['Chat','RL Rollouts','Test-Time','Synthetic','Evals'];
function applications(g:Stage,opacity:number[],a=1){
  apps.forEach((s,i)=>{
    const x=246+i*296,alpha=a*opacity[i];
    block(g,[x,117,244,65],s,P.cyan,alpha,30);
    const cx=x+122;
    wire(g,[[cx,182],[cx,206],[960+(cx-960)*.24,242]],P.cyan,alpha*.74,2);
  });
  g.glass([773,244,374,64],P.cyan,a);
  label(g,'推理 · Inference',960,276,33,a);
}
function miniatureRoof(g:Stage,x:number,y:number,compute:boolean,on:number,a:number){
  const knee=x+177,peak=y-66;
  wire(g,[[x,y-81],[x,y],[x+346,y]],P.axis,a,1.8);
  wire(g,[[x+12,y-8],[knee,peak]],P.coral,a,3);
  wire(g,[[knee,peak],[x+341,peak]],P.green,a,3);
  const xx=compute?x+270:x+57, yy=compute?peak:mix(y-8,peak,45/165);
  g.dot(xx,yy,7,compute?P.green:P.coral,a*on,true);
}
function prefillSide(g:Stage,f:number,pre:number,parallel:number,compute:number,a=1){
  const x=258,y=466;
  label(g,'并行预填充 · Prefill',x,383,42,a*spot(pre),P.green,'left');
  for(let c=0;c<8;c++)for(let r=0;r<4;r++){
    const k=ease(pre*1.6-c*.07),xx=x+c*42;
    g.data([xx,y+29*r,37,23],P.green,a*spot(k));
  }
  const hw=x+449;
  g.glass([hw,y-7,161,126],P.green,a*spot(parallel));
  for(let r=0;r<4;r++)for(let c=0;c<4;c++)g.data([hw+17+c*33,y+6+r*26,26,19],P.green,a*spot(parallel));
  for(let r=0;r<4;r++){
    const yy=y+29*r+12;
    arrow(g,x+339,yy,hw-4,yy,P.green,a*spot(parallel),2);
    packet(g,[x+344,yy],[hw-9,yy],phase(f,93),P.lightCyan,a*parallel,8);
  }
  label(g,'Prompt',x+161,y+155,28,a*pre);
  label(g,'Tensor Cores',hw+81,y+155,26,a*parallel);
  miniatureRoof(g,x+81,757,true,compute,a*spot(pre));
  label(g,'算力受限 · Compute-bound',x+254,806,29,a*compute,P.green);
}
function decodeSide(g:Stage,f:number,dec:number,read:number,bound:number,a=1){
  const x=1051,y=466;
  label(g,'解码 · Decode',x,383,42,a*spot(dec),P.coral,'left');
  g.glass([x,y-7,203,126],P.blue,a*spot(dec));
  const t=phase(f,124);
  for(let r=0;r<4;r++)for(let c=0;c<6;c++){
    const src=read&&t<.65&&Math.floor(t/.65*6)===c;
    g.data([x+10+c*31,y+4+r*27,25,21],src?P.lightCyan:P.blue,a*spot(dec));
  }
  const core=x+448;
  for(let k=0;k<4;k++){
    const yy=y+14+k*26;
    arrow(g,x+204,yy,core-34,yy,P.blue,a*spot(read),1.9);
    if(t<.72)packet(g,[x+209,yy],[core-40,yy],t/.72,P.lightCyan,a*read,9);
  }
  g.data([core-27,y+1,17,107],P.coral,a*spot(dec));
  g.glass([core,y-7,153,126],P.coral,a*spot(dec));
  for(let r=0;r<4;r++)for(let c=0;c<4;c++)
    g.data([core+15+c*32,y+6+r*26,25,19],P.coral,a*spot(dec)*(c===0&&t>.72?1:.22));
  label(g,'HBM · Weights',x+102,y+155,27,a*read);
  label(g,'1 token',core-20,y+155,30,a*dec,P.coral);
  miniatureRoof(g,x+96,757,false,bound,a*spot(dec));
  label(g,'访存受限 · Memory-bound',x+267,806,29,a*bound,P.coral);
}
export function inference(g:Stage,b:Clock){
  const f=b.frame,appsNow=['chat','rl','test','synthetic','evals'].map(k=>spot(beat(b,k)));
  applications(g,appsNow);
  prefillSide(g,f-b.row.cues.parallel,beat(b,'prefill'),beat(b,'parallel'),beat(b,'compute'));
  decodeSide(g,f-b.row.cues.weights,beat(b,'decode'),beat(b,'weights'),beat(b,'memory'));
}

function cache(g:Stage,b:Clock,a:number){
  const x=240,y=221,n=8,c=66, cache=beat(b,'cache'),newToken=beat(b,'newtoken',112);
  label(g,'键值缓存 · KV Cache',x,142,38,a,P.cyan,'left');
  for(let r=0;r<2;r++){
    label(g,r===0?'K':'V',x+20,y+r*57+22,32,a);
    for(let i=0;i<n;i++){
      const xx=x+65+i*c, yy=y+57*r, isNew=i>4;
      const fill=isNew?ease(newToken*3-(i-5)):cache;
      g.rect([xx,yy,c-6,45],P.cyan,1.6,a*(isNew?.45:.85),true,isNew&&fill<1);
      if(fill)g.data([xx,yy,(c-6)*fill,45],isNew?P.lightCyan:P.cyan,a*fill);
    }
  }
  label(g,'t',x+65+4.5*c,y+143,28,a*cache);
  label(g,'t + 3',x+65+7.5*c,y+143,28,a*newToken,P.lightCyan);
}
function batches(g:Stage,b:Clock,a:number){
  const x=240,y=495,batch=beat(b,'batch'),active=beat(b,'requests',108),n=7,dx=74,dy=36;
  label(g,'连续批处理 · Continuous Batching',x,418,34,a*spot(batch),P.green,'left');
  const spans=[[0,4],[1,7],[4,7]],cols=[P.cyan,P.purple,P.green];
  spans.forEach(([start,end],r)=>{
    label(g,['A','B','C'][r],x+26,y+r*dy,25,a*spot(batch));
    for(let i=0;i<n;i++){
      const xx=x+72+i*dx,yy=y+r*dy-12,filled=i>=start&&i<end, lit=ease(active*9-i);
      if(filled)g.data([xx,yy,dx-5,25],cols[r],a*spot(lit)*batch);
      else g.line([xx,yy+12,xx+dx-5,yy+12],P.axis,1,a*.55,false,true);
    }
  });
  // Requests A and C exchange a slot while B is still decoding.
  const col=active>0?Math.min(6,Math.floor(active*7)):0;
  g.rect([x+70+col*dx,y-20,dx,dy*2+38],P.gold,2,a*batch,true);
  label(g,'Decode iteration',x+326,619,24,a*batch);
}
function quantization(g:Stage,b:Clock,a:number){
  const x=240,y=688,q=beat(b,'quantize',52);
  label(g,'权重量化 · Quantization',x,y,32,a*q,P.purple,'left');
  const specs=[['BF16',16,P.blue],['INT8',8,P.purple],['FP4',4,P.magenta]] as const;
  let left=x;
  specs.forEach(([s,bits,c])=>{
    const pack=ease((q-(bits===16?0:bits===8?.2:.45))/.55);
    for(let i=0;i<bits;i++){
      const yy=y+45+(1-pack)*17;
      g.data([left+i*15,yy,12,33],c,a*pack);
    }
    label(g,s,left+bits*7.5,y+110,26,a*q);
    left+=bits*15+63;
  });
}

function speculation(g:Stage,b:Clock,a:number){
  const draft=beat(b,'draft'), guesses=beat(b,'candidates',105), verify=beat(b,'verify',56),
        verdict=beat(b,'target',33),correct=beat(b,'exact',27);
  const L=965,pitch=137,cy=420,colors=[P.green,P.green,P.green,P.green,P.coral];
  label(g,'投机解码 · Speculative Decoding',L,144,38,a,P.gold,'left');
  block(g,[L,222,229,74],'Draft',P.lightCyan,a*spot(draft),39);
  math(g,'K = 5',L+5*pitch-18,257,40,a*guesses,P.lightCyan,'right');
  wire(g,[[L+114,296],[L+114,327],[L+56,327],[L+56,cy-52]],P.lightCyan,a*draft,2.7);
  const words=['the','cat','in','the','box'];
  for(let i=0;i<5;i++){
    const x=L+i*pitch, seen=ease(guesses*5.23-i), yy=cy;
    const ink=verdict>.56?colors[i]:P.lightCyan;
    g.rect([x,yy-45,115,88],P.lightCyan,1.5,a*.38,true,true);
    g.glass([x,yy-45,115,88],ink,a*seen);
    const fix=i===4?correct:0;
    if(fix)g.glass([x,yy-45,115,88],P.gold,a*fix);
    label(g,words[i],x+57,yy,33,a*seen*(1-ease(fix/.4)));
    if(fix)label(g,'hat',x+57,yy,33,a*ease((fix-.48)/.52));
    if(i<4)arrow(g,x+116,yy,x+134,yy,P.lightCyan,a*seen,2);
    if(i<4)tick(g,x+56,yy+84,P.green,a*verdict,15);
    else if(verdict){
      tick(g,x+56,yy+84,P.gold,a*correct,15);
      g.line([x+45,yy+73,x+67,yy+95],P.coral,4,a*verdict*(1-correct),false,true);
      g.line([x+67,yy+73,x+45,yy+95],P.coral,4,a*verdict*(1-correct),false,true);
    }
  }
  // One wide read, rather than a scanning cursor that would imply five target passes.
  const boxY=591;
  if(verify){
    for(let j=0;j<5;j++){
      const x=L+j*pitch+57,yy=mix(boxY-13,cy+102,verify);
      arrow(g,x,boxY-13,x,yy,P.gold,a*verify,2.6);
    }
    block(g,[L,boxY,4*pitch+115,78],'Target  ·  1 parallel pass',P.gold,a*verify,37);
  }
  label(g,'已接受 · Prefix',L,754,29,a*correct,P.green,'left');
  label(g,'box  →  hat',L+4*pitch+114,752,34,a*correct,P.gold,'right');
}
export function cacheSpeculation(g:Stage,b:Clock,table:Record<string,Shot>){
  const prev=table.systems_inference_prefill_decode, f=prev.frames+b.frame;
  const detach=beat(b,'optimize',44), enter=ease((detach-.62)/.38);
  const carry=1-ease(detach/.58);
  if(carry){
    applications(g,[1,1,1,1,1],carry);
    prefillSide(g,f-prev.cues.parallel,1,1,1,carry);
  }
  cache(g,b,enter);batches(g,b,enter);quantization(g,b,enter);
  const spec=beat(b,'speculate');
  if(spec<1)decodeSide(g,f-prev.cues.weights,1,1,1,1-ease(spec/.62));
  speculation(g,b,enter*ease((spec-.70)/.30));
}
