import {Clock, Stage, P, enter, travel, leave, mix, ease, math, inscription, line, point, arrow,
  bracket, curve, tick, type Bounds, type Ink, type XY} from './geometry';

// Component areas encode the factors and their products. This is a factorization, not training data.
const input = [.43,.76,1,.60,.85,.32];
const gradient = [.53,.94,.71,.38];

export function outerProduct(g: Stage, b: Clock) {
  const a = enter(b,'open'), lattice = enter(b,'layer',42), products = travel(b,'matrix','outer');
  const gRead = travel(b,'backward','column'), hRead = travel(b,'incoming','transpose');
  const scale = travel(b,'multiply','step'), aligned = travel(b,'aligned','input');
  const x = 376, y = 335, dx = 87, dy = 78;
  const eta = .78; // Drawing scale of this single step, shared by every entry and its row vector.
  // The left and top rulers are the two factors. Their colored areas multiply inside the brackets.
  bracket(g,219,301,701,20,P.orange,a);
  bracket(g,932,301,701,-20,P.lightCyan,a);
  line(g,350,216,927,216,P.cyan,a,2.4);
  math(g,'hᵀ',288,258,45,a,P.cyan);
  math(g,'g',276,325,43,a,P.orange);
  for (const [c,h] of input.entries()) {
    const cx = x+c*dx+30;
    const on = ease((hRead*1.38-c*.075)/.95);
    g.rect([cx-28,241,56,42],P.cyan,1.4,a*.66,true);
    g.data([cx-24,279-34*h,48,34*h],P.cyan,a*(.79+.12*on));
  }
  for (const [r,v] of gradient.entries()) {
    const cy = y+r*dy+44, on = ease((gRead*1.37-r*.10)/.98);
    g.rect([246,cy-21,65,42],P.orange,1.4,a*.66,true);
    g.data([251,cy-16,55*v,32],P.orange,a*(.79+.12*on));
    for (const [c,h] of input.entries()) {
      const cx = x+c*dx+30;
      g.rect([cx-33,cy-24,66,48],P.lightCyan,1.2,a*(.47+.38*lattice),true);
      const laid = ease((products*1.45-.035*c-.065*r)/.95);
      const w = 57*h, height = 39*v;
      const box: Bounds = [cx-w/2,cy-height/2,w,height];
      g.data(box,P.blue,.88*laid*(1-scale));
      const updateWidth = w*eta;
      g.data([cx-updateWidth/2,cy-height/2,updateWidth,height],P.gold,.88*laid*scale);
    }
  }
  const rY = y+44+3*dy*travel(b,'backward','column');
  const cX = x+30+5*dx*travel(b,'incoming','transpose');
  line(g,322,rY,918,rY,P.orange,enter(b,'backward')*leave(b,'incoming')*.77,2,true);
  line(g,cX,294,cX,639,P.cyan,enter(b,'incoming')*leave(b,'multiply')*.77,2,true);
  math(g,'q × p',593,679,27,a);

  const ox=1340, oy=481, theta=-.39;
  const origin: XY=[ox,oy];
  line(g,1030,oy,1695,oy,P.gloss,a*.80,1.5);
  line(g,ox,270,ox,686,P.gloss,a*.80,1.5);
  curve(g,u=>[ox+166*Math.cos(2*Math.PI*u),oy+166*Math.sin(2*Math.PI*u)],P.blue,a*.83,.16+.84*travel(b,'derive','invariant'),2.4);
  const right=(d:number):XY=>[ox+d*Math.cos(theta),oy+d*Math.sin(theta)];
  const h:XY=right(mix(151,213,travel(b,'example','sgd')));
  line(g,...right(-205),...right(211),P.cyan,a*.63,2,true);
  arrow(g,origin,h,P.cyan,a,4.2);
  point(g,ox,oy,6,P.white,a);
  math(g,'h',1591,368,40,a,P.cyan);
  // One actual row stays collinear with h throughout multiplication by the negative scalar.
  // Its tip crosses zero, then traces the opposite half of the same one-dimensional span.
  const v=right(mix(134,-eta*134,scale));
  arrow(g,origin,v,P.lightCyan,products*(1-scale),4);
  arrow(g,origin,v,P.gold,scale,4.6);
  point(g,...v,7,P.gold,scale);
  line(g,...right(-210),...right(203),P.gold,aligned*.72,2,true);
  math(g,'h → Wh',1350,727,34,enter(b,'layer')*leave(b,'gradient'));
  math(g,'Gᵢⱼ = gᵢ hⱼ',1350,727,35,enter(b,'gradient')*leave(b,'rank'));
  math(g,'‖Δh‖₂ = Θ(√q)',1355,204,42,a*leave(b,'matrix'));
  math(g,'G = g hᵀ',1355,204,53,enter(b,'matrix')*leave(b,'multiply'));
  math(g,'ΔW = −η g hᵀ',1355,204,53,enter(b,'multiply'),P.gold);
  math(g,'Rank-1 Matrix · Aligned With Input h',1350,727,28,enter(b,'rank'));
  inscription(g,b,[['derive','展开第二不变量 A2 推导 · Deriving Invariant A2'],
    ['outer','单样本梯度成秩一外积 · Single-Example G = g hᵀ'],
    ['aligned','权重更新严格对准旧输入 · ΔW = −η g hᵀ (Rank-1)']]);
}

