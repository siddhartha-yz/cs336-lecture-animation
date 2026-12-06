import {P, type Painter, type Point, text, eq, rule, tick, bracket, grid, on, between, away, phase, ease, mix, clamp} from './ink';

export const contraction: Painter=(g,b)=>{
  const open=on(b,'open'), xOn=on(b,'input'), wOn=on(b,'weight'), yOn=on(b,'output');
  const dot=on(b,'dot'), fma=on(b,'fma'), total=on(b,'total');
  const k=phase(b,'dot',156)*5, lane=Math.floor(k), u=k-lane;
  const x=176,w=504,y=320,s=38;
  const cells:[number,number,number,number,string,string,string,number][]=[
    [x,y,5,3,P.cyan,'X','B × D',xOn],[w,y-s,4,5,P.purple,'W','D × K',wOn],
    [773,y,4,3,P.green,'Y','B × K',yOn]
  ];
  text(g,'线性层 · Linear layer',173,142,39,P.white,open);
  for(const [xx,yy,cols,rows,c,name,dims,a] of cells){
    const cx=xx+cols*s/2;
    eq(g,name,cx,217,54,c,open,'center');
    eq(g,dims,cx,523,32,P.white,a,'center');
    grid(g,[xx,yy,cols*s,rows*s],cols,rows,c,open*(.18+.68*a)*(1-.72*dot));
  }
  eq(g,'×',430,374,40,P.white,open,'center');eq(g,'=',713,374,44,P.white,open,'center');
  grid(g,[x,y+s,s*5,s],5,1,P.cyan,dot*.80);
  grid(g,[w+2*s,y-s,s,5*s],1,5,P.purple,dot*.80);
  g.data([773+2*s,y+s,s,s],P.green,dot*.92);
  const pulse=Math.sin(Math.PI*u)**2, pin=dot*(.55+.45*pulse);
  g.rect([x+lane*s,y+s,s,s],P.gold,3,pin,true);
  g.rect([w+2*s,y-s+lane*s,s,s],P.gold,3,pin,true);
  // Expand that single output into its D paired contributions, not a second matrix.
  const pairY=680;
  rule(g,176,pairY+56,921,pairY+56,P.axis,1.5,dot);
  for(let j=0;j<5;j++){
    const xx=184+j*151, lit=(j===lane?1:.28)*dot;
    g.data([xx,pairY-18,26,29],P.cyan,lit);
    eq(g,'×',xx+47,pairY-4,28,P.white,dot,'center');
    g.data([xx+67,pairY-18,26,29],P.purple,lit);
    if(j<4)eq(g,'+',xx+119,pairY-4,26,P.gold,on(b,'add'),'center');
  }
  // Two beats per fused instruction. The same input pair and Y accumulator respond.
  const beat=Math.sin(Math.PI*(2*u%1))**2*fma;
  if(u<.5)g.rect([184+lane*151-6,pairY-25,105,42],P.gold,2,beat,true);
  else g.rect([773+2*s-4,y+s-4,s+8,s+8],P.gold,3,beat,true);
  text(g,'一格点积 · Dot product',176,607,30,P.white,dot);
  const xx=1050;
  text(g,'运算计数 · FLOPs',xx,211,32,P.white,open);
  g.tex('B K',xx,333,62,'formula',{color:P.green,a:yOn*away(b,'mul'),align:'left'});
  g.tex('B K \\times D',xx,333,56,'formula',{color:P.white,a:on(b,'mul',12)*away(b,'add',10),align:'left'});
  g.tex('B K (2D - 1)',xx,333,56,'formula',{color:P.white,a:on(b,'add',12)*away(b,'total'),align:'left'});
  eq(g,'D mul',xx,411,35,P.white,on(b,'mul',12)*away(b,'fma'));
  eq(g,'+  (D − 1) add',xx+126,411,35,P.white,on(b,'add',12)*away(b,'fma'));
  eq(g,'FMA:   1 mul  +  1 add',xx,411,35,P.gold,fma);
  g.tex('2 B D K\\text{ FLOPs}',xx,329,60,'formula',{color:P.green,a:total,align:'left'});
  // Couple the factors to the highlighted cells: work within a dot, then D·K weights.
  bracket(g,xx+116,xx+334,372,-10,P.gold,on(b,'add')*away(b,'total'));
  bracket(g,xx+127,xx+248,372,-10,P.purple,total);
  const tiny=on(b,'elem')*away(b,'tokens');
  text(g,'Elementwise',xx,544,30,P.white,tiny);
  g.tex('O(B K)',1605,543,31,'formula',{color:P.white,a:tiny,align:'right'});
  rule(g,xx,585,1620,585,P.axis,1.4,tiny);rule(g,xx,585,xx+20,585,P.gold,3,tiny);
  const toks=on(b,'tokens'), par=on(b,'params');
  eq(g,'B = tokens',xx,528,34,P.cyan,toks);
  eq(g,'D K = params',xx,591,34,P.purple,par);
  eq(g,'2 × tokens × params',xx,674,42,P.white,par);
  g.tex('\\text{Forward} \\approx 2 N D',xx,780,54,'formula',{color:P.gold,a:on(b,'nd',13),align:'left'});
};

