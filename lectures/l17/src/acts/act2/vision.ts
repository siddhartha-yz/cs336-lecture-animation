import {P, heading, hound, lattice, math, mix, note, patch, thread, vector, type Painter} from './drawing';

export const encoder:Painter=(g,b)=>{
  const old=mix(1,.27,b.fade('winner',1.1)), vit=b.fade('vit'), cut=b.fade('slice',1.45);
  const row=b.fade('tokens',2.2), input=b.fade('encoder',.5);
  heading(g,'视觉骨干 · ResNet vs. ViT','CLIP   /   IMAGE ENCODER',P.cyan);
  // Shrinking feature maps and a kernel footprint retain the convolutional alternative.
  [194,143,97].forEach((w,i)=>{
    const x=220+i*105,y=309+i*39;
    g.glass([x,y,w,w],P.axis,old);
    lattice(g,x,y,w,5,P.gloss,old*.8);
    g.rect([x+w*.2,y+w*.2,w*.4,w*.4],P.white,2,old);
  });
  math(g,'ResNet',390,238,37,old);
  note(g,'卷积特征图',391,572,old);
  g.line([633,217,633,733],P.axis,1,1,false,true);
  g.rect([695,192,978,571],P.cyan,1.5,.28+.42*vit,true);
  math(g,'Vision Transformer',1156,234,44,.62+.38*vit);
  const imageSize=296;
  g.glass([1008,297,imageSize,imageSize],P.blue,1-cut);
  hound(g,1008,297,imageSize,1-cut);
  for(let i=0;i<9;i++){
    const c=i%3,r=Math.trunc(i/3);
    const size=mix(imageSize/3,64,row);
    const x=mix(1008+c*imageSize/3+(c-1)*13*cut,760+92*i,row);
    const y=mix(297+r*imageSize/3+(r-1)*13*cut,405,row);
    patch(g,i,x,y,size,cut,cut);
  }
  note(g,'图块切分 · Image Into Patches',906,712,.68+.32*cut);
  for(let i=0;i<9;i++){
    const x=792+92*i;
    g.line([x,493,x,548],P.cyan,2,input,true);
  }
  g.glass([736,571,844,84],P.cyan,input);
  math(g,'Transformer',1158,613,36,input);
  note(g,'统一序列 · Patches as Tokens',1411,712,row);
};

export const projection:Painter=(g,b)=>{
  const flagship=b.fade('flagship'),rgb=b.fade('rgb',1.15),flat=b.fade('flatten',1.3);
  const proj=b.fade('project',1.1),pos=b.fade('position'),into=b.fade('blocks');
  heading(g,'14 像素块 · 14×14 RGB Patch','CLIP   /   ViT-L/14',P.cyan);
  note(g,'原版 ViT 题名   /   16×16',428,230,mix(.94,.46,flagship));
  const inks=[P.cyan,P.green,P.coral], names=['B','G','R'];
  for(let i=0;i<3;i++){
    const x=248+96*(2-i)*rgb,y=370-33*(2-i)*rgb;
    g.glass([x,y,214,214],inks[i],i===2?1:rgb);
    lattice(g,x,y,214,14,inks[i],i===2?.85:rgb*.85);
    g.data([x+61,y+76,15,15],inks[i],rgb);
    math(g,names[i],x+32,273,24,rgb);
  }
  note(g,'ViT-L/14   /   14×14 px',440,661);
  g.line([698,452,789,452],P.gold,2,.4+.6*flat,true,true);
  // The raster, contiguous scalar strip and projected embedding use different geometries.
  g.tex('14 \\times 14 \\times 3',994,303,42,'formula');
  g.tex('= 588',994,373,52,'formula',{a:b.fade('scalar'),color:P.gold});
  inks.slice().reverse().forEach((ink,i)=>{
    for(let k=0;k<8;k++)g.data([818+117*i+14*k,453,11,67],ink,.28+.72*flat);
  });
  note(g,'标量展平 · 14×14×3 = 588',993,662);
  g.line([1188,485,1283,485],P.gold,2,.35+.65*proj,true,true);
  g.glass([1311,258,350,104],P.cyan,.68+.32*proj);
  g.tex('W \\cdot x',1486,310,45,'formula',{a:.55+.45*proj});
  vector(g,1358,416,256,103,P.cyan,.4+.6*proj);
  g.tex('+ p',1485,566,38,'formula',{a:pos,color:P.gold});
  note(g,'投影加位 · Linear + Pos Embed',1487,661);
  g.line([243,712,1661,712],P.axis,1,1,false,true);
  g.tex('588 \\neq d_{\\text{hidden}}',510,761,32,'formula',{a:b.fade('hidden')});
  g.tex('W \\cdot x + p \\to \\text{Transformer}',1379,761,31,'formula',{a:into});
};

