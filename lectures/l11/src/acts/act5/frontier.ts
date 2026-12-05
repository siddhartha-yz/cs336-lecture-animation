import {axes, check, Clock, credit, ease, mix, on, P, pointAt, sample, span, Stage,
  through, until, write, type Point} from './chalk';
import {raceAtEqualLoss} from './benchmarks';
import {muonEfficiency} from './scale';

// A single head with three query peaks. QK-Clip rescales the head's logits as a
// group; applying min(score, threshold) independently would distort their relative sizes.
const headLogit=(t:number)=>.22+.06*Math.sin(17*t)+.045*Math.sin(39*t)
  +.69*Math.exp(-((t-.25)**2)/.0041)+1.31*Math.exp(-((t-.55)**2)/.0024)
  +.86*Math.exp(-((t-.82)**2)/.0032);
const maxLogit=Math.max(...Array.from({length:1201},(_,i)=>headLogit(i/1200)));
const threshold=.80;
function headTrace(g:Stage,x:number,y:number,w:number,h:number,attenuation:number,alpha:number,
    reach=1,dashed=false) {
  if(alpha<=0||reach<=0)return;
  const pts:Point[]=[];
  for(let i=0;i<=112;i++){
    const t=reach*i/112;
    pts.push([x+t*w,y-h*headLogit(t)*attenuation]);
  }
  g.path(pts,dashed?P.coral:P.green,dashed?2.3:3.8,alpha,true,dashed);
}

export function kimi(g:Stage,b:Clock) {
  const a=on(b,'open'), first=on(b,'first'), mid=on(b,'wen'), k2=on(b,'kimi');
  const y=701, stations=[411,921,1449];
  g.line([215,y,1704,y],P.white,2,.76*a,true,true);
  for(const [i,x] of stations.entries()){
    g.line([x,y-49,x,y+13],P.white,1.8,.72*a,false,true);
    g.dot(x,y,9,P.white,a,true);
    g.dot(x,y,7,[P.purple,P.gold,P.green][i],a,true);
  }
  const travel=span(b,'history','first')+span(b,'first','wen')+span(b,'wen','flagship');
  const pen=travel<1?mix(215,stations[0],travel):travel<2?mix(stations[0],stations[1],travel-1):mix(stations[1],stations[2],travel-2);
  g.line([215,y,pen,y],P.lightCyan,3.2,a,false,true);
  sample(g,pen,y,P.lightCyan,a,6);
  for(const [i,[l,r]] of [[220,611],[716,1114],[1234,1701]].entries()){
    axes(g,l,204,r,561,i===2?on(b,'turn'):a);
  }
  // The polar update from the preceding scene has a known geometry but an open frontier outcome.
  const pending=a*until(b,'turn');
  write(g,'U Vᵀ',1461,249,47,pending,'center',P.white,'formula');
  g.line([1262,502,1653,502],P.white,1.8,.70*pending,false,true);
  for(let j=0;j<4;j++)g.data([1295+j*86,407,37,95],P.gold,.85*pending);
  write(g,'Frontier Run?',1463,580,31,on(b,'fades')*until(b,'turn'));
  write(g,'Validation Loss',221,159,28,a,'left');
  write(g,'Sample Efficiency',715,159,28,mid,'left');
  write(g,'Attention Logits',1233,159,28,on(b,'guards'),'left');
  const act1=.33+.25*span(b,'open','plot')+.42*span(b,'first','win');
  for(const [i,series] of raceAtEqualLoss.entries()){
    const path=series.map(([t,loss]):Point=>[243+t*42,245+438*(4.06-loss)]);
    through(g,path,mix(path[0][0],path.at(-1)![0],act1),i?P.purple:P.cyan,a,i?4.5:3);
  }
  g.line([240,245+438*(4.06-3.5),594,245+438*(4.06-3.5)],P.gold,1.8,on(b,'win'),false,false,true);
  write(g,'nanoGPT Speedrun',411,608,29,on(b,'nano'));
  write(g,'Wall-Clock Time',411,749,25,first);
  const smooth=.23+.22*span(b,'history','verdict')+.55*span(b,'study','compute'), ix=[748,854,961,1067];
  const pts=ix.map((x,i):Point=>[x,524-(muonEfficiency[i]-1)*590]);
  g.line([738,524,1096,524],P.cyan,1.9,a,false,true,true);
  through(g,pts,mix(ix[0],ix[3],smooth),P.gold,a*.8,4.4);
  for(const [i,p] of pts.entries())sample(g,...p,P.gold,a*ease((smooth-i/3+.09)/.12),6.7);
  write(g,'Wen et al.',922,608,31,mid);
  write(g,'Model Size',922,749,25,mid);
  // The beacon is the completed training node. Its rising edge also opens the QK scope.
  const light=span(b,'moonshot','kimi'), beaconX=1193, beaconY=mix(y,205,light);
  g.data([beaconX-5,beaconY,10,y-beaconY],P.green,.89*light);
  sample(g,beaconX,beaconY,P.green,light,9);
  const spike=on(b,'guards'),guard=on(b,'clip',51);
  const xx=1260,bottom=529,width=407,h=185;
  const reach=span(b,'guards','logits');
  headTrace(g,xx,bottom,width,h,1,spike*.72,reach,true);
  headTrace(g,xx,bottom,width,h,mix(1,threshold/maxLogit,guard),k2,span(b,'kimi','tame'));
  const ty=bottom-threshold*h;
  g.line([xx-1,ty,xx+width+4,ty],P.gold,2.3,guard,false,true,true);
  write(g,'τ',1689,ty-29,27,guard,'right',P.gold,'formula');
  write(g,'MuonClip / QK-Clip',1451,608,28,guard);
  write(g,'Kimi K2',1451,748,33,k2);
  check(g,1557,748,31,on(b,'ship'),P.green);
  write(g,'剧情三段反转跌宕起伏 · Three-Act Plot Twist',216,85,33,on(b,'plot')*until(b,'muon'),'left');
  write(g,'Kimi K2 旗舰全程 Muon · Kimi K2 Flagship on Muon',1697,807,32,on(b,'muon')*until(b,'clip'),'right');
  write(g,'QK-Clip 稳压注意力尖刺 · QK-Clip Tames Logits',1697,85,33,guard,'right');
  credit(g,'Kimi Team, 2025 · Kimi K2',on(b,'moonshot'));
}

