import {type Painter, type XY, P, mix, on, phase, label, wire, packet, bracket} from './ink';

export const ephemera:Painter=(g,b)=>{
  const f=b.frame;
  // Inspect the fused alternative, then return to the narrator's "yet running
  // them unfused". Only the eager side has a sourced numerical MFU threshold.
  const fusion=on(b,'blocks',44)*(1-on(b,'eager',36));
  const waste=(1-fusion)*(.22+.78*on(b,'unfused',48));
  const s=.4+.6*on(b,'swiglu'),r=.4+.6*on(b,'rope'),n=.4+.6*on(b,'rms');
  label(g,'Transformer',185,111,67,P.white,1,'left');
  label(g,'临时张量 · Intermediate tensors',643,118,36,P.lightCyan,1,'left');
  label(g,'SwiGLU',389,238,46,P.white,s);
  label(g,'RoPE',922,238,46,P.white,r);
  label(g,'RMSNorm',1450,238,46,P.white,n);

  // Gated unit: split x into the identity and sigmoid paths before multiplying g.
  label(g,'x',215,375,37,P.white,s);
  wire(g,[[252,375],[297,375],[297,320],[342,320]],P.green,s,3,true);
  wire(g,[[252,375],[418,375]],P.green,s,3,true);
  label(g,'σ',377,320,39,P.gold,s);
  wire(g,[[411,320],[460,320],[460,340]],P.green,s,3,true);
  label(g,'×',460,375,40,P.white,s);
  wire(g,[[501,375],[555,375]],P.green,s,3,true);label(g,'⊙ g',600,375,31,P.white,s);
  label(g,'x · σ(x) ⊙ g',403,473,34,P.white,s);

  // RoPE rotates an actual pair of coordinates, not a generic layer box.
  const cx=916,cy=403,ang=.32+on(b,'rope',70)*.70;
  wire(g,[[809,cy],[1039,cy]],P.axis,r,2,true);
  wire(g,[[cx,433],[cx,290]],P.axis,r,2,true);
  wire(g,[[cx,cy],[cx+92,cy-15]],P.lightCyan,r,3,true);
  wire(g,[[cx,cy],[cx+101*Math.cos(ang),cy-101*Math.sin(ang)]],P.green,r,4,true);
  g.path(Array.from({length:21},(_,i):XY=>[cx+52*Math.cos(.16+(ang-.16)*i/20),
    cy-52*Math.sin(.16+(ang-.16)*i/20)]),P.gold,2.5,r,true);
  label(g,'R(θ) x',922,478,34,P.white,r);

  const levels=[.35,.67,.20,.9,.56,.28,.77,.48];
  levels.forEach((v,i)=>g.data([1253+i*52,429-v*122,32,122*v],P.purple,n));
  const m=on(b,'mean',26);wire(g,[[1231,365],[1683,365]],P.gold,n*m,2,false,true);
  g.tex('x \\cdot \\operatorname{rsqrt}(\\operatorname{mean}(x^2) + \\varepsilon) \\cdot w',1450,473,28,'formula',{color:P.white,a:n,write:n});
  // Three groups of full-sized temporaries travel off chip in eager mode.
  g.glass([185,610,1535,102],P.blue);
  label(g,'HBM',222,662,40,P.white,1,'left');
  for(let j=0;j<3;j++){
    const x=[413,901,1362][j];
    wire(g,[[x,523],[x,584]],P.orange,waste,2.5,true);
    for(let k=0;k<6;k++){
      const u=phase(f,119,k/6);
      packet(g,[[x-40+(k%3)*40,521],[x-40+(k%3)*40,590]],u,P.orange,waste,18,10);
    }
    for(let i=0;i<7;i++){
      const X=x-57+i*38;
      g.rect([X,641,28,40],P.blue,1.4,.7,true);
      const a=(.65+.35*Math.sin(f/34+i+j)**2)*waste;
      g.data([X,641,28,40],P.orange,a);
    }
    wire(g,[[x-101,552],[x-101,532],[x+99,532],[x+99,552]],P.green,fusion,2.8);
  }
  label(g,'MFU',185,793,41,P.white,1,'left');
  const barX=344,barW=433;
  g.rect([barX,776,barW,30],P.lightCyan,1.5,1,true);
  g.data([barX,776,barW*.44,30],P.coral,1-fusion);
  g.data([barX,776,barW*.44,30],P.green,fusion);
  // The comparison gives a direction, not a measured fused MFU.
  for(let i=0;i<3;i++){
    const u=phase(f,122,i/3),xx=barX+barW*(.48+.43*u);
    wire(g,[[xx,783],[xx+11,791],[xx,799]],P.green,fusion*Math.sin(Math.PI*u),2.7);
  }
  label(g,'< 0.45',811,792,48,P.coral,(1-fusion)*on(b,'mfu',14),'left','math','number');
  label(g,'↑',816,792,45,P.green,fusion,'left');
  label(g,'逐算子 · Eager',1694,792,32,P.coral,1-fusion,'right');
  label(g,'片上融合 · Fused',1694,792,32,P.green,fusion,'right');
};

