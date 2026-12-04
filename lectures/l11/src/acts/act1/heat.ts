import {Stage, P, axes, bead, clamp, ease, ink, mix, type Ink, type Plot, type XY} from './ink';
import {batchPanels, type Reading} from './measurements';

export const panels:Plot[]=batchPanels.map((_,i)=>({
  left:225+521*i,right:656+521*i,top:215,bottom:690,
}));
export const modelInks=[P.cyan,P.green,P.purple] as const;
const heatScale=[P.purple,P.blue,P.cyan,P.lightCyan,P.green,P.gold,P.orange,P.coral] as const;
const colorBreaks=[3.6,3.9,4.15,4.4,4.65,4.9,5.15];
export function lossInk(loss:number):Ink {
  const idx=colorBreaks.findIndex(edge=>loss<edge);
  return heatScale[idx<0?heatScale.length-1:idx];
}
export function sampleSite(i:number,box:Plot,logB:number,height:number):XY {
  const domain=batchPanels[i].logBatch;
  const t=(logB-domain[0])/(domain[domain.length-1]-domain[0]);
  return [mix(box.left+30,box.right-21,t),mix(box.bottom-15,box.top+10,height)];
}
// Space checkpoints in the plotted token coordinate while retaining each column's measured endpoints.
const visible=batchPanels.map(panel=>panel.runs.map(run=>{
  const kept=[run[0]];
  for(const sample of run.slice(1,-1)){
    if(sample[0]-kept[kept.length-1][0]>.075 && run[run.length-1][0]-sample[0]>.064)kept.push(sample);
  }
  return [...kept,run[run.length-1]];
}));
export function heatmap(g:Stage,i:number,box:Plot,alpha:number,reach=1,color=1,rails=alpha) {
  axes(g,box,rails);
  const p=batchPanels[i];
  for(const [c,run] of visible[i].entries()){
    const x=sampleSite(i,box,p.logBatch[c],0)[0];
    g.line([x,box.bottom,x,box.bottom+8],P.white,1.35,alpha);
    for(const [h,L] of run){
      const a=alpha*ease((reach*1.1-h)/.10);
      const [,y]=sampleSite(i,box,p.logBatch[c],h);
      bead(g,x,y,P.cyan,a,7.8);
      g.dot(x,y,6.55,lossInk(L),.92*a*color,true);
    }
  }
}
// One printed decade on each original token axis. The three panels have different D ranges.
const tokenDecades=[[304,'10⁸'],[129,'10⁹'],[283,'10⁹']] as const;
export function heatTicks(g:Stage,i:number,box:Plot,yLabels:number,xLabels:number,yBase:number) {
  const [pixel,tokens]=tokenDecades[i],exp=i===2?6:5;
  const [x,y]=sampleSite(i,box,exp,(389-pixel)/326);
  g.line([box.left-8,y,box.left,y],P.white,1.6,yLabels);
  ink(g,tokens,box.left-30,y,23,yLabels,'right','number');
  g.line([x,box.bottom,x,box.bottom+9],P.white,1.6,xLabels);
  ink(g,exp===6?'10⁶':'10⁵',x,yBase,23,xLabels,'center','number');
}
export function colorKey(g:Stage,alpha:number) {
  const left=1091,right=1544,y=775,edges=[3.3,...colorBreaks,5.4];
  const x=(l:number)=>mix(left,right,(l-edges[0])/(edges[edges.length-1]-edges[0]));
  ink(g,'C4 Loss',1056,y,28,alpha,'right','formula');
  for(const [j,c] of heatScale.entries())g.data([x(edges[j]),y-10,x(edges[j+1])-x(edges[j])-2,20],c,.87*alpha);
  ink(g,'3.3',left,829,23,alpha,'center','number');
  ink(g,'5.4',right,829,23,alpha,'center','number');
}
export function rateSeal(g:Stage,alpha:number) {
  g.glass([1424,154,281,72],P.green,alpha);
  ink(g,'η₀ = 10⁻²',1539,190,32,alpha,'center','formula');
  g.path([[1640,190],[1648,198],[1665,179]],P.green,3.6,alpha);
}
export function lossAt(run:Reading[],height:number):number {
  const j=run.findIndex(([h])=>h>=height);
  if(j===-1)return run[run.length-1][1];
  if(j===0)return run[0][1];
  const [h,l]=run[j-1],[h1,l1]=run[j];
  return mix(l,l1,clamp((height-h)/(h1-h)));
}

const selected=batchPanels[1];
export const sectionHeight=.74;
const X=selected.logBatch;
export const sectionLoss=selected.runs.map(run=>lossAt(run,sectionHeight));
// Least squares in log B. Centering and orthogonalizing the squared term gives
// the three coefficients directly. The minimum can lie between tested batches.
const mean=(xs:number[])=>xs.reduce((a,b)=>a+b,0)/xs.length;
const center=mean(X),u=X.map(x=>x-center);
const u2=mean(u.map(x=>x*x)),skew=mean(u.map(x=>x*x*x))/u2;
const v=u.map(x=>x*x-u2-skew*x);
const quad=mean(v.map((x,i)=>x*sectionLoss[i]))/mean(v.map(x=>x*x));
const slope=mean(u.map((x,i)=>x*sectionLoss[i]))/u2-quad*skew;
const intercept=mean(sectionLoss)-quad*u2;
export const sectionFit=(x:number)=>intercept+slope*(x-center)+quad*(x-center)**2;
export const sectionOptimum=center-slope/(2*quad);
export const optimalBatch=(loss:number)=>Math.exp(20.91-6.24*Math.log(loss));
export const lawBox:Plot={left:304,right:1676,top:242,bottom:695};
export const lossRange=[3.29,5.40] as const;
export const lawSite=(L:number,B:number,box:Plot=lawBox):XY=>[
  mix(box.left+20,box.right-22,Math.log(L/lossRange[0])/Math.log(lossRange[1]/lossRange[0])),
  mix(box.bottom-16,box.top+12,Math.log(B/26000)/Math.log(760000/26000)),
];
