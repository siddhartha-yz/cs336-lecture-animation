import {axes, Clock, credit, curve, ease, mix, on, P, sample, span, Stage, through, until, write, type Point} from './chalk';

// Held's first Delphi recipe, lecture p.41 (right). The small-run IsoFLOP optima are
// independent endpoints. The two finite residuals on the slide are +0.8% and +2.5%.
// The third evaluation is a failure, with no finite endpoint loss to put on the fit.
const fits = [
  [3e18,3.74],[9e18,3.51],[1.8e19,3.38],[3e19,3.29],
  [9e19,3.10],[1.8e20,2.99],[3e20,2.90],
];
// Centers of observed token/loss samples in the slide's 706 × 380 two-panel image.
// Reuse the published log coordinates, with one affine transform for every compute bucket.
const isoSlices: Point[][]=[
  [[84,94],[102,104],[131,113],[144,115],[156,106],[171,99],[189,79]],
  [[81,107],[106,123],[124,135],[148,141],[175,139],[192,124],[206,114],[219,96]],
  [[82,126],[106,152],[127,172],[149,191],[179,203],[198,201],[216,197],[234,188],[263,155]],
  [[137,198],[163,223],[194,241],[207,247],[217,247],[232,246],[248,239],[263,230],[290,206],[318,166]],
];
export function delphi(g: Stage, b: Clock) {
  const a=on(b,'open',42), held=on(b,'held'), drift=on(b,'drift'), failure=on(b,'diverge');
  const L=218,R=1232,T=191,B=694;
  const x=(c:number)=>246+950*Math.log10(c/3e18)/Math.log10(1e23/3e18);
  const y=(loss:number)=>227+421*Math.log(3.74/loss)/Math.log(3.74/2.16);
  const fitAt=(c:number)=>3.735*(c/3e18)**(-.0543);
  axes(g,L,T,R,B,a);
  write(g,'log Loss',L,140,34,a,'left');
  write(g,'log Compute (FLOPs)',R,745,29,a,'right');
  write(g,'Marin · Delphi',R,140,41,on(b,'delphi'),'right');
  const limit=3e20, horizon=x(5e20);
  const frontier=mix(0,1,span(b,'praise','public'));
  const drawn=.16+.84*span(b,'traced','boundary');
  const observations=.14+.86*span(b,'open','miss');
  const at=(t:number):Point=>{
    const c=3e18*(limit/3e18)**t; return [x(c),y(fitAt(c))];
  };
  curve(g,at,P.green,a,drawn,3,true);
  for(const [j,[c,loss]] of fits.entries()){
    const placed=ease((observations-Math.log(c/3e18)/Math.log(limit/3e18)+.04)/.06);
    sample(g,x(c),y(loss),P.green,placed*a,8);
    g.line([x(c),B,x(c),B+7],P.white,1.3,.56*a);
    // Before the first recipe is specified, the open slots show the design of the held-out test.
    if(j===0)g.line([x(c),y(loss)+16,x(c),B-7],P.green,1.6,a*.50,false,false,true);
  }
  g.line([horizon,T+27,horizon,B-6],P.gold,2.1,frontier,false,true,true);
  write(g,'Held-Out Large Scale',horizon+28,224,27,held,'left');
  const to=(t:number):Point=>{
    const c=limit*(1e23/limit)**t; return [x(c),y(fitAt(c))];
  };
  curve(g,to,P.gold,held,span(b,'held','prediction'),2.9,true);
  write(g,'10²⁰',x(1e20),746,28,on(b,'boundary'));
  const observed=[1e21,1e22], residuals=[.008,.025];
  for(const [i,c] of observed.entries()){
    const active=i?on(b,'prediction'):drift;
    const forecast=fitAt(c), px=x(c), yup=y(forecast*(1+residuals[i])), pred=y(forecast);
    g.line([px,yup,px,pred],P.coral,3.1,active);
    sample(g,px,yup,P.coral,active,7.5);
  }
  // The terminal red stroke is an open-ended divergence indicator, not a measured final loss.
  const last=[x(1e22),y(fitAt(1e22)*1.025)];
  const escape=(t:number):Point=>[mix(last[0],x(1e23),t),last[1]-236*t**2.3];
  curve(g,escape,P.coral,failure,on(b,'diverge',50),4.5,true);
  const [fx,fy]=escape(1), alarm=on(b,'diverge',51);
  g.line([fx-11,fy-11,fx+11,fy+11],P.coral,4.5,alarm);
  g.line([fx+11,fy-11,fx-11,fy+11],P.coral,4.5,alarm);
  const rx=1322,ry=646,unit=93;
  axes(g,rx,239,1700,ry,a);
  const iso=a*until(b,'held',30);
  write(g,'IsoFLOP Optima',rx,173,32,iso,'left');
  write(g,'Loss / Forecast − 1',rx,176,30,held,'left');
  // The other half of p.41 supplies these U-shaped fixed-compute slices. Taking
  // their minima gives the green points at left. Coordinates here are logarithmic.
  for(const [j,sites] of isoSlices.entries()){
    const pts=sites.map(([px,py]):Point=>[1350+(px-80)*1.40,348+(py-79)*1.54]);
    const reach=mix(pts[0][0],pts.at(-1)![0],.45+.55*observations);
    const color=([P.gold,P.blue,P.purple,P.coral] as const)[j];
    through(g,pts,reach,color,iso,2.9,true);
    for(const p of pts)sample(g,...p,color,iso*ease((reach-p[0]+7)/14),3.2);
    const min=pts.reduce((l,r)=>l[1]>r[1]?l:r);
    sample(g,...min,P.green,iso*ease((observations-j*.19+.09)/.20),6.8);
  }
  write(g,'Training Tokens',1701,692,26,iso,'right');
  for(let i=1;i<=3;i++)g.line([rx-6,ry-i*unit,rx+7,ry-i*unit],P.white,1.4,.74*a);
  for(const [i,v] of residuals.entries()){
    const live=i?on(b,'prediction',38):on(b,'drift',38);
    const bx=rx+78+i*157, h=v*100*unit*live;
    g.data([bx,ry-h,67,h],P.coral,.88*live);
    write(g,i?'+2.5%':'+0.8%',bx+33,ry-h-39,28,live);
    write(g,i?'10²²':'10²¹',bx+33,ry+43,26,held);
  }
  const fix=on(b,'fix');
  g.glass([1282,744,431,70],P.green,fix);
  write(g,'μP',1322,779,31,on(b,'muP'),'left');
  write(g,'+   AdamH',1490,779,31,on(b,'swap'),'left');
  const clean=on(b,'boundary');
  write(g,'Marin 开源公开翻车实录 · Marin Publishes Real Miss',218,81,31,on(b,'marin')*until(b,'boundary'),'left');
  write(g,'10²⁰ 算力内曲线极美 · Clean Trend ≤ 10²⁰ FLOPs',215,813,33,clean*until(b,'drift'),'left');
  write(g,'外推大模型偏离并崩盘 · Held-Out Run Diverges',215,813,32,on(b,'diverge'),'left');
  write(g,'Cautious AdamC',rx+36,269,26,on(b,'cautious')*until(b,'held'),'left');
  write(g,'η ∝ √batch',1705,750,28,on(b,'batch')*until(b,'held'),'right',P.white,'formula');
  credit(g,'Held et al., 2025 · Marin',on(b,'author'));
}
