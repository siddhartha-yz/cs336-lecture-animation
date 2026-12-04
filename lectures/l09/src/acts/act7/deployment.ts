import {Clock, Stage, P, axes, curve, ease, labelBox, legend, mix, on, point, ring,
  star, travel, type, until, cite, type Point} from './canvas';

export function serving(g:Stage,b:Clock) {
  const origin=254,span=867,base=699;
  axes(g,[origin,229,span+27,base-229]);
  type(g,'Total Compute Cost',239,168,37,1,'left');
  type(g,'Cumulative Inference Requests',1144,756,30,1,'right');
  type(g,'T + R × I',1215,172,47,1,'left');
  const intercept=on(b,'train'), demand=travel(b,'surveys','launch'), alternative=on(b,'small',49);
  const red=(u:number):Point=>[origin+span*u,654-386*u];
  const green=(u:number):Point=>[origin+span*u,533-126*u];
  const cross=(654-533)/(386-126), [xc,yc]=red(cross);
  const u=mix(.08,1,demand);
  const guide=on(b,'twist',48);
  curve(g,red,P.coral,.45*guide*(1-intercept),travel(b,'twist','production'),true,2.8);
  curve(g,green,P.green,.40*guide*(1-alternative),travel(b,'production','twenty'),true,2.8);
  curve(g,red,P.coral,intercept,u,false,4);
  point(g,...red(0),8,P.coral,intercept);
  curve(g,green,P.green,alternative,alternative,false,4.5);
  point(g,...green(0),8,P.green,alternative);
  // Compare admissible choices at one common request count. Each hatch joins
  // their two actual costs at exactly that abscissa, and starts beyond break-even.
  for(let i=1;i<=21;i++){
    const z=cross+(1-cross)*i/22;
    g.line([...green(z),...red(z)],P.green,2.2,.37*alternative*ease((alternative-z)*14),false,true);
  }
  g.line([xc,base,xc,yc],P.gold,1.8,alternative,false,true,true);
  point(g,xc,yc,9,P.gold,alternative);
  type(g,'R*',xc,base+47,30,alternative);
  const moving=on(b,'repeat')*until(b,'small',30);
  point(g,...red(u),8,P.coral,moving);
  const spanX=1196,spanW=492;
  labelBox(g,[spanX,292,spanW,78],P.coral,'Chinchilla-Optimal Larger Model',29,.65+.35*intercept);
  type(g,'Lower T   ·   higher I',spanX+23,418,30,intercept,'left');
  labelBox(g,[spanX,492,spanW,78],P.green,'Overtrained Smaller Model',31,.52+.48*alternative);
  type(g,'Higher T   ·   lower I',spanX+23,618,30,alternative,'left');
  labelBox(g,[spanX,689,spanW,72],P.gold,'Overtraining = Serving Optimum',27,on(b,'economy'));
  legend(g,b,[['open','单次训练与重复推理 · One-Time Train vs Serving'],
    ['small','较小超训模型更省 · Overtrained Small Wins'],['economy','超训即推理经济甜点 · Overtraining Is Optimal']]);
}

