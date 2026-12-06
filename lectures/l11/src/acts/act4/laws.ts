import {Clock, Stage, P, anchor, axes, batchLaw, between, ease, label, logUnit, mix, modelNames,
  models, on, point, power, rateLaw, ring, sample, source, trace, until, xTick, yTick, type Plot, type XY} from './geometry';
import {texWithGloss} from '../../instruments';
import {batchOptima} from './measurements';

const graph:Plot={left:311,right:1354,top:250,bottom:723};
const inner:Plot={left:347,right:1312,top:297,bottom:692};
const dMin=3e9,dMax=1.2e11;
const xD=(d:number)=>point(inner,logUnit(d,dMin,dMax),0)[0];
const atD=(t:number)=>dMin*(dMax/dMin)**t;
function tokenAxis(g:Stage,a:number) {
  axes(g,graph,a);
  for(const [d,s] of [[4e9,'4B'],[1e10,'10B'],[4e10,'40B'],[1e11,'100B']] as const)xTick(g,xD(d),graph.bottom,s,a);
  label(g,'Training tokens D   (log)',graph.right,808,29,a,'right');
}
function legend(g:Stage,a:number,focus:number|null=null,amount=0) {
  label(g,'Model size N',1426,276,31,a,'left');
  for(const [i,name] of modelNames.entries()){
    const y=352+i*75,ink=a*(focus===null||focus===i?1:mix(1,.36,amount));
    g.line([1601,y,1687,y],models[i],3,ink,false,true);
    sample(g,1644,y,8,models[i],ink);
    label(g,name,1559,y,31,a,'right');
  }
}

export function batch(g:Stage,b:Clock) {
  const a=on(b,'open'),plot=on(b,'plot'),gather=between(b,'gather','axes');
  const fold=between(b,'collapse','line'),fit=between(b,'line','formula');
  const yB=(value:number)=>point(inner,0,logUnit(value,1.6e5,2.6e6))[1];
  const probe=on(b,'dots')*until(b,'collapse');
  tokenAxis(g,a);legend(g,a);
  const scale=on(b,'collapse',38);
  for(const [v,s] of [[262144,'256k'],[524288,'512k'],[1048576,'1M'],[2097152,'2M']] as const)yTick(g,graph.left,yB(v),s,scale);
  label(g,'Model size N',graph.left,207,29,a*until(b,'collapse'),'left');
  label(g,'Optimal batch B   (log)',graph.left,207,29,scale,'left');
  anchor(g,'多规模批量一线合流 · All Sizes Collapse to Line',216,126,on(b,'collapse')*until(b,'growing'));
  anchor(g,'数据总量主导批量 · Driven Almost Purely by D',1691,211,on(b,'driven'),'right',27);
  texWithGloss(g,'近似跟随词元平方根 ·','B_{\\text{opt}} = 0.58\\,D^{0.571}\\;(\\approx \\sqrt{D})',216,126,28,{a:on(b,'growing'),align:'left',glossColor:P.white,texColor:P.gold,gap:10});
  const fitAt=(u:number):XY=>[xD(atD(u)),yB(batchLaw(atD(u)))];
  trace(g,fitAt,fit,P.gold,.18,14);
  trace(g,fitAt,fit,P.gold,1,4.6);
  // Open with five labelled specimen rails. Only their vertical offset disappears:
  // the dots retain the residuals of their own measured optimum after registration.
  for(const [i,cohort] of batchOptima.entries()){
    const rail=inner.top+36+76*i;
    label(g,modelNames[i],graph.left-31,rail,24,a*until(b,'collapse'),'right');
    g.line([inner.left,rail,inner.right,rail],models[i],1.3,a*(1-fold)*.55,false,true);
    for(const [j,[d,value]] of cohort.optima.entries()){
      const u=logUnit(d,dMin,dMax),ink=ease(gather*1.55-(i+j)*.07);
      const x=xD(d),y=mix(rail,yB(value),fold);
      if(gather<1)g.dot(x,rail,3.3,models[i],a*(1-gather),true);
      sample(g,x,y,9.4,models[i],ink*plot);
      if(j===1)ring(g,x,y,14,models[i],probe,2);
      // Two runs at exactly the same B and D share an outline, not a fabricated offset.
      if(i===0&&d===2e10)ring(g,x,y,14,models[i],ink*fold,2.3);
    }
  }
  const formula=on(b,'formula'),factor=on(b,'factor'),exp=on(b,'power'),root=on(b,'root');
  g.tex('B(D) = 0.58\\,D^{0.571}',1260,139,38,'formula',{a:formula,color:P.gold,write:on(b,'formula',48)});
  g.tex('\\approx \\sqrt{D}',1525,139,38,'formula',{a:root,align:'left',color:P.gold});
  source(g,'Li et al., 2025 · Step Law',a);
}

