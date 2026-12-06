import {Stage,Clock,P,F,mix,clamp,term,txt,credit,bar,block,bracket,trace} from './ink';
import {NORM_FLOPS,OTHER_FLOPS} from './measurements';

export function profile(g:Stage,b:Clock) {
  const x=267,end=1653,w=end-x,H=83;
  const flops=F(b,'flops',73),norm=F(b,'stat'),tiny=F(b,'tiny',16);
  const ask=F(b,'ask',48),q=F(b,'quarter',37);
  // Both measurements use exactly the same zero, unit and denominator width.
  // An external leader locates the two-pixel sliver without magnifying it.
  const scan=(1-flops)*F(b,'profile',27);
  term(g,'算子轨迹','GPU trace',x,188,43,1-flops);
  term(g,'运算量','Total FLOPs',x,188,43,flops);
  term(g,'运行时间','Wall-clock runtime',x,498,43,.64+.36*ask);
  for(const [i,y] of [264,566].entries()){
    g.rect([x,y,w,H],P.white,1.5,i?.38+.62*ask:.74,true);
    for(const t of [0,.25,.5,.75,1])g.line([x+w*t,y+H+4,x+w*t,y+H+13],P.axis,1.8,.9);
  }
  ['QKᵀ','Softmax','AV','LayerNorm'].forEach((op,i)=>{
    const cx=x+96+i*331,a=scan*(.18+.82*F(b,'profile',28,i*57));
    block(g,[cx,278,205,54],op,i%2?P.lightCyan:P.blue,a,27);
    if(i<3)g.line([cx+211,305,cx+302,305],P.white,1.7,a,true);
  });
  bar(g,x+w*NORM_FLOPS,264,w*OTHER_FLOPS*flops,H,P.blue,.22);
  txt(g,'MatMul + other',end-26,305,29,P.white,.8*F(b,'matmul'),'right');
  bar(g,x,264,w*NORM_FLOPS,H,P.lightCyan,tiny);
  g.path([[x+w*NORM_FLOPS/2,354],[x+w*NORM_FLOPS/2,381],[x+53,381]],P.lightCyan,2,norm,true);
  txt(g,'Stat. norm',x+69,382,27,P.lightCyan,norm,'left');
  txt(g,'0.17%',end,173,82,P.lightCyan,tiny,'right','number');
  bar(g,x,566,w*.25*q,H,P.coral);
  bar(g,x+w*.25,566,w*.75,H,P.blue,.20*q);
  txt(g,'≈ 25%',end,483,82,P.coral,F(b,'quarter',15),'right','number');
  bracket(g,x,x+w*.25,687,-21,P.coral,q);
  txt(g,'Stat. norm',x+w*.125,726,29,P.coral,q);
  txt(g,'100%',end,691,23,P.white,.7,'right');
  term(g,'性能悖论','Profiling paradox?',end,767,31,ask,'right',P.gold);
  credit(g,'Ivanov et al., 2021',end,822,1);
}

function packets(g:Stage,x1:number,x2:number,y:number,b:Clock,start:number,ink:string,a:number,period=100) {
  if(a<=0)return;
  for(let j=0;j<3;j++){
    const u=((b.frame-start)/period+j/3)%1;
    if(u<=0)continue;
    const alpha=Math.min(1,u*10,(1-u)*10)*a;
    bar(g,mix(x1,x2,u)-13,y-9,26,18,ink,alpha);
  }
}

