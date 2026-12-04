import {Clock, Stage, P, axes, clamp, ease, enter, glass, ink, line, mix, ring, sample, span,
  stroke, until, type Ink, type Point} from './canvas';
import {capability, compute, dataset, largeModel, parameters} from './measurements';

const decades:Record<number,string>={[-8]:'10⁻⁸',[-6]:'10⁻⁶',[-4]:'10⁻⁴',[-2]:'10⁻²',
  4:'10⁴',6:'10⁶',8:'10⁸',9:'10⁹'};

function lossPoints(g:Stage, series:Point[], color:Ink, left:number, right:number, top:number,
    bottom:number, low:number, high:number, portion:number, a:number) {
  if (a<=0) return;
  const first=series[0][0], last=series[series.length-1][0];
  const pos=([x,y]:Point):Point=>[mix(left,right,Math.log(x/first)/Math.log(last/first)),
    mix(bottom,top,Math.log(y/low)/Math.log(high/low))];
  const points=series.map(pos);
  for (let i=0; i<points.length; i++) {
    const [x,y]=points[i], u=(x-left)/(right-left);
    sample(g,x,y,color,a*ease((portion-u+.07)/.07));
    if (i+1===points.length) continue;
    const [nx,ny]=points[i+1], local=clamp((left+(right-left)*portion-x)/(nx-x));
    if (local>0) line(g,[x,y],[mix(x,nx,local),mix(y,ny,local)],color,a,3.2);
  }
}

export function resources(g:Stage,b:Clock) {
  // These are the physical axes at the Act 1 handoff. Retire the units before
  // changing the measurement. Only the plotting window changes width.
  const first=enter(b,'open'), split=span(b,'downstream','computeEnd');
  const L=220, R=mix(1695,957,split), B=743, T=239;
  axes(g,L,T,R,B);
  ink(g,'log Error',L,174,37,until(b,'modern'));
  ink(g,'log Test Loss',L,174,39,enter(b,'modern'));
  const yt=(v:number)=>mix(B-37,T+18,Math.log(v/2)/Math.log(7/2));
  for (const v of [2,3,4,5,6,7]) {
    const y=yt(v); line(g,[L-8,y],[L,y],P.axis,first,1.4);
    ink(g,String(v),L-30,y,23,first,'right');
  }
  ink(g,'log n',R,797,32,until(b,'startData'),'right');
  const states=[
    {label:'log Dataset D',points:dataset,color:P.green,a:enter(b,'startData')*until(b,'compute'),p:span(b,'data','simple')},
    {label:'log Compute C',points:compute,color:P.cyan,a:enter(b,'compute',10)*until(b,'dataset',10),p:enter(b,'compute',17)},
    {label:'log Dataset D',points:dataset,color:P.green,a:enter(b,'dataset',12)*until(b,'params',12),p:enter(b,'dataset',21)},
    {label:'log Parameters N',points:parameters,color:P.gold,a:enter(b,'params',19),p:enter(b,'params',26)},
  ];
  for (const s of states) {
    lossPoints(g,s.points,s.color,L+40,R-37,T+18,B-37,2,7,s.p,s.a);
    ink(g,s.label,R,842,33,s.a,'right');
    // Tick spacing follows decades for the current resource.
    for (let d=Math.ceil(Math.log10(s.points[0][0])); 10**d<s.points.at(-1)![0]; d++){
      const x=mix(L+40,R-37,Math.log(10**d/s.points[0][0])/Math.log(s.points.at(-1)![0]/s.points[0][0]));
      line(g,[x,B],[x,B+10],s.color,s.a,1.6);
      if(decades[d])ink(g,decades[d],x,B+47,23,s.a,'center');
    }
  }
  // A tangent of the old construction supplies an initial reading before the first observations arrive.
  stroke(g,t=>[L+52+(R-L-116)*t,300+313*t],P.gold,first*until(b,'data'),0,enter(b,'modern',68),3);
  ink(g,'三类对数资源轴 · Log C / D / N vs Loss',L,105,32,enter(b,'scaling'), 'left',P.white,'anchor');

  const x=1034,w=678, up=enter(b,'downstream',35), down=enter(b,'forecast',38);
  const panel=(y:number,c:Ink,a:number) => {
    glass(g,[x,y,w,251],c,a);
    axes(g,x+49,y+85,x+w-44,y+174,a);
  };
  panel(187,P.purple,up);
  ink(g,'下游 Sigmoid 曲线 · Downstream Sigmoid',x+30,226,27,up,'left',P.white,'anchor');
  ink(g,'Downstream Accuracy',x+79,272,21,up);
  const sigmoid=(t:number):Point=>[x+74+524*t,367-86/(1+Math.exp(6.11-2*(4.8*t-.5)))];
  stroke(g,sigmoid,P.purple,up,0,span(b,'sigmoid','computeEnd'),3.8);
  ink(g,'log Compute',x+w-39,397,22,up,'right');
  panel(478,P.orange,down);
  ink(g,'日历能力上包络 · Date Capability Frontier',x+30,512,26,down,'left',P.white,'anchor');
  ink(g,'Best ECI',x+79,563,22,down);
  const progress=span(b,'calendar','envelope'), at=(p:Point):Point=>[x+77+463*p[0],650-97*p[1]];
  for (let i=1; i<capability.length; i++) {
    const [u,v]=capability[i-1], [t,h]=capability[i];
    const k=clamp((progress-u)/Math.max(.001,t-u));
    if(k>0) line(g,at([u,v]),at([mix(u,t,k),mix(v,h,k)]),P.orange,down,3.3);
  }
  line(g,at([1,1]),[x+603,541],P.orange,enter(b,'frontier')*ease((progress-.91)/.09),2.5,true);
  ink(g,'Calendar Date',x+w-39,689,22,down,'right');
  for(const [u,label] of [[.04,'2023'],[.75,'2025']] as const){
    const xx=x+77+463*u;
    line(g,[xx,652],[xx,658],P.axis,down,1.3);
    ink(g,label,xx,690,21,down,'center');
  }
  const sweep=span(b,'regularity','resources'), f=parameters[parameters.length-1];
  const px=mix(L+40,R-37,sweep);
  const py=yt(Math.exp(mix(Math.log(parameters[0][1]),Math.log(f[1]),sweep)));
  ring(g,px,py,14,P.gold,enter(b,'regularity'));
}

