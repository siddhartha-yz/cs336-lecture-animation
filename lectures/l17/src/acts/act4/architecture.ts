import {ease, mix, type Stage, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchor, exposure, lattice, letterCrop, math, on, page, progressBetween, wire, type Painter} from './objects';

export const regimes:Painter=(g,b)=>{
  const year=on(b,'successor'), unified=on(b,'unified');
  anchor(g,528,125,'能力跃迁 · LLaVA → OneVision');
  math(g,304,223,'2023',48);
  math(g,1548,223,'2024',48,.30+.70*year);
  g.line([434,223,1412,223],P.axis,2,1,false,true,true);
  math(g,690,177,'1.5',29,on(b,'intermediate'));
  math(g,1020,177,'NeXT',29,on(b,'intermediate'));
  for(const x of [690,1020]) g.dot(x,223,5,P.gloss,on(b,'intermediate'));
  g.dot(mix(434,1412,progressBetween(b,'year','skeleton')),223,7,P.gold,on(b,'year'),true);
  exposure(g,[207,363,255,224],.20,.75+.20*on(b,'legacy'));
  math(g,334,644,'LLaVA',38);
  wire(g,[[487,478],[622,478]],P.gloss,on(b,'expand'));
  anchor(g,974,297,'3 态统一 · Single, Multi-Image & Video',.35+.65*unified);
  const tracks=[
    {y:375,count:1,active:on(b,'single'),label:'高清单图'},
    {y:525,count:2,active:on(b,'multiple'),label:'多图对照'},
    {y:675,count:5,active:on(b,'video'),label:'视频帧序列'},
  ];
  for(const {y,count,active,label} of tracks) {
    const a=.27+.73*active;
    g.text(label,746,y,25,'anchor',{align:'right',a:.66+.34*active});
    for(let i=0;i<count;i++){
      const w=count===1?122:count===2?103:70;
      const x=795+i*(w+12);
      const t=count===5? .10+i*.17: .17+.54*i;
      exposure(g,[x,y-39,w,78],t,a);
    }
    wire(g,[[1234,y],[1324,y],[1324,525],[1406,525]],P.cyan,active,.32+.68*unified);
  }
  g.glass([1428,363,250,324],P.purple,.48+.52*year);
  math(g,1553,452,'LLaVA-',38,.55+.45*year);
  math(g,1553,516,'OneVision',42,.55+.45*year);
  const skeleton=on(b,'skeleton');
  for(let i=0;i<3;i++)g.data([1473+i*57,594,45,22],[P.cyan,P.green,P.purple][i],.25+.62*skeleton);
  anchor(g,991,782,'帧序成片 · Video as Frame Sequence',.42+.58*on(b,'sampled'));
};

