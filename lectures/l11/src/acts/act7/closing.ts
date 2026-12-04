import {Clock, Stage, P, enter, travel, leave, ease, mix, math, inscription, line, point,
  curve, type Ink, type XY} from './geometry';
import {ablations, baselineLoss, decayLoss, lionLoss, minimum, widths, widthInk} from './comparison';

export function bothTools(g: Stage, b: Clock) {
  const a=enter(b,'open'), theory=enter(b,'mup'), evidence=enter(b,'audit');
  const settle=travel(b,'both','sharp'), tilt=.022*travel(b,'balance','grounded')*(1-settle);
  const beamY=(x:number)=>608+(x-960)*tilt;
  const xs=[238,1014], w=669;
  const inks=[P.cyan,P.gold] as const;
  const tools=['μP Parameterization','Empirical Scaling Laws'];
  for(let i=0;i<2;i++){
    const x=xs[i],cx=x+w/2,ink=inks[i], on=i?evidence:theory;
    // Each arm carries a working instrument, with separate space for the beam's entire travel.
    g.glass([x,191,w,89],ink,a);
    math(g,tools[i],cx,235,40,on);
    line(g,x,306,x,526,ink,a,2.4);
    line(g,x+w,306,x+w,526,ink,a,2.4);
    line(g,x,526,x+w,526,ink,a,2.4);
    line(g,cx,527,cx,beamY(cx)-6,ink,a,3);
    point(g,cx,beamY(cx),7,ink,a);
  }
  const context=enter(b,'balance');
  const contact=travel(b,'reduces','drift');
  const px=xs[0]+337;
  for(let r=0;r<3;r++){
    const y=348+66*r, diff=(r-1)*81;
    line(g,306,y,847,y,P.gloss,a*.72,1.6);
    line(g,px+diff,y-13,px+diff,y+13,P.gloss,theory*.80,2,true);
    point(g,px+diff*(1-contact),y,9,widthInk[r],context*(.76+.24*theory));
  }
  line(g,px,312,px,511,P.cyan,enter(b,'grounded'),2.7,true);
  const verify=travel(b,'verify','sweeps');
  const experiments=[
    {loss:baselineLoss, text:'Baseline μP', a:context*leave(b,'decay')},
    {loss:decayLoss, text:'λ = 0.1', a:enter(b,'decay')*leave(b,'norm')},
    {loss:ablations[2].rows, text:'RMSNorm gains', a:enter(b,'norm')*leave(b,'optimizer')},
    {loss:lionLoss, text:'Lion', a:enter(b,'optimizer')},
  ];
  for(let r=0;r<3;r++){
    const y=348+66*r;
    math(g,String(widths[r]),1126,y,25,context,P.white,'right');
    line(g,1168,y,1608,y,P.gloss,a*.72,1.6);
    for(let j=0;j<5;j++)point(g,1170+109*j,y,4.5,P.gold,evidence);
    for(const exp of experiments)point(g,1170+109*minimum(exp.loss[r]),y,9,widthInk[r],exp.a);

  }
  const cursor=1170+436*verify;
  line(g,cursor,314,cursor,509,P.gold,enter(b,'verify')*leave(b,'sweeps'),2.5);
  line(g,218,beamY(218),1701,beamY(1701),P.white,a,5.8);
  g.path([[895,716],[960,621],[1025,716],[895,716]],P.gold,3.3,a,true);
  point(g,960,608,8,P.gold,a);
  math(g,'Grounded theory',565,672,26,enter(b,'grounded'));
  for(const exp of experiments)math(g,exp.text,1349,672,29,exp.a*leave(b,'both'));
  math(g,'Neither silver bullet',1349,672,30,enter(b,'both'));
  inscription(g,b,[['value','μP 仍是稳缩放硬武器 · μP Still Highly Valuable'],
    ['limits','实证扫描守住实战底线 · Empirical Sweeps Catch Drift'],
    ['sharp','双工具并行不迷信单一 · Keep Both Tools Sharp']]);
}

