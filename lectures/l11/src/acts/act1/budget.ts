import {Clock, Stage, P, axes, bead, check, ink, mix, on, ring, trace, travel, type Plot, type XY} from './ink';
import {lawSite, modelInks, optimalBatch} from './heat';
import {batchOptima, learningSweeps, rates} from './measurements';

export function twoKnobs(g:Stage,b:Clock) {
  const a=on(b,'notice'),left=on(b,'mu'),right=on(b,'loss');
  const lrBox:Plot={left:232,right:846,top:241,bottom:540};
  const bBox:Plot={left:1046,right:1691,top:241,bottom:540};
  axes(g,lrBox,a);axes(g,bBox,a);
  ink(g,'双最敏感旋钮落锁 · Both Sensitive Knobs Set',207,99,35,on(b,'sensitivities'));
  ink(g,'学习率与批量各归位 · μP for LR, Law for Batch',1710,99,30,on(b,'both'),'right');
  ink(g,'μP',lrBox.left,184,36,a);
  ink(g,'Target loss',bBox.left,184,34,a);
  const x=(lr:number)=>mix(lrBox.left+28,lrBox.right-24,Math.log(lr/.001)/Math.log(30));
  const y=(loss:number)=>mix(lrBox.bottom-18,lrBox.top+16,(loss-2.05)/2.2);
  // Same measured sweep and absolute ordering as the answer shot, restricted to its valley.
  for(const [i,s] of learningSweeps.entries()){
    const pts:XY[]=rates.slice(0,5).map((lr,j)=>[x(lr),y(s.loss[j])]);
    g.path(pts,[P.cyan,P.green,P.purple,P.orange][i],3.1,.87*a,true);
    for(const [xx,yy] of pts)bead(g,xx,yy,[P.cyan,P.green,P.purple,P.orange][i],a,4.7);
  }
  const rulerX=x(.01),pin=on(b,'pin');
  g.line([rulerX,lrBox.top,rulerX,mix(lrBox.top,lrBox.bottom,left)],P.gold,3.2,left,false,true);
  for(let i=1;i<4;i++)ring(g,rulerX,y(learningSweeps[i].loss[3]),7,P.gold,pin,2);
  // Read B by moving from the horizontal loss coordinate to the fit and then to the ordinate.
  for(const [i,L,B] of batchOptima)bead(g,...lawSite(L,B,bBox),modelInks[i],.85*a,4.8);
  const Q=(t:number):XY=>{const L=3.32*(5.33/3.32)**t;return lawSite(L,optimalBatch(L),bBox);};
  trace(g,Q,P.gold,a,0,1,3.7);
  const [optX,optY]=Q(mix(.70,.24,travel(b,'loss','optimum')));
  g.path([[optX,bBox.bottom],[optX,optY],[bBox.left+3,optY]],P.gold,2.1,right,true,true);
  ring(g,optX,optY,10,P.gold,right);
  for(const [cx,color,latex,lit] of [[540,P.green,'\\eta_0 = 10^{-2}',on(b,'eta')],
    [1369,P.green,'B_{\\text{opt}}',on(b,'batch')]] as const){
    g.glass([cx-159,573,318,72],color,lit);
    g.tex(latex,cx-14,609,32,'formula',{a:lit,color:P.white});
    check(g,cx+108,609,lit);
  }
  const horizon=on(b,'trick',38);
  const sweep=.25*travel(b,'cost','sweep')+.75*travel(b,'data','decay');
  ink(g,'Data Horizon D',225,709,32,horizon);
  const x0=517,x1=1691,yy=711;
  g.rect([x0,yy-10,x1-x0,20],P.purple,2.2,a,true);
  const end=mix(x0+38,x1-16,sweep);
  g.data([x0+3,yy-7,end-x0-3,14],P.purple,.88*horizon);
  g.line([end,yy-20,end,yy+20],P.purple,2.9,horizon);
  const schedule=on(b,'schedule'),restarts=on(b,'restart');
  // Two unnumbered horizons start at the same place. A longer cosine has not
  // reached the shorter run's terminal rate when it passes the short endpoint.
  for(const [i,w] of [259,427].entries()){
    const from=227,top=768,drop=55;
    const at=(t:number):XY=>[from+w*t,top+drop*(1-Math.cos(Math.PI*t))/2];
    trace(g,at,i?P.lightCyan:P.purple,i?restarts:schedule,0,i?on(b,'restart',42):on(b,'decay',48),3.5);
  }
  g.glass([727,756,978,64],P.purple,schedule);
  ink(g,'Next Bottleneck: Cosine Schedule Forces Full Restarts',1216,788,31,schedule,'center');
  ink(g,'迎战日程重跑痛点 · Next: Schedule Restarts',1710,858,29,restarts,'right');
}
