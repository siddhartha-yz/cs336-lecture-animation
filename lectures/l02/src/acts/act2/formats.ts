import {Stage,Clock,P,at,between,until,clamp,ease,mix,label,code,brace,block,pulse,trace} from './ink';

const X=252,D=44,H=57,TOP=211,SLOT=399,LOW=569;
type Format={name:string;e:number;m:number;ex:string;frac:string};
const F32:Format={name:'FP32',e:8,m:23,ex:P.gold,frac:P.cyan};
const F16:Format={name:'FP16',e:5,m:10,ex:P.orange,frac:P.lightCyan};
const BF:Format={name:'BF16',e:8,m:7,ex:P.gold,frac:P.lightCyan};
const word=new DataView(new ArrayBuffer(4));
function ieee(x:number){word.setFloat32(0,x);return word.getUint32(0);}
function bfloat(x:number){const raw=ieee(x);return ((raw+0x7fff+((raw>>>16)&1))>>>16);}
const probe=1e-8,rawProbe=ieee(probe),bfProbe=bfloat(probe);
const probeWord=rawProbe.toString(2).padStart(32,'0'),bfWord=bfProbe.toString(2).padStart(16,'0');
const normalLo=2**-126,normalHi=(2-2**-23)*2**127,minHalf=2**-24,maxHalf=65504;
const logUnit=(v:number)=>clamp((Math.log10(v)-Math.log10(normalLo))/(Math.log10(normalHi)-Math.log10(normalLo)));

function cell(g:Stage,x:number,y:number,i:string,c:string,a:number){
  block(g,[x+1,y,D-2,H],c,a);
  if(i==='1')g.line([x+9,y+7,x+D-9,y+7],P.white,2.4,a);
  if(i)code(g,i,x+D/2,y+H+21,22,a,'center');
}
function strip(g:Stage,fmt:Format,y:number,bits:string,a=1,parts=[1,1,1],skip:number[]=[]){
  for(let i=0;i<1+fmt.e+fmt.m;i++)if(!skip.includes(i)){
    const k=i===0?0:i<=fmt.e?1:2;
    cell(g,X+D*i,y,bits[i]??'',[P.white,fmt.ex,fmt.frac][k],a*parts[k]);
  }
}
function groups(g:Stage,fmt:Format,y:number,a=1,parts=[1,1,1]){
  label(g,'S · 1',X+D/2,y,24,P.white,a*parts[0],'center');
  label(g,'Exponent · '+fmt.e,X+D*(1+fmt.e/2),y,28,fmt.ex,a*parts[1],'center');
  label(g,'Mantissa · '+fmt.m,X+D*(1+fmt.e+fmt.m/2),y,28,fmt.frac,a*parts[2],'center');
}
function blank(g:Stage,y:number,a:number){
  g.rect([X,y,D*16,H],P.gold,2,a,true,true);
  for(let i=1;i<16;i++)g.line([X+i*D,y+5,X+i*D,y+H-5],P.gold,1,.4*a,false,false,true);
}