export function history(g:Stage,b:Clock) {
  const left=249, right=1685, y=485, logX=(v:number)=>left+733*Math.log10(v);
  const large=300/175,ratio=1400/70,xGPT=logX(large),xChin=logX(ratio);
  type(g,'Tokens per Parameter  D / N',237,103,42,1,'left');
  g.line([left,y,right,y],P.lightCyan,2.5,1,true,true);
  for(const v of [1,2,3,4,5,6,7,8,9,10,20,30,40,50,60,70,80]){
    const x=logX(v),major=[1,2,5,10,20,50].includes(v);
    g.line([x,y-(major?12:6),x,y+(major?13:6)],major?P.white:P.axis,major?2:1.3,1);
    if(major) type(g,String(v),x,y+51,25,1,'center','number');
  }
  const first=on(b,'early'),measured=on(b,'measured'), pub=on(b,'written');
  const second=on(b,'chinchilla'),twenty=on(b,'twenty');
  // The two calculation rails are connected to their respective single positions.
  // The lecturer's recollection has no pin on the measurement axis.
  g.path([[xGPT,454],[xGPT,359],[262,359]],P.cyan,2.3,.49+.51*first,true);
  g.glass([237,213,580,83],P.cyan,.55+.45*first);
  type(g,'GPT-3   (2020)',257,172,31,on(b,'gpt'),'left');
  type(g,'Training tokens / Parameters',527,254,29,until(b,'divide'));
  type(g,'D / N',527,254,39,on(b,'divide')*until(b,'tokens'));
  type(g,'300B / N',527,254,39,on(b,'tokens')*until(b,'params'));
  type(g,'300B / 175B',527,254,39,on(b,'params')*until(b,'measured'));
  type(g,'300B / 175B ≈ 1.71',527,254,39,measured);
  type(g,'Spoken ~3',xGPT+43,358,27,on(b,'spoken')*until(b,'written'),'left');
  type(g,'Written ~2   ·   Spoken ~3',xGPT+43,358,27,pub,'left');
  point(g,xGPT,y,10,P.cyan,measured);
  g.path([[xChin,y+79],[xChin,621],[977,621]],P.green,2.3,.5+.5*second,true);
  g.glass([836,668,576,77],P.green,.55+.45*second);
  type(g,'Chinchilla   (2022)',849,617,30,second,'right');
  type(g,'D / N',1124,706,36,until(b,'twenty'));
  type(g,'1.4T / 70B ≈ 20',1124,706,36,twenty);
  point(g,xChin,y,10,P.gold,twenty);
  const modern=on(b,'modern'), extension=travel(b,'modern','direction');
  g.line([xChin+22,y-37,mix(xChin+22,right,extension),y-37],P.gold,4.4,modern,true,true);
  type(g,'Modern Serving Era',right,224,35,modern,'right');
  type(g,'Heavy Overtraining',right,297,31,on(b,'overtrain'),'right');
  type(g,'+ Sparse MoE',right,357,30,on(b,'sparse'),'right');
  legend(g,b,[['open','GPT-3 严重训练不足 · GPT-3 (~1.7 / ~2)'],
    ['chinchilla','Chinchilla 20:1 里程碑 · Chinchilla (~20:1)'],
    ['modern','现代超训与稀疏 MoE · Overtraining & Sparse MoE']]);
}

// Gulrajani & Hashimoto Fig. 5, RHS, 1.6e17 non-embedding FLOPs.
// Original dot centers, normalized with x=551,696 at 1M,10M and y=41,88 at 4.6,4.4.
const diffusionPoints:Point[]=[[563,68],[587,85],[606,97],[623,104],[638,112],
  [658,118],[675,116],[694,115],[711,115],[739,99],[763,78]];
