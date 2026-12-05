import {Clock, Stage, P, clamp, ease, mix, axes, clearBefore, curve, label, pin, reveal,
  star, sweep, xTick, yTick, type Box, type Ink, type Point} from './plot';
import {batches,bigRuns,fixedRates,gridLoss,learningRates,minLoss,nearLoss} from './measurements';

const batchFit=(logC:number)=>.2920*10**(.3271*logC);
const rateFit=(logC:number)=>.3118*10**(-.1250*logC);
const ratePlot:Box={left:1063,right:1684,top:335,bottom:727};
const batchPlot:Box={...ratePlot,left:305,right:895};
const gridInk=(loss:number):Ink=>loss<3.695?P.white:loss<3.74?P.lightCyan:
  loss<3.8?P.green:loss<3.88?P.blue:loss<4?P.cyan:loss<4.4?P.purple:P.magenta;

function heatmap(g:Stage,p:Box,a:number,retain=0,scan=1){
  const dx=(p.right-p.left)/12,dy=(p.bottom-p.top)/10;
  gridLoss.forEach((row,i)=>row.forEach((loss,j)=>{
    const seen=ease((scan*1.3-.19*j/11-.10*i/9)/.94);
    const x=p.left+j*dx,y=p.bottom-(i+1)*dy;
    g.data([x,y,dx-1.8,dy-1.8],gridInk(loss),.89*a*seen*mix(1,nearLoss(loss)?1:.19,retain));
    if(nearLoss(loss))g.rect([x+2,y+2,dx-5.8,dy-5.8],P.gold,2.2,retain*a);
  }));
  return {dx,dy,min:[p.left+10.5*dx-1,p.bottom-3.5*dy-1] as Point};
}

export function drift(g:Stage,b:Clock){
  const a=reveal(b,'open'), r=reveal(b,'deep'), freeze=reveal(b,'freeze'), drift=reveal(b,'drift');
  const grid={left:857,right:1647,top:226,bottom:700};
  const mx=297, cx=493, h=528;
  label(g,'MiniCPM',mx,170,44,a,'left');
  g.line([mx,228,mx,731],P.gloss,1.8,a,true,true);
  for(let i=0;i<=8;i++){
    const y=252+i*54;
    g.line([mx-8,y,mx+(i%2?12:21),y],P.white,1.5,a);
  }
  label(g,'η₀',mx,105,34,a);
  const quiet=mix(1,.22,reveal(b,'free'));
  g.line([mx+26,h,cx-17,h],P.green,3.2,a*quiet,false,true);
  pin(g,[cx,h],P.green,a*quiet,11);
  g.line([cx+17,h,693,h],P.green,3.2,a*quiet,false,true);
  g.line([cx,h-91,cx,h-23],P.green,2.4,freeze*quiet);
  g.glass([342,321,357,87],P.green,freeze*mix(1,.55,reveal(b,'free')));
  label(g,'Freeze LR with μP',520,365,34,freeze);
  label(g,'η₀ = 0.01',cx,h+72,36,freeze);
  label(g,'初代稠密 DeepSeek 蓝图 · DeepSeek LLM (2024)',1680,92,38,r,'right');
  label(g,'Dense 7B & 67B',grid.left,161,34,r*clearBefore(b,'free'),'left');
  g.glass([grid.left,139,440,63],P.purple,reveal(b,'free'));
  label(g,'Let LR & batch drift',grid.left+220,170,30,reveal(b,'free'));
  const s=sweep(b,'deep','scaling');
  const hot=heatmap(g,grid,r,0,mix(.28,1,s));
  label(g,'Batch B',grid.left-37,grid.top-36,29,r,'right');
  label(g,'2²⁰',grid.left-37,grid.top+hot.dy/2,24,r,'right');
  label(g,'2¹⁵',grid.left-37,grid.bottom-hot.dy/2,24,r,'right');
  label(g,'Learning rate η',grid.right,753,29,r,'right');
  label(g,'C = 10¹⁷ FLOPs',grid.left,753,28,r,'left');
  const inspect=sweep(b,'studies','opposite'), sample=reveal(b,'studies')*clearBefore(b,'opposite');
  const col=mix(2,8,inspect),row=mix(8,3,inspect);
  g.rect([grid.left+col*hot.dx,grid.bottom-(row+1)*hot.dy,hot.dx-1.8,hot.dy-1.8],
    P.gold,3,sample,true);
  label(g,'L = '+gridLoss[Math.round(row)][Math.round(col)].toFixed(3),grid.right,161,30,sample,'right');
  // Actual first-budget optimum. The search traverses the surface before locking onto it.
  const start:Point=[grid.left+2.5*hot.dx,grid.top+1.5*hot.dy];
  const probe=sweep(b,'rate','scale'), bx=mix(start[0],hot.min[0],probe),by=mix(start[1],hot.min[1],probe);
  g.rect([bx-hot.dx*.50,by-hot.dy*.50,hot.dx,hot.dy],P.purple,3.8,reveal(b,'rate')*clearBefore(b,'fit'),true);
  g.dot(...hot.min,18,P.bg,reveal(b,'fit'));
  star(g,...hot.min,15,reveal(b,'fit'));
  label(g,'Min loss  '+minLoss.toFixed(3),grid.right,161,32,reveal(b,'fit'),'right');
  label(g,'任由最优超参漂移 · Let Optima Drift Freely',223,824,33,reveal(b,'free')*clearBefore(b,'fit'),'left');
  label(g,'直接网格搜优再拟合 · Grid Search & Fit Laws',223,824,34,reveal(b,'fit'),'left');
  g.line([mx,682,694,682],P.gloss,1.8,a,true,true);
  label(g,'Model size N',691,735,27,a,'right');
  pin(g,[mix(cx,665,drift),h],P.green,freeze,7);
  label(g,'DeepSeek-AI, 2024',1674,856,19,reveal(b,'year'),'right',P.white,'source');
}

