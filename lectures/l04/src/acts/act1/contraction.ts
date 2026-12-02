import type {Bounds,Clock,Stage} from '../../stage';
import {P, at, during, phase, mix, ease, clamp, math, label, source, matrix, cell,
  focus, trace, fadeMarks, leave, type Painter} from './ink';

const N=320, dk=80, dv=107, cy=487;
const operands:Bounds[]=[
  [260,cy-N/2,dk,N], [545,cy-dk/2,N,dk], [976,cy-N/2,dv,N],
];
const mid=1468;
const headingY=286;
const center=(a:Bounds)=>a[0]+a[2]/2;

export function expression(g:Stage, remove:number, turn:number, lock:number, a:number) {
  // Q, Kᵀ, V are bolted to the bench. The parentheses take separate arcs
  // above/below the fixed letters. Removing the nonlinearity changes Y.
  const base=142;
  math(g,'Y',604,base,70,P.white,a);
  math(g,'′',636,base-24,50,P.gold,a*remove);
  math(g,'=',694,base,61,P.white,a);
  math(g,'ρ',774,base,64,P.coral,a*(1-remove));
  const left=mix(838,966,turn), right=mix(1160,1324,turn), arch=Math.sin(Math.PI*turn);
  math(g,'(',left,base-82*arch,79,turn===0?P.white:P.gold,a);
  math(g,'Q',897,base,68,P.white,a);math(g,'Kᵀ',1058,base,68,P.white,a);
  math(g,')',right,base+77*arch,79,turn===0?P.white:P.gold,a);
  math(g,'V',1232,base,68,P.white,a);
  // The lock is an outline around the argument. Never obscure the argument.
  g.rect([807,89,394,106],P.coral,2.8,lock*(1-remove),true);
  g.data([763,193,45,6],P.coral,lock*(1-remove));
  g.rect([745,99-24*remove,57,83],P.gold,2.5,Math.sin(Math.PI*remove),false,true);
}

function score(g:Stage,box:Bounds,row:number,col:number,normalize:number,a:number){
  matrix(g,box,12,12,P.coral,a);
  if(a<=0)return;
  // Twelve dot products for the highlighted query, normalized along its
  // own row only. Color shows their relative weights, not another matrix.
  const logits=Array.from({length:12},(_,j)=>
    [1,3,4].reduce((v,f)=>v+Math.cos((row-j)*f*Math.PI/6),0));
  const exps=logits.map(v=>Math.exp(v)), sum=exps.reduce((u,v)=>u+v,0);
  for(let j=0;j<12;j++){
    const weight=exps[j]/sum;
    cell(g,box,12,12,row,j,P.gold,a*normalize*(.12+.86*weight));
  }
  const w=box[2]/12,h=box[3]/12;
  g.rect([box[0],box[1]+row*h,box[2],h],P.white,2,a);
  focus(g,[box[0]+col*w,box[1]+row*h,w,h],P.gold,a*.95);
}