const terms = [
  {sign:'W Δh', name:'Propagated Shift', color:P.blue},
  {sign:'ΔW h', name:'New Weight on Old Input', color:P.gold},
  {sign:'ΔW Δh', name:'Cross Term', color:P.purple},
] as const;
export const carriesTerm = (s: string) =>
  s === '+' || terms.some(term => term.sign === s || term.name === s);
const finalBox = (i:number):Bounds => [222+i*519,347,438,133];
function term(g:Stage,i:number,box:Bounds,a:number,named:number,hot:number) {
  const {sign,name,color}=terms[i], [x,y,w,h]=box;
  g.glass(box,color,a*(.52+.48*hot));
  math(g,sign,x+w/2,y+h*.38,48,a);
  math(g,name,x+w/2,y+h*.755,25,named);
}

export function expandActivation(g: Stage, b: Clock) {
  const a=enter(b,'open'), draw=enter(b,'write'), retire=leave(b,'expand',28);
  const x=320,y=314,right=1698,bottom=712,gap=24;
  const width=mix(1100,827,travel(b,'oldInput','inputShift'));
  const height=mix(284,210,travel(b,'weights','newWeight'));
  const cutX=x+width+gap, cutY=y+height+gap;
  // Actual distributivity: rows are W and ΔW, columns are h and Δh.
  const old:Bounds=[x,y,width,height];
  const starts:Bounds[]=[[cutX,y,right-cutX,height],[x,cutY,width,bottom-cutY],[cutX,cutY,right-cutX,bottom-cutY]];
  math(g,'Δhₒᵤₜ',224,169,49,a,P.white,'left');
  math(g,'= (W + ΔW)(h + Δh) − Wh',410,169,49,draw,P.white,'left');
  line(g,222,217,1698,217,P.lightCyan,a,1.9);
  math(g,'h',x+width/2,265,37,a*retire,P.cyan);
  math(g,'Δh',cutX+(right-cutX)/2,265,37,enter(b,'inputShift')*retire,P.purple);
  math(g,'W',249,y+height/2,36,a*retire);
  math(g,'ΔW',249,cutY+(bottom-cutY)/2,36,enter(b,'newWeight')*retire,P.gold);
  const shrink=travel(b,'expand','brackets'), arrange=travel(b,'brackets','three');
  const dock=travel(b,'three','propagatedTerm'), oldInk=a*(1-shrink);
  g.glass(old,P.blue,oldInk*(1-enter(b,'subtract')));
  math(g,'Wh',x+width/2,y+height/2,53,oldInk*leave(b,'subtract'));
  g.rect(old,P.gold,2,enter(b,'subtract')*(1-shrink),true,true);
  math(g,'Wh − Wh = 0',x+width/2,y+height/2,43,enter(b,'subtract')*(1-shrink));
  const namedCues=['propagatedTerm','weightTerm','cross'];
  const factorCues=['inputShift','newWeight','inputShift'];
  terms.forEach((value,i)=>{
    const end=finalBox(i), start=starts[i], [sx,sy,sw,sh]=start;
    // Fold each tile to its final size, pass the other row in a separate lane, then dock.
    const w=mix(sw,end[2],shrink), h=mix(sh,end[3],shrink);
    const xx=mix(sx+(sw-w)/2,end[0],arrange), yy=mix(sy+(sh-h)/2,end[1],dock);
    const named=enter(b,namedCues[i]), factor=enter(b,factorCues[i]);
    const opacity=a*(.46+.54*factor);
    g.glass([xx,yy,w,h],value.color,opacity);
    math(g,value.sign,xx+w/2,yy+h*mix(.50,.38,dock),48,factor);
    math(g,value.name,xx+w/2,yy+h*.755,25,named);
  });
  math(g,'+',700,409,38,dock);
  math(g,'+',1220,409,38,dock);
  const x0=290,y0=684;
  const deltas:XY[]=[[351,-89],[364,49],[303,-86]];
  const colors:Ink[]=[P.blue,P.gold,P.purple];
  let xTip=x0,yTip=y0;
  for (let i=0;i<3;i++) {
    const on=enter(b,namedCues[i],42), [dx,dy]=deltas[i];
    arrow(g,[xTip,yTip],[xTip+dx*on,yTip+dy*on],colors[i],on,4.4);
    point(g,xTip,yTip,6,colors[i],on);
    xTip+=dx; yTip+=dy;
  }
  // The resultant joins the actual tail and head. The lower dimension line measures its x projection.
  const result=enter(b,'shifted');
  arrow(g,[x0,y0],[mix(x0,xTip,result),mix(y0,yTip,result)],P.white,result,2.8);
  line(g,x0,719,xTip,719,P.gloss,dock*.76,1.6);
  line(g,x0,713,x0,725,P.gloss,dock,1.7);
  line(g,xTip,713,xTip,725,P.gloss,dock,1.7);
  math(g,'Δhₒᵤₜ',1520,633,45,enter(b,'propagatedTerm'));
  inscription(g,b,[['open','新旧激活差精确展开 · Expand (W+ΔW)(h+Δh)−Wh'],
    ['three','拆出传导更新交叉三项 · WΔh + ΔWh + ΔWΔh'],
    ['cross','逐项对齐目标输出量级 · Match All Terms to Θ(√q)']]);
}