export function anatomy(g:Stage,b:Clock){
  const sg=at(b,'sign',13),ex=at(b,'exponent',14),ma=at(b,'mantissa',19);
  const neg=sg*(1-at(b,'exponent',14)),s=neg>.55?-1:1;
  // Visit the smallest and largest normal numbers, then magnify four actual ULPs at one.
  const lo=between(b,'powers','smallEnd'),hi=between(b,'smallEnd','largeEnd'),back=at(b,'mantissa',35);
  const e=Math.round(mix(mix(-126*lo,127,hi),0,back)), sweep=between(b,'ticks','resolution');
  // The lens moves continuously; only the stored FP32 word rounds to a representable ULP.
  const frac=1+mix((1-2**-23)*hi,4*sweep*2**-23,back);
  const n=Math.fround(s*(2**e)*frac),pattern=ieee(n).toString(2).padStart(32,'0');
  const lit=[.44+.56*sg,.44+.56*ex,.44+.56*ma];
  label(g,'单精度 · IEEE-754 FP32',X,99,45);
  label(g,'32 bits   /   4 B',1660,102,35,P.lightCyan,at(b,'width',14),'right','formula');
  strip(g,F32,TOP,pattern,1,lit);groups(g,F32,TOP-42,1,lit);
  label(g,'符号 · Sign',X,354,30,P.white,sg*(1-ma));
  label(g,neg>.55?'−':'＋',X+205,352,39,P.white,sg*(1-ma),'center','formula');
  g.tex('E - 127 = '+e,783,357,31,'formula',{color:P.gold,a:ex,align:'center'});
  g.tex('\\Delta\\text{ at } 1 = 2^{-23}',1660,357,32,'formula',{color:P.lightCyan,a:ma,align:'right'});
  const l=X,r=1660,ay=515,u=logUnit(Math.abs(n)),cx=mix(l,r,u);
  label(g,'动态范围 · Normal range',l,446,33,P.gold);
  g.line([l,ay,r,ay],P.axis,2,1,false,true);
  for(let j=0;j<=8;j++){const x=mix(l,r,j/8);g.line([x,ay-7,x,ay+9],P.axis,1.5,.96);}
  g.line([l,ay,r,ay],P.gold,3.3,ex,false,true);
  g.tex('1.18 \\times 10^{-38}',l,ay+43,32,'number',{color:P.white,a:at(b,'smallEnd',12),align:'left'});
  g.tex('3.40 \\times 10^{38}',r,ay+43,32,'number',{color:P.white,a:at(b,'largeEnd',12),align:'right'});
  g.line([cx,ay-15,cx,ay+15],P.gold,2,ex);pulse(g,cx,ay,8,P.gold,ex);
  // The microscope does not claim that four ticks fill the whole interval [1,2).
  const faint=.18+.82*ma,my=731,mx=750,mr=1545,join=X+(r-X)*logUnit(1);
  g.path([[join,ay+17],[join,603],[mx,661]],P.lightCyan,1.7,ma,true,true);
  label(g,'分辨率 · Resolution',X,704,32,P.lightCyan,ma);
  g.tex('1 + k \\cdot 2^{-23}',X,763,37,'formula',{color:P.white,a:ma,align:'left'});
  g.line([mx,my,mr,my],P.lightCyan,2.6,faint,false,true);
  for(let j=0;j<=4;j++){const x=mix(mx,mr,j/4);g.line([x,my-15,x,my+15],P.lightCyan,2.1,faint);label(g,'k = '+j,x,my+47,25,P.white,ma,'center','formula');}
  pulse(g,mix(mx,mr,sweep),my,9,P.lightCyan,ma);
}

function rangeTrack(g:Stage,x:number,y:number,w:number,shrink:number,a=1){
  const left=x+w*logUnit(2**-14),right=x+w*logUnit(maxHalf);
  g.line([x,y,x+w,y],P.axis,2,a,false,true);
  const l=mix(x,left,shrink),r=mix(x+w,right,shrink);
  g.line([l,y,r,y],shrink>.5?P.orange:P.gold,6,a,false,true);
  for(const k of [l,r])g.line([k,y-13,k,y+13],P.white,1.6,a);
  return {l,r};
}
export function cliff(g:Stage,b:Clock){
  const half=at(b,'half',30),narrow=at(b,'shrink',43),limit=at(b,'max',15),
    input=at(b,'input',16),fall=between(b,'underflows','zero'),result=at(b,'zero',12),warn=at(b,'nan',12);
  label(g,'半精度 · FP16',X,99,45);
  label(g,'FP32',X,TOP-37,33);
  label(g,'4 B',1660,TOP-37,34,P.white,1,'right','number');
  strip(g,F32,TOP,input>.5?probeWord:'00111111100000000000000000000000',.91);
  const y=378;
  label(g,'FP16',X,y-37,33,P.white,half);
  label(g,'1 + 5 + 10',956,y-39,32,P.lightCyan,at(b,'five',14),'right','formula');
  strip(g,F16,y,result>.5?'0000000000000000':input>.1?'':limit>.5?'0111101111111111':'0011110000000000',half,[1,.58+.42*at(b,'five',14),.58+.42*at(b,'ten',14)]);
  label(g,'2 B',1065,y+26,49,P.lightCyan,at(b,'bytes',13),'left','number');
  label(g,'上限 · Max finite',1345,y-7,26,P.white,limit);
  label(g,'65,504',1345,y+44,47,P.orange,limit,'left','number');

  label(g,'对数范围 · Normal |x|',X,535,31,P.gold);
  rangeTrack(g,X,595,571,narrow);
  label(g,'FP32',X,638,26,P.white);label(g,'FP16',X+571,638,26,P.orange,narrow,'right');
  // At the origin the interval is linear, not logarithmic: 1e−8 is below the midpoint
  // between zero and the least positive half subnormal, so round-to-nearest selects zero.
  const zx=1041,zw=598,zy=595,q=probe/minHalf,px=zx+zw*mix(q,0,fall);
  label(g,'零附近 · Near zero',zx,535,31,P.lightCyan,at(b,'cliff',15));
  g.line([zx,zy,zx+zw,zy],P.lightCyan,2.4,input,false,true);
  for(const t of [0,.5,1])g.line([zx+zw*t,zy-12,zx+zw*t,zy+12],t===.5?P.axis:P.lightCyan,2,input);
  label(g,'0',zx,zy+43,26,P.white,input,'center','number');
  g.tex('2^{-24}',zx+zw,zy+43,29,'number',{color:P.white,a:input,align:'center'});
  pulse(g,px,zy,8,fall>.55?P.coral:P.lightCyan,input);
  code(g,'torch.tensor([1e-8], dtype=torch.float16)',X,733,27,input);
  label(g,'1e−8',zx+zw*q,zy-34,27,P.lightCyan,input*(1-fall),'center','number');
  label(g,'0.0',zx,735,65,P.coral,result,'left','number');
  label(g,'下溢 · Underflow',zx+139,742,31,P.coral,at(b,'underflows',13));
  g.tex('\\text{Training: } \\nabla = 0',zx,811,28,'formula',{color:P.coral,a:at(b,'unstable',12),align:'left'});
  label(g,'/  NaN',zx+211,811,28,P.coral,warn);
}

