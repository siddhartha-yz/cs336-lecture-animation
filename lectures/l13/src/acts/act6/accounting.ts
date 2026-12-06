import {ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, between, bracket, folio, label, number, signal, trace, type Painter, type Point} from './drafting';

export const rewritePages: Painter = (g,b) => {
  anchors(g,b,[
    ['synthetic','合成数据直入预训练主战场','Synthetic Data in Pretraining'],
    ['low','低分杂乱页改述成百科风格','Rephrase Low-Score Pages'],
    ['high','高分精品页衍生问答与摘要','Generate Q&A & Summaries'],
  ]);
  const low=b.fade('low'), high=b.fade('high');
  const reword=between(b,'rephrase','clean'), fan=b.fade('synthesize',1.05);
  label(g,'低分网页',388,201,30,.50+.50*low);
  label(g,'保留事实的改述',1461,201,30,.37+.63*low);
  folio(g,310,251,154,152,[],P.lightCyan,.84);
  const noisy=[[339,297,42],[399,306,34],[331,331,24],[375,348,55],[337,374,85]];
  for(const [i,[x,y,w]] of noisy.entries())
    g.line([x,y,x+w,y],i===2?P.gold:P.gloss,3,.63+.32*low);
  label(g,'杂乱的原文',388,447,26,low);

  const topIn:Point[]=[[488,329],[731,329]];
  const topOut:Point[]=[[1131,329],[1351,329]];
  for(const wire of [topIn,topOut]) g.line([...wire[0],...wire[1]],P.gold,2.3,.39+.54*low,true,true);
  signal(g,topIn,between(b,'fact','rephrase'),P.gold);
  signal(g,topOut,reword,P.gold);
  g.glass([752,258,357,145],P.gold,.30+.70*b.fade('rephrase'));
  label(g,'语言模型改述',930,304,31,.48+.52*low);
  label(g,'LM rephraser',930,362,27,.48+.52*low);

  folio(g,1376,251,169,152,[],P.gold,.28+.72*reword);
  const widths=[91,103,84,100,66];
  widths.forEach((w,i)=>{
    const x=mix(1396+(i%3)*12,1401,reword);
    const y=mix(289+i*19+(i%2)*7,291+i*19,reword);
    g.line([x,y,x+mix(w*.48,w,reword),y],i===2?P.gold:P.white,3,.16+.82*reword);
  });
  label(g,'百科式正文',1461,447,26,reword);
  g.line([250,489,1669,489],P.axis,1.3,.30+.42*b.fade('pretrain'),false,true);

  label(g,'高分网页',388,539,30,.46+.54*high);
  folio(g,322,583,132,124,[.86,1,.78,.65],P.lightCyan,.36+.64*high);
  label(g,'同页衍生任务',388,757,26,high);
  const botIn:Point[]=[[480,642],[731,642]];
  g.line([...botIn[0],...botIn[1]],P.green,2.3,.34+.6*high,true,true);
  signal(g,botIn,between(b,'high','synthesize'),P.lightCyan);
  g.glass([752,568,357,145],P.green,.24+.76*fan);
  label(g,'语言模型生成练习',930,615,30,.43+.57*high);
  label(g,'LM task generator',930,672,27,.43+.57*fan);

  const names=[['问答对','Q&A pairs','qa'],['文档摘要','Summaries','summary'],['关键信息抽取','Key-info extraction','info']];
  const spine:Point[]=[[1131,642],[1187,642],[1187,528],[1631,528]];
  g.path(spine,P.green,2,.19+.65*fan,true);
  names.forEach(([cn,en,cue],i)=>{
    const finalX=1261+185*i, x=mix(1446,finalX,fan);
    const a=b.fade(cue,.55), sheetInk=(.28+.72*a)*fan;
    g.line([finalX,528,finalX,556],P.green,2,.74*fan,true);
    folio(g,x-43,578,86,106,[[.57,.95,.69],[1,.79,.57],[.39,.92,.43]][i],P.green,sheetInk);
    label(g,cn,finalX,731,25,a);
    label(g,en,finalX,777,22,a);
  });
  bracket(g,1208,1683,822,b.fade('multiple'),12);
};

export const nestedInventory: Painter = (g,b) => {
  anchors(g,b,[
    ['total','总量大幅扩容至 6.3T 词元','6.3T Total Nemotron-CC'],
    ['subset','内含 1.1T 高质量子集','1.1T Elite Slice Inside'],
    ['check','核查胜绩对应总池或切片','Check Full Pool vs Subset'],
  ]);
  const x=253, y=271, width=762, height=397, cx=x+width/2, cy=y+height/2;
  const otherX=1182, otherW=width*3.8/6.3;
  const linear=Math.sqrt(1.1/6.3), w=width*linear, h=height*linear;
  const total=b.fade('total'), subset=b.fade('subset',.9), compared=b.fade('compare');
  label(g,'Nemotron-CC',cx,186,39,.55+.45*b.fade('inventory'));
  label(g,'DCLM-Baseline',otherX+otherW/2,186,37,.45+.55*compared);
  bracket(g,x,x+width,230,.30+.70*total,-13);

  // The two inventories use the same area per token. The selected specimen
  // scales both dimensions by the square root of its share of the outer area.
  g.glass([x,y,width,height],P.blue,.46+.54*total);
  g.glass([otherX,y,otherW,height],P.lightCyan,.24+.76*compared);
  const innerX=cx-w/2, innerY=cy-h/2;
  g.rect([innerX,innerY,w,h],P.gold,1.5,.62*b.fade('within')*(1-subset),true,true);
  g.glass([innerX,innerY,w,h],P.gold,subset);
  number(g,'6.3T',cx,330,57,total);
  number(g,'3.8T',otherX+otherW/2,cy,63,b.fade('baseline'));
  number(g,'1.1T',cx,cy-23,51,subset);
  label(g,'高质量子集',cx,cy+43,27,subset);

  for(const [start,extent] of [[x,width],[otherX,otherW]]) {
    for(let d=0;d<=extent;d+=61) g.line([start+d,y+height+19,start+d,y+height+29],P.gloss,1.4,.56);
  }
  const callout:Point[]=[[innerX+w+4,cy],[958,cy],[958,735],[825,735]];
  const picked=b.fade('win',1);
  trace(g,callout,picked,P.gold,2.6);
  g.dot(innerX+w,cy,5,P.gold,picked);
  label(g,'下游评测胜出的切片',633,735,28,picked);
  label(g,'同尺度的词元面积',otherX+otherW/2,751,26,compared);

  const inspect=between(b,'pool','slice');
  const half=mix(width/2,w/2,inspect), depth=mix(height/2,h/2,inspect);
  for(const [s,t] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
    const xx=cx+s*half, yy=cy+t*depth;
    g.path([[xx-s*22,yy],[xx,yy],[xx,yy-t*22]],P.gold,4,b.fade('pool'),true);
  }
};