export function updateQuestion(g: Stage, b: Clock) {
  const a=enter(b,'open'), ask=enter(b,'ask');
  g.tex('\\|h\\|_2 = \\Theta(\\sqrt{p})',250,198,34,'formula',{a:enter(b,'input'),align:'left',color:P.white});
  g.tex('\\|\\Delta h\\|_2 = \\Theta(\\sqrt{p})',250,267,34,'formula',{a:enter(b,'shift'),align:'left',color:P.white});
  g.tex('\\text{What } \\|\\Delta W\\|_{\\text{op}} \\text{ hits } \\Theta(\\sqrt{q})?',1464,210,33,'formula',{a:ask,color:P.gold});
  const effective=travel(b,'hypothesis','rootP'), balanced=travel(b,'assume','ask');
  const slope=.038*(1-balanced)-.022*(1-effective);
  const beam=(x:number)=>630+(x-960)*slope;
  terms.forEach((_,i)=>{
    const box=finalBox(i), cx=box[0]+box[2]/2;
    const focus=i===0?1:1-.53*enter(b,'aOne')*(1-ask);
    term(g,i,box,1,1,focus);
    line(g,cx,575,cx,beam(cx)-9,terms[i].color,a,2.7);
    if(i===0) {
      math(g,'Θ(√q)  (A1)',cx-12,529,37,enter(b,'propagatedTerm'));
      tick(g,cx+142,530,enter(b,'rootQ'));
    } else {
      math(g,'?',cx,526,55,enter(b,'three'),P.gold);
    }
  });
  const vertices:XY[]=[[744,260],[846,213],[945,247],[1063,205]];
  const builds=[travel(b,'assume','cancellation'),travel(b,'cancellation','sum'),travel(b,'sum','ask')];
  builds.forEach((t,i)=>{
    const from=vertices[i],to=vertices[i+1];
    arrow(g,from,[mix(from[0],to[0],t),mix(from[1],to[1],t)],terms[i].color,t,3.5);
  });
  for(const [i,cue] of ['direct','mixed'].entries()){
    const trace=enter(b,cue,14)*(i===0?leave(b,'mixed',14):leave(b,'endTarget'));
    g.rect(finalBox(i+1),terms[i+1].color,3.3,trace,true);
  }
  math(g,'+',700,409,38,leave(b,'induction'));
  math(g,'+',1220,409,38,leave(b,'induction'));
  line(g,222,beam(222),1698,beam(1698),P.white,a,4.8);
  g.path([[907,719],[960,644],[1013,719],[907,719]],P.gold,3.4,a,true);
  point(g,960,630,8,P.gold,a);
  // Two scale pans are independent of the fixed fulcrum and the held subtitle.
  line(g,222,190,222,313,P.blue,a,2.2);
  line(g,222,313,645,313,P.blue,a,2.2);
  inscription(g,b,[['aOne','第一项已借 A1 达标 · WΔh Already Θ(√q)'],
    ['assume','假定三项不发生抵消 · Assume No Cancellation'],
    ['ask','更新算子范数须多大？ · Required ‖ΔW‖ₒₚ?']],222,758,32);
}
