import {Clock,Stage,P,at,until,between,clamp,ease,mix,label,code,credit,glass,block,brace,pulse,trace,signed,type Point} from './ink';

// The two *maximum finite* encodings from Micikevicius et al., Table 1.
// E4M3 reserves 0.1111.111 for NaN; treating its top exponent as IEEE infinity would give the wrong 448.
export function twins(g:Stage,b:Clock){
  const paper=at(b,'open',32)*until(b,'end',26),spec=at(b,'spec',18);
  g.paper([169,125,1089,621],paper);
  label(g,'FP8 Formats for Deep Learning',213,205,46,P.bg,paper);
  label(g,'双生格式 · FP8',213,274,28,P.bg,paper);
  label(g,'1 byte',1203,272,31,P.bg,paper*at(b,'byte',14),'right','number');
  g.line([213,312,1210,312],P.bg,1.4,paper*.8);
  label(g,'Format',218,350,26,P.bg,paper);
  label(g,'Sign  /  Exponent  /  Mantissa',425,350,25,P.bg,paper);
  label(g,'Finite range',1207,350,26,P.bg,paper,'right');
  const fwd=at(b,'forward',24),back=at(b,'backward',24);
  const records=[
    {fmt:'E4M3',e:4,str:'01111110',range:'±448',a:at(b,'e4',16),v:at(b,'r4',13),y:420},
    {fmt:'E5M2',e:5,str:'01111011',range:'±57,344',a:at(b,'e5',16),v:at(b,'r5',13),y:569},
  ];
  for(const {fmt,e,str,range,a,v,y} of records){
    const twinned=at(b,'split',23),ink=paper*(.44+.20*twinned+(.56-.20*twinned)*a),x=426,d=46;
    label(g,fmt,215,y+27,42,P.bg,ink);
    for(let i=0;i<8;i++){
      const xx=x+i*d;
      // The outlines remain visible on the light page even for the white sign cell.
      block(g,[xx,y,d-1,53],i===0?P.white:i<=e?P.gold:P.lightCyan,ink);
      g.rect([xx,y,d-1,53],P.bg,1,ink*.85);
      code(g,str[i],xx+d/2,y+82,26,paper*v,'center',P.bg);
    }
    label(g,range,1207,y+27,42,P.bg,paper*v,'right','number');
  }
  const byteGuide=paper*at(b,'byte',14)*(1-at(b,'split',18));
  brace(g,426,426+8*46,480,8,P.bg,byteGuide);
  label(g,'8 bits',610,520,27,P.bg,byteGuide,'center','number');
  credit(g,'Micikevicius et al., 2022',1207,704,paper,P.bg);
  const x=1320;
  label(g,'H100',x,178,52,P.white,at(b,'h100',15));
  label(g,'Transformer Engine',x,233,32,P.white,at(b,'h100',15));
  label(g,'Forward',x,397,34,P.lightCyan,fwd);label(g,'Weights · Activations',x,448,27,P.white,fwd);
  label(g,'Backward',x,545,34,P.gold,back);label(g,'Gradients',x,595,27,P.white,back);
  for(const [y,a,c] of [[446,fwd,P.lightCyan],[594,back,P.gold]] as const)
    g.line([1258,y,1303,y],c,2.4,a,true,true);
  const scale=at(b,'scale',16);
  glass(g,[1318,660,345,70],P.purple,scale);
  g.tex('x \\approx s \\times q',1490,693,39,'formula',{color:P.white,a:scale,align:'center'});
  label(g,'张量缩放 · Per-tensor scale',1318,780,28,P.purple,scale);
  if(spec>0)g.line([214,312,214+984*spec,312],P.bg,1.7,paper*.9);
}