export function distribution(g:Stage,b:Clock) {
  const open=enter(b,'open'), fix=enter(b,'fix'), draw=span(b,'draw','single');
  const feed=span(b,'feed','down');
  // The test branch never passes through the expanding tape or changes its contents.
  glass(g,[215,200,480,114],P.cyan,open);
  ink(g,'Single Data Distribution P(x)',455,251,29,open,'center');
  ink(g,'单分布同源抽样 · Single Distribution',215,143,31,open,'left',P.white,'anchor');
  line(g,[695,255],[1234,255],P.cyan,open,2.2);
  glass(g,[1234,198,466,114],P.coral,open);
  ink(g,'Held-Out Test Set',1447,254,31,open,'center');
  const lock=enter(b,'fix');
  stroke(g,t=>[1626+15*Math.cos(Math.PI*(1+t)),249+18*Math.sin(Math.PI*(1+t))],P.white,lock,0,1,2.6);
  g.rect([1607,249,38,25],P.white,2.4,lock,true);
  line(g,[283,315],[283,386],P.cyan,open,2);
  ink(g,'Training Samples D',226,427,30,open);
  const modelX=771, modelY=364;
  glass(g,[modelX,modelY,266,370],P.gold,open);
  ink(g,'Overparameterized',904,414,24,fix,'center');
  ink(g,'Model',904,457,27,fix,'center');
  ink(g,'N ≫ D',904,524,47,enter(b,'larger'),'center');
  for(let j=0;j<5;j++){
    const y=599+19*j;
    line(g,[815,y],[993,y],P.gold,.78*open,2);
    for(let k=0;k<5;k++) g.dot(825+39*k,y,3.3,P.white,fix);
  }
  ink(g,'Capacity Not Bottleneck',904,773,25,enter(b,'capacity'),'center');
  ink(g,'固定超大模型容量 · Fixed Huge Model',904,832,28,enter(b,'model')*until(b,'feed'),'center',P.white,'anchor');

  const seq=['D₁','D₂','D₃','D₄'], four=largeModel.slice(1,5);
  for(let j=0;j<4;j++) {
    const y=480+j*73, a=clamp(.23*open+.77*ease((draw-j*.17)/.48));
    ink(g,seq[j],265,y+13,29,a,'right');
    const width=355*four[j][0]/four[3][0], run=ease((draw-.16*j)/.43);
    line(g,[298,y+27],[683,y+27],P.axis,.83*open,1.4);
    if(run>0)g.data([298,y,width*run,18],P.green,.86*a);
    const travel=ease((feed-.18*j)/.40);
    if(travel>0&&travel<1) sample(g,mix(298+width,modelX-12,travel),y+9,P.green,Math.sin(Math.PI*travel),5.7);
  }
  const l=1141,r=1698,top=391,base=727;
  axes(g,l,top,r,base,open);
  ink(g,'Test Error',l,354,30,open);
  ink(g,'Dataset Size D',r,813,27,open,'right');
  ink(g,'样本驱动单调降错 · Monotone Error Drop',r,865,24,enter(b,'steady'),'right',P.white,'anchor');
  const release=['draw','feed','same','steady'];
  four.forEach(([d,e],j)=>{
    const a=enter(b,release[j],29), x=l+53+(d-four[0][0])/(four[3][0]-four[0][0])*454;
    const y=base-42-(e-four[3][1])/(four[0][1]-four[3][1])*216;
    sample(g,x,y-15*(1-a),P.cyan,a,8);
    line(g,[x,base],[x,base+8],P.axis,open,1.4);
    ink(g,seq[j],x,base+39,23,a,'center');
  });
}
