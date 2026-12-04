import {Stage, Clock, P, anchor, axes, bracket, clamp, contact, credit, curve, ease, enter,
  ink, mix, mixtureTape, observed, ring, travel, until, type Point} from './marks';
import {regressionX, regressionY, interceptY, fractions, slices} from './measurements';

export function switchboard(g: Stage, b: Clock) {
  const base=enter(b,'open',18), choose=enter(b,'choose'), repeat=enter(b,'repeat'), loosen=enter(b,'loosen');
  const focus=travel(b,'guide','close');
  const ax=622, right=1248, rows=[246,442,650];
  // One compute allotment feeds three alternative purchases. The upper wiper
  // carries the composition coordinate into the regression experiment.
  g.glass([206,352,281,177],P.blue,base);
  ink(g,'Fixed Compute',346,402,34,base);
  for(let i=0;i<10;i++)g.data([238+i*22,458,16,33],P.cyan,.86*base);
  const spent=travel(b,'forecast','engineering'), budgetX=mix(246,444,spent);
  g.path([[budgetX-9,508],[budgetX,501],[budgetX+9,508]],P.gold,2.6,
    enter(b,'forecast')*until(b,'build'),true);
  g.line([487,440,548,440],P.lightCyan,3.2,base,false,true);
  const controls=[choose,repeat,loosen], colors=[P.cyan,P.gold,P.purple];
  const labels=['Optimal Mixture','Repeat vs Fresh','Dynamic Filtering'];
  rows.forEach((y,i)=>{
    const c=colors[i],a=base*mix(1,i===0?1:.19,focus);
    g.path([[548,440],[548,y+24],[ax-20,y+24]],c,2.8,a,true);
    const branch=travel(b,'build','choose'),u=ease((branch-.09*i)/.70);
    g.dot(548,mix(440,y+24,u),5.8,c,Math.sin(Math.PI*u),true);
    if(i===1)g.dot(mix(548,ax-20,u),440,5.8,c,Math.sin(Math.PI*u),true);
    g.line([right+22,y+24,1320,y+24],c,2.5,a,true,true);
    const intensity=mix(.33,1,controls[i])*a;
    g.glass([1326,y-19,382,87],c,intensity);
    g.data([1350,y+9,20,29],c,.86*intensity);
    ink(g,labels[i],1529,y+24,30,a);
  });
  const q=.50+.17*travel(b,'single','forecast')-.35*travel(b,'choose','sources')+.24*focus;
  ink(g,'Source Mix (A + B)',ax,188,33,base,'left');
  mixtureTape(g,ax,rows[0],right-ax,48,q,base);
  const slider=ax+(right-ax)*q;
  ink(g,'q',slider+39,331,31,base,'center',P.gold,'formula');
  bracket(g,ax,slider-6,rows[0]+70,9,P.cyan,.89*choose);
  const centreAlpha=base*mix(1,.19,focus);
  ink(g,'Repeat High-Quality Text',ax,382,31,centreAlpha,'left');
  const stripes=[P.blue,P.green,P.purple,P.lightCyan,P.blue,P.green,P.purple,P.lightCyan];
  stripes.forEach((c,i)=>g.data([ax+i*78,rows[1],76,46],c,.86*centreAlpha));
  // The same coloured sequence returns intact along the lower leg.
  const rewind: Point[]=[[right+6,465],[right+27,465],[right+27,524],[ax-20,524],[ax-20,497]];
  g.path(rewind,P.gold,2.8,centreAlpha,true);
  const u=travel(b,'quality','compute');
  for(let i=0;i<4;i++)g.data([mix(right-111,ax+15,u)+i*20,518,17,12],stripes[i],.89*repeat*centreAlpha);
  const lower=base*mix(1,.19,focus),gate=travel(b,'loosen','fresh');
  ink(g,'Loosen Filter · Fresh Lower-Quality Pool',ax,592,30,lower,'left');
  const gateX=mix(ax+154,right-35,gate);
  for(let i=0;i<18;i++){
    const x=ax+i*35,lit=ease((gateX-x)/35);
    g.data([x,650,31,50],i<5?P.green:i<12?P.cyan:P.purple,lower*mix(.18,.88,lit));
  }
  g.path([[ax,731],[gateX,731],[gateX,702]],P.gold,3,lower,true);
  contact(g,gateX,645,P.gold,lower);
  anchor(g,b,'open','repeat','数据配比抉择 · Optimal Data Mixture',206,797);
  anchor(g,b,'repeat','decisions','重读精品或采新 · Repeat vs Fresh Data',206,797);
  anchor(g,b,'decisions',null,'工程导向数据缩放 · Engineering Decisions',206,797);
  const pulse=travel(b,'speed','forecast');
  g.line([548,mix(440,270,pulse),548,mix(440,270,pulse)-17],P.white,3,base*Math.sin(Math.PI*pulse));
}

