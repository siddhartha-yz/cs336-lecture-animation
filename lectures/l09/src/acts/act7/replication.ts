import {Clock, Stage, P, axes, cite, clamp, contact, curve, ease, labelBox, legend, mix, on,
  point, ring, star, travel, type, until, type Box, type Point} from './canvas';
import {paperContours, paperRuns} from './measurements';

// Pearce & Song, eqs. 14–16. The input is log(non-embedding parameters).
// Both ledgers use 6ND; excluding embeddings changes the compute coordinate as well.
const alpha=.3478, beta=.3658, A=482.01, B=2085.43, floorLoss=1.8172;
function optimalTotal(logC:number) {
  return (Math.log10(alpha*A/(beta*B)) + beta*(logC-Math.log10(6)))/(alpha+beta);
}
function nonEmbedding(logN:number):number {
  const n=10**logN, emb=47491*Math.cbrt(n);
  return Math.log10(6*n)+(Math.log10(beta*B/(alpha*A))-Math.log10(n+emb/3)
    +(1+alpha)*Math.log10(n+emb))/beta;
}
function loss(n:number,d:number) {return floorLoss+A/n**alpha+B/d**beta;}

export function simulation(g:Stage,b:Clock) {
  const left:Box=[239,286,654,400], right:Box=[1036,270,625,409];
  axes(g,left); axes(g,right);
  const logLo=Math.log10(790),logHi=Math.log10(1.58e9);
  const c0=nonEmbedding(logLo),c1=nonEmbedding(logHi);
  const fullCost=(logN:number)=>nonEmbedding(logN)+Math.log10(1+47491*10**(-2*logN/3));
  const loTotal=fullCost(logLo),hiTotal=fullCost(logHi);
  const base=(logC:number):Point=>[257+(logC-14)/16*611,664-(optimalTotal(logC)-5)/9*355];
  type(g,'log N*',239,251,30,1,'left');
  type(g,'log Compute C',891,729,28,1,'right');
  const synth=.25*on(b,'open',45)+.75*on(b,'formula',50);
  curve(g,u=>base(14+16*u),P.green,1,synth,true,3.6);
  const broad=on(b,'world');
  type(g,'Chinchilla frontier',264,317,28,broad,'left');
  const zoom=on(b,'zoom',52);
  const [windowLeft,windowBottom]=base(loTotal),[windowRight,windowTop]=base(hiTotal);
  const zoomBox:Box=[windowLeft-10,windowTop-20,windowRight-windowLeft+20,windowBottom-windowTop+40];
  g.rect(zoomBox,P.gold,2.5,zoom,true);
  g.path([[windowRight+10,windowTop-20],[windowRight+68,467],[940,467],[1011,403]],P.gold,1.7,zoom*.84,true,true);
  type(g,'Kaplan low-compute window',244,775,26,zoom,'left');
  labelBox(g,[231,140,744,77],P.purple,'0 New GPU Runs · Pure Simulation',36,on(b,'zero'));
  const old=until(b,'zoom'), miniature=(.46*on(b,'open',55)+.54*on(b,'simulate',43))*old;
  type(g,'Loss L',1037,215,29,old,'left');
  type(g,'Training compute',1657,728,27,old,'right');
  // Generated training trajectories are continuous lines. The original fit supplies the
  // loss floor and both diminishing terms; there are no markers masquerading as runs.
  for(const [i,logN] of [5.7,6.2,6.7,7.2,7.7].entries()){
    const n=10**logN;
    curve(g,u=>{
      const c=10**mix(16,20,u), v=loss(n,c/(6*n));
      return [1054+578*u,650-(v-3)*38] as Point;
    },i===2?P.lightCyan:P.purple,(i===2?.92:.53)*miniature,1,false,2.5);
  }
  // Read the small window in its own units. Remove the old labels before changing ledgers.
  const oldN=zoom*until(b,'nonemb'), newN=on(b,'nonemb');
  type(g,'log Total N',1036,215,29,oldN,'left');
  type(g,'log Non-Embedding N',1036,215,29,newN,'left');
  type(g,'log Total C',1660,718,27,oldN,'right');
  type(g,'log Non-Embedding C',1660,718,27,newN,'right');
  const raw=(u:number):Point=>{
    const c=mix(loTotal,hiTotal,u);
    return [1055+576*u,644-302*(optimalTotal(c)-optimalTotal(loTotal))/(optimalTotal(hiTotal)-optimalTotal(loTotal))];
  };
  curve(g,raw,P.green,oldN,1,true,3.2);
  const plot=(logC:number,logN:number):Point=>[1055+576*(logC-c0)/(c1-c0),647-319*(logN-logLo)/(logHi-logLo)];
  const actual=(u:number):Point=>{const n=mix(logLo,logHi,u);return plot(nonEmbedding(n),n);};
  curve(g,actual,P.purple,newN,newN,false,3.5);
  const tangent=on(b,'low',28)*until(b,'recover',33);
  const pos=.14+.31*travel(b,'low','bend')+.28*travel(b,'bend','recover');
  const mid=actual(pos),before=actual(pos-.001),after=actual(pos+.001);
  const dx=(after[0]-before[0])*40,dy=(after[1]-before[1])*40;
  g.line([mid[0]-dx,mid[1]-dy,mid[0]+dx,mid[1]+dy],P.lightCyan,2.3,tangent,false,true);
  ring(g,...mid,8.5,P.lightCyan,tangent,1.7);
  const fit=on(b,'refit',65);
  curve(g,u=>{const n=mix(3.72,8.48,u);return plot(nonEmbedding(6)+(n-6)/.78,n);},
    P.gold,fit,fit,true,3.2);
  type(g,'Local fit  a ≈ 0.78',1082,143,32,on(b,'recover'),'left');
  type(g,'Kaplan  0.73',1662,167,28,on(b,'kaplan'),'right');
  contact(g,1040,769,86,on(b,'switch'),P.gold,zoom);
  type(g,'Total N → Non-Embedding N',1154,768,27,zoom,'left');
  cite(g,'Pearce & Song, 2024',on(b,'author'));
  legend(g,b,[['open','零重训纯数学仿真 · Zero-Training Simulation'],
    ['zoom','小算力窗放大非线性 · Low-C Window Amplifies'],['nonemb','坐标变换复原分歧 · Coordinate Shift Effect']]);
}