function dilemmaRack(g:Stage,fp:number,hp:number,a:number,question:number,price:number,low:number) {
  label(g,'FP32',X,TOP-41,35,P.white,fp);
  strip(g,F32,TOP,probeWord,fp);
  label(g,'4 B   /   Tensor Core throughput ↓',1660,TOP-40,32,P.gold,price,'right','formula');
  label(g,'FP16',X,low-39,35,P.white,hp);
  strip(g,F16,low,'0000000000000000',hp);
  label(g,'16-bit budget',X,SLOT-44,32,P.gold,a);
  blank(g,SLOT,a);
  label(g,'2 B',1008,SLOT+26,45,P.gold,a,'left','number');
  label(g,'?',1380,SLOT+22,76,P.gold,question,'center','question');
}
export const dilemmaLowY=(frame:number)=>mix(378,LOW,ease((frame-26)/64));
export function dilemma(g:Stage,b:Clock){
  const fp=at(b,'fp32',20),hp=at(b,'fp16',23),budget=at(b,'budget',22),question=at(b,'reallocate',19);
  label(g,'两字节 · Two bytes',X,99,43);
  dilemmaRack(g,.90+.10*fp,1-.55*ease((b.frame-90)/70)*(1-hp),budget,question,at(b,'price',16),dilemmaLowY(b.frame));
  g.tex('10^{-8}',1085,LOW+16,40,'formula',{color:P.coral,a:at(b,'tiny',15),align:'left'});
  g.tex('\\to 0.0',1202,LOW+16,40,'formula',{color:P.coral,a:at(b,'zeros',12),align:'left'});
  label(g,'Max finite: 65,504',1085,LOW+73,31,P.coral,at(b,'overflow',17),'left','formula');
  brace(g,X,X+16*D,LOW+101,15,P.coral,at(b,'overflow',16));
  // Keep (960, 836) unoccupied. The shared story draws the only timer after voice end.
}

