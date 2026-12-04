import {Clock, Stage, P, axes, ease, enter, glass, ink, line, mix, ring, sample,
  span, until, type Ink, type Point} from './canvas';
import {largeModel, reading, smallModel} from './measurements';

const left=229,full=1693,top=394,bottom=725;
const lo=largeModel[0][0],hi=largeModel[largeModel.length-2][0];
const px=(d:number,right:number)=>mix(left+43,right-45,Math.log(d/lo)/Math.log(hi/lo));
const py=(loss:number)=>mix(bottom-28,top+20,Math.log(loss/2.58)/Math.log(4.83/2.58));
const hidden=.49;
function series(g:Stage,data:Point[],c:Ink,right:number,limit:number,a:number) {
  if(a<=0)return;
  const dEnd=lo*(hi/lo)**limit;
  for(let i=0;i<data.length;i++) {
    const [d,v]=data[i],x=px(d,right),y=py(v),u=Math.log(d/lo)/Math.log(hi/lo);
    if(u<=1)sample(g,x,y,c,a*ease((limit-u+.028)/.028),6.8);
    if(i===data.length-1||d>=dEnd)continue;
    const next=Math.min(data[i+1][0],dEnd);
    line(g,[x,y],[px(next,right),py(reading(data,next))],c,a,3.6);
  }
}

function rulers(g:Stage,a:number,units:number) {
  for (const [x,w,c,s,ticks] of [[219,434,P.cyan,'Model Size N',9],[1246,448,P.green,'Dataset Size D',6]] as const){
    ink(g,s,x,179,35,a);
    line(g,[x,242],[x+w,242],c,a,3.6);
    for(let j=0;j<ticks;j++){
      const xx=x+w*j/(ticks-1);
      line(g,[xx,242],[xx,242+(j%2===0?19:11)],c,a,2.2);
    }
    ink(g,c===P.cyan?'Parameters':'Tokens',x+w,302,28,units,'right');
  }
}
function ratio(g:Stage,a:number,unknown:number,highlight:number) {
  g.rect([741,187,438,102],P.gold,2.6,a,true,true);
  ink(g,'N : D  =  ?',960,238,37,unknown,'center');
  ink(g,'N : D  =  1 : 1 ?',960,238,37,highlight,'center');
}
function mask(g:Stage,right:number,a:number,question:number,risk:number) {
  const x=px(lo*(hi/lo)**(hidden+.032),right), w=right-x-15;
  g.rect([x,top+8,w,bottom-top-27],P.gold,2.5,a,true,true);
  ink(g,'?',x+w/2,(top+bottom)/2,60,question,'center',P.gold);
  ink(g,'容量是否干扰斜率 · Capacity Interference?',x+w/2,(top+bottom)/2,27,risk,'center',P.white,'anchor');
}

export function question(g:Stage,b:Clock) {
  const open=enter(b,'open'), names=enter(b,'units'), risk=enter(b,'capacity');
  rulers(g,open,names);
  ratio(g,enter(b,'phrase'),enter(b,'larger')*until(b,'strict'),enter(b,'strict'));
  axes(g,left,top,full,bottom,open);
  ink(g,'log Test Loss',left,352,29,open);
  ink(g,'log Training Tokens D',full,777,28,open,'right');
  const u=hidden*(.38*span(b,'open','scaling')+.62*span(b,'student','setup'));
  series(g,largeModel,P.cyan,full,u,open);
  mask(g,full,open,open*until(b,'capacity'),risk);
  ink(g,'参数与词元异单位 · Params vs Tokens',220,115,30,names*until(b,'ask'),'left',P.white,'anchor');
  ink(g,'存在 1:1 门槛？ · Strict 1:1 Ratio?',960,126,30,enter(b,'ask'),'center',P.white,'anchor');
  const pulse=enter(b,'strict')*(1-enter(b,'token'));
  g.rect([736,182,448,112],P.gold,2,.6*pulse*Math.sin(Math.PI*span(b,'strict','token'))**2,true);
  // The shared compositor owns the 180-frame hold and ring. Its centreline at x=960
  // has a clear lower margin; the pose, labels and question remain still at full opacity.
}

export function recognize(g:Stage,b:Clock) {
  const reveal=span(b,'open','curve'), squeeze=span(b,'extra','either');
  const right=mix(full,1038,squeeze),rules=until(b,'saying'), change=enter(b,'ten');
  rulers(g,rules,rules);ratio(g,rules,0,rules);
  axes(g,left,top,right,bottom);
  ink(g,'log Test Loss',left,352,29,1);
  ink(g,'log Training Tokens D',right,777,28,1,'right');
  series(g,largeModel,P.cyan,right,mix(hidden,1,reveal),1);
  series(g,smallModel,P.coral,right,span(b,'model','plateau'),enter(b,'small'));
  const fog=1-enter(b,'release',32);
  mask(g,right,fog,0,fog);
  const cursor=span(b,'fit','loss')*.42+span(b,'loss','bend')*.23+span(b,'limited','conversion')*.30;
  const d=lo*(hi/lo)**cursor, x=px(d,right),scan=enter(b,'extra');
  line(g,[x,top+9],[x,bottom-8],P.gold,scan,1.8,true);
  ring(g,x,py(reading(largeModel,d)),11.6,P.gold,scan,1.9);
  ring(g,x,py(reading(smallModel,d)),11.6,P.gold,scan,1.9);
  ink(g,'小模型容量平台 · Capacity Plateau',right-27,353,28,enter(b,'capacity')*until(b,'saying'),'right',P.white,'anchor');
  // These legends name the two independent training series on the same token axis.
  const ids=enter(b,'saying');
  line(g,[left,286],[left+46,286],P.coral,ids,3);
  ink(g,'393.2K',left+72,286,25,ids);
  line(g,[left+223,286],[left+269,286],P.cyan,ids,3);
  ink(g,'302M',left+294,286,25,ids);
  const l=1105,w=285,y=469,h=142,slope=enter(b,'slope'),sub=enter(b,'explicit');
  ink(g,'两条实操判据 · Slope Zone or Subtract',l,391,29,slope,'left',P.white,'anchor');
  glass(g,[l,y,w,h],P.green,slope);
  ink(g,'Stay in',l+w/2,y+45,27,slope,'center');
  ink(g,'Sloping Regime',l+w/2,y+99,27,slope,'center');
  glass(g,[l+w+27,y,w,h],P.purple,sub);
  ink(g,'Fit & Subtract',l+1.5*w+27,y+45,27,sub,'center');
  ink(g,'Asymptote',l+1.5*w+27,y+99,27,sub,'center');
  ink(g,'Data-Limited Power-Law Regime',l,686,29,slope,'left',P.green);
  const cross=enter(b,'asymptote')*until(b,'saying');
  line(g,[1130,210],[1152,260],P.coral,cross,3);line(g,[1130,260],[1152,210],P.coral,cross,3);
  glass(g,[710,188,965,100],P.gold,change);
  ink(g,'~10× Rule of Thumb',745,237,40,change);
  ink(g,'Not Unit Conversion',1265,240,29,enter(b,'limited'));
  ink(g,'10× 仅作经验口诀 · ~10× Practical Heuristic',741,150,29,change,'left',P.white,'anchor');
  const port=span(b,'limited','conversion');
  const aperture=mix(1447,1657,port);
  g.rect([aperture,748,39,40],P.cyan,2.4,enter(b,'limited'),true);
  line(g,[l,768],[aperture-9,768],P.cyan,enter(b,'limited'),2);
}