const mags=[0,.5,1,1.5,2,3,4,6]; // E2M1: both signs of each of these eight magnitudes.
const levels=[-6,-4,-3,-2,-1.5,-1,-.5,0,.5,1,1.5,2,3,4,6];
const scaleTargets=[.5,1.5,1,2];
function fp4NumberLine(g:Stage,b:Clock,y:number,compact:number){
  const x=234,w=1452,toX=(n:number)=>x+(n+6)*w/12;
  const bits=at(b,'patterns',44),extent=at(b,'six',18),a=at(b,'open',22);
  g.line([x-12,y,x+w+12,y],P.axis,2.2,a,true,true);
  for(const v of levels){
    const px=toX(v),p=clamp(bits*1.6-Math.abs(v)/10);
    if(v===0){
      // Two bit patterns, ONE coordinate. The small stem ties both zero dots to x=0.
      g.line([px,y-12,px,y+12],P.white,1.4,p);
      pulse(g,px,y-12,7,P.lightCyan,p);pulse(g,px,y+12,7,P.gold,p);
      label(g,'±0',px,y+54,25,P.white,p,'center','number');
    }else{
      g.line([px,y-8,px,y+9],P.axis,1.4,a);
      pulse(g,px,y,Math.abs(v)===6?8:6,v<0?P.lightCyan:P.gold,p);
      label(g,String(v).replace('-','−'),px,y+47,25,P.white,p,'center','number');
    }
  }
  brace(g,x,x+w,y-25,-15,P.white,extent*(1-compact));
  label(g,'[−6, +6]',x+w/2,y-80,42,P.white,extent*(1-compact),'center','formula');
}
export function micro(g:Stage,b:Clock){
  const bits=at(b,'four',18),compact=at(b,'blocks',54),model=at(b,'model',20),
    scales=at(b,'shared',30),spread=between(b,'ratios','wide');
  label(g,'四位浮点 · NVFP4',233,120,46,P.white,at(b,'format',16));
  label(g,'E2M1   /   4 bits',234,183,30,P.lightCyan,bits);
  [P.white,P.gold,P.gold,P.lightCyan].forEach((ink,i)=>block(g,[508+i*37,166,35,35],ink,bits));
  g.tex('2^4 = 16',696,183,32,'formula',{color:P.white,a:at(b,'patterns',15),align:'left'});
  label(g,'Nemotron-3 Super',1689,122,38,P.gold,model,'right');
  label(g,'FP4 pretraining',1689,174,28,P.white,at(b,'train',16),'right');
  const y=mix(415,300,compact);fp4NumberLine(g,b,y,compact);
  // Clear the zero encodings first; admit the block chart only once the axis is above y=350.
  const detail=(1-ease(compact/.35))*at(b,'patterns',22),blocksIn=ease((compact-.60)/.40);
  label(g,'1000',782,617,38,P.lightCyan,detail,'center','formula');
  label(g,'−0',782,676,38,P.white,detail,'center','number');
  label(g,'0000',1138,617,38,P.gold,detail,'center','formula');
  label(g,'+0',1138,676,38,P.white,detail,'center','number');
  g.path([[954,y+73],[954,529],[782,572]],P.lightCyan,1.5,detail,true);
  g.path([[966,y+73],[966,529],[1138,572]],P.gold,1.5,detail,true);
  label(g,'分块微缩放 · Block microscaling',234,436,34,P.white,blocksIn);
  g.tex('w \\approx S \\times s \\times q \\quad (S = 1)',1687,436,34,'formula',{color:P.purple,a:scales,align:'right'});
  for(let j=0;j<4;j++){
    // Transformer Engine NVFP4: E4M3 block scale, FP32 tensor scale S (fixed at one here).
    // The slider snaps to genuine E4M3 levels, not arbitrary hundredths between them.
    const x=234+j*371,w=333,y0=661,d=w/16,requested=mix(1,scaleTargets[j],spread);
    const step=2**(Math.floor(Math.log2(requested))-3),s=Math.round(requested/step)*step;
    const a=blocksIn;
    // Every group keeps its local 16-value pattern while ONE shared slider changes its amplitude.
    g.line([x,y0,x+w,y0],P.axis,1.8,a,false,true);
    for(let i=0;i<16;i++){
      const mag=mags[(i*5+j*3)%8],v=(i+(i>>2)+j)%2===0?mag:-mag;
      const h=v/6*44*s;
      if(mag)block(g,[x+i*d+1,Math.min(y0,y0-h),d-2,Math.abs(h)],v>0?P.green:P.lightCyan,a);
      else g.line([x+i*d+2,y0,x+(i+1)*d-2,y0],P.white,2,a);
    }
    const sx=x+(s-.5)/1.5*(w-25)+12.5,sy=529;
    g.line([x+12.5,sy,x+w-12.5,sy],P.purple,2.5,a*scales);
    g.line([sx,sy,sx,547],P.purple,1.7,a*scales,false,false,true);
    pulse(g,sx,sy,8,P.purple,a*scales);
    label(g,'s = '+s,x+w/2,491,26,P.white,a*scales,'center','formula');
    brace(g,x,x+w,766,11,P.purple,a);
    label(g,'16 × FP4',x+w/2,812,27,P.white,a,'center','formula');
  }
}

