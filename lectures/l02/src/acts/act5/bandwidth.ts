import {P, H100, type Painter, text, eq, rule, bracket, grid, tick, on, away, between, phase, mix, clamp, ease, ridge} from './ink';

export const anatomy: Painter=(g,b)=>{
  const open=on(b,'open'), hbm=on(b,'hbm'), cores=on(b,'cores'), read=on(b,'up'), write=on(b,'down');
  const x=215, w=650, upper=232, lower=608, upX=391, downX=683;
  text(g,'存储与计算 · H100',204,135,42,P.white,open);
  text(g,'Tensor Cores',x,upper-42,33,P.gold,cores);
  eq(g,'989.5 TFLOP/s',x+w,upper-42,31,P.gold,on(b,'peak'),'right');
  text(g,'HBM',x,lower+130,36,P.lightCyan,hbm);
  eq(g,'3.35 TB/s',x+w,lower+130,37,P.lightCyan,on(b,'bandwidth'),'right');
  const chipA=open*(.20+.80*cores);
  for(let i=0;i<8;i++){
    const xx=x+i*82;
    g.data([xx,upper,70,87],P.gold,.88*chipA);
    for(let j=1;j<4;j++)rule(g,xx+8,upper+j*19,xx+62,upper+j*19,P.bg,1.5,chipA);
  }
  for(let i=0;i<4;i++){
    const xx=x+i*164;
    grid(g,[xx,lower,156,81],4,3,P.blue,open*(.24+.66*hbm));
  }
  for(const [xx,dir,color,label,a] of [[upX,-1,P.lightCyan,'read',read],[downX,1,P.gold,'write',write]] as const){
    const lo=lower-13, hi=upper+100;
    const u=dir===-1?lo:hi, v=dir===-1?hi:lo;
    g.line([xx,u,xx,v],P.axis,2,open,true,true);
    const f=phase(b,dir===-1?'up':'down',114);
    for(let j=0;j<3;j++){
      const z=(f+j/3)%1, opacity=Math.min(1,z*12,(1-z)*12);
      const Y=mix(u,v,z);
      g.data([xx-19,Y-9,38,18],color,a*opacity);
    }
    text(g,label,xx+(dir===-1?-42:42),465,29,color,a,dir===-1?'right':'left');
  }
  const xx=1003, overlap=on(b,'overlap'), max=on(b,'max'), divide=on(b,'divide'), ridgeOn=on(b,'ridge');
  text(g,'理想重叠 · Ideal overlap',xx,221,32,P.white,overlap);
  g.tex(`T = \\max\\!\\left(\\textcolor{${P.coral}}{T_{\\text{move}}},\\; \\textcolor{${P.green}}{T_{\\text{math}}}\\right)`,xx,309,46,'formula',{color:P.white,a:max,align:'left'});
  // Same starting instant, two endpoints: the longer interval sets elapsed time.
  rule(g,xx,396,xx+489,396,P.coral,9,overlap);rule(g,xx,424,xx+205,424,P.green,9,overlap);
  tick(g,xx+489,396,38,P.coral,max);
  g.tex(`\\frac{\\textcolor{${P.gold}}{989.5\\text{ TFLOP/s}}}{\\textcolor{${P.lightCyan}}{3.35\\text{ TB/s}}}`,xx+245,564,46,'formula',{color:P.white,a:divide,align:'center'});
  text(g,'脊点 · Ridge',xx,708,29,P.white,ridgeOn);
  g.tex('\\approx 295\\text{ FLOPs/B}',xx,789,52,'formula',{color:P.gold,a:on(b,'intensity',13),align:'left'});
};

