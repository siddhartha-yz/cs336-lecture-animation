import {mix, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchor, exposure, lattice, letterCrop, math, on, page, progressBetween, wire, type Painter} from './objects';

export const tiling:Painter=(g,b)=>{
  const split=on(b,'slice',76), tiles=on(b,'tiles'), encode=on(b,'encode');
  anchor(g,414,119,'切片编码 · AnyRes a×b Tiling');
  anchor(g,922,119,'实际视窗 · 384×384 (729 Tokens)',.55+.45*on(b,'actual'));
  anchor(g,1465,119,'变长借力 · Variable-Length Transformer',.54+.46*on(b,'sequence'),25);
  const side=144;
  for(let r=0;r<3;r++)for(let c=0;c<2;c++){
    const selected=c===1&&r===2;
    const box:Bounds=[235+c*(side+40*split),208+r*(side+28*split),side,side];
    const method=on(b,'method');
    page(g,box,[c/2,r/3,.5,1/3],.44+.56*method,selected?P.gold:P.cyan);
  }
  g.tex('a \\times b',405,767,42,'formula',{a:.45+.55*tiles});
  wire(g,[[568,623],[612,623],[665,554],[730,554]],P.gold,encode,.40+.60*split);
  const window:Bounds=[766,282,304,304];
  // The two coarse letterforms collapse to identical stems before a native tile opens.
  g.rect(window,P.cyan,2,1,true);
  lattice(g,window,8,8,P.coral,(1-encode)*.67);
  for(const dx of [82,198]){
    for(let i=0;i<4;i++)g.data([766+dx,347+i*35,29,33],P.gloss,(1-encode)*.79);
  }
  g.data([811,449,33,32],P.coral,(1-on(b,'blur'))*.85);
  const muddy=on(b,'confuse')*(1-encode);
  math(g,918,650,'J  →  I ?',39,muddy,P.coral);
  page(g,[784,352,268,162],letterCrop,encode,P.green);
  math(g,918,645,'384 × 384',44,on(b,'window'));
  math(g,918,715,'729 features',36,on(b,'features'));
  g.text('336 × 336 · 课堂裁图',405,815,24,'gloss',{a:on(b,'classroom')});
  const concatenate=on(b,'append',90), stretch=on(b,'variable',92);
  g.line([1102,430,1194,430],P.green,2,.6+.4*encode,true,true);
  // Each outlined group is one tile sequence, regardless of its drawn width.
  for(let i=0;i<6;i++){
    const col=i%3, row=i<3?0:1;
    const spread=Math.min(1,1.6*concatenate), join=Math.max(0,(concatenate-.60)/.40);
    const x=mix(1224+col*146,1224+i*72,spread), y=mix(328+row*143,402,join);
    const width=mix(126,62,spread);
    const a=.28+.72*concatenate;
    g.rect([x,y,width,58],i===5?P.gold:P.cyan,2,a,true);
    for(let j=0;j<5;j++)g.data([x+width*(.08+j*.18),y+12,width*.11,34],i===5?P.gold:P.cyan,a*.83);
  }
  g.path([[1224,561],[1224,582],[mix(1350,1642,stretch),582],[mix(1350,1642,stretch),561]],P.purple,3,.62+.38*stretch,true);
  math(g,1433,644,'Transformer',39,.55+.45*stretch);
};