export function roofline(g:Stage,b:Clock) {
  const mat=F(b,'matmul',72), reuse=F(b,'reuse',65), norm=F(b,'norm',90);
  const traffic=F(b,'stream',70),idle=F(b,'idle',50);
  const bx=227,by=335,bw=170,bh=250,chipX=698,chipW=234;
  term(g,'数据搬运','Data movement',219,158,38);
  // Memory banks, transfer channel, on-chip scratch and the compute array.
  txt(g,'HBM',bx+bw/2,277,37,P.lightCyan);
  g.glass([bx,by,bw,bh],P.blue);
  for(let i=0;i<8;i++){
    const v=by+17+i*27;
    g.rect([bx+16,v,bw-32,18],P.lightCyan,1.5,.78,true);
    const cursor=((b.frame*.045-i)%8+8)%8;
    bar(g,bx+21,v+4,(bw-42)*(1-cursor/8),10,P.cyan,(.24+.62*traffic));
  }
  txt(g,'SRAM',chipX+chipW/2,277,37,P.gold);
  g.glass([chipX,by,chipW,73],P.gold);
  for(let j=0;j<7;j++)g.data([chipX+17+j*30,by+22,23,29],P.gold,.24+.64*(1-norm));
  g.line([chipX+chipW/2,411,chipX+chipW/2,451],P.gold,2,.86,true,true);
  g.rect([chipX,457,chipW,150],P.gold,2,.86,true);
  for(let j=0;j<15;j++){
    const busy=.63+.37*Math.sin((b.frame/19-j)*1.6)**2;
    bar(g,chipX+16+j%5*42,471+Math.floor(j/5)*45,35,34,(idle>.5?P.gold:P.green),
      mix(.20, .35+.64*busy,mat)*(1-.80*norm)*(1-.26*idle));
  }
  txt(g,'Tensor Cores',chipX+chipW/2,652,29,P.gold);
  const x1=bx+bw+12,x2=chipX-12;
  g.line([x1,365,x2,365],P.lightCyan,3.1,1,true,true);
  g.line([x2,482,x1,482],P.coral,3.8,.2+.8*traffic,true,true);
  packets(g,x1+8,x2-8,365,b,b.row.cues.matmul,P.lightCyan,mat*(1-.72*norm));
  packets(g,x1+8,x2-8,365,b,b.row.cues.stream,P.coral,traffic);
  packets(g,x2-8,x1+8,482,b,b.row.cues.stream,P.coral,traffic);
  txt(g,'x',550,332,30,P.lightCyan,mat);
  g.tex('\\mu,\\, \\sigma^2',550,441,30,'formula',{color:P.coral,a:F(b,'mean')});
  term(g,'片上复用','On-chip reuse',553,733,33,reuse*(1-norm),'center',P.green,reuse);
  term(g,'等待访存','Memory stall',553,733,33,idle,'center',P.coral,idle);

  // Roofline in log-log coordinates. X values are FLOP per word (not per
  // byte), as in Ivanov et al., fig. 2. Vertical position is a roof, not measured time.
  const cx=1110,cy=676,dx=182,ridge=100;
  const px=(v:number)=>cx+Math.log10(v)*dx, py=(v:number)=>cy-38-161*Math.log10(Math.min(ridge,v));
  term(g,'屋顶线','Roofline',1070,158,38);
  txt(g,'FLOP/s',cx,218,26,P.white,1,'left');
  g.line([cx,cy,cx,252],P.axis,2,1,true,true);g.line([cx,cy,1718,cy],P.axis,2,1,true,true);
  for(const v of [1,10,100,1000]){
    const x=px(v);g.line([x,cy,x,cy+10],P.axis,2);txt(g,String(v),x,cy+34,23);
  }
  txt(g,'FLOP / word',1689,755,25,P.white,1,'right');
  g.path([[px(1),py(1)],[px(ridge),py(ridge)],[1693,py(ridge)]],P.white,4,1,true);
  g.line([px(153),cy-4,px(153),py(153)],P.green,1.6,mat*.65,false,true,true);
  g.dot(px(153),py(153),10,P.green,mat,true);
  txt(g,'MHA · 153',px(153),py(153)-43,30,P.green,mat);
  const xN=px(3.5),yN=py(3.5);
  g.line([xN,cy-4,xN,yN],P.coral,1.6,norm*.9,false,true,true);
  g.dot(xN,yN,10,P.coral,norm,true);
  txt(g,'LayerNorm · 3.5',xN+22,yN+20,29,P.coral,norm,'left');
  g.tex('P = \\min(P_{\\max},\\, B \\times I)',1090,797,27,'formula',{color:P.white,a:F(b,'intensity')*(1-.55*norm),align:'left'});
}

