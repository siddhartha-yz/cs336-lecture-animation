import {P, type Scene, type Stage, type Pt, label, mono, math, on, ramp, mix, mesh, trace, measure} from './ink';
import {distanceTime as time} from './observations';

export const distances:Scene=(g,b)=>{
  mono(g,'torch.cdist(a, b)',189,114,45,P.white,1,'left');
  const pair=on(b,'pairs',30),vec=on(b,'vector'),prof=on(b,'profile',34),expand=on(b,'expand',25);
  // D[i,j] selects exactly one row from each point set. The cells represent
  // vector addresses, not fabricated coordinates of 2048-dimensional vectors.
  const ax=190,bx=475,rx=925,sy=286,sw=208,sh=216,n=6;
  const ri=1+on(b,'pairs',65)+on(b,'pairLoop',46);
  const cj=1+on(b,'vector',64);
  for (const [x,name,idx,ink] of [[ax,'A',ri,P.cyan],[bx,'B',cj,P.purple]] as const){
    label(g,name,x,222,49,ink,1,'left');
    mesh(g,[x,sy,sw,sh],8,n,ink);
    g.glass([x,sy+idx*sh/n,sw,sh/n],ink,.92);
    mono(g,name==='A'?'a = A[i, :]':'b = B[j, :]',x+sw/2,551,26,P.white,pair);
  }
  trace(g,[[714,sy+sh/2],[890,sy+sh/2]],pair,P.white,2.5,1,true);
  mono(g,'D[i, j]',rx,222,37,P.white,1,'left');
  mesh(g,[rx,sy,sh,sh],n,n,P.lightCyan);
  g.glass([rx,sy+ri*sh/n,sh,sh/n],P.cyan,.80);
  g.glass([rx+cj*sh/n,sy,sh/n,sh],P.purple,.80);
  g.data([rx+cj*sh/n,sy+ri*sh/n,sh/n,sh/n],P.gold,pair);
  const dim=vec*(1-prof);
  measure(g,ax,ax+sw,634,P.cyan,dim);measure(g,bx,bx+sw,634,P.purple,dim);
  math(g,'2048',ax+sw/2,691,38,P.lightCyan,dim);
  math(g,'2048',bx+sw/2,691,38,P.purple,dim);
  const eqX=1238;
  label(g,'欧氏距离 · Euclidean',eqX,223,30,P.white,pair,'left');
  g.tex('\\|a - b\\|^2',eqX,310,48,'formula',{color:P.white,a:pair,align:'left',write:pair});
  g.tex('= \\|a\\|^2',eqX,407,38,'formula',{color:P.cyan,a:expand,align:'left'});
  g.tex('+ \\|b\\|^2',eqX+177,407,38,'formula',{color:P.purple,a:on(b,'normB'),align:'left'});
  g.tex('- 2\\, a b^\\top',eqX+52,501,42,'formula',{color:P.green,a:on(b,'inner'),align:'left',write:on(b,'inner',42)});
  const barX=189,barW=1542,barY=673,barH=68;
  mono(g,'Self CUDA  /  A100',barX,599,28,P.white,prof,'left');
  math(g,'440.121 µs',barX+barW,599,34,P.white,prof,'right');
  const pre=barW*(time.pow+time.sum)/time.total, mm=barW*time.mm/time.total;
  const post=barW-pre-mm;
  // A100 times sum to one device interval; the trace's inclusive aten::cdist /
  // aten::matmul rows must not be added to their children.
  g.rect([barX,barY,barW,barH],P.blue,2,prof,true);
  const gm=on(b,'gemm',26),aux=on(b,'norm',19);
  g.data([barX+pre,barY,Math.max(.01,mm*gm),barH],P.green,gm);
  g.data([barX,barY,pre,barH],P.cyan,aux);
  g.data([barX+pre+mm,barY,post,barH],P.blue,on(b,'copy'));
  mono(g,'pow / sum',barX+pre/2,789,22,P.lightCyan,aux);
  mono(g,'GEMM  ·  78.10%',barX+pre+mm/2,789,35,P.green,gm);
  mono(g,'copy / …',barX+barW-post/2,789,24,P.cyan,on(b,'copy'));
};

