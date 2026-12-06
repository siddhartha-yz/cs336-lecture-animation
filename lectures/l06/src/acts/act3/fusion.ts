import {P, beam, blockLabel, bracket, capsule, capsuleBox, clamp, code,
  ease, math, matrix, mix, on, span, tanhGelu, term, type Draw, type Point} from './ink';

export const warehouse: Draw = (g,b) => {
  // The four-second chapter lives inside this take, not before the audio.
  const enter=ease((b.frame-212)/28), chapter=(1-enter)*b.intro(.45);
  math(g,'ACT III',960,350,42,P.gold,chapter);
  term(g,'算子融合','Kernel Fusion',960,456,78,P.white,chapter,'center');
  const stock=enter, cap=on(b,'capacity'), dock=on(b,'dock'), bench=on(b,'sram');
  const fused=on(b,'fuse',32);
  g.glass([180,118,478,638],P.blue,stock);
  term(g,'显存仓库','HBM Warehouse',419,174,31,P.white,stock,'center');
  math(g,'80–192 GB',419,241,53,P.lightCyan,cap);
  // Each shelf has a narrow loading aperture shared by all these tensor pages.
  for(let r=0;r<6;r++){
    const rowA=stock*(.8+.2*ease((b.frame-236-r*12)/15));
    for(let c=0;c<6;c++)
      g.data([218+c*67,307+r*69,54,36],(r===2&&c===5)?P.lightCyan:P.blue,rowA);
  }
  // Two directions, two dedicated channels. No text rides on a packet.
  for(const [y,forward] of [[474,true],[540,false]] as const){
    beam(g,forward?678:1328,y,forward?1328:678,y,P.coral,stock*.66,true,2.5);
  }
  term(g,'窄桥','Bandwidth',1003,390,30,P.coral,dock,'center');
  code(g,'read',741,434,24,P.lightCyan,dock);
  code(g,'write',1249,585,24,P.green,dock,'center');
  g.glass([1348,451,385,112],P.gold,stock);
  term(g,'片上工台','Factory',1540,364,37,P.gold,bench,'center');
  code(g,'SRAM & Regs',1540,419,26,P.white,bench,'center');
  // The size is the register file per SM, not the sum of all on-chip storage.
  math(g,'≈ 256 KB / SM',1540,625,40,P.gold,bench);
  code(g,'register file',1540,675,22,P.white,bench,'center');
  const work=on(b,'screw'), pass=span(b,'fuse','pass'), reg=clamp((pass-.25)/.54)*6;
  for(let i=0;i<6;i++){
    g.data([1375+i*55,484,40,45],P.gold,stock*(.18+.82*Math.max(work*(1-fused)*(i===0?1:0),fused*clamp(reg-i))));
  }
  const outward=span(b,'load','screw'), returning=span(b,'back','fuse');
  if(b.frame>=b.row.cues.load && b.frame<b.row.cues.back){
    const x=mix(688,1306,ease(outward));
    matrix(g,x-19,474-19,38,38,on(b,'load'),2,2,P.lightCyan);
  }
  if(b.frame>=b.row.cues.back && !fused){
    const x=mix(1306,688,ease(returning));
    matrix(g,x-19,540-19,38,38,on(b,'back'),2,2,P.green);
  }
  // Now follow a *single* load, several operations on the workbench, and a
  // single store. There is no intervening return to the warehouse.
  if(fused>0 && pass<.25)
    matrix(g,mix(688,1306,ease(pass/.25))-19,455,38,38,fused,2,2,P.lightCyan);
  if(pass>=.79 && pass<1)
    matrix(g,mix(1306,688,ease((pass-.79)/.21))-19,521,38,38,fused,2,2,P.green);
  term(g,'核融合','Kernel fusion',1003,630,34,P.gold,fused,'center');
  term(g,'一次读写','Single pass',1540,740,36,P.green,on(b,'fuse',36),'center');
};