export const twoScales:Painter=(g,b)=>{
  anchor(g,783,127,'全局缩略 · Downsampled Whole Page');
  const separate=on(b,'isolated'), layout=on(b,'layout'), fork=on(b,'fork');
  const global=on(b,'global'), local=on(b,'local'), shrink=on(b,'downsample',96);
  page(g,[218,273,251,366]);
  g.rect([218+251*.55,273+366*.595,251*.345,366*.21],P.gold,2,.20+.80*separate,true);
  g.path([[211,669],[211,689],[476,689],[476,669]],P.lightCyan,2,layout,true);
  wire(g,[[488,448],[550,448],[645,279],[728,279]],P.cyan,global,.43+.57*fork);
  wire(g,[[488,448],[550,448],[645,620],[728,620]],P.gold,local,.43+.57*fork);
  page(g,[752,169,151,215],[0,0,1,1],.42+.58*global);
  page(g,[747,531,248,170],letterCrop,.40+.60*local,P.gold);
  anchor(g,855,762,'局部精读 · High-Res Local Tiles');
  // The whole-page row travels with a sparse layout grid, the detail row retains the hook.
  lattice(g,[1002,220,106,106],3,3,P.cyan,.38+.62*global);
  wire(g,[[929,270],[980,270]],P.cyan,global);
  wire(g,[[1132,270],[1180,270],[1251,394]],P.cyan,global);
  wire(g,[[1017,617],[1151,617],[1251,474]],P.gold,on(b,'detail'));
  g.glass([1250,391,75,87],P.green,.58+.42*fork);
  for(let i=0;i<4;i++)g.data([1266+i*12,413,7,44],i===0?P.cyan:P.gold,.85);
  wire(g,[[1348,434],[1410,434]],P.green,on(b,'overflow'));
  const x=1434, y=313, side=mix(238,170,shrink);
  const offset=(238-side)/2;
  g.rect([x,y,238,238],P.axis,1.5,.8,true,true);
  // Alternate grid lines converge onto their surviving neighbours during decimation.
  const pos=(i:number)=>x+offset+side*(i-(i%2)*shrink)/8;
  for(let i=0;i<=8;i++){
    const d=pos(i)-x, a=i%2 ? .85*(1-shrink):.9;
    g.line([x+d,y+offset,x+d,y+offset+side],P.cyan,2,a,false,true);
    g.line([x+offset,y+d,x+offset+side,y+d],P.cyan,2,a,false,true);
  }
  const t=on(b,'bilinear',80);
  for(const dx of [0,1])for(const dy of [0,1]){
    const px=x+offset+side*(.25+dx*.25),py=y+offset+side*(.25+dy*.25);
    g.line([px,py,x+offset+side*.40,y+offset+side*.36],P.gold,1.5,t);
    g.dot(px,py,5,P.cyan,t);
  }
  g.dot(x+offset+side*.40,y+offset+side*.36,6,P.gold,t);
  anchor(g,1486,622,'特征插值 · Bilinear Grid Downsample',.64+.36*t,25);
};

export const imageBudgets:Painter=(g,b)=>{
  const base=on(b,'global'), local=on(b,'local',94), single=on(b,'single');
  anchor(g,478,114,'单图精读 · AnyResMax-9: 7,290');
  page(g,[219,197,128,181],[0,0,1,1],.35+.65*on(b,'images',68));
  g.text('1 份全局视图 + 最多 9 份等价局部预算',1023,161,24,'anchor',{a:local});
  const start=481,step=111,size=85;
  wire(g,[[373,286],[451,286]],P.cyan,single);
  for(let i=0;i<10;i++){
    const a=i===0?.4+.6*base:.23+.77*local;
    const at=start+i*step, y=mix(249,225,i===0?base:local);
    if(i===0)page(g,[at,y,size,size],[0,0,1,1],a);
    else {
      const n=i-1;
      page(g,[at,y,size,size],[(n%3)/3,(n-n%3)/9,1/3,1/3],a,P.green);
    }
  }
  g.line([start,353,1565,353],P.gloss,2,1,false,true);
  const weigh=progressBetween(b,'budget','single');
  g.dot(mix(start,1565,weigh),353,6,P.gold,Math.sin(Math.PI*weigh));
  for(let i=0;i<=10;i++)g.line([start+i*108.4,350,start+i*108.4,364],P.white,2,.9);
  const spend=progressBetween(b,'spend','total');
  g.data([start,377,mix(1,1084,spend),15],P.cyan,.85*on(b,'spend'));
  g.tex('729 \\times (1 + 9) = 7{,}290',1023,446,44,'formula',{a:on(b,'total'),color:P.gold});
  g.line([218,499,1670,499],P.axis,1,.7);
  anchor(g,485,563,'多图降档 · Base View per Image');
  const many=on(b,'multiple'), per=on(b,'base',64), overview=on(b,'modalities',70);
  for(let i=0;i<4;i++){
    const x=242+i*217, y=636;
    const w=mix(135,93,per);
    const box:Bounds=[x+(135-w)/2,y,w,mix(119,93,per)];
    if(i%2===0)page(g,box,i===0?[0,0,1,1]:[0,.18,.51,.65],.20+.17*overview+.63*many);
    else exposure(g,box,i/4,.20+.17*overview+.63*many);
    math(g,x+68,798,'729',28,per);
  }
  g.path([[1113,625],[1091,625],[1091,763],[1113,763]],P.green,2,.36+.64*many,true);
  anchor(g,1412,655,'配额平衡 · Budget Across Modalities',1,26);
  g.tex('4 \\times 729',1412,730,44,'formula',{a:on(b,'context')});
};
