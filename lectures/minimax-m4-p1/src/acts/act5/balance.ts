import {Stage, Clock, P, ink, on, off, between, mix, heading, block, rail, readout} from './kit';

// The three views share a scale and the same work. B is one large image,
// A holds two smaller images. Their pixel heights are illustrative patch costs.
export function balance(g:Stage,b:Clock) {
  const a=b.intro(.4);
  heading(g,'Balancing the visual batch','整样本、图像与词元的级联均衡','Fig. 8',a);
  const unit=20, base=675, gap=89;
  const phases=[a,on(b,'images'),on(b,'token')];
  const origins=[223,759,1295];
  for(let tier=0;tier<3;tier++) {
    const x=origins[tier], alpha=phases[tier];
    ink(g,['1   DP level','2   Image level','3   Token level'][tier],x+164,266,33,alpha*(tier===0?on(b,'dp'):1));
    const caption=['元数据分配整样本','最小堆 LPT','虚拟上下文并行'][tier];
    ink(g,caption,x+164,327,25,alpha*on(b,['metadata','lpt','virtual'][tier]),P.gloss);
    g.line([x-18,base,x-18,349],P.axis,2,alpha,true,true);
    g.line([x-18,base,x+3*gap+76,base],P.gloss,2,alpha,false,true);
    g.line([x-18,base-4*unit,x+3*gap+76,base-4*unit],P.axis,2,alpha*on(b,'cascade'),false,true,true);
    for(let r=0;r<4;r++) ink(g,String(r),x+28+r*gap,base+43,24,alpha,P.gloss);
    if(tier<2) ink(g,'Rank',x+164,770,24,alpha,P.gloss);
    else {
      ink(g,'ViT-CP = 2',x+74,770,24,on(b,'cp'),P.purple);
      ink(g,'No CP',x+254,770,24,on(b,'static'),P.green);
    }
    const put=(rank:number,levels:number,height:number,color:string,op:number)=>{
      g.data([x+gap*rank,base-(levels+height)*unit,56,height*unit-3],color,alpha*op);
    };
    const huge=on(b,'huge');
    if(tier===0) ink(g,'Rank 0 stalls peers',x+165,268,29,on(b,'stall')*off(b,'dp'),P.coral);
    if(tier===0) {
      const move=between(b,'assign','metadata');
      put(0,0,8,P.purple,huge);
      // The multi-image sample travels as a unit before loading.
      put(move,8*(1-move),4,P.green,huge);
      put(move,8*(1-move)+4,4,P.green,huge);
    } else if(tier===1) {
      put(0,0,8,P.purple,1);
      const move=between(b,'images','lpt');
      put(mix(1,2,move),0,4,P.green,1);
      put(mix(1,3,move),4*(1-move),4,P.green,1);
    } else {
      const split=on(b,'threshold',49);
      put(0,0,4,P.purple,1);
      put(split,4*(1-split),4,P.purple,1);
      put(2,0,4,P.green,1);
      put(3,0,4,P.green,1);
    }
  }
  ink(g,'B · 巨图',295,831,25,on(b,'huge'),P.purple);
  ink(g,'A · 多图',505,831,25,on(b,'huge'),P.green);
  ink(g,'Cost ≈ p + α·p²',925,831,29,on(b,'quadratic'),P.lightCyan);
  ink(g,'max / mean > 1.5',1417,831,28,on(b,'max'),P.gold);
  g.line([1589,831,1618,831],P.gloss,2,on(b,'max'),false,true,true);
  ink(g,'mean',1675,831,24,on(b,'max'),P.gloss);
  g.data([198,822,18,18],P.purple,on(b,'huge'));
  g.data([412,822,18,18],P.green,on(b,'huge'));
  // Rotating tie break among equally empty ranks, before the image-level pass.
  const rotation=on(b,'rotate')*off(b,'images');
  g.line([374,503,510,503],P.gold,2,rotation,true);
  ink(g,'跨节点轮转',450,451,24,rotation,P.gold);
}

export function branchOverlap(g:Stage,b:Clock) {
  const a=b.intro(.4), intro=off(b,'fig');
  heading(g,'MagiSparse context parallelism','无填充的上下文并行','Fig. 9',a);
  const magi=on(b,'magi')*intro;
  ink(g,'MagiAttention',420,350,32,on(b,'base')*intro);
  g.line([426,398,426,475],P.axis,2,magi,true);
  block(g,265,507,322,90,'MagiSparse',P.cyan,magi,31);
  const nodes=[['Index','index',P.purple],['Sparse attention','sparse',P.cyan],['KL','kl',P.gold]];
  nodes.forEach(([s,c,col],i)=>{
    const x=760+i*325, v=on(b,c)*intro;
    block(g,x,507,260,90,s,col,v);
    g.line([x-(i===0?134:52),552,x-22,552],P.axis,2,v,true);
  });
  ink(g,'1M context',960,307,31,on(b,'context')*intro,P.lightCyan);
  ink(g,'Balanced CP',570,747,27,on(b,'balanced')*intro,P.green);
  ink(g,'Topology-aware collectives',1450,747,25,on(b,'topology')*intro,P.gloss);
  readout(g,'Padding tokens = 0',747,on(b,'zero')*intro,P.green);
  const fig=on(b,'fig'), f=on(b,'forward'), bw=on(b,'backward');
  ink(g,'Forward',231,278,33,fig,P.white,'left');
  ink(g,'Backward',231,547,33,bw,P.white,'left');
  const x=482,w=1195;
  function pair(y:number,s:number,e:number,compute:string,transfer:string,c:string,d:string,v:number, computeAlpha=v) {
    const left=x+w*s,width=w*(e-s)-10;
    block(g,left,y,width,66,compute,c,computeAlpha,26);
    block(g,left,y+78,width,66,transfer,d,v,25);
  }
  for(const [y,v] of [[329,f],[598,bw]]) {
    ink(g,'Compute',450,y+33,25,v,P.gloss,'right');
    ink(g,'Transfer',450,y+111,25,v,P.gloss,'right');
    rail(g,x,1684,y+161,v);
  }
  // First the local projection covers remote index keys, then their roles reverse.
  pair(329,0,.5,'Main Q/K/V projection','Index K exchange',P.blue,P.purple,on(b,'ik'),on(b,'main'));
  pair(329,.5,1,'Index scoring + TopK','Main KV exchange',P.purple,P.blue,on(b,'kv'),on(b,'score'));
  g.line([x,299,x+w,299],P.axis,1,on(b,'local'),false,true);
  g.line([x+w*.5,402,x+w-10,402],P.purple,2,on(b,'topk'));
  pair(598,0,.25,'Main recompute','Index K exchange',P.blue,P.purple,on(b,'history'));
  pair(598,.25,.5,'Index recompute','Main KV exchange',P.purple,P.blue,on(b,'history'));
  pair(598,.5,.75,'Main backward','Index dK reduce',P.blue,P.purple,on(b,'dk'));
  pair(598,.75,1,'Index backward','Main dKV reduce',P.purple,P.blue,on(b,'dkv'));
  readout(g,'远端历史交换与梯度归约藏在对侧计算下方',829,on(b,'overlap'),P.lightCyan);
}
