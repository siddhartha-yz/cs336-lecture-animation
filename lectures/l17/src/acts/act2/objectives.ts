import {ease} from '../../stage';
import {texWithGloss} from '../../instruments';
import {P, bezier, heading, math, mix, note, thread, type Painter, type Point} from './drawing';

export const efficiency:Painter=(g,b)=>{
  heading(g,'逐词低效 · Generative LM Slower','Fig. 2   /   样本效率趋势',P.green);
  const axes=b.fade('axes');
  const x=325,y=680,w=855;
  note(g,'ImageNet 零样本准确率',421,225);
  g.line([x,y,x,270],P.white,2,1,true,true);
  g.line([x,y,1216,y],P.white,2,1,true,true);
  for(let j=1;j<5;j++){
    const yy=y-75*j;
    g.line([x+1,yy,1183,yy],P.axis,1,.36+.3*axes,false,false,true);
  }
  note(g,'已处理图像数',773,737);
  const curves=[
    {cue:'rank',height:339,color:P.green,label:'词袋对比排序'},
    {cue:'bow',height:201,color:P.cyan,label:'词袋预测'},
    {cue:'lm',height:88,color:P.coral,label:'Transformer LM 逐词预测'}
  ];
  // The source pack specifies relative sample efficiency, without digitized observations.
  // Plot the ordering at equal image counts; omit unsupported numeric ticks.
  curves.forEach(({cue,height,color,label})=>{
    const trace=b.fade(cue,1.35);
    const curve=(u:number):Point=>[x+w*u,y-13-height*(1-Math.exp(-2.65*u))/(1-Math.exp(-2.65))];
    const pts=Array.from({length:64},(_,j)=>curve(j/63));
    g.path(pts,color,2,.23,true);
    g.path(pts.map((_,j)=>curve(trace*j/63)),color,5,trace,true);
    const tip=curve(trace);
    g.dot(tip[0],tip[1],6,color,trace,true);
    const labelY=curve(1)[1];
    g.line([1210,labelY,1277,labelY],color,3,1,false,true);
    g.text(label,1304,labelY,29,'anchor',{align:'left'});
  });
  const probe=b.fade('compare',1.8),u=mix(.25,.73,probe);
  g.line([x+w*u,298,x+w*u,y-4],P.white,1.5,.65*probe,false,false,true);
  note(g,'对比领跑 · Contrastive Wins Efficiency',583,814,.67+.33*probe);
  note(g,'粗语义够用 · Coarse Semantics',1398,814,.67+.33*b.fade('coarse'));
};

export const batchLimit:Painter=(g,b)=>{
  heading(g,'单对归零 · N=1 Gives Zero Loss','CLIP   /   SOFTMAX',P.gold);
  const shrink=b.fade('shrink',2.5), one=b.fade('single',.55);
  const railX=386,railW=1160,atTen=.22;
  // Logarithmic positions preserve room for the last few competing examples.
  const u=mix(mix(1,atTen,shrink),0,one);
  const value=Math.round(Math.exp(u<=atTen?Math.log(10)*u/atTen:
    Math.log(10)+(Math.log(32768)-Math.log(10))*(u-atTen)/(1-atTen)));
  g.tex('N = ' + value.toLocaleString('en-US').replace(/,/g, '{,}'),960,230,47,'formula');
  g.line([railX,324,railX+railW,324],P.axis,4,1,false,true);
  [0,atTen,1].forEach((t,i)=>{
    const x=railX+railW*t;
    g.line([x,325,x,343],P.white,2);
    math(g,['1','10','32,768'][i],x,379,28);
  });
  g.line([railX,324,railX+railW*u,324],P.cyan,5,1,false,true);
  g.dot(railX+railW*u,324,11,P.gold,1,true);
  g.glass([221,458,821,242],P.blue,.9);
  note(g,'批量捆绑 · Coupled to Batch Size',631,512);
  g.tex('p_i = \\frac{\\exp(s_i)}{\\sum_j \\exp(s_j)}',632,612,34,'formula',{a:1-one});
  g.tex('\\operatorname{softmax} = \\frac{e^s}{e^s} = 1',632,585,34,'formula',{a:one});
  g.tex('-\\log(1) = 0',632,658,34,'formula',{a:b.fade('loss'),color:P.gold});
  note(g,'依赖对手 · Needs Huge Negatives',1387,460);
  note(g,'区分信号',1387,546);
  g.rect([1153,603,477,56],P.gloss,2,1,true);
  const signal=1-b.fade('gradient',.62);
  for(let i=0;i<19;i++){
    const amplitude=ease(signal*20-i);
    g.data([1165+24*i,616,17,30],P.coral,amplitude);
  }
  g.tex('\\nabla \\mathcal{L} = 0',1390,712,34,'formula',{a:1-signal});
  // The subsequent example is a separate comparison; the slider stays at the limiting case.
  note(g,'N = 10   /   负例仍少',631,776,b.fade('ten'));
};

