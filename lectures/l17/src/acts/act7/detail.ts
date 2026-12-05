import {mix, type Stage} from '../../stage';
import {P, caption, math, operator, phase, sample, track, type Painter, type Point} from './drawing';

// The bowl and stem are common to P and R. Only the fine diagonal distinguishes them.
function letter(g: Stage, x: number, y: number, r: number, leg: boolean, a: number) {
  const form: Point[]=[[0,1],[0,0],[.39,0],[.56,.07],[.62,.19],[.62,.32],[.54,.43],[.36,.49],[0,.49]];
  g.path(form.map(([u,v])=>[x+r*u,y+r*v]),P.white,Math.max(1.6,r*.044),a,true);
  if(leg) g.line([x+.29*r,y+.49*r,x+.68*r,y+r],P.white,Math.max(1.5,r*.029),a,false,true);
}
const printField=['1110','1001','1110','1000','1000'];
function decodedGlyph(g: Stage,x: number,y: number,s: number,a: number) {
  printField.forEach((row,i)=>[...row].forEach((v,j)=>{
    if(v==='1') g.data([x+j*s,y+i*s,s-1,s-1],P.coral,a*.82);
  }));
}
function signal(t:number) {
  return .85*Math.sin(2*Math.PI*t)-.27*Math.cos(4*Math.PI*t)+.13*Math.sin(8*Math.PI*t);
}
function noise(t:number) {
  return .5*Math.sin(67*t+.3)+.44*Math.sin(97*t+1.9)+.32*Math.cos(187*t)+.12*Math.cos(259*t-.7);
}

export const finePrint: Painter = (g,b) => {
  const round=phase(b,'round'), decode=phase(b,'decode'), denoise=phase(b,'denoise',155);
  caption(g,'量化失细 · Quantization Ruins Fine Print',615,159,29);
  caption(g,'扩散接棒 · Diffusion Takes Generation',1407,159,27);
  g.line([1000,226,1000,748],P.axis,1.5,.85);
  caption(g,'细字局部',384,273,27);
  caption(g,'码本原型',826,273,27);
  for(let i=0;i<2;i++){
    const y=342+i*164;
    g.rect([259,y,242,128],P.cyan,2,.83,true);
    letter(g,302,y+29,68,i===1,1);
    for(let j=0;j<4;j++) letter(g,388+j*23,y+51,22,i===1,.75);
    const points: Point[]=[[522,y+64],[580,y+64],[644,490],[706,490]];
    track(g,points,P.purple,.40+.60*round);
  }
  g.glass([728,399,194,178],P.purple,.50+.50*round);
  decodedGlyph(g,779,433,22,.42+.58*decode);
  caption(g,'不可逆损失 · Decoder Cannot Restore',591,700,26,.5+.5*phase(b,'unreadable'));
  // Separate trajectory: a fixed noisy sample loses its high-frequency perturbation
  // during generation. No edge connects the quantized text to this process.
  const levels=[1,.53,.04];
  levels.forEach((sigma,i)=>{
    const y=317+i*147;
    g.line([1082,y,1652,y],P.axis,1,.66,false,false,true);
    const residual=mix(1,sigma,denoise);
    g.path(sample(t=>[1090+546*t,y-30*signal(t)-30*residual*noise(t)],196),i===2?P.green:P.lightCyan,2.4,
      .42+.58*phase(b,'diffusion'),true);
  });
  caption(g,'扩散模型生成轨',1381,700,26,.6+.4*phase(b,'historical'));
};

function dog(g: Stage, x: number, y: number, s: number, a: number) {
  const outline: Point[]=[[-83,-18],[-97,-41],[-92,-52],[-74,-34],[-53,-28],[-4,-31],[14,-46],[24,-66],
    [37,-60],[48,-56],[56,-40],[79,-31],[76,-20],[55,-17],[39,-8],[34,16],[41,51],[29,53],[17,24],
    [-25,25],[-36,50],[-49,51],[-40,15],[-62,7],[-75,37],[-86,36],[-78,0],[-83,-18]];
  g.path(outline.map(([u,v])=>[x+s*u,y+s*v]),P.green,3,a,true);
  g.dot(x+47*s,y-41*s,2.5,P.white,a);
}
export const granularity: Painter = (g,b) => {
  const speculate=phase(b,'speculate'), detail=phase(b,'detail'), ocr=phase(b,'ocr');
  caption(g,'闭源无披露 · 讲者个人推测',960,134,35,1,P.gold);
  caption(g,'闭源推测 · Speculated Hybrid Stack',960,208,27);
  const stages: [number,string,string,string][]=[
    [495,'Continuous Encoder',P.cyan,'encoder'],
    [960,'Transformer',P.purple,'core'],
    [1425,'Diffusion',P.green,'diffusion']
  ];
  for(const [x,word,ink,key] of stages) operator(g,x,326,345,word,ink,.23+.77*phase(b,key),32);
  g.line([695,326,758,326],P.white,2,.28+.72*speculate,true);
  g.line([1158,326,1221,326],P.white,2,.28+.72*speculate,true);
  caption(g,'连续留细 · Continuous Input Encoder',496,426,25,.48+.52*detail);
  math(g,'Gemini   /   GPT',1425,427,26,.6+.4*phase(b,'undisclosed'));
  g.line([246,495,1674,495],P.axis,1,.8);
  const y=694;
  caption(g,'颗粒差异 · Coarse Class vs. Fine Detail',960,555,30);
  dog(g,380,649,.76,.63+.37*phase(b,'dog'));
  letter(g,1480,599,67,false,.6+.4*ocr);
  letter(g,1578,599,67,true,.6+.4*ocr);
  const a=531,w=857;
  track(g,[[a,y],[a+w,y]],P.white,.78);
  for(let j=0;j<=32;j++) {
    const u=j/32,x=a+w*(1-(1-u)**1.5);
    g.line([x,y-6,x,y+(j%4===0?20:9)],P.white,1.4,.8);
  }
  const focus=phase(b,'fidelity',104), pos=a+w*focus;
  g.path([[pos-8,y-29],[pos,y-16],[pos+8,y-29]],P.gold,3,.5+.5*phase(b,'clip'),true);
  caption(g,'粗语义分类 · 识狗',400,771,25);
  caption(g,'高频细节 · OCR 与作画',1500,771,25);
};
