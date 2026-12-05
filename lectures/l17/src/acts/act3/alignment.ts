import {Clock, Stage, mix, ease} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {heading, keys, outline, wire, type Point} from './drawing';

export function projection(g: Stage,b: Clock) {
  const grid=b.fade('grid'),matrix=b.fade('matrix'),mul=b.fade('multiply',1.6),
    width=b.fade('width'),join=b.fade('join',.85);
  heading(g,'H = WZ','LLaVA  ·  Eq. 1');
  g.text('ViT-L/14',413,221,36,'formula',{a:.45+.55*b.fade('vision')});
  g.text('共享投影',877,221,31,'anchor');
  g.text('视觉与文本序列',1401,221,31,'anchor');
  // A thumbnail remains spatially coherent until its per-patch features leave the grid.
  const x=264,y=285,step=55;
  const activePatch=(i:number)=>Math.max(0,1-Math.abs(i-19*mul))*4*mul*(1-mul);
  for(let r=0;r<4;r++)for(let c=0;c<5;c++){
    const shade=.25+.56*(.5+.5*Math.cos(r*1.2+c*.9));
    g.data([x+c*step,y+r*step,51,51],P.cyan,shade*(.63+.37*grid));
    g.rect([x+c*step-2,y+r*step-2,55,55],P.gold,3,activePatch(5*r+c));
  }
  g.text('网格特征 Z',401,569,32,'anchor');
  wire(g,567,393,743,393,P.cyan,mul);
  g.glass([766,291,222,209],P.gold,.27+.73*matrix);
  g.text('W',877,370,74,'formula',{color:P.gold});
  g.text('线性矩阵',877,451,27,'anchor',{a:.35+.65*b.fade('simple')});
  wire(g,1012,393,1120,393,P.gold,width);
  // W changes feature width, preserving one column per spatial patch in raster order.
  for(let i=0;i<23;i++){
    const text=i>=20;
    const x=text?1519+(i-20)*47+mix(33,0,join):1144+i*17.5;
    const columnWidth=text?33:14;
    const color=text?P.purple:P.cyan;
    g.rect([x,301,columnWidth,193],color,1.4,text?.3+.7*join:.6,true);
    for(let j=0;j<6;j++){
      const a=(.33+.55*(.5+.5*Math.sin(i*2+j*1.4)))*(text?.40+.60*join:.51+.49*width);
      g.data([x+2,311+29*j,columnWidth-4,25],color,a);
    }
    if(!text)g.rect([x,300,columnWidth,195],P.gold,3,activePatch(i));
  }
  g.text('H',1277,548,34,'formula',{color:P.cyan,a:.35+.65*b.fade('token')});
  g.text('问题词向量',1547,548,28,'anchor',{color:P.purple,a:.35+.65*join});
  g.rect([243,625,730,85],P.axis,2,.35+.65*b.fade('complex'),true);
  g.text('Flamingo  /  BLIP-2 Q-Former',608,667,30,'formula');
  g.text('交叉注意力',608,741,24,'anchor',{a:b.fade('bridge')});
  g.line([1425,593,1425,623],P.gold,3,b.fade('transformer'),true);
  g.glass([1174,646,501,65],P.purple,.35+.65*join);
  g.text('Transformer',1425,678,33,'formula');
  g.text('连续向量位置',1425,741,24,'anchor',{a:b.fade('continuous')});
  keys(g,[['网格特征 · ViT Patch Grid Z',P.cyan,grid],
    ['极简投影 · Single Linear Matrix W',P.gold,matrix],['并排拼接 · Visual & Text Sequence',P.purple,join]],829);
}

function frost(g:Stage,x:number,y:number,a:number){
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3,dx=Math.cos(angle),dy=Math.sin(angle);
    const tip:Point=[x+48*dx,y+48*dy],branch:Point=[x+25*dx,y+25*dy];
    g.line([x,y,...tip],P.lightCyan,4,a);
    for(const turn of [-.87,.87]){
      g.line([...branch,branch[0]+16*Math.cos(angle+turn),branch[1]+16*Math.sin(angle+turn)],P.lightCyan,3,a);
    }
  }
}

function flame(g:Stage,x:number,y:number,t:number){
  const tip=y-48-13*t;
  outline(g,[[x-28,y+17],[x-30,y-2],[x-15,y-29],[x-10,y-9],[x+7,tip],
    [x+17,y-19],[x+13,y-3],[x+28,y-17],[x+34,y+10],[x+24,y+31],[x+3,y+39],[x-17,y+33],[x-28,y+17]],P.gold,4,t);
  outline(g,[[x-9,y+20],[x-1,y+4],[x+4,y-7],[x+12,y+14],[x+7,y+25]],P.orange,3,t);
}

export function alignment(g: Stage,b: Clock) {
  const start=b.fade('stageA'),second=b.fade('stageB'),w=b.fade('update'),joint=b.fade('joint',.85);
  heading(g,'LLaVA  ·  训练参数','CLIP  /  W  /  Vicuna');
  // A continuous cursor switches regimes. The persistent solid bars below retain both regimes.
  const columns=[
    {x:240,name:'CLIP',role:'视觉编码器',color:P.cyan,ice:b.fade('freeze'),fire:0},
    {x:742,name:'W',role:'投影矩阵',color:P.gold,ice:0,fire:w},
    {x:1244,name:'Vicuna',role:'语言模型',color:P.purple,ice:b.fade('language')*ease(1-2*joint),fire:ease(2*joint-1)}
  ];
  for(const {x,name,role,color,ice,fire} of columns){
    g.glass([x,198,433,331],color,.6);
    g.text(name,x+34,258,48,'formula',{align:'left'});
    if(name==='W')g.text('随机初始化',x+238,263,25,'anchor',{a:b.fade('random')*(1-w)});
    g.text(role,x+34,322,27,'anchor',{align:'left'});
    g.line([x+27,367,x+406,367],P.gloss,1.5,.52);
    frost(g,x+91,447,ice);
    flame(g,x+91,447,fire);
    g.text('冻结',x+247,448,33,'anchor',{a:ice});
    g.text('更新',x+247,448,33,'anchor',{a:fire});
  }
  const y=610;
  g.line([248,y,1674,y],P.axis,2,1,false,true);
  g.line([248,y,957,y],P.gold,3,start);
  g.line([957,y,1674,y],P.gold,3,b.fade('train'));
  g.dot(mix(494,1328,second),y,9,P.gold,start);
  g.text('阶段 1  ·  特征对齐',494,665,30,'anchor');
  g.text('阶段 2  ·  指令微调',1328,665,30,'anchor');
  g.text('图像向量 → 语言嵌入空间',494,720,24,'anchor',{a:b.fade('align')});
  g.text('158K  图文对话',1328,720,26,'number',{a:b.fade('dataset')});
  keys(g,[['阶段 1 对齐 · Train W Only',P.gold,start],['阶段 2 精调 · Train W + LLM',P.purple,second],
    ['视觉锁定 · Vision Frozen Both Stages',P.cyan,b.fade('fixed')]]);
}

