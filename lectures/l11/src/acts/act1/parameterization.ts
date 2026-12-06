import {Clock, Stage, P, bead, bracket, ink, mix, on, plaque, retire,
  ring, travel, type Ink, type XY} from './ink';
import {texWithGloss} from '../../instruments';

function control(g:Stage,x:number,y:number,color:Ink,turned:number,a:number) {
  g.dot(x,y,19,P.bg,a,true);
  ring(g,x,y,19,color,a,2.4);
  const angle=mix(-2.55,-.56,turned);
  g.line([x,y,x+13*Math.cos(angle),y+13*Math.sin(angle)],color,3.3,a,false,true);
}

export function whatMuPChanges(g:Stage,b:Clock) {
  const a=on(b,'start'), named=on(b,'parameterize'), width=on(b,'width',64);
  const embed=on(b,'embedding'), residual=on(b,'residual'), sd=on(b,'std');
  const step=on(b,'rates',18), head=on(b,'logits',12);
  ink(g,'MiniCPM',207,103,41,a*retire(b,'five'));
  ink(g,'五处精密 μP 缩放 · 5 Concrete μP Rules',207,103,35,on(b,'five'));
  texWithGloss(g,'宽度比 r 统领全局 · Width Ratio','r = d / d_{\\text{base}}',1710,101,27,{a:on(b,'ratio'),align:'right',glossColor:P.white,texColor:P.white,gap:10});
  g.glass([1240,158,470,72],P.blue,on(b,'base'));
  g.tex('r = \\frac{d_{\\text{model}}}{d_{\\text{base}}}',1475,194,25,'formula',{a:on(b,'base'),color:P.white,write:on(b,'base',42)});
  // Forward path goes upwards. The identity and the residual increment meet at the sum.
  const sx=830, bx=1071, join=312, fork=600, bottom=721;
  g.line([sx,bottom-24,sx,fork],P.cyan,3.1,a,true,true);
  g.line([sx,fork,sx,join+20],P.lightCyan,3.2,a,true,true);
  g.path([[sx,fork],[bx,fork],[bx,520]],P.green,3.1,a,true);
  g.path([[bx,390],[bx,join],[sx+19,join]],P.green,3.1,a,true);
  g.line([sx,join-20,sx,259],P.orange,3.0,a,true,true);
  ring(g,sx,join,16,P.white,a,2.2);
  g.line([sx-6,join,sx+6,join],P.white,1.7,a);
  g.line([sx,join-6,sx,join+6],P.white,1.7,a);
  bead(g,sx,fork,P.lightCyan,a,7.5);
  ink(g,'1×',sx-35,451,33,a,'right','formula');

  // The changing width belongs to W. Depth affects only the residual multiplier.
  const w=mix(132,215,width),h=118;
  g.rect([bx-w/2,396,w,h],P.gold,2.0,a,true);
  for(let i=0;i<4;i++)for(let j=0;j<6;j++){
    const cellW=(w-20)/6,cellH=(h-17)/4;
    g.data([bx-w/2+11+j*cellW,406+i*cellH,cellW-5,cellH-5],(i+j)%3?P.blue:P.lightCyan,.87*a);
  }
  const focus=travel(b,'smart','width');
  g.line([bx-w/2,535,bx-w/2+w*focus,535],P.gold,2.3,on(b,'smart')*(1-on(b,'specific')));
  const tap=travel(b,'maximal','init');
  bead(g,bx,mix(588,526,tap),P.green,named*(1-tap),7);
  const passed=travel(b,'init','specific');
  bead(g,sx,mix(fork-18,join+31,passed),P.lightCyan,on(b,'init')*(1-passed),7);

  // Input and output vectors have separate ports. A multiplier changes magnitude,
  // never the number of coordinates.
  for(let j=0;j<6;j++){
    const dx=(j-2.5)*29;
    const eh=(2.6+(j*7)%5)*mix(1,12,on(b,'twelve',24));
    g.data([sx+dx-9,bottom-eh,18,eh],P.cyan,.86*a);
    const oh=(24+(j*13)%40)/(1+head);
    g.data([sx+dx-8,246-oh,16,oh],P.orange,.87*a);
  }
  g.line([sx-97,bottom+5,sx+97,bottom+5],P.white,1.7,a,false,true);
  g.line([sx-97,250,sx+97,250],P.white,1.7,a,false,true);
  // Leaders stop at the apparatus and have their own lanes away from type.
  g.line([210,252,710,252],P.orange,2,a,false,true);
  g.line([210,680,710,680],P.cyan,2,a,false,true);
  control(g,658,252,P.orange,head,a);
  control(g,658,680,P.cyan,on(b,'twelve'),a);
  ink(g,'LM Head',210,197,34,a);
  g.tex('\\text{Logits} / r',210,297,34,'formula',{a:head,align:'left',color:P.white});
  g.line([355,343,mix(355,538,head),343],P.orange,3.4,head);
  ink(g,'Embedding Output',210,624,32,a);
  ink(g,'× 12',210,734,45,on(b,'twelve',20),'left','number');
  ink(g,'Residual Branch',210,406,32,named);
  g.tex('\\times\\,\\frac{1.4}{\\sqrt{L}}',210,466,30,'formula',{a:on(b,'strength',20),align:'left',color:P.white});
  const gate=on(b,'root');
  ink(g,'残差支路除根号层数 · Residual × 1.4/√L',210,531,27,on(b,'root'));
  g.path([[609,406],[683,406],[718,360],[bx-24,360]],P.green,2.3,gate,true);
  control(g,683,406,P.green,on(b,'strength'),named);
  g.line([1209,398,1709,398],P.gold,1.9,a,false,true);
  ink(g,'Matrix initialization',1240,349,30,a);
  g.tex('\\text{Init Std} = \\frac{0.1}{\\sqrt{r}}',1240,449,28,'formula',{a:on(b,'tenth',19),align:'left',color:P.white});
  g.line([1209,555,1709,555],P.purple,1.9,a,false,true);
  control(g,1655,398,P.gold,on(b,'tenth'),a);
  control(g,1655,555,P.purple,step,a);
  ink(g,'Matrix step',1240,508,30,a);
  g.tex('\\text{LR} = \\frac{\\eta_0}{r}',1240,609,30,'formula',{a:step,align:'left',color:P.white});
  g.line([bx+w/2+10,430,1200,400],P.gold,2.1,sd);
  g.path([[bx+w/2+10,483],[1199,509],[1199,552]],P.purple,2.1,step);
  // Width and depth are named independently at their actual spoken beats.
  ink(g,'L = depth',1710,723,29,on(b,'depth'),'right','formula');
  bead(g,sx,mix(bottom-83,fork+8,travel(b,'embedding','residual')),P.cyan,embed*(1-residual),7);
}

