import {Clock, type Stage} from '../../stage';
import type {Shot} from '../../timeline';
import {P, between, bits, clamp, ease, focus, label, mix, on, span, swap, term, type Draw} from './ink';

// The ruler on the right has the SAME endpoints on both rows. It shows
// spacing within one binade; the large signed number is the separate range.
export const splitFloat:Draw=(g,b)=>{
  const intro=on(b,'fp8'), seven=on(b,'seven'), split=on(b,'split',42);
  term(g,'浮点位域','FP8 fields',192,111,43);
  label(g,'1 + 7 = 8 bit',1685,112,41,P.lightCyan,focus(seven),'right');
  const x=216,w=96;
  for(let i=0;i<2;i++){
    const y=274+317*i, n=i?5:4, hue=i?P.orange:P.gold;
    const active=i?on(b,'lower'):on(b,'upper');
    const exp=i?on(b,'fifth'):on(b,'exponent');
    const frac=i?on(b,'two'):on(b,'mantissa');
    const a=i?focus(split):intro;
    if(i===0&&intro<1){
      label(g,'BF16',x,y-65,46,P.white,1-intro,'left');
      bits(g,x,y,8*w,72,16,P.lightCyan,1-intro);
    }
    const [byteName,fieldName]=swap(split);
    if(i===0)label(g,'FP8',x,y-65,46,P.white,intro*byteName,'left');
    label(g,i?'E5M2':'E4M3',x,y-65,46,P.white,focus(active)*fieldName,'left');
    term(g,i?'反向':'前向',i?'Gradients':'Weights & activations',1000,y-63,29,i?P.orange:P.gold,
      i?on(b,'backward'):on(b,'forward'),'right');
    for(let j=0;j<8;j++){
      const ink=j===0?P.white:j<=n?hue:P.cyan;
      g.data([x+j*w,y,w-3,72],ink,.88*a*(j===0?1:focus(j<=n?exp:frac)));
    }
    for(const [x0,len,s,ink,seen] of [
      [x,w-3,'S',P.white,seven],
      [x+w,w*n-3,n+' E',hue,exp],
      [x+w*(1+n),w*(7-n)-3,(7-n)+' M',P.cyan,frac],
    ] as const){
      span(g,x0,y+98,len,ink,focus(seen),true);
      label(g,s,x0+len/2,y+138,29,ink,focus(seen));
    }
    const rulerX=1197,rulerW=478, Y=y+82, divs=i?4:8;
    label(g,i?'±57,344':'±448',rulerX,y-48,58,hue,focus(i?on(b,'range'):active),'left');
    g.line([rulerX,Y,rulerX+rulerW,Y],P.white,2,a,false,true);
    for(let k=0;k<=divs;k++){
      const X=rulerX+rulerW*k/divs;
      g.line([X,Y-9,X,Y+10],P.white,1.6,a,false,true);
      g.dot(X,Y,5.5,P.cyan,focus(frac),true);
    }
    label(g,'1',rulerX,Y+42,28,P.white,a);
    label(g,'2',rulerX+rulerW,Y+42,28,P.white,a);
    label(g,'Δ = 1/'+divs,rulerX+rulerW/2,Y+49,30,P.cyan,frac);
  }
};

