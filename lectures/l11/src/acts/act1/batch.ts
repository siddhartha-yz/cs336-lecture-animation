import {Clock, Stage, P, axes, bead, credit, ease, ink, mix,
  on, retire, ring, trace, travel, type Plot, type XY} from './ink';
import {texWithGloss} from '../../instruments';
import {batchPanels, batchOptima} from './measurements';
import {colorKey, heatmap, heatTicks, lawBox, lawSite, lossAt, lossInk, lossRange, modelInks, optimalBatch,
  panels, rateSeal, sampleSite, sectionFit, sectionHeight, sectionLoss, sectionOptimum} from './heat';

const panelLoci=batchPanels.map((_,i)=>
  batchOptima.filter(([j])=>j===i).sort((a,b)=>a[3]-b[3]));

export function newAxis(g:Stage,b:Clock) {
  const a=on(b,'locked',24),batch=on(b,'batch'),formal=on(b,'axes');
  rateSeal(g,1);
  ink(g,'学习率稳批量仍变 · Batch Still Shifts',207,109,37,on(b,'yet'));
  const reveal=.40*a+.25*travel(b,'yet','fixed')+.35*travel(b,'dataset','expand');
  const dataColor=on(b,'color',48);
  const focus=travel(b,'dataset','shifts');
  const axesReady=ease((b.frame-b.row.cues.locked+17)/14);
  batchPanels.forEach((p,i)=>{
    const box=panels[i];
    heatmap(g,i,box,a,reveal,dataColor,axesReady);
    const tag=on(b,['nine','thirty','large'][i],19);
    ink(g,p.name,box.left+(i===2?78:249),166,34,tag,'center','number');
    ink(g,i===0?'Tokens Seen D':'D',box.left,166,i===0?26:29,on(b,'vertical'),'left','formula');
    ink(g,i===0?'Batch Size B':'B',box.right,727,27,on(b,'horizontal'),'right','formula');
    heatTicks(g,i,box,on(b,'vertical'),on(b,'horizontal'),727);
    // Follow the measured optimum as more tokens are read. This is not a fourth data axis.
    const locus=panelLoci[i];
    const at=(u:number):XY=>{
      const h=mix(locus[0][3],locus[locus.length-1][3],u);
      const j=locus.findIndex(p=>p[3]>=h);
      const lo=locus[Math.max(0,j-1)],hi=j<0?locus[locus.length-1]:locus[j];
      const t=hi[3]===lo[3]?0:(h-lo[3])/(hi[3]-lo[3]);
      return sampleSite(i,box,mix(Math.log10(lo[2]),Math.log10(hi[2]),t),h);
    };
    trace(g,at,P.gold,batch*(1-.62*formal),0,focus,2.8);
    ring(g,...at(focus),12,P.gold,batch*(1-.64*formal),2.6);
  });
  ink(g,'横轴批量纵轴词元 · Batch B vs Tokens D',209,773,29,on(b,'horizontal'));
  ink(g,'颜色独立编码损失 · Color Encodes Loss',209,834,29,dataColor);
  colorKey(g,dataColor);
}