export const gpuTiming: Painter=(g,b)=>{
  const open=on(b,'open'), launch=on(b,'kernel',52), ret=on(b,'return',12), run=between(b,'return','sync'),
    sync=on(b,'sync'), before=on(b,'before',12), after=on(b,'after',12);
  const x=480, end=1638, cpuEnd=x+126;
  text(g,'计时 · CUDA',202,137,42,P.white,open);
  text(g,'CPU',203,275,42,P.cyan,open);
  text(g,'GPU',203,412,42,P.green,open);
  for(const y of [275,412])rule(g,342,y,1710,y,P.axis,2,open);
  tick(g,x,275,53,P.cyan,on(b,'async'));
  if(launch)g.data([x,261,(cpuEnd-x)*launch,28],P.cyan,.89*launch);
  if(launch)g.path([[x+36,295],[x+36,344],[x+90,391]],P.cyan,2,launch,true);
  const fill=mix(.12*launch,1,run);
  if(fill)g.data([x+82,393,(end-x-82)*fill,39],P.green,.90*launch);
  bracket(g,x,cpuEnd,234,12,P.cyan,ret);
  eq(g,'0.01 ms',cpuEnd+41,224,38,P.white,ret);
  rule(g,cpuEnd+32,244,cpuEnd+166,201,P.coral,4,ret);
  text(g,'enqueue',x+132,328,24,P.white,launch);
  text(g,'kernel',x+252,463,26,P.white,on(b,'running'));
  g.text('torch.cuda.synchronize()',1075,159,34,'sample',
    {font:'mono',color:P.gold,a:sync,align:'center'});
  for(const [xx,a] of [[x,before],[end,after]]){
    rule(g,xx,197,xx,469,P.gold,3,a);
    g.path([[xx-9,197],[xx,207],[xx+9,197]],P.gold,3,a,true);
  }
  bracket(g,x,end,497,-13,P.gold,after);
  g.tex('\\Delta t',1060,529,34,'formula',{color:P.gold,a:after,align:'center'});
  const real=on(b,'realized'), peak=on(b,'peak'), mfu=on(b,'mfu');
  g.tex('\\text{FLOPs} / \\Delta t',202,633,38,'formula',{color:P.white,a:real,align:'left'});
  eq(g,'÷',449,632,38,P.white,peak);
  eq(g,'Dense peak',501,633,36,P.gold,peak);
  eq(g,'= MFU',752,633,40,P.green,mfu);
  const xx=383, ww=1250, yy=745;
  rule(g,xx,yy,xx+ww,yy,P.axis,3,Math.max(.35*open,real));
  for(let i=0;i<=10;i++)tick(g,xx+ww*i/10,yy,i%5?12:24,P.axis,open);
  eq(g,'0',xx,798,26,P.white,real,'center');eq(g,'1',xx+ww,798,26,P.white,real,'center');
  for(const [val,name,label,c,cue] of [[.5,'0.50','LLM',P.green,'llm'],[.8,'0.80','GEMM',P.gold,'gemm'],[.1,'0.10','!',P.coral,'alarm']] as const){
    const a=on(b,cue,13), px=xx+ww*val;
    g.dot(px,yy,8,c,a,true);
    eq(g,name,px,yy-46,34,c,a,'center');
    text(g,label,px,yy+55,28,P.white,a,'center');
  }
};

// The upper and lower curves live in the same input and output coordinates.
export const race: Painter=(g,b)=>{
  const open=on(b,'open'), vec=on(b,'vector'), bench=on(b,'bench'), rv=on(b,'relu'), gv=on(b,'gelu');
  const start=927, end=1642, memoryTime=between(b,'race','finish'), finish=on(b,'finish',12);
  text(g,'激活函数 · Activations',199,134,43,P.white,open);
  g.tex('N = 10^6 \\quad \\text{BF16} \\quad \\text{H100}',1691,137,33,'formula',{color:P.lightCyan,a:vec,align:'right'});
  const ys=[361,633];
  for(let r=0;r<2;r++){
    const yy=ys[r], who=r===0?'ReLU':'GELU', color=r===0?P.cyan:P.purple, a=r===0?rv:gv;
    const cx=340, cy=yy+28;
    rule(g,cx-114,cy,cx+102,cy,P.axis,1.5,open);rule(g,cx,cy+39,cx,cy-100,P.axis,1.5,open);
    const pts:Point[]=Array.from({length:75},(_,i)=>{
      const v=(i/74*5.5-3),z=r===0?Math.max(0,v):.5*v*(1+Math.tanh(Math.sqrt(2/Math.PI)*(v+.044715*v**3)));
      return [cx+37*v,cy-36*z];
    });
    g.path(pts,color,4,.24*open+.76*a,true);
    text(g,who,216,yy-91,36,color,a);
    g.tex(r===0?'\\max(x, 0)':'x\\,\\Phi(x)',cx,yy+112,31,'formula',{color:P.white,a,align:'center'});
    const count=r===0?1:20, ar=r===0?on(b,'one',12):on(b,'twenty',14);
    for(let j=0;j<count;j++){
      const f=clamp(ar*count-j);
      if(f)g.data([509+(j%10)*25,yy-7+Math.floor(j/10)*29,19,20],color,f);
    }
    eq(g,r===0?'1 FLOP/elem':'≈ 20 FLOPs/elem',508,yy-57,34,P.white,ar);
    rule(g,start,yy,end,yy,P.axis,2,open);
    for(let j=0;j<=8;j++)tick(g,start+(end-start)*j/8,yy,12,P.axis,bench);
    if(memoryTime>0)g.data([start,yy-8,(end-start)*memoryTime,16],color,.94);
    g.dot(mix(start,end,memoryTime),yy,10,color,bench,true);
  }
  text(g,'耗时 · Elapsed',start,248,36,P.white,bench);
  rule(g,end,298,end,689,P.white,2,bench,true);
  eq(g,'≈ 1.19 μs',end,241,43,P.gold,on(b,'equal',10),'center');
  eq(g,'?',1287,500,83,P.gold,finish,'center');
};
