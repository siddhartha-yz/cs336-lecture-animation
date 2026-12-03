import {Stage,Clock,P,F,span,clamp,ease,mix,term,txt,credit,solid,hBrace,flight} from './ink';

function layerIntro(g:Stage,b:Clock,a:number) {
  if(a<=0)return;
  const xs=[508,734,960,1186,1412],ys=[291,404,517,630];
  const exec=span(b,'executes','stream'),gather=F(b,'stream',64);
  txt(g,'GPU',266,241,30,P.lightCyan,a);
  xs.forEach((x,c)=>txt(g,['0','1','l','…','L − 1'][c],x+59,241,32,P.white,a));
  ys.forEach((y,r)=>{
    txt(g,'Rank '+r,329,y+38,33,P.white,a,'right');
    xs.forEach((x,c)=>{
      const lit=ease((exec*5.8-c)/.8);
      g.rect([x,y,118,68],P.cyan,1.7,a*.66,true);
      solid(g,x+r*118/4,y,118/4,68,P.cyan,a);
      if(c===2){
        g.glass([x,y,118,68],P.cyan,gather*a);
        g.rect([x-7,y-7,132,82],P.gold,2,gather*a,true);
      }
      if(c<4)g.line([x+137,y+34,x+206,y+34],P.lightCyan,2,a*(.25+.75*lit),true,true);
    });
  });
  hBrace(g,xs[0],xs[4]+118,764,-14,P.lightCyan,a);
  term(g,'全模型','All layers',1018,814,30,a,'center');
}

function frameOfLayer(g:Stage,x:number,y:number,assembled:number,grad:number,free:number,a:number) {
  const w=148,h=57;
  for(let k=0;k<4;k++){
    const dx=x+k*w/4;
    g.rect([dx,y,w/4-1,h],P.cyan,1.35,a*.51*(1-free),true);
    g.rect([dx,y,w/4-1,h],P.cyan,1.35,a*.66*free,true,true);
    solid(g,dx,y,w/4-1,h,P.cyan,a*(k===0?1:assembled));
    if(grad>0)solid(g,dx,y+h+8,w/4-1,10,P.orange,a*grad);
  }
}

export function lifetime(g:Stage,b:Clock) {
  const open=F(b,'layer',43,15),a=1-F(b,'layer',29,-18);
  const gf=F(b,'gatherF',44),fw=F(b,'forward',40),ff=F(b,'freeF',46);
  const gb=F(b,'gatherB',46),bw=F(b,'grad',23),rs=F(b,'scatter',47),fb=F(b,'freeB',49);
  const sum=F(b,'sum',44),total=F(b,'third',26),ratio=F(b,'ratio',24);
  term(g,'按需取权重','FSDP',183,126,49);
  txt(g,'W',1697,126,43,P.lightCyan,open,'right');
  txt(g,'l',1702,141,24,P.lightCyan,open,'left');
  layerIntro(g,b,a);
  // Pull the selected layer of rank 0 out of the matrix and move its owned
  // shard to the first gather port; the read direction changes, the object does not.
  const carry=(1-a)*(1-open),move=F(b,'layer',62,-20);
  if(carry>0){
    const x=mix(960,479,move),y=mix(291,241,move),w=mix(118,148,move),h=mix(68,57,move);
    g.rect([x,y,w,h],P.cyan,1.6,carry,true);
    solid(g,x,y,w/4,h,P.cyan,carry);
  }
  if(open<=0)return;
  const xs=[479,824,1169,1514],yF=241,yB=552,ww=148;
  term(g,'前向','Forward',189,yF+29,32,open);
  term(g,'反向','Backward',189,yB+29,32,open);
  for(const [y,stops] of [[yF,3],[yB,4]] as const) {
    for(let i=0;i<stops-1;i++){
      const strength=y===yF?[fw,ff][i]:[bw,rs,fb][i];
      g.line([xs[i]+ww+23,y+28,xs[i+1]-22,y+28],P.axis,2,open,true,true);
      const t=strength;
      flight(g,[xs[i]+ww+22,y+28],[xs[i+1]-22,y+28],t,
        y===yB&&i===1?P.orange:P.lightCyan,open,0,6);
    }
  }
  const label=(s:string,x:number,y:number,c:string,t:number)=>{
    txt(g,s,x+ww/2,y,30,c,open*(.30+.70*t));
  };
  const node=(x:number,y:number,assembled:number,grad:number,free:number,t:number)=>
    frameOfLayer(g,x,y,assembled,grad,free,open*(.31+.69*t));
  node(xs[0],yF,gf,0,0,gf);
  node(xs[1],yF,fw,0,0,fw);
  node(xs[2],yF,gf*(1-ff),0,ff,ff);
  label('All-Gather',xs[0],yF+101,P.cyan,gf);
  solid(g,xs[1],yF+65,ww,11,P.green,fw);
  label('Forward(l)',xs[1],yF+101,P.white,fw);
  label('Free',xs[2],yF+101,P.lightCyan,ff);
  node(xs[0],yB,gb,0,0,gb);
  node(xs[1],yB,bw,bw,0,bw);
  // The reduction transfers gradients; full weights survive until the last free.
  node(xs[2],yB,rs,0,0,rs);
  for(let k=0;k<4;k++)solid(g,xs[2]+k*ww/4,yB+65,ww/4-1,10,P.orange,open*rs*(k===0?1:1-rs));
  node(xs[3],yB,gb*(1-fb),0,fb,fb);
  label('All-Gather',xs[0],yB+108,P.cyan,gb);
  label('Backward(l)',xs[1],yB+108,P.white,bw);
  label('Reduce-Scatter',xs[2],yB+108,P.orange,rs);
  label('Free',xs[3],yB+108,P.lightCyan,fb);
  txt(g,'L × (Ψ / L) = Ψ',454,761,47,P.white,sum);
  const tx=853,tw=144,sep=12;
  [P.cyan,P.cyan,P.orange].forEach((c,k)=>{
    const p=k===2?F(b,'third',22):F(b,'twice',30,k*7);
    solid(g,tx+k*(tw+sep),731,tw,34,c,p);
    txt(g,k===2?'RS':'AG',tx+k*(tw+sep)+tw/2,805,27,c,p);
  });
  txt(g,'=   3Ψ',1492,746,64,P.gold,total);
  txt(g,'1.5× DDP',1500,821,33,P.white,ratio);
}