const diffusionU=diffusionPoints.map(([px,py])=>[(px-550)/232,(py-40)/110] as Point);
// Least-squares quadratic in log model size, as in the paper.
function quadratic(points:Point[]):[number,number,number] {
  const rows=[0,1,2].map(k=>[0,1,2,3].map(j=>points.reduce((sum,[x,y])=>
    sum+(j===3?y*x**k:x**(j+k)),0)));
  for(let i=0;i<3;i++){
    const p=rows[i][i];
    for(let j=i;j<4;j++)rows[i][j]/=p;
    for(let k=0;k<3;k++)if(k!==i){
      const factor=rows[k][i];
      for(let j=i;j<4;j++) rows[k][j]-=factor*rows[i][j];
    }
  }
  return [rows[2][3],rows[1][3],rows[0][3]];
}
const diffusionFit=quadratic(diffusionU);
const vertex=([a,b]:readonly number[])=>-b/(2*a);
const evaluate=([a,b,c]:readonly number[],u:number)=>(a*u+b)*u+c;
// Abnar et al., Fig. 2c, fixed C=1e20. Quadratics digitized from the fitted
// active-parameter profiles. The open and filled symbols below keep fits and runs distinct.
const sparseFits=[
  [-341.055,463.009,62.027],[-343.339,411.547,161.432],[-344.854,313.101,281.133],
];
export function isoflops(g:Stage,b:Clock) {
  const budget=on(b,'budget'),scan=travel(b,'sweep','tradeoff'),student=on(b,'student');
  const moe=on(b,'moe'), chosen=on(b,'select');
  type(g,'C fixed',239,137,42,1,'left');
  type(g,'IsoFLOPs · Always a Good Default',1680,137,37,on(b,'select'),'right');
  for(const [x,edge] of [[245,868],[1041,1664]]){
    g.line([x,194,edge,194],P.cyan,3,.65+.35*budget,false,true);
    g.line([x,186,x,206],P.cyan,2.3);g.line([edge,186,edge,206],P.cyan,2.3);
    g.data([mix(x,edge-22,scan),186,22,16],P.gold,.87*budget);
  }
  axes(g,[247,349,622,319]);axes(g,[1044,349,622,319]);
  type(g,'Validation NLL',247,294,31,1,'left'); type(g,'Pretraining loss',1044,294,31,1,'left');
  type(g,'Model size N',863,714,28,1,'right');
  type(g,'Active parameters',1662,714,28,1,'right');
  const diff=(u:number):Point=>[267+573*u,361+338*evaluate(diffusionFit,u)];
  const right=(j:number,u:number):Point=>[1064+571*u,348+(evaluate(sparseFits[j],u)-42)*.91];
  const pilot=on(b,'tool'), traced=on(b,'sweep',110), faint=.51+.17*on(b,'iso')+.32*traced;
  curve(g,diff,P.cyan,faint,1,true,3.4);
  for(const [u,v] of diffusionU){
    const a=student*ease((travel(b,'student','apple')*1.21-u)/.18);
    point(g,267+573*u,361+338*v,6.8,P.cyan,a);
  }
  [P.lightCyan,P.purple,P.green].forEach((col,i)=>{
    curve(g,u=>right(i,u),col,(i===2?.88:.48)*faint,1,true,i===2?3.5:2.35);
  });
  type(g,'C = 1.6 × 10¹⁷',864,294,25,pilot,'right');
  type(g,'C = 10²⁰',1661,294,25,moe,'right');
  type(g,'Denoising   t = 1 → 0',250,237,24,on(b,'diffusion'),'left');
  type(g,'Diffusion LMs',256,763,27,student,'left');
  type(g,'S = 0% → 95%',1054,764,27,on(b,'sparsity'),'left');
  cite(g,'Gulrajani & Hashimoto, 2023',student,869,764);
  cite(g,'Abnar et al., 2025',moe,1665,764);
  const sweep=on(b,'sweep',30)*until(b,'student',28);
  for(const p of [diff(scan),right(2,scan)]){
    ring(g,p[0],p[1],10,P.gold,sweep);
    g.line([p[0],p[1]+16,p[0],661],P.gold,1.4,sweep*.68,false,true,true);
  }
  const minimumL=diff(vertex(diffusionFit));
  const minimumR=right(2,vertex(sparseFits[2]));
  for(const [x,y] of [minimumL,minimumR]){
    ring(g,x,y,18,P.gold,chosen,2+on(b,'default'));
    star(g,x,y,10,P.gold,chosen);
  }
  legend(g,b,[['open','等算力跨领域常青 · Enduring IsoFLOPs Tool'],
    ['student','扩散语言模型实测 · Diffusion LMs (2023)'],['moe','MoE 稀疏度等算力 · MoE Sparsity (2025)']]);
}