function packet(g:Stage, points:[Pt,Pt,Pt], u:number, color:string){
  if(u<=0||u>=1)return;
  const [a,k,z]=points,d0=Math.hypot(k[0]-a[0],k[1]-a[1]),d1=Math.hypot(z[0]-k[0],z[1]-k[1]);
  const d=u*(d0+d1),[from,to,v]=d<=d0?[a,k,d/d0] as const:[k,z,(d-d0)/d1] as const;
  const x=mix(from[0],to[0],v),y=mix(from[1],to[1],v);
  g.data([x-11,y-8,22,16],color,Math.min(1,u*12,(1-u)*12));
}
export const wall:Scene=(g,b)=>{
  const first=on(b,'gelu'),compare=on(b,'softmax'),single=on(b,'single',25),sum=on(b,'argument',21),two=on(b,'twice');
  const write=on(b,'write',56),read=on(b,'read',70);
  [0,1].forEach(i=>{
    const x=174+i*811,ink=i?P.purple:P.green;
    const name=i?'F.softmax(a + b, dim=-1)':'F.gelu(a + b)';
    const base=i?.25+.75*compare:.61+.39*first;
    mono(g,name,x,135,34,P.white,base,'left');
    const x0=x+7,x1=x+375,by=314,hh=98,w0=262,w1=335;
    const xc0=x0+w0/2,xc1=x1+w1/2,wx=x+319,hy=603;
    // Two kernels on chip; their only connection is the intermediate below.
    g.glass([x0,by,w0,hh],P.cyan,base*(.26+.74*sum));
    g.glass([x1,by,w1,hh],ink,base*(.38+.62*single));
    mono(g,'CUDAFunctor_add',xc0,by+hh/2,23,P.white,base*(.55+.45*sum));
    mono(g,i?'cunn_SoftMaxForward':'GeluCUDAKernelImpl',xc1,by+hh/2,24,P.white,base);
    label(g,'SM',x0,by-56,27,P.gloss,base,'left');
    const border=base*two;
    g.line([wx,by-46,wx,hy-35],P.coral,5,border,false,true);
    g.line([wx+7,by-46,wx+7,hy-35],P.coral,1.6,border*.7);
    const busY=hy+42,memL=x+278,memR=memL+5*28-7;
    g.glass([x0,hy,w1+w0+106,84],P.blue,base);
    mono(g,'HBM',x0+24,busY,29,P.white,base,'left');
    const toBuffer:[Pt,Pt,Pt]=[[xc0,by+hh+19],[xc0,busY],[memL-22,busY]];
    const fromBuffer:[Pt,Pt,Pt]=[[memR+22,busY],[xc1,busY],[xc1,by+hh+19]];
    const d=on(b,'add',65),q=on(b,i?'readSoftmax':'readGelu',50);
    trace(g,toBuffer,d,P.cyan,3,base,true);
    trace(g,fromBuffer,q,ink,3,base,true);
    mono(g,'write',xc0-42,507,24,P.lightCyan,d,'right');
    mono(g,'read',xc1+42,507,24,ink,q,'left');
    packet(g,toBuffer,write,P.cyan);
    packet(g,fromBuffer,read,ink);
    // Both routes meet the same five cells. Reading does not create a
    // second HBM buffer or recolor the intermediate as an activation result.
    for(let j=0;j<5;j++){
      const cell: [number,number,number,number]=[memL+j*28,busY-15,21,30];
      g.rect(cell,P.cyan,1.4,sum*.65);
      g.data(cell,P.cyan,ramp(b.frame,b.row.cues.write+34+j*5,13));
    }
    measure(g,x0+23,x1+w1-23,739,P.coral,two);
  });
  label(g,'算子边界 · HBM round-trip',961,807,39,P.coral,two);
};