// A concrete tensor for which all 127 ordinary values really do round to
// zero. Power-of-two fractions are constructed examples, not measured data.
const blockShift=[0,1,2,1];
const normal=(i:number)=>2**(-12-blockShift[Math.floor(i/32)])*(1+((7*i+Math.floor(i/16)*3)%13)/4);
const spikeIndex=2*16+10, normalMax=2**-10;
const nearestEven=(v:number)=>v%1===.5 ? 2*Math.round(v/2) : Math.round(v);
function e4m3(x:number){
  if(x<=0)return 0;
  const step=2**Math.max(-9,Math.floor(Math.log2(x))-3);
  return Math.min(448,step*nearestEven(x/step));
}
export const tensorScale:Draw=(g,b)=>{
  const initial=normalMax/448, final=1000/448;
  const fit=on(b,'fit',45), spike=on(b,'spike',26);
  const stretch=ease(between(b,'expand','ordinary'));
  const scale=initial*(final/initial)**stretch;
  const x=205,y=287,dx=56,dy=52,w=16*dx,h=8*dy;
  term(g,'全张量缩放','Per-tensor scale',x,117,42);
  label(g,'8 × 16',x,218,31,P.white,1,'left');
  const spikeX=x+(spikeIndex%16+.5)*dx, spikeY=y+(Math.floor(spikeIndex/16)+.5)*dy;
  // Read the anomalous row and column from the margins; the pointer never
  // runs through 127 unrelated cells.
  const locator=on(b,'token');
  g.line([x-38,spikeY,x-20,spikeY],P.yellow,3,locator);
  g.line([spikeX,y-23,spikeX,y-44],P.yellow,3,on(b,'channel'));
  g.path([[spikeX-38,y-58],[spikeX-15,y-58],[spikeX,y-58-62*spike],
    [spikeX+15,y-58],[spikeX+38,y-58]],P.yellow,3,spike,true);
  label(g,'10³',spikeX+69,199,43,P.yellow,spike,'left');
  for(let j=0;j<=16;j++)g.line([x+j*dx,y,x+j*dx,y+h],P.blue,1,.36,false,true);
  for(let j=0;j<=8;j++)g.line([x,y+j*dy,x+w,y+j*dy],P.blue,1,.36,false,true);
  let zeros=0;
  for(let i=0;i<128;i++){
    const val=normal(i),selected=i===spikeIndex;
    const sample=selected?mix(val,1000,spike):val;
    const q=e4m3(sample/scale);
    if(!selected&&q===0)zeros++;
    const ht=(dy-10)*clamp(q*scale/normalMax);
    if(ht<.6)continue;
    const u=val/normalMax;
    const ink=selected&&spike>.03?P.yellow:u>.70?P.lightCyan:u>.45?P.cyan:P.blue;
    g.data([x+(i%16)*dx+6,y+(Math.floor(i/16)+1)*dy-5-ht,dx-12,ht],ink,.84+.14*fit);
  }
  g.tex('|x| \\le 2^{-10}',x,767,32,'formula',{color:P.lightCyan,align:'left'});
  label(g,'127 / 128',x+335,767,32,P.white,spike,'left');
  g.tex('\\hat{x} = s \\cdot Q(x / s)',1647,121,36,'formula',{color:P.white,a:focus(on(b,'scale')),align:'right',write:on(b,'scale',42)});
  const sx=1290, top=264, bottom=673, knob=mix(bottom,top,stretch);
  const [formatView,scaleView]=swap(on(b,'scale',35));
  label(g,'E4M3',sx+43,214,35,P.white,formatView,'left');
  g.tex('|x| > 448',sx+43,326,33,'formula',{color:P.orange,a:on(b,'overflow')*formatView,align:'left'});
  g.tex('|x| < 2^{-10} \\to 0',sx+43,534,32,'formula',{color:P.coral,a:on(b,'underflow')*formatView,align:'left'});
  g.line([sx,top,sx,bottom],P.axis,3,1,false,true);
  for(let j=0;j<=6;j++)g.line([sx-10,mix(top,bottom,j/6),sx+10,mix(top,bottom,j/6)],P.axis,2);
  g.dot(sx,knob,11,P.gold,scaleView*focus(on(b,'factor')),true);
  label(g,'FP32  s',sx+43,214,35,P.gold,scaleView,'left');
  g.tex('\\frac{10^3}{448}',sx+43,top+7,28,'formula',{color:P.gold,a:scaleView*focus(spike),align:'left'});
  g.tex('\\frac{2^{-10}}{448}',sx+43,bottom,28,'formula',{color:P.lightCyan,a:scaleView,align:'left'});
  g.tex('Q(x / s) = 0',sx+43,472,33,'formula',{color:P.coral,a:on(b,'crush')*(.8+.2*on(b,'zero')),align:'left'});
  label(g,zeros+' / 127',sx+43,542,45,P.coral,on(b,'crush'),'left');
};

