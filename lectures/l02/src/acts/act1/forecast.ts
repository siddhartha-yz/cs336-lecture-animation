import {buckets, forecast, heldOut} from './marinData';
import {type Painter, type Point, Stage, clamp, ease, mix, on, between, part, ink, term, mono, line, samples, trace, P} from './marks';

const xs = (logT: number) => 235 + (logT - 8.97) * 245;
const xc = (logC: number) => 951 + (logC - 18.45) * 133;
const yl = (loss: number) => 691 - 880 * Math.log(loss / 2.2);
const colors = [P.lightCyan, P.blue, P.lightCyan, P.blue];
const curves = buckets.map(q => samples(49, u => {
  const t = mix(q.runs[0][0], q.runs[q.runs.length-1][0], u);
  const d = t - q.logT;
  return [xs(t), yl(q.loss + q.curvature[Number(d >= 0)] * d*d)];
}));
const fit: Point[] = forecast.map(([c, loss]) => [xc(c), yl(loss)]);

function axes(g: Stage, x: number, end: number, a = 1) {
  g.line([x, 703, x, 198], P.axis, 2, a, true, true);
  g.line([x, 703, end, 703], P.axis, 2, a, true, true);
  for (let i=1; i<5; ++i) line(g, x-9, 703-i*95, x, 703-i*95, P.axis, a, 1.5);
  for (let i=1; i<6; ++i) line(g, mix(x,end,i/6), 703, mix(x,end,i/6), 713, P.axis, a, 1.5);
}

export const marin: Painter = (g,b) => {
  const sweep = between(b,'open','marin'), lookup = on(b,'fit',110);
  const bound = on(b,'error',18), projection = on(b,'gpt',45);
  const [mx,my] = [xc(heldOut[0]),yl(heldOut[1])];
  const [,fy] = fit[fit.length-1];
  axes(g,208,852); axes(g,941,1720);
  term(g,'等算力','IsoFLOP curves',208,134,39,P.lightCyan);
  term(g,'预注册','Live forecast',941,134,39,P.gold);
  g.tex('\\log L',208,177,25,'formula',{color:P.white,a:1,align:'left'});
  g.tex('\\log L',941,177,25,'formula',{color:P.white,a:1,align:'left'});
  g.tex('\\log D\\;\\text{(tokens)}',850,753,30,'formula',{color:P.white,a:1,align:'right'});
  g.tex('\\log C\\;\\text{(FLOPs)}',1720,753,30,'formula',{color:P.white,a:1,align:'right'});

  const lift = between(b,'pilots','frontier');
  buckets.forEach((q,i) => {
    const a = part(sweep, i*.14, .53+i*.14);
    const u = curves[i]; trace(g,u,a,colors[i],1,3);
    for(const [t,l] of q.runs){
      const p=(t-q.runs[0][0])/(q.runs[q.runs.length-1][0]-q.runs[0][0]);
      g.dot(xs(t),yl(l),4.5,colors[i],clamp((a-p+.02)*15),true);
    }
    const x=xs(q.logT),y=yl(q.loss),X=xc(q.logC);
    const optimum = a*part(sweep,.18+i*.12,.39+i*.12);
    g.dot(x,y,6.2,P.gold,optimum,true);
    g.dot(X,y,6.2,P.lightCyan,optimum,true);
    // Pick the bottom of each bowl up onto the compute axis, at unchanged loss.
    const move = part(lift, i*.12, .6+i*.12);
    if (move>0 && move<1) {
      const glow=Math.sin(Math.PI*move);
      line(g,x,y,mix(x,X,move),y,P.gold,.33*glow,1.4,true);
      g.dot(mix(x,X,move),y,7,P.gold,glow,true);
    }
  });

  const aim=on(b,'marin',50);
  trace(g,fit,Math.max(.36*sweep,aim),P.gold,.92,3,true);
  if(aim>0){
    const dy = Math.abs(yl(forecast[forecast.length-1][1]-.05)-fy);
    g.rect([mx-24,fy-dy,48,2*dy],P.green,2.4,aim,true,true);
    line(g,mx-38,fy,mx-16,fy,P.green,aim,2);
    line(g,mx+16,fy,mx+38,fy,P.green,aim,2);
    line(g,mx,fy+dy+8,mx,fy+dy+28,P.green,aim,2);
  }
  const arrival = between(b,'finish','land');
  if(arrival>0){
    const y=mix(my-108,my,arrival);
    line(g,mx,y-25*(1-arrival),mx,y,P.green,.6*arrival,3);
    g.dot(mx,y,8.5,P.green,arrival,true);
  }
  ink(g,'Marin',mx-9,fy-48,31,P.green,aim,'right');
  g.tex('\\Delta L \\le 0.05',1224,259,62,'formula',{color:P.green,a:bound,align:'left'});
  term(g,'实测误差','Forecast error',1225,314,23,P.white,bound);
  // Broken axis: GPT-5 is an extrapolation, not a measured compute/loss pair.
  if(projection>0){
    const ex=1711,ey=fy+27;
    line(g,mx+28,fy+6,mix(mx+28,ex,projection),mix(fy+6,ey,projection),P.gold,projection,2.6,true);
    for(const x of [1607,1618]) line(g,x,712,x+9,694,P.white,projection,1.8);
    line(g,ex,ey+8,ex,696,P.gold,projection*.60,1.5,true);
    ink(g,'GPT-5 ?',1711,ey-51,27,P.gold,projection,'right');
  }
  // A second reading of the same plot: from fit to independent outcome.
  g.tex('L(C)',1067,297,27,'formula',{color:P.gold,a:lookup,align:'left'});
};