const detail:Plot={left:273,right:874,top:227,bottom:699};
const profile:Plot={left:1080,right:1693,top:227,bottom:699};
const p=batchPanels[1],domain=p.logBatch;
const plotX=(x:number)=>mix(profile.left+27,profile.right-23,(x-domain[0])/(domain[5]-domain[0]));
const plotLoss=(v:number)=>mix(profile.bottom-25,profile.top+18,(v-3.90)/.43);
export function readColumns(g:Stage,b:Clock) {
  const a=on(b,'read'),zoom=on(b,'read',60),run=on(b,'column');
  const expand:Plot={left:mix(panels[1].left,detail.left,zoom),right:mix(panels[1].right,detail.right,zoom),
    top:mix(panels[1].top,detail.top,zoom),bottom:mix(panels[1].bottom,detail.bottom,zoom)};
  const col=2,selected=p.runs[col],first=selected[0],last=selected[selected.length-1];
  const cursor=travel(b,'march','tokens'),height=mix(first[0],last[0],cursor);
  const fixed=on(b,'choose'),horizontal=on(b,'slice');
  const site=(c:number,h:number)=>sampleSite(1,expand,domain[c],h);
  const [colX]=site(col,0),[,y0]=site(col,first[0]),[,y]=site(col,height);
  heatmap(g,1,expand,1);
  heatTicks(g,1,expand,a*retire(b,'choose'),a,752);
  ink(g,'30M',expand.left,180,32,a,'left','number');
  ink(g,'Tokens seen D',expand.left+99,180,29,a,'left','formula');
  ink(g,'Batch B',expand.right,752,29,a,'right','formula');
  ink(g,'竖列即单次训练轨迹 · Column = One Run',209,104,36,a);
  g.glass([colX-16,site(col,last[0])[1]-12,32,y0-site(col,last[0])[1]+24],P.cyan,run*(1-.82*fixed));
  g.line([colX,y0,colX,y],P.cyan,3.6,run*(1-fixed),true,true);
  ring(g,colX,y,12,P.cyan,run*(1-fixed),2.8);

  // Before the slice the linked window is one trajectory against D.
  // Retire those units before reusing the viewport to compare batches at fixed D₀.
  axes(g,profile,a);
  ink(g,'C4 Loss',profile.left,180,32,a,'left','formula');
  const one=run*retire(b,'choose',24);
  ink(g,'Tokens seen D',profile.right,752,29,one,'right','formula');
  const history=(u:number):XY=>{
    const h=mix(first[0],last[0],u);
    return [mix(profile.left+27,profile.right-23,u),
      mix(profile.bottom-30,profile.top+30,(lossAt(selected,h)-last[1])/(first[1]-last[1]))];
  };
  trace(g,history,P.lightCyan,.72*a*retire(b,'choose'),0,1,2.1,true);
  trace(g,history,P.cyan,one,0,cursor,4.2);
  bead(g,...history(cursor),P.cyan,one,9);
  const [,sliceY]=site(0,sectionHeight);
  const across=travel(b,'slice','count'),sliceEnd=mix(expand.left+12,expand.right-6,across);
  g.line([expand.left+12,sliceY,sliceEnd,sliceY],P.gold,3.2,horizontal,false,true);
  g.tex('D_0',expand.left-28,sliceY,27,'formula',{a:horizontal,align:'right',color:P.white});
  ink(g,'Batch B',profile.right,180,29,fixed,'right','formula');
  for(const L of [4.0,4.2,4.3]){
    const yy=plotLoss(L);
    const settled=on(b,'losses',20);
    g.line([profile.left-8,yy,profile.left,yy],P.white,1.45,settled);
    ink(g,L.toFixed(1),profile.left-31,yy,23,settled,'right','number');
  }
  for(const [v,tick] of [[5,'10^5'],[6,'10^6']] as const){
    const x=plotX(v);
    g.line([x,profile.bottom,x,profile.bottom+8],P.white,1.45,fixed);
    g.tex(tick,x,748,22,'number',{a:fixed,color:P.white});
  }
  for(const [i,logB] of domain.entries()){
    const depart=site(i,sectionHeight),land:XY=[plotX(logB),plotLoss(sectionLoss[i])];
    const lit=ease((sliceEnd-depart[0]+10)/24)*horizontal;
    ring(g,...depart,10,P.gold,lit,2.0);
    const flight=ease((travel(b,'across','losses')-.07*i)/.55);
    const x=mix(depart[0],land[0],flight),yy=mix(depart[1],land[1],flight)-37*Math.sin(Math.PI*flight);
    bead(g,x,yy,lossInk(sectionLoss[i]),lit*ease(flight/.14),8);
    g.line([land[0],profile.bottom,land[0],profile.bottom+8],P.white,1.4,fixed);
  }
  const fit=on(b,'fit',63),point=(u:number):XY=>{
    const v=mix(domain[0],domain[5],u);
    return [plotX(v),plotLoss(sectionFit(v))];
  };
  trace(g,point,P.gold,fit,0,fit,4);
  const opt=on(b,'pinpoint',34),vx=plotX(sectionOptimum),vy=plotLoss(sectionFit(sectionOptimum));
  g.line([vx,vy+14,vx,profile.bottom],P.gold,2,opt,false,true,true);
  ring(g,vx,vy,12,P.gold,opt);
  g.tex('B_{\\text{opt}}(D_0)',vx+18,750,28,'formula',{a:opt,color:P.white});
  ink(g,'水平切片等词元比拼 · Horizontal Slice = Fixed D',207,823,29,horizontal);
  texWithGloss(g,'二次拟合锁定最优批 · Quadratic Min →','B_{\\text{opt}}',1706,823,28,{a:on(b,'quadratic'),align:'right',glossColor:P.white,texColor:P.white,gap:10});
}