const weights=[.75,-.25,.125,-1.5,-.5,.25,1.25,-.75]; // All exactly representable in BF16.
export function oneBit(g:Stage,b:Clock){
  const q=at(b,'one',20),split=at(b,'distinction',27),ckpt=at(b,'checkpoint',18),frozen=at(b,'quantize',42),
    serve=at(b,'serve',18),train=at(b,'training',22),open=at(b,'openProblem',18);
  label(g,'训后量化 · Post-training',218,130,40,P.green,.4+.6*split);
  label(g,'从零预训练 · From scratch',1020,130,40,P.white,.40+.60*split);
  g.line([951,160,951,784],P.axis,1.3,.78,false,true);
  code(g,'W',242,236,32);label(g,'BF16',833,237,30,P.green,.38+.62*ckpt,'right');
  const a=.5+.5*ckpt;
  for(let i=0;i<weights.length;i++){
    const x=242+(i%4)*147,y=280+(i>>2)*54;
    glass(g,[x,y,143,50],P.green,a);
    code(g,signed(weights[i],3),x+71.5,y+25,24,a,'center');
  }
  g.tex('\\operatorname{sign}(W)',540,462,35,'formula',{color:P.white,a:Math.max(.24,q),align:'center'});
  for(let col=0;col<4;col++){
    const x=315+147*col,X=388+98*col;
    trace(g,[[x,394],[x,412],[mix(x,X,.3),438]],clamp(frozen*2),P.green,.69,1.6);
    trace(g,[[mix(x,X,.73),481],[X,505],[X,530]],clamp(frozen*2-1),P.green,.69,1.6);
  }
  for(let i=0;i<weights.length;i++){
    const x=338+(i%4)*98,y=548+(i>>2)*48,v=Math.sign(weights[i]);
    block(g,[x,y,95,45],v>0?P.green:P.blue,frozen);
    label(g,signed(v),x+47.5,y+22,27,P.white,frozen,'center','number');
  }
  label(g,'推理 · Inference serving  ✓',540,740,35,P.green,serve,'center');
  // A discontinuous quantizer, not a fabricated frontier training-loss trace.
  // Infinitesimal changes near zero can flip the output by two.
  const x=1044,w=603,mid=x+w/2,y0=461,dy=91;
  g.tex('\\operatorname{sign}(w)',x,234,35,'formula',{color:P.white,a:Math.max(.38,split),align:'left'});
  g.line([x,y0,x+w+15,y0],P.axis,1.6,.9,true,true);g.line([mid,y0+153,mid,y0-157],P.axis,1.6,.9,true,true);
  label(g,'w',x+w+31,y0,28,P.white,1,'left','formula');
  const qa=.30+.70*q;
  g.line([x,y0+dy,mid-2,y0+dy],P.lightCyan,4,qa,false,true);
  g.line([mid+2,y0-dy,x+w,y0-dy],P.coral,4,qa,false,true);
  label(g,'−1',x+8,y0+dy+34,29,P.lightCyan,qa,'left','number');
  label(g,'+1',x+w-8,y0-dy-36,29,P.coral,qa,'right','number');
  const t=between(b,'random','openProblem'),v=.52*Math.cos(t*5*Math.PI+.3);
  const px=mid+w*.5*v,py=y0-Math.sign(v)*dy;
  g.line([px,y0,px,py],P.white,1.6,train,false,false,true);
  pulse(g,px,py,10,v>0?P.coral:P.lightCyan,train);
  label(g,'随机初值 · Random init',x,648,30,P.white,train);
  label(g,'Unsolved at frontier',x,740,43,P.coral,open);
}