function bench(g:Stage, aQ:number,aK:number,aV:number,row:number,col:number,select:number) {
  const rows=[12,3,12], cols=[3,12,4], colors=[P.cyan,P.lightCyan,P.green];
  const alpha=[aQ,aK,aV];
  for(let i=0;i<3;i++){
    const box=operands[i], cx=center(box);
    matrix(g,box,rows[i],cols[i],colors[i],alpha[i]);
    math(g,['Q','Kᵀ','V'][i],cx,headingY,52,colors[i],alpha[i]);
    math(g,['N × dₖ','dₖ × N','N × dᵥ'][i],cx,686,32,P.white,alpha[i]);
  }
  const q=operands[0], k=operands[1];
  g.rect([q[0],q[1]+row*N/12,q[2],N/12],P.gold,3.5,select);
  g.rect([k[0]+col*N/12,k[1],N/12,k[3]],P.gold,3.5,select);
}
function brace(g:Stage,x1:number,x2:number,a:number,ink:string){
  trace(g,[[x1,722],[x1,745],[x2,745],[x2,722]],1,ink,2.6,a);
}
const block:Bounds=[mid-N/2,cy-N/2,N,N];
export const softmax:Painter=(g,b)=>{
  const aQ=.45+.55*at(b,'query'), aK=.45+.55*at(b,'key'),aV=.23+.77*at(b,'value');
  // A row/column scan is underway on entry. The blocked order, not a title,
  // occupies the first seconds before the narrator names the operands.
  const sweep=phase(b,'open',39),row=Math.floor(sweep/5)%12,col=Math.floor(sweep)%12;
  const norm=at(b,'row',55),pair=at(b,'pairs',65);
  expression(g,0,0,at(b,'softmax',32),.36+.64*at(b,'write',60));
  bench(g,aQ,aK,aV,row,col,.55+.45*at(b,'query'));
  math(g,'·',429,cy,48,P.white,.65);
  brace(g,260,865,.4+.6*at(b,'lock'),P.coral);
  label(g,'全对全 · All Pairs',mid,headingY,33,P.coral,.48+.52*at(b,'output'));
  score(g,block,row,col,norm,.27+.55*at(b,'output',72)+.18*pair);
  math(g,'N × N',mid,687,39,P.coral,.56+.44*pair);
  label(g,'逐行 · Softmax',954,230,29,P.coral,at(b,'rho',28));
  math(g,'O(N² dₖ)',mid,802,45,P.coral,at(b,'cost',22));
};
export const flip:Painter=(g,b)=>{
  const remove=during(b,'strip','identity'), turn=during(b,'shift','after');
  const squeeze=at(b,'collapse',104), done=at(b,'summary',48);
  const row=10,col=3;
  expression(g,remove,turn,1,1);
  const retained=g.items.length;
  const lossy=at(b,'strip',35)*(1-at(b,'shift',55));
  g.text('有损近似 · Lossy Step',622,224,28,'gloss',{font:'math',color:P.gloss,a:lossy,rise:at(b,'strip')});
  label(g,'乘法结合律 · Associativity',964,230,30,P.gold,at(b,'assoc')*(1-.75*Math.sin(Math.PI*turn)));
  bench(g,1-.65*turn*(1-done),1,1,row,col,(1-turn)*.83);
  brace(g,mix(260,545,turn),mix(865,1083,turn),1,turn>.5?P.gold:P.coral);
  // The red object is the alternate intermediate, not an equal matrix
  // being reshaped. Retire its values before moving the empty outline.
  const oldA=(1-ease(squeeze/.56))*(1-.56*turn);
  score(g,block,row,col,1-remove,oldA);
  label(g,'全对全 · All Pairs',mid,headingY,33,P.coral,oldA);
  math(g,'N × N',mid,687,39,P.coral,oldA);
  const summary:Bounds=[mid-mix(N,dv,squeeze)/2,cy-mix(N,dk,squeeze)/2,
    mix(N,dv,squeeze),mix(N,dk,squeeze)];
  g.rect(summary,P.gold,2,Math.sin(Math.PI*squeeze),true,true);
  const gold=ease((squeeze-.46)/.54);
  matrix(g,[mid-dv/2,cy-dk/2,dv,dk],3,4,P.gold,gold,.94);
  focus(g,[mid-dv/2,cy-dk/2,dv,dk],P.gold,gold);
  const contract=at(b,'contract',55);
  // Same sequence index selects a column of Kᵀ and a row of V.
  const j=Math.floor(phase(b,'contract',27))%12;
  g.rect([545+j*N/12,cy-dk/2,N/12,dk],P.gold,3,contract);
  g.rect([976,cy-N/2+j*N/12,dv,N/12],P.gold,3,contract);
  g.line([1115,cy,mid-dv/2-20,cy],P.gold,2.4,gold,true,true);
  math(g,'KᵀV',mid,337,47,P.gold,gold);
  math(g,'dₖ × dᵥ',mid,620,39,P.gold,gold);
  const saving=at(b,'cost',55);
  math(g,'O(N² dₖ)',mix(mid,654,saving),801,43,P.coral,1-.5*saving);
  math(g,'→',883,801,46,P.white,saving);
  math(g,'O(N dₖ dᵥ)',1124,801,45,P.gold,saving*(.52+.48*at(b,'linear')));
  source(g,'Katharopoulos et al., 2020',1745,840,P.gloss,at(b,'open',45));
  fadeMarks(g,leave(b),retained);
};