const logLoss=(u:number)=>lossRange[0]*(lossRange[1]/lossRange[0])**u;
export function batchByLoss(g:Stage,b:Clock) {
  const a=on(b,'collect'),merge=on(b,'replot',85);
  const oldAxes=a*(1-on(b,'replot',29)),unit=ease((merge-.28)/.58);
  texWithGloss(g,'最优批量对目标损失 ·','B_{\\text{opt}}\\text{ vs Target Loss}',207,105,32,{a,align:'left',glossColor:P.white,texColor:P.white,gap:10});
  for(const [i,box] of panels.entries()){
    axes(g,box,oldAxes);
    ink(g,batchPanels[i].name,(box.left+box.right)/2,165,31,a*retire(b,'replot'),'center','number');
  }
  axes(g,lawBox,merge);
  ink(g,'log Optimal Batch Size B',lawBox.left,184,30,unit,'left','formula');
  ink(g,'log Target Loss',956,782,29,unit,'center','formula');
  for(const L of [3.5,4,4.5,5,5.3]){
    const [x]=lawSite(L,100000);
    g.line([x,lawBox.bottom,x,lawBox.bottom+9],P.white,1.4,merge);
    ink(g,String(L),x,738,22,unit,'center','number');
  }
  for(const [B,name] of [[30000,'30k'],[100000,'100k'],[300000,'300k'],[600000,'600k']] as const){
    const [,y]=lawSite(4,B);
    g.line([lawBox.left-9,y,lawBox.left,y],P.white,1.4,merge);
    ink(g,name,lawBox.left-30,y,22,unit,'right','number');
  }
  batchOptima.forEach(([i,L,B,h])=>{
    const source=sampleSite(i,panels[i],Math.log10(B),h),dest=lawSite(L,B);
    // The independent observations travel with their scale color and retain their residuals.
    const t=ease((merge-i*.09)/.81);
    const opacity=a*(.53+.47*on(b,'extract'));
    bead(g,mix(source[0],dest[0],t),mix(source[1],dest[1],t),modelInks[i],opacity,6.2);
  });
  for(let i=0;i<3;i++){
    const x=1150+186*i;
    bead(g,x,183,modelInks[i],unit,8);
    ink(g,batchPanels[i].name,x+31,183,24,unit,'left','number');
  }
  const show=on(b,'power',53);
  const fit=(u:number):XY=>{const L=logLoss(mix(.016,.985,u));return lawSite(L,optimalBatch(L));};
  trace(g,fit,P.gold,show,1-show,1,4);
  g.tex('\\log B = -6.24\\,\\log L + 20.91',1698,104,34,'formula',{a:show,align:'right',color:P.white,write:on(b,'power',42)});
  ink(g,'L09 · Critical Batch Size',352,611,29,on(b,'critical')*retire(b,'lower'));
  const lower=on(b,'lower');
  ink(g,'Lower Target Loss',352,583,28,lower);
  ink(g,'→ Larger Batch Size',352,640,28,lower);
  ink(g,'负斜率干净幂律直线 · Negative-Slope Power Law',207,833,29,on(b,'negative'));
  ink(g,'低损失需要更大批量 · Lower Loss → Bigger B',1708,807,29,on(b,'lower'),'right');
  const t=mix(.70,.22,travel(b,'lower','bigger'));
  const [px,py]=fit(t),read=on(b,'read',43);
  g.line([px,lawBox.bottom,px,py+13],P.gold,2,lower,false,true,true);
  ring(g,px,py,11,P.gold,lower);
  g.line([px-13,py,mix(px-13,lawBox.left+7,read),py],P.gold,2,read,true,true,true);
  credit(g,on(b,'target'));
}