export function rates(g:Stage,b:Clock) {
  const a=on(b,'open'),structure=on(b,'depend'),up=between(b,'more','upward');
  const down=between(b,'bigger','fixed'),lanes=between(b,'size','opposite');
  const yEta=(v:number)=>point(inner,0,logUnit(v,.00032,.008))[1];
  const curve=(i:number,u:number):XY=>[xD(atD(u)),yEta(rateLaw(batchOptima[i].n,atD(u)))];
  tokenAxis(g,a);legend(g,a,4,down);
  label(g,'Optimal learning rate η   (log)',graph.left,207,29,a,'left');
  for(const [v,s] of [[.0005,'5 × 10⁻⁴'],[.001,'10⁻³'],[.005,'5 × 10⁻³']] as const)yTick(g,graph.left,yEta(v),s,a);
  anchor(g,'模型与数据异号驱动 · Opposite Exponents on N & D',206,108,a*until(b,'bigger'));
  anchor(g,'参数越大步长越低 · Larger N → Lower LR (−0.713)',206,108,on(b,'bigger')*until(b,'fixed'));
  anchor(g,'固定模型多数据微升 · More D → Higher LR (+0.307)',206,108,on(b,'fixed'));
  g.tex(`\\eta(N, D) = 1.79\\,\\textcolor{${P.cyan}}{N^{-0.713}}\\,\\textcolor{${P.orange}}{D^{+0.307}}`,1047,140,38,'formula',{a:on(b,'formula'),align:'left',color:P.white,write:on(b,'formula',48)});
  const minus=on(b,'minus'),plus=on(b,'plus');
  g.line([1470,185,1470,mix(185,225,minus)],P.cyan,3.1,minus,true,true);
  g.line([1648,225,1648,mix(225,185,plus)],P.orange,3.1,plus,true,true);
  // A fixed-D vertical cut and a fixed-N cursor make the two partial slopes visible.
  const fixedD=.26;
  for(const [i,c] of models.entries()){
    const grow=Math.max(.22*on(b,'open',44),ease(lanes*1.45-.10*i));
    const ink=i===4?1:mix(1,.43,down);
    trace(g,u=>curve(i,u),grow,c,ink,3.9);
    const [x,y]=curve(i,fixedD);sample(g,x,y,7,c,structure*ink);
  }
  const [gx,top]=curve(0,fixedD),[,bt]=curve(4,fixedD);
  g.line([gx,top,gx,mix(top,bt,down)],P.cyan,3.2,on(b,'bigger')*(1-up),true,true,true);
  ring(g,gx,bt,12,P.cyan,on(b,'lower')*until(b,'fixed'),2.8);
  const [x,y]=curve(4,mix(fixedD,.93,up));
  g.line([x,y+16,x,graph.bottom-14],P.orange,1.6,on(b,'more'),false,true,true);
  ring(g,x,y,13,P.orange,on(b,'fixed'),3);
  sample(g,x,y,6.4,P.pink,on(b,'fixed'));
}

export function signs(g:Stage,b:Clock) {
  const a=on(b,'open'),left=on(b,'upward',65),right=between(b,'reverse','decay');
  const p:Plot={left:240,right:887,top:260,bottom:734};
  const q:Plot={left:1032,right:1679,top:260,bottom:734};
  axes(g,p,a);axes(g,q,a);
  anchor(g,'数据正指数高度脆弱 · Fragile Positive D Sign',215,125,a*until(b,'studies'));
  anchor(g,'换配方方向可能反转 · Schedule/Decay Can Flip It',215,125,on(b,'studies')*until(b,'lesson'));
  anchor(g,'区分局部现象与铁律 · Recipe Trend ≠ Natural Law',215,125,on(b,'lesson'));
  label(g,'+0.307',1484,144,73,on(b,'exponent'),'center',P.orange);
  label(g,'Step Law',p.left,207,38,a,'left');
  label(g,'Other recipes',q.left,207,38,on(b,'fragile'),'left');
  for(const box of [p,q]){
    label(g,'η',box.left-36,box.top+7,29,a);
    label(g,'Token horizon D',box.right,box.bottom+45,27,a,'right');
  }
  const positive=(u:number):XY=>point(p,.07+.86*u,.22+.45*(4**(.307*u)-1)/(4**.307-1));
  const reverse=(u:number):XY=>point(q,.07+.86*u,.74-.49*u);
  trace(g,positive,Math.max(.36*on(b,'exponent'),left),P.orange,a,5);
  sample(g,...positive(0),8,P.orange,a);
  ring(g,...reverse(0),9,P.purple,a,2);
  const gleam=between(b,'upward','recipe');sample(g,...positive(gleam),9,P.orange,left);
  trace(g,reverse,right,P.purple,a,5,true);
  sample(g,...reverse(right),9,P.purple,right);
  label(g,'Schedule / weight decay',1344,337,26,on(b,'schedules'));
  label(g,'Other Recipes Can Reverse D Sign',1335,629,26,on(b,'decay'));
  label(g,'≠',959,513,61,on(b,'universal'),'center',P.gold);
  const sign=on(b,'skeptical');
  g.path([[1353,201],[1353,213],[1395,213],[1395,201]],P.orange,2.5,sign,true);
  label(g,'Empirical Trend Inside One Recipe ≠ Universal Law',913,848,34,on(b,'controlled'),'center',P.gold);
  source(g,'Zhou et al., 2026',on(b,'studies'));
}
