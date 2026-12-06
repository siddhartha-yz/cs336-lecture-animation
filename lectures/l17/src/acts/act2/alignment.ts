import {P, heading, hound, lattice, math, mix, note, thread, vector, type Painter, type Point} from './drawing';

export const textTower:Painter=(g,b)=>{
  const mask=b.fade('causal',1.2), bos=b.fade('bos'), eos=b.fade('eos'), top=b.fade('top');
  heading(g,'因果文本塔 · GPT-2 Text Encoder','CLIP   /   TEXT READOUT',P.purple);
  note(g,'因果注意力',431,225);
  const x=292,y=280,n=5,pitch=60;
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){
    const box:[number,number,number,number]=[x+c*pitch,y+r*pitch,50,50];
    if(c<=r)g.data(box,r===4?P.gold:P.purple,.32+.6*(r===4?eos:mask));
    else g.rect(box,P.axis,1,.65,true);
  }
  math(g,'[BOS]',316,614,26,.45+.55*bos);
  math(g,'[EOS]',557,614,26,.45+.55*eos);
  note(g,'63M 参数   /   12 层',437,708,b.fade('base'));
  note(g,'句尾汇总 · Top-Layer EOS Vector',956,225);
  const stackX=762,stackY=348;
  for(let r=0;r<5;r++){
    for(let c=0;c<4;c++){
      const isEnd=c===3, px=stackX+104*c,py=stackY+r*55;
      g.glass([px,py,79,31],isEnd?P.gold:P.purple,isEnd?.45+.5*eos:.64);
      if(r>0)g.line([px+39,py-22,px+39,py-3],isEnd?P.gold:P.purple,2,.65);
    }
  }
  math(g,'[BOS]',801,615,26,.45+.55*bos);
  math(g,'…',958,615,32);
  math(g,'[EOS]',1114,615,26,.45+.55*eos);
  g.line([1114,325,1114,295],P.gold,2,top);
  g.line([1114,295,1281,295],P.gold,2,top,true);
  vector(g,1310,237,188,84,P.purple,.48+.52*top);
  g.line([1404,345,1404,429],P.purple,2,b.fade('loss'),true);
  vector(g,1191,488,96,60,P.cyan,.48+.52*b.fade('image'));
  g.line([1299,528,1342,528],P.cyan,2,b.fade('image'),true);
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){
    g.data([1364+c*53,453+r*46,45,38],r===c?P.green:P.purple,.4+.56*b.fade('loss'));
  }
  note(g,'双塔合流 · 2N Cross-Entropy',1473,708);
  g.line([236,759,1663,759],P.axis,1,1,false,true);
};

export const classifier:Painter=(g,b)=>{
  heading(g,'零样本点积 · Zero-Shot Prompt Match','ImageNet   /   2021',P.green);
  const prompts=b.fade('prompts'),dots=b.fade('dots'),best=b.fade('best');
  const bar=b.fade('match',1.3);
  note(g,'测试图像',359,282);
  g.glass([233,342,248,248],P.blue,.8);
  hound(g,233,330,248);
  vector(g,266,619,185,53,P.cyan,1);
  g.path([[468,647],[513,647],[513,468]],P.cyan,2,dots);
  const names=['a photo of a dog','a photo of a plane','a photo of a car'];
  names.forEach((v,i)=>{
    const y=308+132*i;
    thread(g,[513,468],[548,468],[531,y+42],[605,y+42],P.cyan,.45+.55*dots);
    g.glass([628,y,350,84],P.purple,.43+.57*prompts);
    math(g,v,803,y+42,29);
    if(i===0)g.rect([619,y-9,368,102],P.green,3,best,true);
    g.dot(1024,y+42,8,i===0?P.green:P.axis,.4+.6*dots,true);
  });
  note(g,'摆脱死表 · Open Vocabulary',763,742,.68+.32*b.fade('open'));
  note(g,'追平监督 · Matches ResNet-50 76.2%',1410,235,1,26);
  const base=647,peak=369;
  g.line([1129,base,1684,base],P.white,2,1,false,true);
  [P.green,P.cyan].forEach((color,i)=>{
    const x=1201+273*i, h=(base-peak)*bar;
    g.data([x,base-h,103,h],color,bar);
    math(g,'76.2%',x+51.5,base-h-45,37,bar);
  });
  g.line([1140,peak,1669,peak],P.gold,2,bar,false,false,true);
  math(g,'Zero-Shot CLIP',1252,699,26);
  math(g,'ResNet-50',1526,699,27);
  note(g,'1.2M 精标图像',1526,751,b.fade('labels'),24);
};