export const activations: Painter=(g,b)=>{
  const open=on(b,'open'), vec=on(b,'vector'), relu=on(b,'relu'), gelu=on(b,'gelu'),
    read=on(b,'read',16), write=on(b,'write',16), transfer=on(b,'transfer',13);
  const nsReLU=1e6/(H100.peak*1e12)*1e9, moveNs=4e6/(H100.bandwidth*1e12)*1e9;
  const times=1+19*between(b,'grow','ns20'), ns=times*nsReLU;
  const math=on(b,'nano'), length=1132, xx=418, endpoint=xx+length;
  text(g,'搬运与计算 · Elapsed time',193,133,43,P.white,open);
  g.tex('N = 10^6 \\quad \\text{BF16}',1684,138,33,'formula',{color:P.lightCyan,a:vec,align:'right'});
  text(g,'HBM',192,289,36,P.coral,open);
  text(g,'Compute',192,439,33,P.green,open);
  // The same two intervals lift out of the GPU section and unfold into measuring rails.
  const unfold=ease((b.frame-26)/(b.row.cues.ridge-26));
  for(const [oldY,oldWidth,laneY,color] of [[396,489,287,P.coral],[424,205,441,P.green]] as const){
    const l=mix(1003,xx,unfold), r=mix(1003+oldWidth,endpoint,unfold), y=mix(oldY,laneY,unfold);
    rule(g,l,y,r,y,color,mix(9,2,unfold),1-unfold);
    rule(g,l,y,r,y,P.axis,2,unfold);
  }
  if(read)g.data([xx,265,length/2*read,42],P.coral,.90*read);
  if(write)g.data([xx+length/2,265,length/2*write,42],P.coral,.90*write);
  eq(g,'read · 2 MB',xx+length/4,236,30,P.white,read,'center');
  eq(g,'write · 2 MB',xx+3*length/4,236,30,P.white,write,'center');
  bracket(g,xx,endpoint,331,-10,P.coral,on(b,'bytes'));
  eq(g,'4 MB',xx+length/2,365,31,P.coral,on(b,'bytes'),'center');
  eq(g,'1.19 μs',endpoint+21,291,32,P.white,transfer);
  tick(g,xx,441,33,P.white,open);
  // Linear in nanoseconds on both rulers. At 1080p the 1-ns bar is genuinely subpixel.
  if(math)g.data([xx,430,length*ns/moveNs,23],P.green,math);
  eq(g,'1.01 ns',xx+66,401,32,P.green,math*away(b,'grow'));
  eq(g,'≈ 20 ns',xx+66,401,32,P.green,on(b,'ns20',13));
  const inset=on(b,'compare'), zx=xx, zy=670, zw=489;
  rule(g,zx,zy,zx+zw,zy,P.axis,2,inset);
  // Link the true first 25 ns of the upper time axis to the enlarged ruler.
  const cutoff=xx+length*25/moveNs;
  g.path([[xx,465],[xx,512],[zx,554]],P.white,1,inset*.7,true);
  g.path([[cutoff,465],[cutoff,492],[zx+zw,554]],P.white,1,inset*.7,true);
  text(g,'纳秒 · ns',zx,591,28,P.white,inset);
  for(let j=0;j<=5;j++){
    const px=zx+zw*j/5;
    tick(g,px,zy,16,P.white,inset);
    eq(g,String(5*j),px,zy+39,23,P.white,inset,'center');
  }
  if(math)g.data([zx,zy-22,zw*ns/25,18],P.green,math*.95);
  const rx=1090, ai=on(b,'ai'), ai5=on(b,'ai5');
  text(g,'ReLU',rx,560,36,P.cyan,relu*away(b,'gelu'));
  text(g,'GELU',rx,560,36,P.purple,gelu);
  eq(g,'AI = 0.25',rx,647,60,P.cyan,ai*away(b,'gelu'));
  eq(g,'AI = 5',rx,647,60,P.purple,ai5);
  text(g,'脊点 · 295 FLOPs/B',rx,730,36,P.gold,on(b,'ridge')*away(b,'ai'));
  eq(g,'≪ 295 FLOPs/B',rx,730,40,P.gold,ai);
  text(g,'≈ 1,000×',xx+length*.73,400,34,P.coral,on(b,'gap')*away(b,'gelu'));
  // Re-ink the same endpoint when the narrator returns to the unchanged HBM time.
  tick(g,endpoint,287,78,P.gold,on(b,'again')*.86);
};

