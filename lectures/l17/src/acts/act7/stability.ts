import {mix} from '../../stage';
import {texWithGloss} from '../../instruments';
import {P, caption, math, phase, sample, track, type Painter} from './drawing';

export const entropy: Painter = (g,b) => {
  const word=phase(b,'word',65), blue=phase(b,'shade',70), ask=phase(b,'question',60);
  // Preserve the complete spoken question above the instrument while the last clause is held below.
  caption(g,'当你把低熵文本词元和高熵图像词元混进同一座统一 Transformer 里共训，标准语言模型训练还能保持顺滑稳定吗？',
    960,117,24,ask);
  caption(g,'文本低熵 · Predictable Next Word',539,211,29);
  caption(g,'像素高熵 · Exact Shade of Blue',1381,211,29);
  math(g,'The sky is ___',535,304,43);
  const sky=[P.cyan,P.blue,P.lightCyan];
  for(let i=0;i<11;i++){
    const dx=1191+i*36;
    g.data([dx,279,33,48],sky[i%3],.49+.43*(.5+.5*Math.sin(i*1.7)));
  }
  const left=255, right=1125, width=536, base=574;
  for(const origin of [left,right]) {
    track(g,[[origin,359],[origin,base],[origin+width,base]],P.white,.85);
    for(let i=1;i<=2;i++) g.line([origin,base-i*72,origin+width,base-i*72],P.axis,1,.5,false,false,true);
  }
  const peaks=[.10,.17,.84,.24,.08,.13,.06];
  peaks.forEach((h,i)=>{
    const v=195*h*(.52+.48*word),x=left+29+69*i;
    g.data([x,base-v,38,v],i===2?P.green:P.purple,.75+.15*word);
  });
  for(let i=0;i<28;i++){
    const h=(30+9*Math.sin(i*.83)+4*Math.cos(i*2))*(.52+.48*blue);
    g.data([right+12+18.3*i,base-h,13.5,h],sky[i%3],.83);
  }
  caption(g,'下一个单词',535,632,23);
  caption(g,'下一图块的精确色调',1385,632,23);
  // Only straight dial ticks are drawn during narration. The compositor owns the hold arc.
  const cx=960,cy=543,r=109;
  for(let i=0;i<=10;i++){
    const angle=Math.PI*(1.10+.8*i/10);
    g.line([cx+(r-13)*Math.cos(angle),cy+(r-13)*Math.sin(angle),
      cx+r*Math.cos(angle),cy+r*Math.sin(angle)],i<5?P.green:P.coral,3,.9,false,true);
  }
  const angle=Math.PI*(1.18+.32*phase(b,'mix'));
  g.line([cx,cy,cx+78*Math.cos(angle),cy+78*Math.sin(angle)],P.gold,4,1,false,true);
  g.dot(cx,cy,6,P.gold,1,true);
  math(g,'?',cx,369,49,.45+.55*ask,P.gold);
  const pulse=.63+.37*Math.cos(b.frame*.07)*Math.cos(b.frame*.07);
  g.dot(280,705,8,P.green,.6+.4*phase(b,'low'),true);
  caption(g,'低条件熵',380,705,24);
  g.dot(1487,705,8,P.coral,.4+.6*phase(b,'patch')*pulse,true);
  caption(g,'高条件熵',1587,705,24);
  caption(g,'共训悬念 · Stays Stable or Explodes',cx,727,27,.50+.50*phase(b,'differ'));
};