const lhs=[[1,2,0],[0,1,1]],rhs=[[1,0],[0,1],[1,2]];
const mul=lhs.map(row=>rhs[0].map((_,c)=>row.reduce((s,v,k)=>s+v*rhs[k][c],0)));
function matrix(g:Stage,x:number,y:number,arr:number[][],ink:string,a:number,focus:(r:number,c:number)=>boolean){
  const d=49;
  for(let r=0;r<arr.length;r++)for(let c=0;c<arr[r].length;c++){
    const op=a*(focus(r,c)?1:.20);
    block(g,[x+c*d,y+r*d,d-2,d-2],ink,op);
    label(g,String(arr[r][c]),x+(c+.5)*d,y+(r+.5)*d-1,26,P.white,op,'center','number');
  }
}
export function partition(g:Stage,b:Clock){
  const amp=at(b,'amp',22),fast=at(b,'matmul',24),act=at(b,'activations',18),grad=at(b,'gradients',18),
    guard=at(b,'sensitive',25),soft=at(b,'softmax',20),norm=at(b,'variance',20),
    opt=at(b,'optimizer',20),full=at(b,'float',15);
  label(g,'混合精度 · Mixed precision',960,102,45,P.white,1,'center');
  code(g,'torch.amp.autocast',960,171,31,amp,'center');
  const left:Point[]=[[960,206],[960,230],[540,230],[540,275]],right:Point[]=[[960,230],[1380,230],[1380,275]];
  g.path(left,P.axis,1.7,.68,true); g.path(right,P.axis,1.7,.68,true);
  trace(g,left,Math.max(.35,amp),P.lightCyan,1,2.6,5);trace(g,right,Math.max(.08,guard),P.gold,1,2.6,5);
  const f=at(b,'formats',20);
  label(g,'BF16  /  FP8',540,323,51,P.lightCyan,.3+.7*f,'center');
  label(g,'FP32',1380,323,51,P.gold,.28+.72*full,'center');
  label(g,'矩阵乘 · MatMul',214,402,32,P.white,.25+.75*fast);
  const k=Math.floor(between(b,'matmul','gradients')*3.999),r=k>>1,c=k%2;
  const a=.38+.62*fast,s=467;
  matrix(g,213,s,lhs,P.blue,a,(i)=>i===r);
  matrix(g,455,s-24,rhs,P.green,a,(_,j)=>j===c);
  label(g,'×',405,s+46,42,P.white,a,'center','formula');
  label(g,'=',606,s+46,37,P.white,a,'center','formula');
  matrix(g,657,s,mul,P.cyan,a,(i,j)=>i===r&&j===c);
  label(g,'W',282,619,29,P.lightCyan,a,'center','formula');label(g,'X',502,619,29,P.green,a,'center','formula');
  label(g,'Y · Activations',706,619,29,P.lightCyan,act,'center','formula');
  trace(g,[[706,640],[706,674],[282,674],[282,640]],grad,P.green,1,2.3,4);
  label(g,'∇W  ·  Gradients',499,719,30,P.green,grad,'center','formula');
  label(g,'BF16 · autocast     /     FP8 · Transformer Engine',212,801,26,P.white,fast);
  // Autocast routes ops. Optimizer state is kept separately and receives its own gradient path.
  const sx=1024,rx=1666;
  const decl=[['Softmax','\\exp(x - \\max x)',soft],['RMSNorm','\\operatorname{mean}(x^2)',norm],['AdamW','m,\\; v',opt]] as const;
  for(let i=0;i<decl.length;i++){
    const [op,expr,a]=decl[i],y=409+i*132,opac=.23+.77*a;
    glass(g,[sx,y,rx-sx,81],P.gold,opac);
    label(g,op,sx+24,y+39,34,P.white,opac);
    g.tex(expr,rx-24,y+40,33,'formula',{color:P.white,a:opac,align:'right'});
  }
  trace(g,[[764,674],[886,674],[886,714],[1012,714]],opt,P.green,1,2.3,4);
  label(g,'归约与状态 · Reductions & states',sx,801,28,P.gold,full);
}