// Same normalized vector plane for the question thumbnail and the paper reveal.
const mini:Box=[852,453,216,142];
const paper:Box=[228,193,841,554];
const logMinC=18,logRangeC=4.24,logMinN=7.65,logRangeN=2.69;
function inkXY(box:Box,run:readonly number[]):Point {
  return [box[0]+box[2]*(Math.log10(run[0])-logMinC)/logRangeC,
    box[1]+box[3]*(1-(Math.log10(run[1])-logMinN)/logRangeN)];
}
// A quantized key in the film palette retains the order of the logarithmic loss scale.
// The numerical readout uses the original SVG color measurements, before palette mapping.
const lossInks=[P.purple,P.blue,P.cyan,P.green,P.gold,P.orange,P.coral,P.magenta];
function inkFor(value:number) {
  const fraction=clamp(Math.log(value/2)/Math.log(5/2));
  return lossInks[Math.min(lossInks.length-1, Math.floor(fraction*lossInks.length))];
}
function dataPlane(box:Box):Box {
  const [x,y,w,h]=box;
  return [x+w*.118,y+h*.16,w*.665,h*.545];
}
function contours(g:Stage, [x,y,w,h]:Box, a:number, compact=false) {
  if(a<=0)return;
  paperContours.forEach((contour,i)=>{
    if(compact&&i%3!==0)return;
    const points=contour.map(([u,v]):Point=>[x+w*u,y+h*v]);
    g.path(points,compact?P.lightCyan:P.bg,compact?.8:1.4,a,true);
  });
}
function thumbnail(g:Stage,bounds:Box,a:number) {
  g.rect(bounds,P.lightCyan,1.8,a,true);
  const region=dataPlane(bounds);
  axes(g,region,a,P.lightCyan);
  contours(g,region,.64*a,true);
  for(let i=0;i<paperRuns.length;i+=5) {
    const [x,y]=inkXY(region,paperRuns[i]);
    g.dot(x,y,1.6,inkFor(paperRuns[i][2]),.90*a,true);
  }
}