const webLines = ['<!doctype html>', '<html lang="en">', '<head>', '  <meta charset="utf-8" />',
  '  <title>Stanford CS336 |', '  Language Modeling from Scratch</title>'];

export const budget: Painter = (g,b) => {
  const opening=on(b,'open',65), web=on(b,'web',24), cf=on(b,'compute',25), mem=on(b,'memory',25);
  const finite=on(b,'finite',30), eq=on(b,'efficiency',34), op=on(b,'operation',32);
  // The former pair of log axes becomes a resource limit with two gauges.
  const base=687, x0=970, x1=1690;
  line(g,220,base,x1,base,P.axis,1,2);
  term(g,'有限预算','Finite resources',218,160,40,P.white,opening);
  term(g,'训练效率','Efficiency',985,161,30,P.gold,eq);
  g.tex('= \\frac{\\text{Capability}}{\\text{FLOPs} \\cdot \\text{Bytes}}',985,232,42,'formula',{color:P.white,a:eq,align:'left'});
  const scroll=between(b,'open','web');
  const streamAlpha=mix(.83,.18,Math.max(web,cf));
  webLines.forEach((v,i)=>mono(g,v,224,317+i*45-35*scroll,24,P.white,opening*streamAlpha));
  mono(g,'cs336.stanford.edu',224,627,22,P.lightCyan,opening*mix(.85,.18,web));
  for(const [i,c] of [P.gold,P.cyan].entries()){
    const x=x0+74+i*340,w=176;
    const p=i===0?cf:mem, h=367;
    g.rect([x,base-h,w,h],c,1.5,.26+.66*finite,true);
    const nr=mix(.15,.82,finite),f=nr*mix(.38,1,p);
    g.data([x,base-h*f,w,h*f],c, (.18+.82*p)*.88);
    for(let k=0;k<=4;k++) line(g,x+w+8,base-h*k/4,x+w+23,base-h*k/4,P.axis,.85,1.5);
    term(g,i?'显存':'算力',i?'HBM':'Compute',x+w/2,738,29,P.white,opening,'center');
    ink(g,i?'GB':'FLOPs',x+w/2,base-h-35,35,c,Math.max(.40*opening,p),'center');
  }
  const textA=op;
  mono(g,'y = x @ w',224,566,36,P.white,textA);
  g.tex('2 B D K',1110,792,29,'formula',{color:P.gold,a:on(b,'flops',18),align:'center'});
  g.tex('\\text{out: } B K \\cdot \\operatorname{sizeof}(\\text{dtype})',1470,792,27,'formula',{color:P.lightCyan,a:on(b,'bytes',18),align:'center'});
  // Let the gauges settle to black before the cut into the two-column ledger.
  const tail=1-ease((b.frame-(b.row.frames-27))/24);
  g.items.forEach(m=>m.a*=tail);
};