const lineColors=[P.coral,P.gold,P.green];
const lineNames=['q = 0.00 (Single Source)','q = 0.22','q = 0.56 (Balanced Mix)'];
const leftPlot={left:263,right:924,top:201,bottom:720};
const rightPlot={left:1102,right:1690,top:201,bottom:720};
const rx=(x: number)=>mix(294,899,(x-168)/477);
const ry=(y: number)=>mix(219,689,(y-55.5)/186);
const ux=(q: number)=>mix(1128,1662,q);
const uy=(y: number)=>mix(247,629,(y-66)/166);
function intercept(q: number) {
  let j=0;
  while(j<8 && (j+1)/9<q)j++;
  return uy(mix(interceptY[j],interceptY[j+1],9*q-j));
}
export function offsets(g: Stage, b: Clock) {
  const a=enter(b,'open',20),slope=enter(b,'slope'), change=travel(b,'dataset','offset');
  axes(g,leftPlot,a); axes(g,rightPlot,a);
  ink(g,'log Excess Error',leftPlot.left,150,33,a,'left');
  ink(g,'log C(q)',rightPlot.left,150,35,a,'left',P.white,'formula');
  ink(g,'log n',leftPlot.right,763,29,a,'right',P.white,'formula');
  ink(g,'q',rightPlot.right+42,763,30,a,'right',P.white,'formula');
  // These are calibrated log axes. The original traces include the small
  // experimental wiggles; the guide triangle uses the common regression slope.
  [54,171].forEach((original,i)=>{
    const y=ry(original);
    g.line([252,y,263,y],P.white,1.6,a);
    ink(g,i?'10⁻²':'10⁰',228,y,25,a,'right');
  });
  for(const [logx,label] of [[158,'10²'],[433,'10³']] as const){
    const x=rx(logx);g.line([x,720,x,729],P.white,1.6,a);ink(g,label,x,763,24,a);
  }
  for(const [i,ys] of regressionY.entries()){
    const visible=i===0?a:a*mix(.18,1,change);
    const extent=mix(.24,1,travel(b,'open','pattern'));
    const pts: Point[]=[];
    for(let j=0;j<regressionX.length-1;j++){
      const x=regressionX[j],end=mix(168,645,extent);
      if(x>end)break;
      pts.push([rx(x),ry(ys[j])]);
      if(regressionX[j+1]>=end){pts.push([rx(end),ry(mix(ys[j],ys[j+1],(end-x)/(regressionX[j+1]-x)))]);break;}
    }
    g.path(pts,lineColors[i],3.4,visible,true);
  }
  // The two right-panel axes are registered to the source's q and log C ticks.
  const dock=enter(b,'open',24), docked=ease((dock-.82)/.18);
  for(const q of [0,.25,.5,.75,1]){
    g.line([ux(q),720,ux(q),729],P.white,1.5,a);
    ink(g,String(q),ux(q),760,23,a);
  }
  for(const [v,y] of [[4,102],[2,203]]){
    g.line([1092,uy(y),1102,uy(y)],P.white,1.5,a);ink(g,String(v),1068,uy(y),25,a*docked,'right');
  }
  const old=until(b,'sampling');
  // A physical wiper precedes its conversion to an intercept-versus-share curve.
  mixtureTape(g,mix(622,1151,dock),mix(246,425,dock),mix(626,477,dock),mix(48,51,dock),
    mix(.56,.5,dock)-.28*travel(b,'models','share'),old);
  ink(g,'A',1150,371,30,old*docked,'left');ink(g,'B',1628,371,30,old*docked,'right');
  const xShare=travel(b,'sampling','high')*.22+travel(b,'interior','down')*.34;
  const q=mix(xShare,4/9,travel(b,'quantify','diversity'));
  const show=enter(b,'sampling');
  const end=.56*travel(b,'sampling','down')+.44*travel(b,'plot','fraction');
  curve(g,t=>[ux(t),intercept(t)],P.lightCyan,show,0,end,4,false,72);
  g.line([ux(q),intercept(q)+11,ux(q),708],P.gold,2,show,false,true,true);
  observed(g,ux(q),intercept(q),P.gold,show,8);
  const marker=enter(b,'diversity');ring(g,ux(q),intercept(q),17,P.gold,marker);
  mixtureTape(g,1246,337,315,26,q,marker);
  const levels=travel(b,'slope','share')+travel(b,'interior','down');
  const delta=mix(0,71,clamp(levels)) + 11*clamp(levels-1);
  const x=mix(241,386,travel(b,'slope','locked')), py=ry(55.5+.215*(x-168)+delta);
  const width=126, height=width*(470/186)*.215/(605/477);
  g.path([[rx(x),py],[rx(x)+width,py],[rx(x)+width,py+height]],P.white,2.5,slope*until(b,'plot'),true);
  const keys=[['models',0],['composition',1],['offset',2]] as const;
  keys.forEach(([key,j])=>{
    const x=[235,660,940][j],alpha=enter(b,key);
    g.line([x,831,x+37,831],lineColors[j],4,alpha);
    ink(g,lineNames[j],x+59,831,22,alpha,'left');
  });
  anchor(g,b,'open','share','斜率不变截距变 · Same Slope, New Intercept',1678,92,30,'right');
  anchor(g,b,'share','quantify','两源混合 U 形谷 · Two-Source U-Curve',1678,92,30,'right');
  anchor(g,b,'quantify',null,'多样性降低截距 · Diversity Lowers Offset',1678,92,30,'right');
  credit(g,'Hashimoto, 2021',1690,832,a);
}