export function mystery(g:Stage,b:Clock) {
  const shrink=on(b,'shape',58), labels=until(b,'shape');
  const graph:Box=[mix(921,1268,shrink),mix(224,216,shrink),mix(743,391,shrink),mix(476,152,shrink)];
  const [x,y,w,h]=graph;
  axes(g,graph);
  type(g,'D / N',x,y-46,30,1,'left');
  type(g,'Compute C',x+w,y+h+35,26,labels+on(b,'wrong'),'right');
  const baseline=y+h*.78, xLeft=x+20, span=w-42;
  g.line([xLeft,baseline,x+w-11,baseline],P.green,2.6,.85,false,true,true);
  type(g,'20 : 1',xLeft+6,baseline+37,25,labels,'left');
  const drift=on(b,'drift'), dist=travel(b,'tokens','near');
  curve(g,u=>[xLeft+span*u,baseline-h*.64*(Math.exp(1.34*u)-1)/(Math.exp(1.34)-1)],
    P.orange,drift,dist,false,3.8);
  type(g,'D/N ∝ C⁰·⁰⁸',x+w-8,y-43,33,drift*labels,'right');
  const titleY=mix(213,197,shrink), left=239;
  type(g,'Allocation exponents',left,titleY,35,1,'left');
  const exponentRows=[
    {name:'Methods I / II',value:'≈ 0.50 / 0.50',a:on(b,'pair'),color:P.green},
    {name:'Method III',value:'0.46 / 0.54',a:on(b,'dataExp'),color:P.orange},
  ];
  exponentRows.forEach((r,i)=>{
    const yy=mix(314+i*112,272+i*83,shrink);
    g.glass([left,yy-36,264,72],r.color,.63+.37*r.a);
    type(g,r.name,left+132,yy,29,1);
    type(g,r.value,541,yy,35,r.a,'left');
    if(i===1)type(g,'0.46',541,yy,35,on(b,'modelExp')*until(b,'dataExp'),'left');
  });
  type(g,'0.54 − 0.46 = +0.08',241,568,44,drift*labels,'left');
  const intro=on(b,'wrong'), right=on(b,'underfit');
  labelBox(g,[232,465,477,92],P.purple,'Wrong Surface Shape?',32,intro);
  labelBox(g,[1211,465,477,92],P.coral,'Underfitted Regression?',32,right);
  thumbnail(g,mini,on(b,'paper'));
  for(const [cx,s,cue] of [[478,'No Raw Logs','logs'],[1447,'No Fitting Code','code']] as const) {
    const a=on(b,cue,19);
    g.rect([cx-177,651,354,71],P.coral,2,shrink*.52,true);
    g.glass([cx-177,651,354,71],P.coral,a);
    g.line([cx-147,676,cx-126,697],P.coral,3,a);
    g.line([cx-126,676,cx-147,697],P.coral,3,a);
    type(g,s,cx+16,686,28,a);
  }
  // Keep the entire bottom center open for the shared post-speech countdown at (960,831).
  legend(g,b,[['open','+0.08 指数裂痕 · +0.08 Drift in D/N'],
    ['shape','公式错还是欠拟合？ · Shape vs Underfit?'],['paper','无日志无代码咋验？ · Test From Paper Plots?']],233,113);
}