export const falseNegative:Painter=(g,b)=>{
  const dog=b.fade('dog'),paired=b.fade('diagonal'),other=b.fade('other'),bad=b.fade('negative');
  const ask=b.fade('question',.62);
  // Keep the signed question on one line above the frozen instrument.
  g.text('批内双犬 · Two Dogs in One Batch',222,119,37,'anchor',{align:'left'});
  g.text('32,768 × 32,768',1686,119,31,'number',{align:'right'});
  const fullQuestion=b.row.captions.map(c=>c[2]).join('').split('！').at(-1)!;
  g.text(fullQuestion,960,194,25,'question',{a:ask});
  note(g,'狗图 A',294,272,.6+.4*dog);
  g.glass([220,318,150,150],P.blue,.86);
  hound(g,220,311,150);
  g.line([405,391,486,391],P.cyan,2,dog,true,true);
  note(g,'狗图 B',294,514,other);
  g.glass([220,552,150,150],P.blue,.82*other);
  hound(g,228,540,131,other);
  g.line([395,662,486,662],P.cyan,2,other,true,true);
  const x=518,y=362,w=68;
  for(let r=0;r<5;r++)for(let c=0;c<7;c++){
    const diagonal=r===c, conflict=r===0&&c===4;
    g.data([x+c*w,y+r*w,56,56],diagonal?P.green:P.blue,
      diagonal?.35+.55*paired:conflict?.32+.45*other:.22);
  }
  const fx=x+4*w;
  g.rect([x-5,y-5,66,66],P.green,3,paired,true);
  g.rect([fx-5,y-5,66,66],P.coral,4,bad,true);
  note(g,'配文 A',x+28,293,.54+.46*paired);
  note(g,'配文 B',fx+28,293,.54+.46*other);
  g.line([fx+28,316,fx+28,343],P.coral,2,bad);
  note(g,'假负例格 · False-Negative Cell',754,748);
  note(g,'是否混淆 · Confuse Training',1435,272);
  g.glass([1149,333,545,340],P.blue,.72);
  // A needle approaches an open question. No circular primitive until the host's hold clock.
  const dial:Point[]=[];
  for(let i=0;i<=40;i++){
    const theta=Math.PI*(1+i/40);
    dial.push([1421+171*Math.cos(theta),571+116*Math.sin(theta)]);
  }
  g.path(dial,P.gloss,3,1,true);
  for(let i=0;i<=8;i++){
    const theta=Math.PI*(1+i/8);
    g.line([1421+171*Math.cos(theta),571+116*Math.sin(theta),
            1421+158*Math.cos(theta),571+106*Math.sin(theta)],P.white,2);
  }
  const angle=mix(3.46,5.03,b.fade('penalize',1.8));
  g.line([1421,571,1421+143*Math.cos(angle),571+94*Math.sin(angle)],P.gold,4,1,false,true);
  g.dot(1421,571,8,P.gold,1,true);
  math(g,'?',1421,390,52,.52+.48*ask,P.gold);
  note(g,'狗图 A  ×  狗配文 B',1421,622,b.fade('caption'));
};

function apple(g:Parameters<Painter>[0],x:number,y:number,s:number,a:number){
  const outline:Point[]=[[0,-7],[-6,-10],[-12,-8],[-15,-2],[-14,5],[-9,13],[-4,15],[0,13],[5,15],[10,12],[14,4],[14,-3],[11,-8],[5,-10],[0,-7]];
  g.path(outline.map(([u,v])=>[x+s*u,y+s*v]),P.white,2,a);
  g.line([x,y-7*s,x+5*s,y-16*s],P.green,3,a);
}
function cat(g:Parameters<Painter>[0],x:number,y:number,s:number,a:number){
  const outline:Point[]=[[-14,-13],[-6,-7],[4,-7],[14,-13],[13,4],[7,13],[0,15],[-9,11],[-14,3],[-14,-13]];
  g.path(outline.map(([u,v])=>[x+s*u,y+s*v]),P.white,2,a);
  for(const side of [-1,1])g.line([x+side*6*s,y+4*s,x+side*18*s,y+2*s],P.white,1.5,a);
}
export const noise:Painter=(g,b)=>{
  heading(g,'多数无关 · Apples & Cats Dominate','CLIP   /   WEB PAIRS',P.green);
  const zoom=b.fade('wide',1.8), diag=b.fade('positive',.8),omit=b.fade('omit');
  note(g,'批内候选',598,239);
  // Pull back from the two dog entries. The pair shrinks as other objects enter.
  for(let r=0;r<3;r++)for(let c=0;c<5;c++){
    const i=r*5+c,paired=i===0||i===1;
    const x=paired?mix(269+c*323,232+c*142,zoom):232+c*142;
    const y=paired?mix(357,300,zoom):300+r*111;
    const w=paired?mix(256,118,zoom):118,h=paired?mix(208,88,zoom):88;
    const a=paired?1:zoom;
    g.glass([x,y,w,h],paired?(i===0?P.green:P.coral):P.blue,a*.84);
    if(paired)hound(g,x+(w-h)/2,y,h,a);
    else if(i%4===2)apple(g,x+w/2,y+h/2,1.75,a);
    else if(i%4===3)cat(g,x+w/2,y+h/2,1.75,a);
    else if(i%4===0){
      const car:Point[]=[[17,52],[21,43],[33,40],[43,29],[72,29],[81,40],[99,44],[101,55],[17,55],[17,52]];
      g.path(car.map(([u,v])=>[x+u,y+v]),P.white,2,a);
      g.dot(x+36,y+57,6,P.white,a);g.dot(x+82,y+57,6,P.white,a);
    }else{
      g.rect([x+37,y+19,43,54],P.white,2,a);
      for(let j=0;j<3;j++)g.line([x+46,y+31+j*12,x+70,y+31+j*12],P.white,2,a);
    }
  }
  note(g,'苹果、猫、汽车、建筑',569,674,b.fade('others'));
  note(g,'双侧噪声 · Noisy Positive Alt-Text',1371,238);
  g.glass([1060,299,620,308],P.purple,.58+.42*diag);
  g.line([1062,358,1678,358],P.purple,2);
  math(g,'alt-text',1161,328,26);
  hound(g,1096,358,216,.52+.48*b.fade('photo'));
  g.line([1322,392,1322,570],P.purple,2);
  note(g,'网页配文',1487,421);
  // A typeset placeholder illustrates an omission without inventing a web quotation.
  [178,216,139].forEach((w,i)=>g.line([1360,466+i*19,1360+w,466+i*19],P.gloss,3));
  note(g,'未提及狗',1487,556,omit);
  note(g,'矩阵标记抓取配对',1371,674,b.fade('pair'));
  g.line([218,735,1679,735],P.axis,1,1,false,true);
  note(g,'过滤关键 · Heavy Data Filtering',960,791,.62+.38*b.fade('filter'),32);
};