export const axes:Painter=(g,b)=>{
  const v=on(b,'vertical',52),parallel=on(b,'parallel',45),join=on(b,'wide',62);
  const hi=.25+.75*parallel;
  label(g,'纵向融合 · Vertical fusion',185,123,48,P.lightCyan,1,'left');
  label(g,'横向融合 · Horizontal fusion',965,123,48,P.gold,.48+.52*parallel,'left');
  // The same serial structure fits the trigonometric branch and a local
  // normalization chain. Show the chain being narrated before its second use.
  const norm=on(b,'parallel',30);
  label(g,'Producer → consumer',185,210,32,P.white,1,'left');
  g.glass([283,262,236,452],P.cyan,v);
  const nodes=['sin','square','add'],rms=['x²','mean','rsqrt'];
  label(g,'x',402,307,40,P.white);
  const ys=[408,529,650];
  for(let i=0;i<3;i++){
    const y=ys[i],active=on(b,['sin','square','add'][i]);
    wire(g,[[402,(i?ys[i-1]:307)+41],[402,y-42]],P.cyan,.65+.35*active,3,true);
    label(g,nodes[i],402,y,38,P.white,1-norm);
    label(g,rms[i],402,y,39,P.white,norm);
    if(i<2){
      const spill:XY[]=[[551,y],[704,y],[704,y+34]];
      wire(g,spill,P.coral,(1-v)*.96,2.8,true);
      g.data([679,y+56,49,23],P.orange,1-v);
    }
  }
  // Only the final value is materialized in both executions.
  const final=.88*(1-v);
  wire(g,[[402,695],[402,734]],P.green,final,3,true);
  g.data([377,757,50,23],P.green,final);
  label(g,'HBM',704,311,29,P.coral,1-v);
  label(g,'寄存器 · Registers',400,790,34,P.white,v);
  // h is re-read over the three panels until their matrix columns are welded.
  const read=on(b,'once',32),a=hi;
  const initial=[1017,1281,1545],packed=[1119,1276,1433],w=157;
  const mats=['Wq','Wk','Wv'],ink=[P.blue,P.green,P.purple] as const;
  for(let j=0;j<3;j++){
    const x=mix(initial[j],packed[j],join),mid=x+w/2,top=440;
    const from=1-join;
    label(g,'h',mid,273,45,P.white,from*a);
    wire(g,[[mid,310],[mid,407]],P.lightCyan,from*a,3,true);
    g.glass([x,top,w,192],ink[j],a);
    // These are adjacent column blocks of one wide weight matrix, not a sum.
    for(let k=1;k<5;k++)wire(g,[[x+w*k/5,top],[x+w*k/5,top+192]],ink[j],.68*a,1.3);
    for(let k=1;k<6;k++)wire(g,[[x,top+k*32],[x+w,top+k*32]],ink[j],.68*a,1.3);
    label(g,mats[j],mid,677,35,P.white,a);
  }
  const mid=1354;
  label(g,'h',mid,247,45,P.white,join);
  for(let i=0;i<8;i++)g.data([mid-122+31*i,294,27,22],P.blue,join);
  wire(g,[[mid,340],[mid,406]],P.cyan,join,3,true);
  g.rect([1119-9,431,3*w+18,210],P.gold,3,join,true);
  bracket(g,1119,1590,721,P.gold,join);
  label(g,'Wqkv',mid,779,42,P.gold,join);
  label(g,'1 × read(h)',mid+65,365,30,P.lightCyan,read,'left');
};