const selected=[47,88,125,137,203];
const scans=[['vectors','compute'],['position','color'],['lock','form'],['coeff','regression']] as const;
function lossSurface(u:number,v:number):Point {
  const n=10**mix(7.6,10.35,u), d=10**mix(8,12,v);
  const z=(loss(n,d)-2)/2.65;
  return [1134+372*u+138*v,557+47*u-125*v-160*z];
}
function inSurface(run:readonly number[]):Point {
  const d=run[0]/(6*run[1]), p=lossSurface((Math.log10(run[1])-7.6)/2.75,(Math.log10(d)-8)/4);
  return [p[0],p[1]-160*(run[2]-loss(run[1],d))/2.65];
}
function readout(g:Stage,x:number,y:number,axis:string,value:string,a:number,ink:string) {
  type(g,axis,x,y,24,a,'left');
  type(g,value,x,y+43,30,a,'left','number',ink);
}
function sci(number:number) {
  const [mantissa,power]=number.toExponential(1).split('e');
  const supers='⁰¹²³⁴⁵⁶⁷⁸⁹';
  return mantissa+'×10'+[...String(Number(power))].map(d=>supers[Number(d)]).join('');
}

export function recover(g:Stage,b:Clock) {
  const open=on(b,'open',65);
  const box=mini.map((v,i)=>mix(v,paper[i],open)) as Box;
  const paperAlpha=ease((b.remaining-1)/24);
  thumbnail(g,mini,(1-open)*paperAlpha);
  g.paper(box,open*paperAlpha);
  const region=dataPlane(box), [x,y,w,h]=region;
  const ink=open*paperAlpha;
  axes(g,region,ink,P.bg);
  contours(g,region,ink*.46*until(b,'extract',43));
  for(const [i,run] of paperRuns.entries()){
    const [px,py]=inkXY(region,run);
    const r=mix(1.45,5.1,open);
    // Use small single-ink centers on paper, as in the source scatter, and keep
    // the original dot ordering where several runs project to nearby coordinates.
    g.dot(px,py,r,P.bg,ink*(i%5===0?.76:.66),true);
    g.dot(px,py,r-.85,inkFor(run[2]),ink*.92,true);
  }
  const print=on(b,'open',78)*paperAlpha;
  if(open>.01){
    const a=print*ease((open-.8)/.2);
    type(g,'Model size N',x,y-32,26,a,'left','formula',P.bg);
    type(g,'Training FLOPs C',x+w*.46,y+h+88,26,a,'center','formula',P.bg);
    for(const [power,mark] of [[19,'10¹⁹'],[20,'10²⁰'],[21,'10²¹'],[22,'10²²']] as const) {
      const px=x+w*(power-logMinC)/logRangeC;
      g.line([px,y+h,px,y+h+7],P.bg,1.2,a);
      type(g,mark,px,y+h+40,21,a,'center','number',P.bg);
    }
    for(const [power,mark] of [[8,'10⁸'],[9,'10⁹'],[10,'10¹⁰']] as const){
      const py=y+h*(1-(power-logMinN)/logRangeN);
      type(g,mark,x-23,py,21,a,'right','number',P.bg);
    }
    const kx=x+w+45,ky=y+18,kh=h-36;
    for(let j=0;j<lossInks.length;j++) g.data([kx,ky+(7-j)*kh/8,24,kh/8],lossInks[j],.90*a);
    type(g,'Loss L',kx+12,ky-43,24,a,'center','formula',P.bg);
    type(g,'5.0',kx+47,ky+10,22,a,'left','number',P.bg);
    type(g,'2.0',kx+47,ky+kh-10,22,a,'left','number',P.bg);
    cite(g,'Besiroglu et al., 2024 · Epoch AI',a,box[0]+box[2]-31,box[1]+box[3]-35,P.bg);
  }
  const scan=on(b,'extract');
  const dot=selected.map(i=>inkXY(region,paperRuns[i]));
  const [cx,cy]=scans.reduce<Point>((p,[start,end],i)=>{
    const t=travel(b,start,end);
    return [mix(p[0],dot[i+1][0],t),mix(p[1],dot[i+1][1],t)];
  },dot[0]);
  for(const s of [-1,1]) {
    const clipX=(dx:number)=>Math.min(x+w-4,Math.max(x+4,cx+dx));
    const clipY=(dy:number)=>Math.min(y+h-4,Math.max(y+4,cy+dy));
    g.line([clipX(s*10),cy,clipX(s*28),cy],P.bg,2.3,scan*ink);
    g.line([cx,clipY(s*10),cx,clipY(s*28)],P.bg,2.3,scan*ink);
  }
  ring(g,cx,cy,11,P.bg,scan*ink,1.5);
  const surface=on(b,'epoch',46);
  for(let j=0;j<=9;j++){
    const v=j/9, edge=j===0||j===9;
    curve(g,u=>lossSurface(u,v),P.cyan, surface*(edge?.87:.45),1,false,edge?2.3:1.25,28);
    curve(g,u=>lossSurface(v,u),P.lightCyan,surface*(edge?.87:.47),1,false,edge?2.3:1.25,28);
  }
  const lock=on(b,'lock'),coeff=on(b,'coeff');
  const form=.73+.27*lock;
  type(g,'L(N,D) = E +',1116,225,36,form,'left');
  for(const [cx,coefficient,variable,exponent] of [[1451,'A','N','α'],[1624,'B','D','β']] as const){
    type(g,coefficient,cx,183,32,form);
    g.line([cx-48,224,cx+48,224],P.white,1.7,form,false,true);
    // The bundled faces have no superscript beta; typeset both powers with the same metrics.
    type(g,variable,cx-7,271,32,form);
    type(g,exponent,cx+16,255,20,form);
  }
  type(g,'+',1538,224,32,form);
  for(const [i,n] of selected.entries()){
    const arrived=i===0?'extract':scans[i-1][1];
    const a=on(b,arrived,15)*(i<scans.length?until(b,scans[i][0],15):1);
    const row=paperRuns[n];
    readout(g,1132,581,'C',sci(row[0]),a*on(b,'compute'),P.white);
    readout(g,1336,581,'N',sci(row[1]),a*on(b,'params'),P.white);
    const lossRead=a*on(b,'loss');
    readout(g,1533,581,'L',row[2].toFixed(2),lossRead,P.white);
    g.data([1640,616,20,17],inkFor(row[2]),.88*lossRead);
    const [px,py]=inSurface(row);
    point(g,px,py,6.6,inkFor(row[2]),a);
  }
  const connector=on(b,'compute');
  g.line([1081,465,1122,465],P.gold,2.2,connector,true,true);
  for(const [i,s] of ['E','A','α','B','β'].entries())
    labelBox(g,[1132+i*110,675,84,68],P.gold,s,27,coeff);
  type(g,'Zero New LLM Runs Needed',1406,779,28,on(b,'noRuns'));
  legend(g,b,[['open','矢量图油墨反向取点 · Digitized From Paper Ink'],
    ['compute','坐标定规模色标定损 · Pos → (C,N), Color → L'],['lock','锁死公式重跑回归 · Fixed Form, Fresh Fit']]);
}