export const approximation: Draw = (g,b) => {
  const a=on(b,'open',28), v=on(b,'versions',85);
  const cx=mix(915,512,v), dx=mix(165,96,v), zero=630;
  const X=(x:number)=>cx+dx*x, Y=(y:number)=>zero-113*y;
  const draw=mix(.08,1,ease(span(b,'open','approx')));
  const pts:Point[]=Array.from({length:81},(_,i)=>{
    const x=-3.1+6.2*(i/80)*draw; return [X(x),Y(tanhGelu(x))];
  });
  beam(g,X(-3.45),zero,X(3.47),zero,P.axis,a,true);
  beam(g,cx,708,cx,230,P.axis,a,true);
  math(g,'x',X(3.47)+35,zero,30,P.white,a);
  for(const n of [-3,-2,-1,1,2,3]){
    beam(g,X(n),zero+1,X(n),zero+9,P.axis,a);
    math(g,String(n).replace('-','−'),X(n),zero+37,25,P.white,a);
  }
  g.path(pts,P.green,5,a,true);
  const u=span(b,'half','versions'), x=mix(-2.6,1,ease(u));
  if(b.frame>=b.row.cues.half){
    const yv=Y(tanhGelu(x)), xv=X(x);
    g.line([xv,zero,xv,yv],P.gold,1.7,on(b,'half')*.8,false,false,true);
    g.dot(xv,yv,8.5,P.gold,on(b,'half'),true);
    math(g,'GELU('+x.toFixed(2)+') ≈ '+tanhGelu(x).toFixed(4),cx,768,38,P.gold,on(b,'half'));
  }
  term(g,'激活','GELU(x)',X(-3.2),291,33,P.green,a);
  g.tex('\\operatorname{GELU}(x) = 0.5x \\cdot \\bigl(1 + \\tanh(0.79788456 \\cdot (x + 0.044715\\,x^3))\\bigr)',
    960,121,38,'formula',{color:P.white,a:on(b,'approx'),write:on(b,'approx',48)});
  // Measured token extents in the bundled formula above.
  const terms: [string,string,number,number][]=[
    ['half','tanh',574,657],['tanh','coeff',830,923],
    ['coeff','cubic',940,1160],['cubic','versions',1335,1550],
  ];
  for(const [key,next,L,R] of terms){
    const v=on(b,key,9)*(1-on(b,next,9));
    beam(g,L,154,mix(L,R,on(b,key,18)),154,P.gold,v,false,2.4);
  }
  g.tex('\\sqrt{\\frac{2}{\\pi}} \\approx 0.79788456',960,192,26,'formula',{color:P.lightCyan,a:on(b,'root')*(1-v)});
  const m=on(b,'manual'), f=on(b,'builtin'), check=on(b,'equal',9);
  g.glass([966,263,805,210],P.blue,m);
  term(g,'手写','Eager',998,303,29,P.white,m);
  [
    'def manual_gelu(x):',
    '    return 0.5 * x * (1 + torch.tanh(',
    '        0.79788456 * (x + 0.044715 * x*x*x)))',
  ].forEach((s,i)=>code(g,s,998,355+42*i,25,P.white,m));
  g.glass([966,512,805,132],P.green,f);
  term(g,'内置','Fused',998,551,29,P.white,f);
  code(g,"F.gelu(x, approximate='tanh')",998,604,30,P.white,f);
  g.dot(993,733,9,P.green,check);
  code(g,'torch.allclose(y1, y2) == True',1023,733,29,P.green,check);
};

export const race: Draw = (g,b) => {
  const a=on(b,'open',24),split=on(b,'split',48), sz=on(b,'shape'), bytes=on(b,'bytes');
  const L=841, R=1685, scale=(R-L)/8.1;
  matrix(g,163,289,350,350,a,12,12);
  term(g,'输入张量','FP32',185,187,32,P.lightCyan,a);
  math(g,'16,384 × 16,384',185,249,40,P.white,sz,'left');
  math(g,'1 GiB ≈ 1.07 GB',340,679,37,P.lightCyan,bytes);
  // Fork the same buffer, not two different benchmark inputs.
  g.path([[535,464],[587,464],[668,336],[L-25,336]],P.lightCyan,2,split,true);
  g.path([[587,464],[668,581],[L-25,581]],P.lightCyan,2,split,true);
  // One stopwatch for both lanes. The short job stops while the long one
  // keeps accumulating time; labels arrive on their individual spoken beats.
  const elapsed=8.1*span(b,'race','manual');
  const manual=on(b,'manual',9),builtin=on(b,'builtin',9);
  const lane=(y:number,tag:string,ms:number,amount:number,ink:string)=>{
    code(g,tag,L,y-64,35,ink,split);
    beam(g,L,y,R+46,y,P.axis,split,true);
    g.line([L,y-18,L,y+18],P.white,2,split);
    if(elapsed>0)g.data([L,y-16,Math.min(ms,elapsed)*scale,32],ink);
    math(g,ms.toFixed(1)+' ms',R+36,y-63,46,ink,amount,'right');
  };
  lane(336,'manual_gelu',8.1,manual,P.coral);
  lane(581,'F.gelu',1.1,builtin,P.green);
  code(g,'A100',1722,173,29,P.white,on(b,'a100'),'right');
  code(g,'B200   3.75 ms',L,410,27,P.lightCyan,on(b,'btime'));
  const question=on(b,'trips');
  g.line([674,712,1239,712],P.coral,2,question*.85,true,false,true);
  g.line([1239,726,674,726],P.coral,2,question*.85,true,false,true);
  code(g,'HBM',642,718,24,P.lightCyan,question,'right');
  code(g,'SM',1272,718,24,P.gold,question);
  term(g,'往返几趟','How many HBM trips?',960,775,34,P.gold,question,'center');
  // y=836 is reserved for the shared post-speech countdown.
};

