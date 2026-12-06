import {Stage, Clock, P, anchor, bracket, credit, curve, ease, enter, ink, mix, observed,
  ring, travel, until, windowLabel, type Point} from './marks';
import {bestShare, fractions, mixtureLoss, recipes, slices} from './measurements';

const laneX=(q: number)=>mix(709,1458,(q-.25)/.5);
const troughs=slices.map(bestShare);
const floorY=(i: number)=>282+i*132;
const curveY=(i: number,loss: number)=>floorY(i)-1180*(loss-mixtureLoss(slices[i],troughs[i]));

export function terraces(g: Stage,b: Clock) {
  const a=enter(b,'open',20), layer=['open','repeat','scale','project'];
  const spread=['sweep','size','tokens','target'];
  const colors=[P.blue,P.cyan,P.green,P.gold];
  const tracking=enter(b,'track'),projection=enter(b,'project');
  const guide: Point[]=troughs.map((q,i)=>[laneX(q),floorY(i)]);
  slices.forEach((s,i)=>{
    const bottom=floorY(i),c=colors[i],effective=enter(b,layer[i]),solid=i<3;
    g.path([[626,bottom-87],[626,bottom+21],[1503,bottom+21]],P.axis,1.5,a,true);
    for(const q of fractions){const x=laneX(q);g.line([x,bottom+21,x,bottom+28],P.white,1.4,a*.82);}
    // Identical q columns and a common vertical magnification of excess over
    // each slice's minimum keep local curvature comparable between budgets.
    const w=solid?284:302, x=242;
    g.glass([x,bottom-68,w,72],c,mix(.38,1,effective)*a);
    ink(g,solid?'Scale '+(i+1):'Target Full Run',x+w/2,bottom-32,32,a);
    ink(g,s.budget,x,bottom+33,24,effective,'left');
    const end=mix(.25,.75,travel(b,layer[i],spread[i]));
    const fittedEnd=i===0?mix(.25,.75,travel(b,'fit','weights')):end;
    curve(g,t=>[laneX(t),curveY(i,mixtureLoss(s,t))],c,effective,.25,fittedEnd,solid?3.7:3.4,!solid);
    s.loss.forEach((loss,j)=>{
      const r=ease((end-fractions[j]+.04)/.04)*effective;
      observed(g,laneX(fractions[j]),curveY(i,loss),c,r,6);
    });
    const [gx,gy]=guide[i];
    g.line([gx,gy+9,gx,bottom+19],P.gold,1.7,solid?tracking:projection);
    if(solid)ring(g,gx,gy,10,P.gold,tracking,2.3);
    else ring(g,gx,gy,12,P.gold,enter(b,'minimum'),3.2);
  });
  const inspect=travel(b,'multi','fit'),readShare=mix(.25,.75,inspect);
  g.line([laneX(readShare),floorY(0)-78,laneX(readShare),floorY(0)+19],P.white,1.7,
    enter(b,'multi')*until(b,'fit'),false,true,true);
  for(let i=0;i<3;i++){
    const start=guide[i],end=guide[i+1];
    const t=travel(b,i===2?'project':'track',i===2?'minimum':'shift');
    const x=mix(start[0],end[0],t),y=mix(start[1],end[1],t);
    g.line([start[0],start[1],x,y],P.gold,2.7,i===2?projection:tracking,false,true,i===2);
  }
  // The right-hand bracket reads the shift in q, never the drop in loss.
  const width=travel(b,'read','lock');
  bracket(g,guide[3][0],mix(guide[3][0],guide[0][0],width),723,12,P.gold,enter(b,'read'));
  ink(g,'Predicted Best Mix q*',1501,765,29,enter(b,'minimum'),'right',P.gold);
  ink(g,'q',1542,712,26,a,'left',P.white,'formula');
  ink(g,'GitHub  /  Pile-CC',1675,154,27,a,'right');
  // A separate scale rail counts the three completed small runs. Its last
  // station is open throughout, including after the optimizer has been located.
  g.line([1663,213,1663,694],P.axis,2,a,false,true);
  for(let j=0;j<4;j++){
    const y=floorY(j)-32, progress=enter(b,layer[j]);
    if(j<3)observed(g,1663,y,colors[j],mix(.20,1,progress)*a,8);
    else ring(g,1663,y,10,P.gold,a);
  }
  const confirm=travel(b,'lock','last');
  ring(g,guide[3][0],guide[3][1],22-10*confirm,P.gold,enter(b,'lock')*(1-confirm));
  anchor(g,b,'open','track','多尺度拟合配比 · Data Mixing Laws',237,127);
  anchor(g,b,'track','read','追踪谷底跨尺度漂移 · Track Minimum Shift',237,127);
  anchor(g,b,'read',null,'目标尺度预测最优 · Extrapolated Best Mix',237,127);
  credit(g,'Ye et al., 2024 · Data Mixing Laws',1677,822,enter(b,'paper'));
}