// Fig. 3 compares observed minus predicted loss. Bin the 240 fit observations
// by observed loss, then draw paired medians and interquartile ranges on identical scales.
const fitRuns=paperRuns.slice(5).sort((a,b)=>a[2]-b[2]);
const residualBins=Array.from({length:20},(_,i)=>[false,true].map(refit=>{
  const errors=fitRuns.slice(i*12,(i+1)*12).map(([c,n,l])=>{
    const d=c/(6*n);
    return l-(refit?loss(n,d):1.69+406.4/n**.34+410.7/d**.28);
  }).sort((a,b)=>a-b);
  const quantile=(q:number)=>{const k=11*q,j=Math.floor(k);return mix(errors[j],errors[j+1],k-j);};
  return [quantile(.25),quantile(.5),quantile(.75)];
}));
export function refitted(g:Stage,b:Clock) {
  const old=on(b,'verdict'),fresh=on(b,'regression',50);
  type(g,'Residual  L − Lfit',231,142,37,1,'left');
  type(g,'12 runs / bin',882,146,25,1,'right');
  const y0=308,y1=532, start=255,step=31;
  const reading=on(b,'recovered')*until(b,'published');
  const cursor=start+9+19*step*travel(b,'recovered','residuals');
  for(const [index,base] of [y0,y1].entries()){
    g.line([233,base,898,base],P.white,1.8,.9,false,true);
    type(g,'0',209,base,25,1,'right','number');
    type(g,index?'Epoch AI Refit':'Published Coefficients',244,base-69,31,1,'left');
    for(const [i,pair] of residualBins.entries()){
      const [low,mid,high]=pair[index], show=index?fresh:old, x=start+i*step;
      const color=index?P.green:P.coral, scale=1330*show;
      g.line([x+9,base-low*scale,x+9,base-high*scale],color,2.2,show,false,true);
      g.data([x,base+Math.min(0,-mid*scale),18,Math.abs(mid*scale)],color,.89*show);
    }
    g.line([cursor,base+34,cursor,base+58],P.gold,2.2,reading,false,true);
  }
  const flags=on(b,'early'),round=on(b,'round');
  type(g,'Early stop',249,688,29,flags,'left');
  type(g,'β: 0.2849 → 0.28',505,688,29,round,'left');
  g.data([249,746,27,18],P.cyan,.86);
  type(g,'Median',303,755,25,1,'left');
  g.line([515,742,515,768],P.lightCyan,2.4,1,false,true);
  for(const yy of [742,768])g.line([507,yy,523,yy],P.lightCyan,2,1,false,true);
  type(g,'Middle 50%',550,755,25,1,'left');
  const box:Box=[1038,229,634,423]; axes(g,box);
  type(g,'Tokens / parameter',1038,165,34,1,'left'); type(g,'Training compute C',1668,703,26,1,'right');
  // Digitized policy lines of Besiroglu et al. Fig. 5. A star is the actual
  // 70B / 1.4T training configuration. The refit passes close to it, not exactly through it.
  const logC=(u:number)=>18+6.74*u, x=(u:number)=>1059+587*u;
  const y=(ratio:number)=>612-305*(Math.log10(ratio)-1);
  const oldRatio=(c:number)=>20.6*10**(.091*(c-18));
  const newRatio=(c:number)=>25.7*10**(-.0252*(c-18));
  const guide=on(b,'published'), trace=on(b,'optimize',100), scale=on(b,'scale');
  const budget=(Math.log10(5.88e23)-18)/6.74;
  g.line([1052,y(20),1665,y(20)],P.green,2.1,.7,false,true,true);
  curve(g,u=>[x(u),y(oldRatio(logC(u)))],P.coral,guide,guide,true,3.3);
  curve(g,u=>[x(u),y(newRatio(logC(u)))],P.gold,trace,trace,false,3.8);
  g.line([x(budget),y(oldRatio(logC(budget)))+18,x(budget),y(20)-21],P.white,1.6,scale*.65,false,true,true);
  star(g,x(budget),y(20),12,P.gold,on(b,'twenty'));
  type(g,'~70',x(budget)-27,y(oldRatio(logC(budget)))-37,32,guide,'right');
  type(g,'~20 tokens / param',x(budget)-31,y(20)+57,27,on(b,'twenty'),'right');
  type(g,'Not a Rigid Universal Constant',1038,771,26,on(b,'constant'),'left');
  cite(g,'Besiroglu et al., 2024');
  legend(g,b,[['open','重拟合残差骤降 · Much Lower Residuals'],
    ['optimizer','排查提前停机与舍入 · Early Stop & Rounding'],['back','方法三回归 20:1 · Method 3 Rejoins ~20:1']]);
}