const sweepAxis={left:1056,right:1672,top:380,bottom:702};
const sweepX=(q: number)=>mix(1100,1618,(q-.25)/.5);
const sweepY=(loss: number)=>mix(650,438,(loss-2.605)/.05);
export function newsroom(g: Stage, b: Clock) {
  const a=enter(b,'open',20),real=enter(b,'start'),idea=a*until(b,'start');
  const visits=['model','sweep','fixed','ratio','debate'];
  const lands=['budget','eval','measured','small','clean'];
  const unfold=enter(b,'open',24);
  let q=mix(4/9,.50,unfold)-.20*travel(b,'insight','mix')+.34*travel(b,'suppose','blend')-.39*travel(b,'start','model');
  for(let j=1;j<5;j++)q+=.125*travel(b,visits[j],lands[j]);
  ink(g,'News Articles',232,172,39,a,'left');ink(g,'Wikipedia',1685,172,39,a,'right');
  const news=enter(b,'news')*until(b,'blend'),wiki=enter(b,'wiki')*until(b,'blend');
  g.line([232,213,232+197*news,213],P.cyan,2.3,news);
  g.line([1685-159*wiki,213,1685,213],P.purple,2.3,wiki);
  mixtureTape(g,mix(1246,232,unfold),mix(337,232,unfold),mix(315,1453,unfold),mix(26,67,unfold),q,1);
  const labelX=232+1453*q;
  ink(g,'q',labelX,347,31,idea,'center',P.gold,'formula');
  visits.forEach((word,j)=>{
    const settled=enter(b,lands[j],15)*(j===4?1:until(b,visits[j+1],12));
    ink(g,'q = '+fractions[j],labelX,347,28,settled,'center',P.gold,'number');
  });
  // The top rail is the lecturer's hypothetical. The lower instrument uses
  // the same five q settings on an explicitly named, measured pair of domains.
  g.glass([249,425,557,270],P.blue,a);
  ink(g,'Small Model',527,481,45,a);
  ink(g,'Small Budget',527,600,31,idea);
  ink(g,'70M · 10B tokens',527,602,32,real);
  ink(g,'Measured on GitHub / Pile-CC',527,650,25,real);
  mixtureTape(g,287,537,480,20,q,.95*a);
  g.path([[307,300],[307,332],[267,371],[267,402]],P.cyan,2.3,a,true);
  const feed=travel(b,'mix','suppose');
  g.dot(mix(307,267,feed),mix(332,371,feed),5.8,P.gold,Math.sin(Math.PI*feed),true);
  g.line([827,549,1018,549],P.lightCyan,2.5,a,true,true);
  axes(g,sweepAxis,a);
  ink(g,'Fixed Eval Target',sweepAxis.right,339,33,a*ease((unfold-.82)/.18),'right');
  ink(g,'Loss',1015,400,25,a,'right');
  ink(g,'q',sweepAxis.right,750,27,a,'right',P.white,'formula');
  const evalLock=enter(b,'eval');
  g.path([[1634,398],[1634,377],[1654,377],[1654,398]],P.gold,3,evalLock);
  g.glass([1625,398,39,28],P.gold,evalLock);
  fractions.forEach((f,j)=>{
    const x=sweepX(f), y=sweepY(slices[0].loss[j]);
    g.line([x,703,x,714],P.white,1.5,a);
    ink(g,String(f),x,751,23,real);
    const t=travel(b,visits[j],lands[j]), on=enter(b,lands[j],18);
    // Travelling pulses are samples in flight, distinct from the permanent marks.
    g.dot(mix(835,1008,t),549,7,P.gold,Math.sin(Math.PI*t));
    observed(g,x,mix(684,y,on),P.cyan,on,8.2);
    const reading=on*(j===4?1:until(b,visits[j+1]));
    ring(g,x,y,15,P.gold,reading);
  });
  anchor(g,b,'open','start','新闻与百科配比 · News vs Wikipedia',229,812);
  anchor(g,b,'start','eval','小模型小预算扫点 · Small-Scale Sweep',229,812);
  anchor(g,b,'eval',null,'锁死统一评测目标 · Fixed Evaluation Target',229,812);
  credit(g,'Ye et al., 2024 · ½ GitHub + ½ Pile-CC eval',1687,819,real);
}