export function oneBaseManySteps(g:Stage,b:Clock) {
  const a=on(b,'pay'),pick=on(b,'pick'),matrix=on(b,'hidden'),output=on(b,'output');
  const cx=960,cy=208;
  ring(g,cx,cy,47,P.gold,a,3.8);
  for(let j=0;j<9;j++){
    const angle=Math.PI*(.76+1.48*j/8),c=Math.cos(angle),s=Math.sin(angle);
    g.line([cx+53*c,cy+53*s,cx+61*c,cy+61*s],P.gold,2.1,a);
  }
  const theta=mix(-2.42,-.92,travel(b,'global','eta'));
  g.line([cx,cy,cx+34*Math.cos(theta),cy+34*Math.sin(theta)],P.gold,4,a,false,true);
  bead(g,cx,cy,P.gold,a,6);
  ink(g,'唯一外部基础旋钮 · One Shared Base η₀',210,104,36,on(b,'mu'));
  ink(g,'Shared Base LR η₀',cx-100,cy,35,pick,'right','formula');
  ink(g,'Width ratio r',cx+106,cy,31,on(b,'width'),'left','formula');
  // η₀ feeds the update only. The width ratio acts on both paths, in different units.
  g.path([[933,264],[933,304],[512,304],[512,356]],P.gold,2.7,a,true);
  const ratio=on(b,'width');
  g.path([[1155,239],[1155,325],[1403,325],[1403,356]],P.purple,2.7,a,true);
  g.path([[1155,325],[579,325],[579,356]],P.purple,2.2,ratio,true);
  bead(g,1155,325,P.purple,ratio,5.7);
  g.line([512,330,512,359],P.gold,2.7,a,true);
  g.line([1403,332,1403,359],P.purple,2.7,a,true);
  ink(g,'Matrix Weights',512,399,37,a,'center');
  ink(g,'Output Logits',1403,399,37,a,'center');
  g.tex('\\frac{\\eta_0}{r}',512,474,38,'formula',{a:matrix,color:P.white,write:on(b,'hidden',42)});
  g.tex('\\frac{\\text{Logits}}{r}',1403,474,36,'formula',{a:output,color:P.white,write:on(b,'output',42)});
  const r=1+1.35*travel(b,'width','byR')+.48*travel(b,'rescale','base');
  // Same origin and direction before and after changing r; length is the update norm.
  const from:XY=[259,646],to:XY=[809,555];
  g.line([...from,...to],P.lightCyan,2.1,.85*a,true,true,true);
  const tip:XY=[mix(from[0],to[0],1/r),mix(from[1],to[1],1/r)];
  g.line([...from,...tip],P.cyan,5,a*mix(.73,1,matrix),true,true);
  bead(g,...from,P.cyan,a,8);
  bead(g,...tip,P.gold,matrix,8);
  ink(g,'Weight update ΔW',215,748,29,a);
  // Readout bars live on a separate zero line and retain their relative logit values.
  const base=662;
  g.line([1124,base,1707,base],P.white,2.0,a,false,true);
  for(let j=0;j<8;j++){
    const x=1157+j*70,h=[65,97,48,115,87,58,105,73][j];
    g.rect([x,base-h,38,h],P.purple,1.5,.78*a,true,true);
    const readout=h/mix(1,r,on(b,'divide',38));
    g.data([x,base-readout,38,readout],P.purple,.88*a);
  }
  ink(g,'Forward readout',1707,726,29,a,'right');
  bracket(g,tip[0],to[0],693,on(b,'ratio'));
  // Track an actual matrix step, then the matching forward-readout contraction.
  const traverse=travel(b,'derive','principles');
  bead(g,mix(from[0],tip[0],traverse),mix(from[1],tip[1],traverse),P.gold,
    on(b,'derive')*(1-on(b,'notice')),8);
  ink(g,'分参数矩阵层步长 · Matrix Step = η₀ / r',210,802,29,matrix);
  ink(g,'内部重标换外部稳定 · Rescale Inside, Freeze Out',1709,802,29,on(b,'rescale'),'right');
  ink(g,'Different Internal Scales, One External Knob',960,858,28,on(b,'base'),'center');
  ring(g,cx,cy,39,P.gold,on(b,'still',15),1.8);
}