export const dotToMatvec: Painter=(g,b)=>{
  const open=on(b,'open'), dp=on(b,'dot'), change=on(b,'matrix',56), token=on(b,'token');
  const xx=196, wy=320, wx=487, ox=829, n=6,s=33, sy=wy+2.5*s;
  text(g,'权重复用 · Weight reuse',195,136,42,P.white,open);
  eq(g,'x',xx+n*s/2,252,46,P.cyan,open,'center');
  eq(g,'W',wx+(1+(n-1)*change)*s/2,252,46,P.purple,open,'center');
  eq(g,'y',ox+(1+(n-1)*change)*s/2,252,46,P.green,open,'center');
  grid(g,[xx,sy,n*s,s],n,1,P.cyan,open*.85);
  eq(g,'×',440,sy+s/2,40,P.white,open,'center'); eq(g,'=',765,sy+s/2,39,P.white,open,'center');
  const scan=b.frame>=b.row.cues.token?phase(b,'token',178):phase(b,'dot',180);
  const col=Math.min(n-1,Math.floor(scan*n));
  for(let i=0;i<n;i++){
    const enabled=i===0?open:clamp(change*n-i+1);
    if(!enabled)continue;
    const used=change<.05||i===col, c=enabled*(used?.92:.38);
    grid(g,[wx+i*s,wy,s,n*s],1,n,P.purple,c);
    g.data([ox+i*s,sy,s,s],P.green,c);
  }
  text(g,'Vector dot',xx,584,35,P.white,dp*away(b,'matvec'));
  text(g,'矩阵乘向量 · MatVec',xx,584,35,P.white,on(b,'matvec'));
  const left=1117, q=on(b,'matvec',26), dbytes=on(b,'dotbytes'), dwork=on(b,'dotwork');
  text(g,'Bytes',left,246,30,P.lightCyan,open);
  g.tex('\\approx 4N',left,328,58,'formula',{color:P.white,a:dbytes*(1-q),align:'left'});
  g.tex('2N^2 + 4N',left,328,56,'formula',{color:P.white,a:on(b,'bytes'),align:'left'});
  text(g,'FLOPs',left,427,30,P.gold,open);
  g.tex('2N - 1',left,504,58,'formula',{color:P.white,a:dwork*(1-q),align:'left'});
  g.tex('\\approx 2N^2',left,504,58,'formula',{color:P.white,a:on(b,'work'),align:'left'});
  g.tex('\\text{AI} \\approx 0.5',left,622,58,'formula',{color:P.coral,a:on(b,'half')*(1-q),align:'left'});
  g.tex('\\text{AI} \\approx 1',left,622,58,'formula',{color:P.coral,a:on(b,'one'),align:'left'});
  const ruler=(v:number)=>left+509*Math.log(v/.25)/Math.log(ridge/.25);
  const axis=on(b,'dotwork');
  rule(g,ruler(.25),689,ruler(ridge),689,P.axis,2,axis);
  tick(g,ruler(ridge),689,34,P.gold,axis);
  eq(g,'295',ruler(ridge),648,29,P.gold,axis,'center');
  g.dot(ruler(mix(.5,1,on(b,'one',30))),689,8,P.coral,on(b,'half'),true);
  // One emitted token starts another complete pass through W, not another batch.
  rule(g,xx,720,986,720,P.axis,2,open);
  const sweep=phase(b,'token',178), tx=mix(xx,986,sweep);
  text(g,'单词元 · Decode',xx,661,30,P.white,token);
  eq(g,'1 token × W',left,748,38,P.white,token);
  for(let i=0;i<n;i++)g.data([xx+i*134,728,123,24],P.purple,token*(sweep>(i+.5)/n?.88:.22));
  tick(g,tx,720,53,P.gold,token);
};