type Domain={lo:number;hi:number;min:number;max:number};
const rateDomain:Domain={lo:16,hi:24.6,min:1.25e-4,max:8e-3};
const batchDomain:Domain={lo:16,hi:24.6,min:2**15,max:2**25.5};
const detailDomain:Domain={lo:16.5,hi:20.65,min:.00057,max:.00345};
const detailPlot:Box={left:316,right:1660,top:206,bottom:689};
function site(box:Box,domain:Domain,logC:number,value:number):Point{
  return [mix(box.left+18,box.right-18,(logC-domain.lo)/(domain.hi-domain.lo)),
    mix(box.bottom-16,box.top+13,Math.log(value/domain.min)/Math.log(domain.max/domain.min))];
}
function cloud(g:Stage,points:Point[],p:Box,d:Domain,ink:Ink,a:number,progress=1,r=4.6){
  for(const [x,v] of points){
    const presence=ease((progress*1.32-(x-16)*.065)/.60);
    const [xx,y]=site(p,d,x,v);
    pin(g,[xx,y],ink,a*presence,r);
  }
}

export function fits(g:Stage,b:Clock){
  const a=reveal(b,'open'), grid=reveal(b,'grid',48), band=reveal(b,'band');
  const axisText=reveal(b,'open',50);
  const p={left:230,right:493,top:110,bottom:248};
  const selected=heatmap(g,p,a,band,mix(.43,1,sweep(b,'open','budget')));
  const one=reveal(b,'single');
  g.rect([selected.min[0]-selected.dx/2,selected.min[1]-selected.dy/2,selected.dx,selected.dy],
    P.gold,3,one*clearBefore(b,'band'),true);
  label(g,'C = 10¹⁷',528,127,31,a,'left');
  label(g,'ΔL / Lmin ≤ 0.25%',528,202,29,reveal(b,'threshold'),'left');
  label(g,'保留 0.25% 近优带 · Keep Within 0.25% Loss',1687,130,34,band,'right');
  label(g,'C = non-embedding training FLOPs',1685,207,29,reveal(b,'compute'),'right');
  const progress=mix(.28,1,sweep(b,'grid','bands'));
  for(const [i,[plot,domain,rows,color,name,func,cue]] of ([
    [batchPlot,batchDomain,batches,P.green,'Tokens / batch',batchFit,'batchFit'],
    [ratePlot,rateDomain,learningRates,P.cyan,'Learning rate η',rateFit,'rateFit'],
  ] as const).entries()){
    axes(g,plot,a);
    label(g,name,plot.left,289,32,axisText,'left');
    for(const [exp,tick] of [[17,'10¹⁷'],[20,'10²⁰'],[24,'10²⁴']] as const){
      xTick(g,site(plot,domain,exp,domain.min)[0],plot.bottom,tick,axisText);
    }
    if(i===0){
      for(const [q,str] of [[2**16,'2¹⁶'],[2**20,'2²⁰'],[2**24,'2²⁴']] as const)
        yTick(g,plot.left,site(plot,domain,16,q)[1],str,axisText);
    }else{
      for(const [q,str] of [[.00025,'2.5e−4'],[.001,'10⁻³'],[.004,'4e−3']] as const)
        yTick(g,plot.left,site(plot,domain,16,q)[1],str,axisText);
    }
    cloud(g,rows,plot,domain,P.gloss,grid,progress);
    const cross=sweep(b,'plot','pair'), level=mix(17,20,cross);
    const probe=reveal(b,'plot')*clearBefore(b,'pair'), px=site(plot,domain,level,domain.min)[0];
    g.line([px,plot.top+19,px,plot.bottom-11],P.gold,1.8,probe,false,true,true);
    const fit=reveal(b,cue,i?37:66), to=mix(16.85,24.26,fit);
    curve(g,t=>{const logC=mix(16.85,to,t);return site(plot,domain,logC,func(logC));},color,fit,1,4);
    for(const experiment of bigRuns){
      const arrival=ease((to-experiment.logC+.15)/.27);
      star(g,...site(plot,domain,experiment.logC,i?experiment.rate:experiment.batch),13,arrival);
    }
    const eqX=i?1340:565;
    label(g,i?'ηₒₚₜ = 0.3118 · C':'Bₒₚₜ = 0.2920 · C',eqX,291,30,fit,'left');
    label(g,i?'−0.1250':'0.3271',eqX+(i?265:268),271,20,fit,'left');
  }
  label(g,'log C',960,801,27,reveal(b,'plot'));
  const larger=reveal(b,'batchFit'),smaller=reveal(b,'rateFit');
  label(g,'批量按算力正幂上升 · Bₒₚₜ ∝ C',228,851,31,larger,'left');
  label(g,'0.3271',693,831,20,larger,'left');
  label(g,'学习率按负幂下降 · ηₒₚₜ ∝ C',1185,851,31,smaller,'left');
  label(g,'−0.1250',1616,831,20,smaller,'left');
}