// Five different marks of evidence: schedule, fitted power law, loss basin, polar factor,
// and a measured alignment column. Each miniature has its own units and local coordinates.
function landmark(g:Stage,i:number,cx:number,cy:number,color:Ink,a:number,probe:number) {
  const x=cx-90, y=cy+49;
  if(i===0) {
    g.path([[x,y],[x+25,y-87],[x+117,y-87],[x+178,y-3]],color,3.7,a,true);
    line(g,x,y+11,x+178,y+11,P.gloss,a*.78,1.5);
    const dx=178*probe;
    const drop=dx<25?87*dx/25:dx<117?87:87-84*(dx-117)/61;
    point(g,x+dx,y-drop,5.8,color,a);
  } else if(i===1) {
    line(g,x,y,x,y-111,P.gloss,a,1.5);
    line(g,x,y,x+181,y,P.gloss,a,1.5);
    const fit=(t:number):XY=>[x+12+156*t,y-98+77*t];
    curve(g,fit,color,a);
    const p=fit(probe);
    line(g,p[0],p[1],p[0],y,P.gloss,a*.76,1.4,true);
    point(g,...p,5.8,color,a);
  } else if(i===2) {
    for(let j=0;j<3;j++) {
      const rx=85-j*22,ry=42-j*11;
      curve(g,t=>[cx+rx*Math.cos(2*Math.PI*t),cy+ry*Math.sin(2*Math.PI*t)-.26*rx*Math.cos(2*Math.PI*t)],
        color,a*(.52+.20*j),1,2.0);
    }
    const slide=(t:number):XY=>[cx-74*(1-t),cy+(1-t)*(36+14*Math.cos(2*Math.PI*t))];
    curve(g,slide,P.white,a,1,2.4);
    point(g,...slide(probe),5.8,color,a);
  } else if(i===3) {
    const values=[60,41,23];
    for(const [j,v] of values.entries()){
      g.data([x+j*19,y-v,12,v],color,a*.85);
      const normalized=mix(v,46,probe);
      g.data([cx+35+j*19,y-normalized,12,normalized],color,a*.87);
    }
    g.line([cx-21,cy+20,cx+11,cy+20],P.white,2.3,a,true,true);
  } else {
    for(let r=0;r<3;r++){
      const Y=cy-35+r*35;
      line(g,x,Y,x+179,Y,P.gloss,a,1.6);
      point(g,cx,Y,5.8+2.2*probe,widthInk[r],a);
    }
    line(g,cx,cy-56,cx,cy+56,color,a,2.2);
  }
}

export function closing(g: Stage, b: Clock) {
  const a=enter(b,'open'), thanks=travel(b,'thanks','invite');
  const objects=[
    ['MiniCPM','μP + WSD','minicpm',P.cyan],
    ['DeepSeek','Power Laws','deepseek',P.green],
    ['Step Law','Loss Basin','step',P.purple],
    ['Muon','Spectral Ortho','muon',P.orange],
    ['μP Math','Lingle Audit','mup',P.gold],
  ] as const;
  const centers=[346,653,960,1267,1574];
  for(const [i,[name,method,cue,color]] of objects.entries()){
    const cx=centers[i], lit=enter(b,cue,25), stay=1-thanks;
    const ink=a*stay, lamp=ink*(.64+.36*lit);
    line(g,cx-115,365,cx+115,365,color,lamp,2.4);
    math(g,name,cx,309,39,lit*stay);
    const measure=travel(b,'paper','science'), revisit=travel(b,'practice','judgment');
    landmark(g,i,cx,469,color,lamp,i===0||i===4?revisit:measure);
    math(g,method,cx,584,28,lit*stay);
    line(g,cx,621,cx,680,color,lamp,2.6);
    point(g,cx,680,7,color,lamp);
  }
  // The common ruler can visit a different landmark without relabeling any of its data.
  const xAt=346+307*travel(b,'minicpm','deepseek')+307*travel(b,'deepseek','step')
    +307*travel(b,'step','muon')+307*travel(b,'muon','mup')-614*travel(b,'notice','wild');
  // The tall comparison line has a dedicated gutter between the basin and Muon.
  // Its contact visits the five positions on the horizontal scale below the lettering.
  const closeX=mix(1114,960,travel(b,'invite','questions'));
  const lo=mix(195,420,thanks), hi=mix(694,518,thanks);
  line(g,218,196,1702,196,P.gloss,a*(1-thanks)*.85,1.5);
  line(g,218,694,1702,694,P.gold,a*(1-thanks),2.2);
  const breath=6*Math.sin(Math.PI*2*travel(b,'invite','questions'));
  line(g,closeX,lo-breath,closeX,hi+breath,P.gold,a,4.2);
  for(let j=1;j<5;j++){
    const y=mix(lo,hi,j/5);
    line(g,closeX,y,closeX+13*(1-thanks),y,P.gold,a*(1-thanks),2);
  }
  point(g,xAt,694,7.5,P.gold,a*(1-thanks));
  math(g,'Scaling in the Wild',227,241,35,enter(b,'wild')*leave(b,'judgment'),P.white,'left');
  math(g,'Scaling in the Wild  ·  Part Science, Part Judgment',227,241,32,
    enter(b,'judgment')*(1-thanks),P.white,'left');
  inscription(g,b,[['open','五大工程支柱全景合流 · Five Pillars of Modern Scaling'],
    ['practice','野生缩放兼具科学与直觉 · Part Science, Part Judgment'],
    ['silver','至今尚无一劳永逸银弹 · No Silver Bullet Yet']],960,773,31,'center');
  // The compositor freezes frame 1903 for the signed 90-frame coda. Land the fade on that frame.
  const ending=ease((b.frame-b.row.cues.questions)/(b.row.frames-1-b.row.cues.questions));
  for(const m of g.items){
    if(m.kind==='text'&&m.role==='anchor')m.a*=1-thanks;
    m.a*=1-ending;
  }
}