export function reductions(g:Stage,b:Clock) {
  // Read left to right, as in a kernel trace. The second reduction *takes μ*
  // from the first. The third live affine input is β, not a measured register count.
  const left=252, right=1346, yLN=300,yRMS=580;
  const ln=F(b,'classic'),mean=F(b,'mean',89),variance=F(b,'variance',72),beta=F(b,'beta',62);
  const strip=F(b,'drop',57),one=F(b,'single',65),gamma=F(b,'gamma',68),regs=F(b,'registers',56);
  term(g,'两趟归约','LayerNorm',left,180,42);
  term(g,'单趟归约','RMSNorm',left,471,42,.42+.58*strip,'left',P.green);
  const rail=(y:number,col:string,a:number,jobs:readonly [number,number][])=>{
    let start=left;
    for(const [x,w] of jobs){
      g.line([start,y+43,x-4,y+43],col,2.6,a,true,true);
      start=x+w+3;
    }
    g.line([start,y+43,right,y+43],col,2.6,a,true,true);
    txt(g,'HBM',left,y+106,22,P.lightCyan,a,'left');
    txt(g,'SRAM',right,y+106,22,P.gold,a,'right');
  };
  rail(yLN,P.lightCyan,1,[[360,220],[676,298],[1051,162]]);
  rail(yRMS,P.green,.42+.58*one,[[360,373],[863,219]]);
  function job(x:number,y:number,w:number,label:string,col:string,step:number,context:number){
    // Put the lettering on a black ground while the roof of the job fills above it.
    const a=.23+.77*step;
    block(g,[x,y,w,84],label,col,context*a,31);
    if(step>0)bar(g,x,y-12,w*step,7,col,context);
  }
  function jobTex(x:number,y:number,w:number,latex:string,col:string,step:number,context:number,sz=28){
    const a=.23+.77*step;
    g.glass([x,y,w,84],col,context*a);
    g.tex(latex,x+w/2,y+42,sz,'formula',{color:P.white,a:context*a});
    if(step>0)bar(g,x,y-12,w*step,7,col,context);
  }
  const aLN=mix(1,.53,one);
  jobTex(360,yLN,220,'\\frac{1}{d}\\sum x_i',P.coral,mean,aLN,26);
  jobTex(676,yLN,298,'\\frac{1}{d}\\sum (x_i - \\mu)^2',P.coral,variance,aLN,25);
  job(1051,yLN,162,'+ β',P.orange,beta,aLN);
  g.path([[579,yLN-20],[579,249],[672,249],[672,yLN-17]],P.gold,2,mean*(1-.55*one),true);
  g.tex('\\mu',626,223,32,'formula',{color:P.gold,a:mean*(1-.55*one)});
  packets(g,left+8,347,yLN+43,b,b.row.cues.mean,P.lightCyan,mean*(1-.7*one),102);
  packets(g,981,1042,yLN+43,b,b.row.cues.beta,P.coral,beta*(1-.7*one),118);
  const y=yRMS;
  jobTex(360,y,373,'r^2 = \\frac{1}{d}\\sum x_i^2',P.green,F(b,'squares',90),.45+.55*one,26);
  job(863,y,219,'⊙ γ',P.green,gamma,.45+.55*one);
  g.line([798,y+24,798,y-20],P.green,1.4,one);
  g.tex('\\frac{x}{\\sqrt{r^2 + \\varepsilon}}',798,y-44,24,'formula',{color:P.green,a:one});
  packets(g,743,852,y+43,b,b.row.cues.squares,P.green,one,112);
  packets(g,1093,right-13,y+43,b,b.row.cues.gamma,P.green,gamma,112);
  g.line([1428,215,1428,711],P.axis,1.3,.75,false,true);
  term(g,'仿射输入','Operands',1489,224,26,.60+.40*regs);
  const operands=(ry:number,items:string[],colour:string,a:number)=>{
    for(let i=0;i<3;i++){
      if(items[i])block(g,[1485+i*76,ry,65,69],items[i],colour,a,31);
      else g.rect([1485+i*76,ry,65,69],P.gold,1.6,a*(1-.65*F(b,'write')),true,true);
    }
  };
  operands(yLN+9,['x','γ','β'],P.coral,.26+.74*ln);
  operands(yRMS+9,['x','γ'],P.green,.18+.82*regs);
  const write=F(b,'write',93);
  if(write>0){
    const ret:[number,number][]=[[right,y+52],[right+34,y+52],[right+34,744],[left-32,744],[left-32,y+42],[left-4,y+42]];
    trace(g,ret,write,P.green,2.6,1,4.5);
    term(g,'向量写回','Write-back',819,789,29,write,'center',P.green,write);
  }
}
