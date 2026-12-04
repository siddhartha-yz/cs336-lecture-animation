import {Stage,Clock,P,F,span,ease,mix,term,txt,solid,hBrace,vBrace,fracRank,credit,
  flight,type Point} from './ink';

export function criticalBatch(g:Stage,b:Clock) {
  const rank=F(b,'ranks',41),add=span(b,'sample','push'),cross=F(b,'critical',40);
  const extra=span(b,'critical','diminishing'),tail=span(b,'diminishing','stop');
  const early=span(b,'fsdp','critical');
  term(g,'批大小','Global batch',183,126,49);
  // Each additional row needs a distinct example even at the smallest local
  // batch. The 10k example labels this allocation, not an invented critical B.
  const rx=310,ex=479,ys=[303,398,493,588];
  txt(g,'FSDP',rx+22,221,32,P.lightCyan);
  txt(g,'b = 1',ex+58,221,35,P.green,F(b,'sample',25));
  ys.forEach((y,i)=>{
    txt(g,'GPU '+i,rx-28,y+21,28,P.white,1,'right');
    g.rect([rx,y,88,42],P.cyan,1.5,1,true);
    solid(g,rx+i*22,y,22,42,P.cyan);
    g.line([ex-19,y+21,rx+105,y+21],P.axis,1.5,rank,true,true);
    const a=F(b,'sample',28,i*21);
    g.glass([ex,y-6,111,54],P.green,a);
    txt(g,['x₀','x₁','x₂','x₃'][i],ex+55.5,y+21,30,P.white,a);
  });
  hBrace(g,rx,ex+111,682,-13,P.green,rank);
  txt(g,'B ≥ N',410,734,39,P.white,F(b,'budget',26));
  txt(g,'d',467,749,23,P.white,F(b,'budget',26));
  txt(g,'10,000 GPUs → B ≥ 10,000',425,811,29,P.green,add);
  const x0=815,y0=672,w=855,h=383,k=.45;
  const xy=(u:number):Point=>[x0+w*u,y0-h*(u<=k?1.55*u:
    1.55*k+.284*(1-Math.exp(-(u-k)*1.55/.284)))];
  g.line([x0,y0,x0,226],P.axis,2.1,1,true,true);
  g.line([x0,y0,x0+w+41,y0],P.axis,2.1,1,true,true);
  term(g,'单步收益','Progress / step',x0,180,32);
  txt(g,'Global batch, B',x0+w+38,y0+48,32,P.white,1,'right');
  // A common tangent at the join: the marginal return rolls off continuously.
  const uEnd=k*early+.29*extra+.26*tail;
  function trace(lo:number,hi:number,c:string,a:number){
    if(hi<=lo)return;
    const pts:Point[]=Array.from({length:45},(_,i)=>xy(mix(lo,hi,i/44)));
    g.path(pts,c,4,a,true);
  }
  const kx=xy(k)[0];
  g.line([kx,274,kx,y0],P.gold,1.8,cross,false,true,true);
  term(g,'临界批大小','Critical batch size',kx,235,30,cross,'center',P.gold,cross);
  trace(0,Math.min(k,uEnd),P.green,1);
  trace(k,uEnd,P.coral,1);
  const [px,py]=xy(uEnd);
  g.dot(px,py,7.5,P.gold,.5+.5*early,true);
  // Equal horizontal increments, unequal gains. The second growth marker
  // nearly closes as the red trajectory approaches its plateau.
  const compare=F(b,'sequential',38);
  for(const [u0,u1,c] of [[.16,.29,P.green],[.81,.94,P.coral]] as const) {
    const [x,y]=xy(u0),[X,Y]=xy(u1);
    g.path([[x,y],[X,y],[X,Y]],c,1.8,compare,true,true);
    g.dot(x,y,4.5,c,compare,true);g.dot(X,Y,4.5,c,compare,true);
  }
  credit(g,'McCandlish et al., 2018');
}