export const drift: Painter = (g,b) => {
  const norm=phase(b,'parameters',183), act=phase(b,'activations',147);
  caption(g,'范数失控 · Diverging Norm Growth',578,164,31);
  texWithGloss(g,'平移不变 ·','\\operatorname{softmax}(z+c) = \\operatorname{softmax}(z)',1350,164,26,{glossColor:P.white,texColor:P.white});
  const left=261,base=669,w=600;
  track(g,[[left,253],[left,base],[left+w,base]],P.white);
  for(let i=1;i<=3;i++) g.line([left,base-i*94,left+w,base-i*94],P.axis,1,.6,false,false,true);
  const curves: [string,string,number,(u:number)=>number][]=[
    ['参数范数',P.cyan,.32+.68*norm,t=>38+274*t**3+7*Math.sin(t*11)],
    ['激活范数',P.purple,.28+.72*act,t=>24+290*t**5+4*Math.sin(t*16)],
    ['训练损失',P.coral,.19+.81*phase(b,'blowup',62),t=>24+66*Math.exp(-4*t)+310*t**15]
  ];
  curves.forEach(([name,color,end,fn],i)=>{
    const coords=sample(t=>[left+12+(w-28)*t*end,base-fn(t*end)]);
    g.path(coords,color,3.4,1,true);
    const [x,y]=coords[coords.length-1];
    g.dot(x,y,5,color,1);
    g.line([282+190*i,727,309+190*i,727],color,3,1);
    caption(g,name,379+190*i,727,22);
  });
  g.line([943,226,943,750],P.axis,1,.8);
  const logits=[-.5,.5,1,.1,-.3];
  const offset=1.2*phase(b,'shift',127)+.7*phase(b,'drift',148);
  const cx=1100,step=103, zero=490;
  math(g,'logits',1065,254,28);
  g.line([1024,zero,1632,zero],P.white,1.5,1,false,true);
  logits.forEach((v,i)=>{
    const x=cx+step*i;
    g.line([x-35,zero-68*v,x+35,zero-68*v],P.axis,2,1,false,false,true);
    // Signed values are drawn from the fixed zero of the instrument.
    const top=zero-68*(v+offset);
    g.data([x-24,Math.min(top,zero),48,Math.max(1,Math.abs(top-zero))],P.purple,.86);
    g.line([x+33,zero-68*v,x+33,top],P.gold,1.6,phase(b,'shift'),true);
  });
  g.line([1025,587,1632,587],P.axis,1,.8);
  math(g,'p',1051,648,31);
  const weights=logits.map(v=>Math.exp(v)), sum=weights.reduce((a,v)=>a+v,0);
  weights.forEach((v,i)=>{
    const h=177*v/sum;
    g.data([cx+step*i-24,695-h,48,h],P.green,.87);
  });
  g.line([1065,696,1598,696],P.white,1.5,1,false,true);
  caption(g,'对数漂移 · Cross-Modal Logit Drift',1350,757,27,.50+.5*phase(b,'invariant'));
};

export const controls: Painter = (g,b) => {
  const norm=phase(b,'normalize',115), reg=phase(b,'regularize'), stable=phase(b,'stabilize',142);
  caption(g,'内层稳压 · QK-Norm on Attention',574,157,31);
  caption(g,'顶层防漂 · Output Head z-Loss',1372,157,31);
  g.rect([237,232,667,328],P.cyan,2,.75,true);
  g.rect([1018,232,667,328],P.gold,2,.7,true);
  caption(g,'注意力层',380,282,24);
  caption(g,'输出头',1133,282,24);
  const ox=446,oy=467;
  g.line([ox-68,oy,ox+202,oy],P.axis,1.5,1);
  g.line([ox,oy+39,ox,oy-139],P.axis,1.5,1);
  for(const [angle,radius,name,ink] of [[-.58,176,'Q',P.cyan],[-2.02,61,'K',P.purple]] as const) {
    const r=mix(radius,99,norm);
    const x=ox+r*Math.cos(angle), y=oy+r*Math.sin(angle);
    g.line([ox,oy,x,y],ink,3.4,1,true,true);
    math(g,name,x+23*Math.cos(angle),y+28*Math.sin(angle),26);
  }
  g.line([675,350,675,507],P.axis,1,.7);
  g.tex('Q \\cdot K',790,402,34,'formula',{a:.5+.5*phase(b,'product')});
  caption(g,'先归一化',789,473,23,.45+.55*norm);
  g.line([927,408,993,408],P.white,2,1,true,true);
  g.glass([1354-211,359-36,422,72],P.purple,.55+.45*phase(b,'head'));
  g.tex('\\operatorname{softmax}(z)',1354,359,33,'formula',{a:.55+.45*phase(b,'head')});
  g.line([1354,419,1354,452],P.gold,2,reg,true);
  g.tex('\\bigl(\\log \\sum_i \\exp z_i\\bigr)^2',1354,501,34,'formula',{color:P.gold,write:.35+.65*phase(b,'partition')});
  caption(g,'非像素归一化',431,620,23,.64+.36*phase(b,'architecture'));
  caption(g,'重回稳态 · Stabilized Early Fusion',1363,620,27);
  const baseline=806;
  g.line([239,baseline,1685,baseline],P.axis,1.5,.8,false,true);
  const shape=(u:number)=>55+13*Math.sin(30*u)+37*u;
  const points=sample(t=>{
    const free=shape(t)+89*t**4;
    const corrected=52+23*Math.exp(-5*t)*Math.sin(30*t);
    return [254+1410*t,baseline-.70*mix(free,corrected,stable)];
  },80);
  g.path(points,P.coral,3,1-stable,true);
  g.path(points,P.green,3,stable,true);
};