export const passes: Draw = (g,b) => {
  const a=on(b,'open',32), group=on(b,'eight',12),read=on(b,'read',12),write=on(b,'write',12);
  const ops=['mul','mul','mul','add','mul','tanh','add','mul'];
  term(g,'逐算子','manual_gelu',224,119,37,P.coral,a);
  math(g,'HBM',224,185,29,P.lightCyan,a,'left');
  matrix(g,224,225,1104,55,a,32,1);
  const split=ease(span(b,'eager','eight')), primitive=span(b,'primitive','eight');
  const unsplit=a*(1-on(b,'eager',30));
  blockLabel(g,[224,400,1104,59],'0.5 * x * (1 + torch.tanh(…))',P.coral,unsplit,30);
  for(let i=0;i<ops.length;i++){
    const x=293+138*i, seen=ease((primitive*9-i)/1.3), w=mix(138,110,split);
    const sel=ops[i]==='mul'?on(b,'mul')*(1-on(b,'add')):ops[i]==='add'?
      on(b,'add')*(1-on(b,'tanh')):on(b,'tanh')*(1-read);
    g.glass([x-w/2,400,w,59],P.coral,on(b,'eager',30));
    g.rect([x-w/2,400,w,59],P.gold,2.5,sel);
    code(g,ops[i],x,430,26,P.white,Math.max(seen,group),'center');
    beam(g,x-18,298,x-18,380,P.lightCyan,read,true,2.5);
    beam(g,x+18,380,x+18,298,P.coral,write,true,2.5);
    // Expand the first trip at speaking pace. Follow its seven successors
    // left to right; each kernel returns its intermediate before the next read.
    const local=i===0 ? (b.frame<b.row.cues.write ? .5*span(b,'read','write') :
      .5+.5*clamp((b.frame-b.row.cues.write)/23)) :
      (b.frame-b.row.cues.write-23)/(b.row.cues.traffic-b.row.cues.write-23)*7-(i-1);
    if(b.frame>=b.row.cues.read && local>=0 && local<1){
      const back=local>=.5, q=ease(back?(local-.5)*2:local*2);
      g.dot(x+(back?18:-18),mix(back?380:298,back?298:380,q),7,back?P.coral:P.lightCyan,1);
    }
  }
  code(g,'8 kernels',1424,241,35,P.coral,group);
  code(g,'5 mul',1424,307,26,P.white,on(b,'mul'));
  code(g,'2 add',1424,352,26,P.white,on(b,'add'));
  code(g,'1 tanh',1424,397,26,P.white,on(b,'tanh'));
  bracket(g,225,1328,488,P.coral,group,10);
  math(g,'≈ 16 GiB',1424,470,48,P.coral,on(b,'traffic',10),'left');
  const f=on(b,'builtin',20),rr=on(b,'readOnce',12),ww=on(b,'writeOnce',10);
  const unknown=a*(1-f);
  g.line([354,619,773,619],P.green,1.8,unknown*.65,false,false,true);
  g.line([1083,619,1469,619],P.green,1.8,unknown*.65,true,false,true);
  code(g,'F.gelu(x)',927,619,31,P.white,unknown*.80,'center');
  const symbol=on(b,'symbol',12);
  capsule(g,capsuleBox,f,span(b,'regs','writeOnce')*8,symbol);
  code(g,'F.gelu(x)',927,595,30,P.white,f*(1-symbol),'center');
  const yy=619, emphasisF=mix(.2,1,f);
  matrix(g,224,yy-30,108,60,a*emphasisF,4,2);
  matrix(g,1492,yy-30,108,60,a*emphasisF,4,2,P.green);
  beam(g,352,yy,435,yy,P.lightCyan,rr,true,3);
  beam(g,1419,yy,1470,yy,P.green,ww,true,3);
  math(g,'1 read',290,718,31,P.lightCyan,rr);
  math(g,'1 write',1546,718,31,P.green,ww);
  term(g,'核融合','F.gelu',456,757,33,P.gold,f);
  math(g,'2 GiB',1299,757,48,P.green,ww,'right');
};