const rankColors=[P.gold,P.cyan,P.green,P.purple,P.magenta];
const bigRanks=recipes.map(r=>recipes.filter(s=>s.large<r.large).length);
const rankY=(i: number)=>303+66*i;
export function rankings(g: Stage,b: Clock) {
  const a=enter(b,'open',20),study=enter(b,'study'),theory=enter(b,'theory');
  const smallX=694,bigX=1471;
  ink(g,'150M Small Model',smallX,229,36,a);ink(g,'1B Target Model',bigX,229,36,a);
  const badge=enter(b,'pick');
  windowLabel(g,[580,124,793,69],'Pick Small-Scale Winner & Scale Up',P.gold,badge,31);
  g.line([smallX,270,smallX,608],P.lightCyan,2.6,a,false,true);
  g.line([bigX,270,bigX,608],P.lightCyan,2.6,a,false,true);
  ink(g,'Pile validation',233,233,27,a,'left');
  const open=mix(.10,.62,travel(b,'open','noise'))+.38*travel(b,'train','scale');
  // Sorting the same five measured endpoints on each ruler yields two real
  // inversions. Replacing ranks with smooth y motion would erase this evidence.
  recipes.forEach((r,i)=>{
    const y0=rankY(i),y1=rankY(bigRanks[i]),c=rankColors[i];
    const lit=i===0?1:mix(.88,.42,theory),on=a*lit;
    g.line([smallX-18,y0,smallX+17,y0],P.white,2,on);
    g.line([bigX-17,y1,bigX+18,y1],P.white,2,on);
    ink(g,r.name,smallX-50,y0,28,a,'right');
    const fn=(t: number): Point=>[mix(smallX,bigX,t),mix(y0,y1,ease(t))];
    curve(g,fn,c,on,0,open,3.4);
    observed(g,smallX,y0,c,on,7.5);
    g.dot(...fn(open),5.7,c,on,true);
    observed(g,bigX,y1,c,enter(b,'scale')*lit,7.5);
    ink(g,r.large.toFixed(2),bigX+60,y1,28,study,'left',P.white,'number');
  });
  // Read across a real reversal; then move down the small-scale ruler to
  // compare the candidates before selecting one. No ranks change under the jaw.
  const cross=travel(b,'noise','practice'),crossT=mix(.25,.61,cross);
  ring(g,mix(smallX,bigX,crossT),mix(rankY(1),rankY(bigRanks[1]),ease(crossT)),
    12,P.white,enter(b,'noise')*until(b,'practice'));
  const scan=travel(b,'practice','train'), yScan=mix(rankY(4),rankY(0),scan);
  g.line([smallX+21,yScan,smallX+52,yScan],P.gold,3.1,enter(b,'practice')*until(b,'train'));
  ink(g,'PPL ↓',1700,254,25,study,'right');
  const travelWinner=travel(b,'pick','scale');
  ring(g,mix(smallX,bigX,travelWinner),rankY(0),16,P.gold,badge);
  g.path([[238,650],[238,755],[648,755]],P.axis,1.8,a,true);
  for(let j=0;j<3;j++){
    const u=travel(b,'theory','parallel');
    curve(g,t=>[266+349*t,662+25*j+34*t],rankColors[j],theory,0,u,3);
  }
  const proof=travel(b,'parallel','large'),xx=266+349*proof,yy=662+34*proof;
  g.path([[xx+8,yy],[xx+17,yy],[xx+17,yy+50],[xx+8,yy+50]],P.white,2.1,enter(b,'parallel'),true);
  // The aggregate refers to all pairwise decisions in the study, separately
  // from the five-model Pile reading above it.
  ink(g,'25 corpora',1670,683,27,study,'right');
  ink(g,'≈80% pairwise agreement',1670,741,34,enter(b,'ranking'),'right',P.gold,'number');
  anchor(g,b,'open','strong','小规模直接排序 · DataDecide Ranking',234,821,31);
  anchor(g,b,'strong','slopes','强力零拟合基线 · Hard-to-Beat Baseline',234,821,31);
  anchor(g,b,'slopes',null,'平行线保序原理 · Parallel Lines Keep Order',234,821,31);
  credit(g,'Magnusson et al., 2025 · DataDecide',1677,822,study);
}