export const devices:Painter=(g,b)=>{
  heading(g,'独立并行 · Standard LLM Factors','DATA PARALLEL   /   4 GPUs',P.cyan);
  const chipX=[334,740,1146,1552];
  const aggregate=b.fade('aggregate',1.05),remote=b.fade('remote',1.45);
  for(let i=0;i<4;i++){
    const x=chipX[i];
    g.glass([x-106,242,212,93],P.cyan,.86);
    math(g,'GPU '+(i+1),x,288,35);
    note(g,'局部交叉熵',x,196,.54+.46*b.fade('local'),24);
    g.line([x,351,x,384],P.cyan,2,aggregate);
    g.dot(x,384,5,P.cyan,aggregate);
  }
  g.line([chipX[0],384,chipX[3],384],P.cyan,2,aggregate,false,true);
  note(g,'梯度汇总',943,425,aggregate);
  g.line([211,471,1696,471],P.axis,1,1,false,true);
  note(g,'跨卡分母 · Global Softmax Denominator',491,529);
  note(g,'通信枷锁 · All-Device Sync',1455,529,.65+.35*b.fade('sync'));
  // Ordered sender/receiver pairs use separate sockets and different bow depths.
  // Links live below the chips; the label strip above stays clear.
  for(let i=0;i<4;i++){
    const x=chipX[i];
    g.glass([x-106,578,212,85],P.purple,.8);
    math(g,'GPU '+(i+1),x,620,34);
    for(let j=0;j<4;j++){
      if(i===j)continue;
      const X=chipX[j],dir=Math.sign(j-i);
      const p:Point=[x+dir*(21+j*13),679],s:Point=[X-dir*(21+i*13),679];
      const depth=697+38*Math.abs(i-j)+(dir<0?37:0);
      const q:Point=[p[0],depth],r:Point=[s[0],depth];
      thread(g,p,q,r,s,P.coral,.72*remote,remote,2.4);
      const packet=bezier(p,q,r,s,b.fade('sync',1.75));
      g.dot(packet[0],packet[1],5,P.gold,remote,true);
    }
  }
  g.tex('\\sum_j \\exp(s_{ij}) \\;/\\; \\text{32,768 captions}',575,839,26,'formula',{a:b.fade('denominator')});
  g.tex('\\sum_i \\exp(s_{ij}) \\;/\\; \\text{all images}',1373,839,26,'formula',{a:b.fade('column')});
};

export const sigmoid:Painter=(g,b)=>{
  heading(g,'逐格二分类 · Pairwise Sigmoid Loss','Zhai et al., 2023   /   SigLIP',P.green);
  const cut=b.fade('split',1.4),lit=b.fade('binary',1.35),free=b.fade('free',.95);
  const x=257,y=237,w=81,n=6,space=12*cut;
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){
    const xx=x+c*w+c*space,yy=y+r*w+r*space*.44;
    const good=r===c,ink=good?P.green:P.coral;
    g.glass([xx,yy,w-9,w-9],ink,.38+.62*lit);
    g.dot(xx+36,yy+36,mix(3,10,lit),ink,.62+.38*lit,true);
    if(good){
      g.path([[xx+28,yy+36],[xx+34,yy+42],[xx+45,yy+29]],P.white,2.6,b.fade('positive'));
    }else g.line([xx+29,yy+36,xx+43,yy+36],P.white,2.6,b.fade('negative'));
  }
  // Break the row and column brackets into individual rails that move with each cell.
  for(let i=0;i<n;i++){
    for(const d of [-6,w-3]){
      const xx=x+i*(w+space), yy=y+2*(w+space*.44);
      const by=yy+d+(d<0?-1:1)*cut*17;
      g.line([xx-4,by,xx+w-4,by],P.gold,3,1-cut,false,true);
      const bx=x+3*(w+space)+d+(d<0?-1:1)*cut*17;
      const vy=y+i*(w+space*.44);
      g.line([bx,vy-4,bx,vy+w-4],P.gold,3,1-cut,false,true);
    }
  }
  note(g,'图像 i   ×   文字 j',526,800,b.fade('pair'));
  texWithGloss(g,'独立落账 ·','z_{ij} \\in \\{+1, -1\\}',1293,234,26,{glossColor:P.white,texColor:P.white});
  g.glass([977,300,277,106],P.green,.85);
  g.glass([1329,300,277,106],P.coral,.85);
  g.tex('z_{ij} = +1',1115,353,35,'formula');
  g.tex('z_{ij} = -1',1468,353,35,'formula');
  note(g,'对角线',1115,452);
  note(g,'非对角线',1468,452);
  g.tex('s_{ij} = \\alpha \\cos(v_i, t_j) + \\beta',1292,545,36,'formula',{a:.43+.57*b.fade('scale')});
  note(g,'可学缩放 α 与偏置 β',1292,612,b.fade('bias'));
  g.line([967,666,1617,666],P.gold,2,.36+.64*b.fade('logistic'),false,true);
  g.tex('-\\log \\sigma(z_{ij} \\cdot s_{ij})',1292,729,48,'formula',{color:P.gold,write:b.fade('logistic',1.1)});
  note(g,'摆脱分母 · No Row Softmax',1292,813,.65+.35*free);
};