export function activationWall(g:Stage,b:Clock) {
  const stat=F(b,'shard',58),layer=F(b,'forward',56);
  const first=F(b,'activation',94),saved=span(b,'saved','backward');
  const cap=F(b,'capacity',38),model=span(b,'model','pipeline'),pp=F(b,'pipeline',36);
  term(g,'激活显存','Activation memory',183,126,49);
  const x=369,w=238,base=684,ceiling=351,stateH=19,dh=48;
  // The three little model-state bands stay put while retained forward
  // activations grow with *local* b, sequence length, width and depth.
  g.rect([x-12,ceiling,w+24,base-ceiling+10],P.lightCyan,1.8,1,true);
  let sy=base;
  for(const [n,c] of [[2,P.cyan],[2,P.orange],[12,P.green]] as const){
    const h=stateH*n/16;sy-=h;solid(g,x,sy,w,h,c,.52+.48*stat);
  }
  const rise=.21*first+.79*saved;
  for(let i=0;i<9;i++){
    const u=ease((9*rise-i)/1.0),bh=dh*u;
    solid(g,x,base-stateH-dh*i-bh,w,bh,P.coral);
  }
  // Keep the ceiling legible even after a bar exceeds it.
  g.line([x-142,ceiling,x-21,ceiling],P.coral,2.6,1,false,true,true);
  g.line([x+w+21,ceiling,x+w+113,ceiling],P.coral,2.6,1,false,true,true);
  txt(g,'HBM',x-86,ceiling-34,28,P.coral);
  txt(g,'O(b S H L)',492,191,41,P.coral,first);
  vBrace(g,x-47,base-stateH,base,16,P.gold,stat);
  fracRank(g,'16Ψ',246,base-8,30,80,P.gold,stat);
  txt(g,'b = local batch',492,764,30,P.white,layer);
  const xg=799,gap=54,ww=171,yy=416,hh=176;
  const ordinal=['0','1','2','3'],sub=['₀','₁','₂','₃'];
  term(g,'流水线并行','Pipeline parallelism',1245,232,39,pp,'center',P.lightCyan,pp);
  txt(g,'FSDP  ·  GPU r',1248,286,36,P.white,1-model);
  g.rect([xg-23,yy-35,4*ww+3*gap+46,hh+70],P.lightCyan,1.7,1-model,true);
  const headed=span(b,'forward','backward');
  for(let j=0;j<4;j++){
    const left=xg+(ww+gap)*j,cx=left+ww/2;
    g.rect([left,yy,ww,hh],P.lightCyan,1.8,model,true);
    const wx=left+30,wy=yy+95;
    const weightW=(ww-60)/4, active=headed*4.9-j;
    const gather=ease(active/.4)*ease((1.15-active)/.36);
    for(let l=0;l<4;l++){
      g.rect([wx+weightW*l,wy,weightW-1,44],P.cyan,1.2,.48,true);
      solid(g,wx+weightW*l,wy,weightW-1,44,P.cyan,l===0?1:mix(gather,1,model));
    }
    txt(g,'W'+sub[j],cx,wy-38,35);
    const run=ease((headed*5-j)/1.25)*(1-model);
    g.line([left+37,yy+hh+12,left+ww-37,yy+hh+12],P.green,3,run,false,true);
    txt(g,'GPU '+ordinal[j],cx,yy+hh+54,29,P.white,model);
    if(j<3){
      const mid=left+ww+gap/2,flyY=yy+42;
      g.line([left+ww+4,flyY,left+ww+gap-5,flyY],P.lightCyan,2.7,model,true,true);
      txt(g,'h'+sub[j+1],mid,yy-37,32,P.lightCyan,model);
      // The output of Wⱼ is the input of Wⱼ₊₁. Only the activation crosses.
      const u=(b.frame-b.row.cues.model-24-j*37)/110;
      flight(g,[left+ww-22,flyY],[left+ww+gap+22,flyY],u,P.lightCyan,model,0,7);
      const v=(b.frame-b.row.cues.pipeline-j*25)/70;
      flight(g,[left+ww-22,flyY],[left+ww+gap+22,flyY],v,P.lightCyan,pp,0,7);
    }
  }
  hBrace(g,xg,xg+4*ww+3*gap,701,-16,P.lightCyan,cap);
  term(g,'传递激活','Pass activations',1245,766,34,pp,'center',P.lightCyan);
}