// Three equal layers: start with the blocking schedule, then move two
// all-gathers into the preceding matmuls. AG0 remains on the critical path.
export function prefetch(g:Stage,b:Clock) {
  const split=F(b,'dispatch',68),p1=span(b,'prefetch','first'),p2=span(b,'second','compare');
  const inequality=F(b,'compare',48),hidden=F(b,'hide',50),mfu=F(b,'mfu',34);
  const start=406,G=140,C=302,serial=3*(C+G),end0=start+serial;
  const x0=start+G,x1=x0+C+(1-p1)*G,x2=x1+C+(1-p2)*G;
  const comp=[x0,x1,x2],comm=[start,x1-G,x2-G];
  const cy=308,ny=553,h=95;
  term(g,'异步预取','FSDP prefetch',183,126,49);
  txt(g,'3Ψ',1692,130,43,P.lightCyan,F(b,'traffic',25),'right');
  const cBright=.5+.5*F(b,'compute',40),nBright=.48+.52*F(b,'network',40);
  txt(g,'GPU',320,cy+10,24,P.white,1,'right');
  term(g,'计算','Compute',363,cy+67,30,1,'right');
  txt(g,'GPU',320,ny+10,24,P.white,1,'right');
  term(g,'通信','Comm',363,ny+67,30,1,'right');
  g.line([start,cy+h+10,end0+22,cy+h+10],P.axis,1.7,1,true,true);
  g.line([start,ny+h+10,end0+22,ny+h+10],P.axis,1.7,1,true,true);
  // Hatched startup has no computation. It is never silently hidden by a blue block.
  for(let x=start+9;x<start+G-9;x+=17)
    g.line([x,cy+h-7,x+13,cy+h-26],P.axis,1.4,1);
  hBrace(g,start,start+G,cy-21,11,P.gold,split);
  txt(g,'Startup',start+G/2,cy-66,27,P.gold,split);
  for(let j=0;j<3;j++){
    solid(g,comp[j],cy,C-2,h,P.green,cBright);
    solid(g,comm[j],ny,G-2,h,P.cyan,nBright);
    txt(g,'Fwd '+j,comp[j]+C/2,cy-48,34,P.white,cBright);
    txt(g,'AG '+j,comm[j]+G/2,ny+h+54,31,P.lightCyan,nBright);
    // The dependency runs from AG j's right edge to Fwd j's left edge.
    const boundary=comm[j]+G,amount=j===0?split:j===1?p1:p2;
    g.line([boundary,ny-11,boundary,cy+h+20],P.lightCyan,1.6,.2+.62*amount,true,true,true);
  }
  // One moving playhead shows which two intervals actually run together.
  const t=span(b,'matmul','hide'),end=x2+C,head=mix(start,end,t);
  const headA=F(b,'matmul',32)*(1-hidden);
  g.line([head,cy-10,head,ny+h+5],P.gold,2,headA,false,true);
  g.dot(head,cy-10,4.5,P.gold,headA);
  const saved=end0-end;
  if(saved>0)hBrace(g,end+1,end0,cy+135,-14,P.gold,hidden);
  txt(g,'2T(AG)',end+saved/2,cy+180,30,P.gold,hidden);
  txt(g,'T(comp) ≥ T(AG)',724,775,40,P.white,inequality);
  term(g,'利用率','MFU ≈ single-GPU MFU',1376,775,33,mfu,'center',P.green);
  credit(g,'Zhao et al., 2023',F(b,'fsdp',30));
}