// Centerline of K2's training-loss band on lecture p.43. The blank matched-AdamW
// sheet shares both physical axes; no counterfactual curve or time ratio is available.
const k2Loss:Point[]=[[.35,1.91],[.60,1.80],[1.0,1.72],[1.5,1.67],[2,1.625],
  [3,1.57],[4,1.547],[5,1.52],[7,1.49],[9,1.476],[10.5,1.469],[12,1.434],
  [13.5,1.394],[15.5,1.343]];
function frontierPlot(g:Stage,x:number,a:number,progress:number) {
  const top=282,base=578,w=559;
  axes(g,x,top,x+w,base,a);
  const points=k2Loss.map(([t,v]):Point=>[x+13+(w-34)*t/16,base-22-(v-1.30)*354]);
  const end=mix(points[0][0],points.at(-1)![0],progress);
  through(g,points,end,P.green,a,4.8);
  for(const p of [points[0],points.at(-1)!]){
    const lit=ease((end-p[0]+4)/10);sample(g,...p,P.green,a*lit,7);
  }
  return points;
}
export function feasibility(g:Stage,b:Clock) {
  const a=on(b,'open'), ready=span(b,'ship','scale'), shown=on(b,'proven');
  const left=218,right=1006,w=698,top=180,bot=668;
  g.glass([left,top,w,bot-top],P.green,a);
  g.rect([right,top,w,bot-top],P.gold,2.4,a,true,true);
  write(g,'Kimi K2  /  Muon',left+40,top+42,39,on(b,'kimi'),'left');
  write(g,'Matched AdamW',right+40,top+42,38,on(b,'adam'),'left');
  check(g,left+w-103,top+45,49,on(b,'stable'),P.green);
  const startX=left+62, controlX=right+62;
  const lossCurve=frontierPlot(g,startX,a,.14+.86*ready);
  axes(g,controlX,282,controlX+559,578,a);
  write(g,'Loss',startX+90,303,26,a,'left');
  write(g,'Training Tokens',left+w-68,625,26,a,'right');
  write(g,'Loss',controlX+90,303,26,on(b,'massive'),'left');
  write(g,'Training Tokens',right+w-68,625,26,on(b,'tuned'),'right');
  const unknown=on(b,'unknown');
  const probe=mix(lossCurve[0][0],lossCurve.at(-1)![0],span(b,'unknown','trillion'));
  const observed=pointAt(lossCurve,probe), opposite=probe+controlX-startX;
  g.line([probe,observed[1]+10,probe,578],P.lightCyan,2,unknown,false,false,true);
  sample(g,...observed,P.green,unknown,7);
  g.line([opposite,560,opposite,582],P.gold,2.8,unknown,false,true);
  write(g,'?',right+w/2,397,80,on(b,'missing'),'center',P.gold,'question');
  write(g,'No Paired Run',right+w/2,487,31,unknown);
  const guard=on(b,'guard');
  write(g,'QK-Clip',left+w-43,top+116,31,guard,'right');
  const ticks=on(b,'trillion');
  for(let i=1;i<=5;i++)for(const x of [startX,controlX]){
    const xx=x+i*91;g.line([xx,578,xx,587],P.white,1.5,ticks);
  }
  write(g,'Frontier-Scale Pretraining',left,136,35,a,'left');
  write(g,'Equal-Scale Comparison',right,136,35,on(b,'massive'),'left');
  write(g,'证实万亿尺度稳定可行 · Viable at Frontier Scale',left,759,33,shown*until(b,'missing'),'left');
  write(g,'尚缺同等规模 AdamW 对照 · No Equal-Scale AdamW Twin',right+w,759,31,on(b,'missing')*until(b,'even'),'right');
  // A speedrun's idea reaches a real flagship: the path records a transfer of ideas, not a race.
  const relay=on(b,'small'), carry=span(b,'small','science');
  g.glass([left,705,1486,91],P.green,relay);
  const path:Point[]=[[left+39,744],[left+52,736],[left+73,756],[left+105,768],[left+134,772]];
  through(g,path,path.at(-1)![0],P.purple,relay,3.2);
  write(g,'nanoGPT',left+162,750,30,on(b,'nano'),'left');
  g.line([left+356,750,left+576,750],P.green,2.6,relay,true);
  sample(g,left+356+214*carry,750,P.gold,relay,5.4);
  write(g,'速通仍是前沿创意引擎 · Speedruns Feed Science',left+630,750,32,on(b,'ideas'),'left');
}