export const repeatReads: Painter = (g,b) => {
  anchors(g,b,[
    ['read','公开训练词元数多为累计读入量','Counts Measure Tokens Read'],
    ['epochs','同套语料读 2 轮账面翻倍','2 Epochs = 2× Token Count'],
    ['cutoff','规模与纯度之间没有通用阈值','No Universal Filter Cutoff'],
  ]);
  const x=620, scale=909/36, h=30;
  const balance=b.fade('balance',1.05), readInk=1-.45*balance;
  const bars=[
    {title:'Nemotron-CC', unit:'库存', n:6.3, cue:'corpus', color:P.blue},
    {title:'Llama 3', unit:'读入', n:15, cue:'llama', color:P.green},
    {title:'Qwen 3', unit:'读入', n:36, cue:'qwen', color:P.purple},
  ];
  g.line([x,193,x,456],P.white,2,.82,false,true);
  for (const [i,{title,unit,n,cue,color}] of bars.entries()){
    const y=222+i*99, grow=b.fade(cue,.82);
    label(g,title,253,y,33,.58+.42*grow,'left');
    label(g,unit,557,y,26,.70+.30*grow);
    g.line([x,y+h/2+10,1657,y+h/2+10],P.axis,1.5,.55,false,true);
    g.data([x,y-h/2,n*scale*grow,h],color,.87*grow*readInk);
    label(g,String(n)+'T',x+n*scale+29,y,33,grow,'left');
  }
  g.path([[1646,299],[1674,299],[1674,443],[1646,443]],P.gold,2.5,b.fade('compare'),true);
  g.line([251,492,1669,492],P.axis,1.3,.72,false,true);
  const replay=b.fade('replay'), loopInk=1-ease(balance/.49);
  const loop:Point[]=[[398,555],[817,555],[853,591],[853,689],[817,725],[308,725],[272,689],[272,591],[308,555],[398,555]];
  g.path(loop,P.blue,2.3,.75*loopInk,true);
  g.line([443,725,359,725],P.lightCyan,2,loopInk,true);
  for(let i=0;i<3;i++)folio(g,330+i*82,592,51,77,[.85,1,.64],P.lightCyan,(.52+.48*replay)*loopInk);
  bracket(g,326,549,696,b.fade('unique')*loopInk,9);
  label(g,'同套语料',700,631,38,loopInk);
  signal(g,loop,between(b,'replay','same'),P.gold,loopInk);
  signal(g,loop,between(b,'same','twice'),P.gold,loopInk);
  g.line([877,640,1021,640],P.gold,2.5,loopInk*(.38+.62*replay),true,true);
  g.glass([1045,540,605,204],P.blue,loopInk*(.56+.44*replay));
  label(g,'累计读入',1075,586,30,loopInk,'left');
  const first=between(b,'replay','same'), second=between(b,'count','twice');
  g.data([1076,628,241*first,25],P.gold,.87*first*loopInk);
  g.data([1331,628,241*second,25],P.gold,.87*second*loopInk);
  g.tex('C + C = 2C', 1346, 700, 36, 'formula', {color: P.white, a: b.fade('twice', .50) * loopInk, write: b.fade('twice', .50)});

  const balanceInk=ease((balance-.51)/.49);
  const seek=between(b,'seek','quality');
  const tilt=mix(-.047,.024,seek);
  const pivotX=mix(900,999,seek), cy=692;
  const beamY=(u:number)=>cy+(u-pivotX)*tilt;
  const left=422,right=1502;
  g.line([left-51,beamY(left-51),right+51,beamY(right+51)],P.lightCyan,4,balanceInk,false,true);
  g.path([[pivotX,cy+3],[pivotX-31,cy+58],[pivotX+31,cy+58],[pivotX,cy+3]],P.gold,3,balanceInk,true);
  for(const [i,u] of [left,right].entries()){
    const yy=beamY(u), color=i?P.gold:P.blue;
    const stack=i?2:4;
    for(let k=0;k<stack;k++) g.data([u-68,yy-22-k*14,136,9],color,.85*balanceInk);
    label(g,i?'语料纯度':'语料规模',u,563,32,balanceInk);
  }
  bracket(g,744,1176,794,balanceInk);
  label(g,'筛选阈值',960,837,26,balanceInk);
};
