import {type Stage, ease, mix} from '../../stage';
import {P, bird, caption, phase, sample, tokens, type Painter} from './drawing';

function filmstrip(g: Stage, x: number, y: number, a: number) {
  g.rect([x,y,364,96],P.cyan,2,a,true);
  for(let i=0;i<4;i++){
    if(i) g.line([x+91*i,y+11,x+91*i,y+85],P.cyan,1.5,a);
    bird(g,x+91*i+44,y+45,.36,false,a);
  }
  for(let i=0;i<16;i++) {
    g.line([x+8+i*22,y+7,x+16+i*22,y+7],P.cyan,2,a);
    g.line([x+8+i*22,y+89,x+16+i*22,y+89],P.cyan,2,a);
  }
}
export const closing: Painter = (g,b) => {
  const video=phase(b,'video'), weight=phase(b,'balance',90), encode=phase(b,'encode'), train=phase(b,'train',92);
  const centers=[459,960,1461];
  const inks=[P.cyan,P.purple,P.green];
  const opacity=[.65+.35*video,.33+.67*phase(b,'clip'),.33+.67*phase(b,'homework')];
  const headings=['密度配重 · Weight Information Density','主流蓝图 · Continuous + Transformer + Diffusion',
    '课终寄语 · Experiment & Train Yourself'];
  centers.forEach((cx,i)=>{
    const width=i===1?540:430;
    g.glass([cx-width/2,227,width,501],inks[i],opacity[i]*.76);
    caption(g,headings[i],cx,296,21,.55+.45*opacity[i]);
    g.line([cx-width/2+24,358,cx+width/2-24,358],inks[i],1.3,opacity[i]);
  });
  filmstrip(g,277,404,.55+.45*video);
  tokens(g,285,567,10,35,.52+.45*phase(b,'density'),[P.purple,P.green,P.purple]);
  const pan=mix(-16,0,weight);
  g.line([316,638+pan,602,638-pan],P.white,3,1);
  g.path([[448,660],[459,642],[470,660],[448,660]],P.gold,2.5,1);
  caption(g,'视频帧与文本词元',459,688,23,.55+.45*phase(b,'repeat'));
  const stack: [string,string,string][]=[
    ['连续编码器',P.cyan,'encode'],['Transformer',P.purple,'core'],['扩散生成',P.green,'diffusion']
  ];
  stack.forEach(([label,color,key],i)=>{
    const cy=422+i*112,t=phase(b,key);
    g.glass([829,cy-30,262,60],color,.24+.76*t);
    caption(g,label,960,cy,26,.48+.52*t);
    if(i<2) g.line([960,cy+46,960,cy+67],P.white,2,.36+.64*encode,true);
  });
  // Follow one parameter down the loss surface; the stationary parabola stays as reference.
  const landscape=(t:number):[number,number]=>[1304+307*t,602-162*(t-.71)**2*1.9];
  g.line([1298,613,1618,613],P.white,1.5,.72,false,true);
  g.line([1298,613,1298,404],P.white,1.5,.72,false,true);
  const valley=sample(landscape);
  g.path(valley,P.green,3,.45+.55*phase(b,'experiment'),true);
  const [px,py]=landscape(mix(.035,.71,train));
  g.dot(px,py,7,P.gold,.45+.55*train,true);
  caption(g,'亲手训练模型',1461,688,23,.4+.6*phase(b,'experiment'));
  // The shared clock freezes the last speech frame across the closing hold.
  const farewell=b.row.cues.farewell;
  const start=b.row.cues.thanks;
  const ink=(1-ease((b.frame-start)/(b.row.frames-1-start))) ** .5;
  const tail=1-ease((b.frame-farewell)/(b.row.frames-1-farewell));
  for(const mark of g.items) mark.a*=ink*tail;
};