export const columnSite=(rate:number)=>site(detailPlot,detailDomain,20,rate);
export function rateColumn(g:Stage,b:Clock){
  const z=sweep(b,'zoom','plot'), a=reveal(b,'open');
  const p:Box={left:mix(ratePlot.left,detailPlot.left,z),right:mix(ratePlot.right,detailPlot.right,z),
    top:mix(ratePlot.top,detailPlot.top,z),bottom:mix(ratePlot.bottom,detailPlot.bottom,z)};
  const d:Domain={lo:mix(rateDomain.lo,detailDomain.lo,z),hi:mix(rateDomain.hi,detailDomain.hi,z),
    min:Math.exp(mix(Math.log(rateDomain.min),Math.log(detailDomain.min),z)),
    max:Math.exp(mix(Math.log(rateDomain.max),Math.log(detailDomain.max),z))};
  axes(g,p,1);
  label(g,'Learning rate η',p.left,p.top-49,31,1,'left');
  const left=Math.max(d.lo+.12,16.85),right=d.hi-.12;
  curve(g,t=>{const x=mix(left,right,t);return site(p,d,x,rateFit(x));},P.cyan,mix(.86,.33,z),1,2.5,true);
  const shelves=reveal(b,'shelves'), column=reveal(b,'stack',45);
  for(const [i,v] of [.0007,.001,.001*Math.SQRT2,.002,.001*2**1.5].entries()){
    const y=site(p,d,17,v)[1];
    g.line([p.left+16,y,p.right-16,y],P.gloss,1.3,shelves*mix(.64,.28,column),false,true,true);
    if(i===1||i===3)yTick(g,p.left,y,i===1?'10⁻³':'2e−3',a);
  }
  for(const [val,tick] of [[17,'10¹⁷'],[18,'10¹⁸'],[19,'10¹⁹'],[20,'10²⁰']] as const)
    xTick(g,site(p,d,val,.001)[0],p.bottom,tick,a);
  label(g,'Non-embedding training FLOPs C',1682,774,29,reveal(b,'first'),'right');
  const top=site(p,d,20,fixedRates[0]),bottom=site(p,d,20,fixedRates.at(-1)!);
  const height=bottom[1]-top[1]+54;
  const trace=sweep(b,'student','stack'), cursorX=site(p,d,mix(17.7,20,trace),.001)[0];
  g.line([cursorX,p.top+60,cursorX,p.bottom-8],P.white,1.8,reveal(b,'student')*clearBefore(b,'stack'),false,true,true);
  g.glass([top[0]-25,top[1]-27,50,height],P.gold,column);
  cloud(g,learningRates,p,d,P.gloss,mix(1,.56,column),1,6.8);
  for(const value of fixedRates)pin(g,site(p,d,20,value),P.gloss,a*reveal(b,'grid'),8.5);
  label(g,'C₀',top[0],p.top+23,36,column,'center',P.gold);
  const span=reveal(b,'span'), spanY=mix(top[1],bottom[1],sweep(b,'span','wide'));
  g.path([[top[0]+52,top[1]],[top[0]+63,top[1]],[top[0]+63,spanY],[top[0]+52,spanY]],P.gold,2.5,span,true);
  label(g,'网格离散量化台阶 · Grid Quantization Shelves',222,95,36,reveal(b,'first')*clearBefore(b,'why'),'left');
  label(g,'同算力竖排多学习率 · Vertical Stack at Same C',222,816,32,column*clearBefore(b,'why'),'left');
  const why=reveal(b,'why'), room=sweep(b,'why','produce');
  g.glass([554,mix(65,55,room),1180,mix(83,135,room)],P.gold,why);
  label(g,'Same training FLOPs C₀ → Wide vertical spread in optimal η?',1144,mix(106,91,room),32,why);
  // Keep the signed question intact on the instrument while the subtitle track
  // follows its two spoken phrases. Both remain visible throughout the hold.
  const question=b.row.captions.filter(([start])=>start>=b.row.cues.why).map(([, ,text])=>text).join('');
  label(g,question,1144,145,31,reveal(b,'produce'));
  label(g,'为何最优点如此发散？ · Why Spread at Fixed C?',207,777,30,why,'left');
}