function circuit(g:Stage,x:number,y:number,part:number,a:number) {
  if(part===0) {
    lattice(g,[x-57,y-40,114,80],6,4,P.lightCyan,a);
    g.path([[x-47,y+27],[x-18,y-7],[x-6,y+8],[x+23,y-23],[x+47,y+11]],P.white,3,a);
  } else if(part===1) {
    for (const dy of [-25,25]) for(const yy of [-32,0,32]){
      g.line([x-50,y+dy,x,y+yy],P.lightCyan,2,a*.75);
      g.line([x,y+yy,x+50,y+dy],P.green,2,a*.75);
    }
    for(const dx of [-50,0,50])for(const dy of dx===0?[-32,0,32]:[-25,25])g.dot(x+dx,y+dy,5,P.white,a);
  } else {
    for(let i=0;i<4;i++)g.line([x-58,y-32+i*21,x+[35,54,20,46][i],y-32+i*21],P.purple,6,a);
  }
}
export const upgrades:Painter=(g,b)=>{
  const modules=[
    {x:235,old:'CLIP',next:'SigLIP',event:'siglip',anchor:'视觉升级 · CLIP → SigLIP Grid',tint:P.cyan},
    {x:735,old:'W',next:'2-layer MLP',event:'mlp',anchor:'连接升级 · Linear → 2-Layer MLP',tint:P.green},
    {x:1235,old:'Vicuna',next:'Qwen2',event:'qwen',anchor:'语言升级 · Vicuna → Qwen2-72B',tint:P.purple},
  ];
  // Socket contacts belong to the fixed bus; the modules and their pins travel together.
  for(const [i,part] of modules.entries()){
    const {x,old,next,event,tint}=part, cx=x+222;
    const t=on(b,event,78);
    const seat=on(b,'chassis',80), ready=on(b,'swap');
    const inspect=on(b,['vision','connector','language'][i]);
    const oldAlpha=(.65+.20*seat+.15*inspect)*(1-ease(t/.48));
    anchor(g,cx,123,part.anchor,1,25);
    g.path([[x,215],[x,603],[x+444,603],[x+444,215]],P.axis,2,.8,true);
    const oldY=mix(mix(401,383,seat)-9*ready,241,t), newY=mix(470,383,t);
    const module=(y:number,name:string,ink:string,a:number,upgraded:boolean)=>{
      g.glass([x+68,y-82,308,164],ink,a);
      math(g,cx,y-31,name,35,a);
      if(upgraded) circuit(g,cx,y+34,i,a);
      else if(i===1)g.line([cx-65,y+57,cx+65,y+14],P.white,3,a);
      else for(let k=0;k<4;k++)g.data([cx-58+32*k,y+20,21,25],ink,a*.80);
      for(const dx of [-58,-29,0,29,58]) g.line([cx+dx,y+84,cx+dx,y+99],ink,3,a);
    };
    module(oldY,old,tint,oldAlpha,false);
    module(newY,next,P.green,ease((t-.48)/.52),true);
    g.line([x+43,507,x+401,507],P.gloss,4,.8);
    for(const xx of [-58,-29,0,29,58])g.line([cx+xx,491,cx+xx,505],P.gold,3,.8);
    const label=['网格特征','投影视觉词元','最高 72B 参数'][i];
    g.text(label,cx,554,27,'anchor',{a:i===2?on(b,'scale'):t});
    g.line([cx,606,cx,706],tint,2,1,false,true);
    g.dot(cx,706,7,tint,1,true);
  }
  wire(g,[[235,706],[1680,706]],P.lightCyan,progressBetween(b,'tokens','direct'),.7+.3*on(b,'chassis'));
  math(g,960,778,'visual tokens → MLP → LLM',33,on(b,'direct'));
};

export const hookQuestion:Painter=(g,b)=>{
  const detail=on(b,'edge'), crop=on(b,'squash',80), ask=on(b,'ask');
  const manuscript:Bounds=[212,224,314,460];
  page(g,manuscript,[0,0,1,1],.55+.45*on(b,'page',68));
  const focus=on(b,'print',85);
  const scannedY=mix(283,514,progressBetween(b,'page','cropWall'));
  g.line([236,scannedY,504,scannedY],P.lightCyan,2,on(b,'page')*(1-focus));
  anchor(g,367,749,'文档识字 · Fine-Grained OCR',1,26);
  const [u,v,w,h]=letterCrop;
  const sx=212+314*u,sy=224+460*v,sw=w*314,sh=h*460;
  g.rect([sx,sy,sw,sh],P.gold,3,detail,true);
  for (const [ay,by] of [[sy,332],[sy+sh,552]]) g.line([sx+sw+7,ay,640,by],P.gold,1.5,detail);
  const zoom=on(b,'print',83);
  const uv:Bounds=letterCrop.map((v,i)=>mix([.42,.50,.55,.36][i],v,zoom)) as Bounds;
  page(g,[658,321,389,244],uv,.47+.53*detail,P.gold);
  g.path([[717,585],[717,601],[833,601],[833,585]],P.gold,3,on(b,'hook'),true);
  anchor(g,854,749,'笔画之差 · Letter J vs. Letter I',1,26);
  wire(g,[[1072,444],[1243,444]],P.coral,crop);
  const square:Bounds=[1270,260,366,366];
  const inset=.15*crop;
  page(g,square,[inset,inset,1-2*inset,1-2*inset],
    .16+.18*on(b,'cropWall')+.24*on(b,'dense'),P.coral);
  lattice(g,square,9,9,P.coral,.39+.52*on(b,'square'));
  g.data([1374,362,158,158],P.bg,crop);
  math(g,1453,441,'?',106,.2+.8*crop,P.gold);
  anchor(g,1453,749,'粗框裁压 · Squashed to 336×336',1,26);
  const prompt=b.row.captions.slice(-3).map(c=>c[2]).join('');
  g.glass([138,72,1644,80],P.gold,ask);
  g.text(prompt,960,112,22,'question',{a:ask});
};