export function bargain(g:Stage,b:Clock){
  const name=at(b,'name',20),budget=at(b,'budget',20),grant=between(b,'restore','eight'),
    match=at(b,'eight',22),ok=at(b,'probe',15),resolution=at(b,'trade',30);
  label(g,'两字节 · Two bytes',X,99,43,P.white,1-name);
  label(g,'大脑浮点 · bfloat16',X,99,45,P.white,name);
  label(g,'Google Brain, 2018',1660,103,30,P.white,at(b,'year',16),'right','source');
  const prior=1-at(b,'year',23);
  label(g,'4 B   /   Tensor Core throughput ↓',1660,TOP-40,32,P.gold,prior,'right','formula');
  g.tex('10^{-8}',1085,LOW+16,40,'formula',{color:P.coral,a:prior,align:'left'});
  g.tex('\\to 0.0',1202,LOW+16,40,'formula',{color:P.coral,a:prior,align:'left'});
  label(g,'Max finite: 65,504',1085,LOW+73,31,P.coral,prior,'left','formula');
  brace(g,X,X+16*D,LOW+101,15,P.coral,prior);
  label(g,'FP32',X,TOP-41,35);
  strip(g,F32,TOP,probeWord,1);
  label(g,'8 exponent bits',X+5*D,TOP-40,28,P.gold,match,'center');
  blank(g,SLOT,1-budget);
  label(g,'16-bit budget',X,SLOT-44,32,P.gold,1-budget);
  label(g,'?',1380,SLOT+22,76,P.gold,1-name,'center','question');
  label(g,'2 B',1008,SLOT+26,45,P.gold,1,'left','number');
  const fp16Out=1-ease(budget/.45),rangeIn=ease((budget-.55)/.45);
  label(g,'FP16',X,LOW-39,35,P.white,fp16Out);
  strip(g,F16,LOW,'0000000000000000',fp16Out);
  label(g,'BF16',X-24,SLOT+27,32,P.white,budget,'right');
  // Positions 6,7,8 are the first three FP16 fraction bits, and the last three BF16
  // exponent bits. They lift out, change field, and seat in those SAME positions.
  const slots=[0,1,2,3,4,5,9,10,11,12,13,14,15];
  for(const i of slots){
    const x=X+i*D;
    if(i>0&&i<=5){
      cell(g,x,SLOT,'',P.orange,budget*(1-grant));
      cell(g,x,SLOT,'',P.gold,budget*grant);
    }else cell(g,x,SLOT,'',i===0?P.white:P.lightCyan,budget);
    code(g,bfWord[i],x+D/2,SLOT+H+21,22,match,'center');
  }
  for(let i=0;i<3;i++){
    const lift=at(b,'steal',47,i*5),seat=at(b,'restore',38,i*5),arc=lift*(1-seat),j=6+i;
    if(arc>.01)g.rect([X+j*D+1,SLOT,D-2,H],P.gold,1.7,budget,true,true);
    const x=X+j*D-22*arc,y=SLOT-75*arc;
    cell(g,x,y,'',P.lightCyan,budget*(1-lift));
    cell(g,x,y,'',P.gold,budget*lift);
    code(g,bfWord[j],X+(j+.5)*D,SLOT+H+21,22,match,'center');
  }
  g.tex('3\\text{ bits: } M \\to E',1334,SLOT+27,36,'formula',{color:P.gold,a:at(b,'steal',16)*(1-at(b,'restore',21)),align:'left'});
  const end=X+D*(6+3*grant);
  brace(g,X+D,end,SLOT+99,12,P.gold,budget);
  g.tex('1 + 8 + 7',1334,SLOT+27,41,'formula',{color:P.gold,a:match,align:'left'});
  for(const x of [X+D,X+9*D])g.line([x,TOP+93,x,SLOT-11],P.gold,1.7,at(b,'same',24),false,true,true);
  const axisY=679,ax=X,aw=638;
  label(g,'动态范围 · Normal range',ax,axisY-76,32,P.gold,rangeIn);
  const range=at(b,'range',42);
  rangeTrack(g,ax,axisY,aw,1-range,rangeIn);
  const nx=ax+aw*logUnit(probe);
  pulse(g,nx,axisY,9,P.green,ok);g.tex('10^{-8}',nx,axisY+44,30,'number',{color:P.green,a:ok,align:'center'});
  code(g,'torch.tensor(1e-8).bfloat16() != 0',ax,802,26,at(b,'nonzero',12),'left',P.green);
  label(g,'分辨率 · Resolution',1046,axisY-76,32,P.lightCyan,resolution);
  g.line([1046,axisY,1660,axisY],P.lightCyan,2.3,resolution,false,true);
  for(let i=0;i<=4;i++){const x=mix(1046,1660,i/4);g.line([x,axisY-15,x,axisY+15],P.lightCyan,2.4,resolution);}
  brace(g,1046,1199.5,axisY+19,11,P.lightCyan,resolution);
  g.tex('\\Delta\\text{ at } 1 = 2^{-7}',1046,802,37,'formula',{color:P.white,a:resolution,align:'left'});
}