export const readers:Painter=(g,b)=>{
  heading(g,'分支隔离 · Distinct Readout Paths','CLIP   /   IMAGE READOUT',P.cyan);
  const pool=b.fade('pool'),q=b.fade('query'),kv=b.fade('keys'),cls=b.fade('classToken',.5);
  note(g,'卷积读出 · ResNet AttentionPool2d',534,234,1,30);
  g.line([213,487,1695,487],P.axis,1.5,1,false,true);
  // Each fan-in strand leaves a distinct spatial feature; variable weights are schematic.
  [0,1,2,3,4].forEach(i=>{
    const x=239+i*84;
    g.glass([x,334,58,66],P.cyan,.86);
    g.line([x+29,331,x+29,296],P.cyan,1.6,b.fade('mean'));
    thread(g,[x+29,406],[x+29,468],[807,440],[899,379],P.cyan,.22+.74*kv,1,1.5+[1,4,2,6,3][i]*kv);
  });
  note(g,'空间特征   K, V',449,289,1-b.fade('mean'));
  g.line([268,294,703,294],P.cyan,2,b.fade('mean'));
  g.line([705,294,755,294],P.gold,2,q,true);
  g.tex('Q = \\operatorname{mean}(X)',882,293,30,'formula',{a:q,color:P.gold});
  g.line([917,310,966,329],P.gold,2,q,true);
  g.glass([918,338,329,81],P.cyan,.6+.4*pool);
  math(g,'AttentionPool2d',1082,378,30);
  g.line([1274,378,1397,378],P.cyan,2,.52+.48*b.fade('output'),true,true);
  vector(g,1429,300,221,109,P.cyan,.65+.35*b.fade('output'));
  note(g,'视觉分类符 · ViT Class Token',494,550,1,30);
  const names=['[\\text{CLS}]','x_1','x_2','\\dots','x_n'];
  names.forEach((name,i)=>{
    const x=222+126*i;
    g.glass([x,618,103,80],i===0?P.gold:P.cyan,i===0?.6+.4*cls:.7);
    g.tex(name,x+51.5,658,28,'formula');
  });
  thread(g,[274,714],[274,809],[1215,807],[1296,682],P.gold,.4+.6*cls,1,3);
  g.line([1302,680,1400,664],P.gold,2,.5+.5*cls,true,true);
  vector(g,1429,593,221,109,P.cyan,.6+.4*cls);
  note(g,'整图向量',1540,762);
};

export const position:Painter=(g,b)=>{
  const grid=b.fade('grid',1.35), cls=b.fade('cls'), end=b.fade('final',1.3), pos=b.fade('position',1);
  heading(g,'576 块 · 24×24 = 576 Patches','ViT-L/14@336px',P.cyan);
  const x=270,y=243,w=336,step=14;
  g.glass([x,y,w,w],P.blue,.8);
  hound(g,x,y,w,.9);
  lattice(g,x,y,w,24,P.cyan,.24+.71*grid);
  g.rect([x+13*step,y+9*step,step,step],P.gold,3,b.fade('patches'),true);
  math(g,'336 × 336 px',438,626,33);
  for(let i=0;i<24;i++)g.data([733,259+12*i,112,6],P.cyan,.32+.62*b.fade('depth'));
  note(g,'24 层',790,611);
  math(g,'576 + 1 [CLS]',803,674,30,cls,P.gold);
  note(g,'维度位置 · 1D vs. 2D Position',1325,233);
  g.glass([1058,302,204,204],P.blue,.64);
  lattice(g,1058,302,204,24,P.cyan,.72);
  g.data([1058+13*8.5,302+9*8.5,8.5,8.5],P.gold,.5+.5*pos);
  g.line([1290,406,1362,406],P.gold,2,.4+.6*pos,true);
  math(g,'(9, 13)',1512,347,40,.67+.33*pos);
  g.tex('24 \\times 9 + 13 = 229',1512,456,32,'formula',{a:.67+.33*b.fade('index')});
  note(g,'分类差别小',1365,571,pos);
  note(g,'空间与时间   /   2D、3D',1365,631,b.fade('spatial'));
  note(g,'末轮提清 · Final 336px Epoch',506,734);
  g.line([790,737,1626,737],P.axis,4,1,false,true);
  g.line([790,737,1445,737],P.cyan,5,b.fade('low'));
  g.line([1445,737,mix(1445,1626,end),737],P.gold,6,end);
  g.dot(mix(1445,1626,end),737,8,P.gold,end,true);
  note(g,'低分辨率主训练',1081,786);
  note(g,'336 px × 1 epoch',1549,786,end);
};