export function closing(g:Stage,b:Clock) {
  const route=[
    {x:235,w:333,title:'L09  Scaling Laws I',color:P.gold},
    {x:624,w:362,title:'L10  Inference (Percy)',color:P.cyan},
    {x:1043,w:642,title:'L11  Scaling Laws II (μP & Optimizers)',color:P.purple},
  ];
  const first=travel(b,'next','inference'),last=travel(b,'after','eleven');
  route.forEach((s,i)=>{
    const a=i===0?.94:i===1?.55+.45*first:.55+.45*last;
    g.glass([s.x,162,s.w,75],s.color,a);
    type(g,s.title,s.x+s.w/2,199,29,1);
    if(i+1<route.length)g.line([s.x+s.w+16,199,route[i+1].x-16,199],P.white,1.8,.9,true);
  });
  const math=on(b,'mu'),optim=on(b,'optimizers');
  g.line([1391,237,1391+37*math,237],P.gold,3.3,math);
  g.line([1470,237,1470+139*optim,237],P.gold,3.3,optim);
  const contact=mix(mix(401,805,first),1364,last);
  g.line([401,138,1364,138],P.gold,1.5,.54,false,true);
  point(g,contact,138,8,P.gold);
  type(g,'10,000 B200 · 30-Day Calendar',240,302,41,on(b,'month'),'left');
  const x=249,w=1415,top=478,h=104,cell=w/30;
  g.rect([x,top,w,h],P.lightCyan,1.7,1,true);
  for(let day=1;day<30;day++) {
    const xx=x+day*cell;
    g.line([xx,top,xx,top+h],day%5===0?P.lightCyan:P.axis,day%5===0?1.8:1,.82);
  }
  const cards=on(b,'chips');
  // One hundred banks of one hundred GPUs echo the opening inventory.
  for(let row=0;row<10;row++)for(let col=0;col<10;col++)
    g.data([x+col*14,358+row*8,10,5.4],P.cyan,.86*cards);
  const pilots=[{cue:'data',y:492,color:P.cyan,bins:[0,1,3]},
    {cue:'models',y:521,color:P.purple,bins:[1,2,4]},
    {cue:'compute',y:550,color:P.green,bins:[2,4,5]}];
  for(const p of pilots) {
    const live=on(b,p.cue,48);
    for(const [i,day] of p.bins.entries()){
      const a=ease((live*1.25-i*.12)/.98);
      g.data([x+day*cell+5,p.y,cell-10,17],p.color,.89*a);
    }
  }
  type(g,'Day 1',x,620,26,1,'left'); type(g,'Day 30',x+w,620,26,1,'right');
  const evidence=on(b,'evidence'), forecast=travel(b,'measure','target');
  const xp=x+w-cell/2;
  g.line([x+4*cell,406,xp-51,406],P.gold,2.2,.47+.53*evidence,true,true,true);
  g.line([xp,451,xp,top-11],P.gold,1.7,1);
  ring(g,xp,406,32,P.gold,.84,2.8);
  const lock=on(b,'target');
  for(const s of [-1,1]){
    g.line([xp+s*43,396,xp+s*43,416],P.gold,2.2,lock);
    g.line([xp-9,406+s*42,xp+9,406+s*42],P.gold,2.2,lock);
  }
  type(g,'Proposed run',xp-58,352,29,on(b,'forecast'),'right');
  const tip=mix(x+4*cell,xp-61,forecast);
  point(g,tip,406,7,P.cyan,evidence*(1-lock));
  const groups=[['Data Laws','dataLaw',P.cyan],['Model Sweeps','modelSweep',P.purple],
    ['IsoFLOPs Fitting','isoFit',P.green]] as const;
  for(const [i,[name,cue,col]] of groups.entries()){
    const xx=x+480*i,a=on(b,cue);
    g.glass([xx,685,446,81],col,.52+.48*a);
    const yy=725;
    if(i===0)curve(g,u=>[xx+23+77*u,yy-15+26*(1-Math.exp(-3*u))],col,.7+.3*a,1,false,2.7);
    if(i===1)for(let k=0;k<4;k++)g.data([xx+23+k*18,yy+12-6*(k+1),11,6*(k+1)],col,.83);
    if(i===2)curve(g,u=>[xx+23+77*u,yy+12-72*(u-.48)**2],col,.7+.3*a,1,false,2.7);
    type(g,name,xx+130,yy,32,1,'left');
    g.line([xx,766,xx+446*a,766],col,3.2,a);
  }
  legend(g,b,[['open','重返万卡月度预算 · Back to 10,000 B200s'],
    ['evidence','证据驱动大训决策 · Evidence-Driven Scale'],
    ['next','预告推理与进阶缩放 · Next: L10 Inference → L11 μP']],238,837);
}