const powers:Record<number,string>={[-18]:'⁻¹⁸',[-19]:'⁻¹⁹',[-20]:'⁻²⁰',2:'²'};
// Keep the identical 128 inputs. Reindexing the 8×16 display as four 1×32
// blocks moves flat index 42 from (2,10) to (1,10); it is still the outlier.
export function paperBlocks(g:Stage,b:Clock,previous:Shot){
  const t=ease(between(b,'global','mx'));
  if(t<1){
    tensorScale(g,new Clock(previous,previous.frames-1));
    if(t===0)return;
    for(const m of g.items){
      m.a*=1-on(b,'sheet',24,-24);
      if(m.kind==='rect'&&m.fill===P.yellow)m.a=0; // carried below, never duplicated
    }
  }
  const paper=on(b,'sheet',24), inkIn=on(b,'sheet',26,4);
  g.paper([197,108,1526,677],paper);
  const left=266, sx=276,gridX=606,dx=32,ys=[340,433,526,619],inks=[P.cyan,P.green,P.purple,P.gold];
  const block=on(b,'blocks',38), share=on(b,'share',34), bitsOn=on(b,'scale',33);
  const e8=on(b,'e8'), spike=on(b,'spike',32), isolate=on(b,'local',44);
  term(g,'块级微缩放','MXFP8',left,181,45,P.bg,inkIn);
  const [sLabel,kLabel]=swap(on(b,'power',38));
  label(g,'xᵢ = X × pᵢ',1647,183,45,P.bg,inkIn*sLabel,'right');
  label(g,'xᵢ = 2ᵏ × pᵢ',1647,183,45,P.bg,kLabel,'right');
  g.line([left,238,1654,238],P.bg,1,.74*inkIn);
  label(g,'X : E8M0',sx,285,31,P.bg,inkIn*(.55+.45*e8),'left');
  label(g,'P₁ … P₃₂ : FP8',gridX,285,31,P.bg,inkIn,'left');
  label(g,'1 × 32',1630,285,31,P.bg,inkIn*focus(on(b,'thirtyTwo')),'right');
  const badRow=Math.floor(spikeIndex/32);
  for(let r=0;r<4;r++){
    const Y=ys[r],ink=inks[r], bad=r===badRow;
    const k=bad?2:-18-blockShift[r], scale=2**k;
    const code=(k+127).toString(2).padStart(8,'0');
    const recover=on(b,'mx',70,r*11), sf=inkIn*(.52+.48*bitsOn);
    for(let j=0;j<8;j++){
      const bx=sx+j*17;
      if(code[j]==='1')g.data([bx,Y+2,15,32],ink,sf);
      else g.rect([bx,Y+2,15,32],P.bg,1.2,sf,true);
    }
    label(g,'2'+powers[k],sx+204,Y+18,32,P.bg,inkIn*focus(share));
    g.line([sx+253,Y+17,gridX-35,Y+17],P.bg,1.5,inkIn*focus(share),true);
    if(bad)g.rect([gridX-10,Y-16,dx*32+18,66],P.orange,2,isolate,true);
    for(let c=0;c<32;c++){
      const i=32*r+c,outlier=i===spikeIndex,X=gridX+c*dx;
      const q=e4m3((outlier?1000:normal(i))/scale);
      // Within a block, height encodes the FP8 component p, not X·p.
      const ht=40*q/256;
      g.line([X,Y+40,X+dx-2,Y+40],P.bg,1.2,.40*inkIn);
      if(outlier){
        // Start at the exact yellow cell left by the tensor-scale painter.
        g.data([mix(771,X,t),mix(396,Y+38-ht,t),mix(44,dx-2,t),mix(42,ht,t)],P.yellow,mix(.98,.94,t));
        if(spike>0)label(g,'10³',1681,Y+18,25,P.bg,spike);
      }else if(q>0&&recover>0)g.data([X,Y+38-ht*recover,dx-2,ht*recover],ink,(.82+.16*block)*inkIn);
    }
  }
  span(g,gridX,692,dx*32-2,P.bg,.87*inkIn,true);
  label(g,'32 × FP8',gridX+dx*16,722,26,P.bg,inkIn);
  label(g,'8 exp + 0 mantissa',sx,702,26,P.bg,on(b,'zero'),'left');
  g.text(b.row.paper!.source+' · OCP Microscaling',1652,750,20,'source',
    {color:P.bg,a:inkIn,align:'right',font:'serif'});
}
