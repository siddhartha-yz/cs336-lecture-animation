import {Stage, Clock, P, appear, axes, band, ease, glass, interpolateSamples,
  mix, retire, ring, sample, source, text, trace, travel, type XY} from './geometry';
import {bellForecast, digitError, digitErrors} from './observations';

export function bridge(g:Stage,b:Clock) {
  const lab=appear(b,'small'), target=appear(b,'large'), robust=appear(b,'robust');
  const L=263,R=1672,horizon=1008,base=653,split=(horizon-L)/(R-L);
  const point=(t:number,v:number):XY=>[mix(L,R,t),base-18-118*Math.log(v/.026)];
  const a=appear(b,'bridge');
  axes(g,{left:L,right:R+31,top:185,bottom:base},a);
  text(g,'Small-Scale Lab (Cheap)',L,132,38,a,'left');
  text(g,'Target Frontier Scale',R+15,132,38,target,'right');
  text(g,'log Loss',L-28,249,25,a,'right');
  text(g,'Extrapolation Horizon',horizon,232,27,target);
  g.line([horizon,273,horizon,base-4],P.gold,2.3,target,false,true,true);
  // The two small-scale profiles use the common speech task from Hestness et al.
  // (2017), Fig. 5 left: DS2 and attention CER, sampled at the first seven doublings.
  // Only their relative profiles carry over to the hypothetical B200 extrapolation.
  const measured=[.05,.116,.182,.248,.314,.380,.446];
  const obsA=[.437,.316,.242,.196,.168,.138,.119];
  const obsB=[.640,.484,.369,.286,.227,.188,.164];
  const extrap=travel(b,'tied','cross'), inspect=travel(b,'tune','cross');
  const calipers:XY[]=[];
  for(const [i,values] of [obsA,obsB].entries()){
    const color=i?P.orange:P.green;
    const fit=interpolateSamples(measured.map((t,j)=>[t,values[j]/.72]));
    const last=measured.at(-1)!, lastY=values.at(-1)!;
    const at=(t:number)=>point(t,t<=last?fit(t):lastY/.72*2**(-.30*(t-last)/.066));
    const reach=mix(measured[0],split,travel(b,'small','robust'));
    trace(g,at,color,lab,measured[0],reach,3.6);
    trace(g,at,color,extrap,split,mix(split,.945,extrap),4,true);
    measured.forEach((t,j)=>{
      const lit=ease((b.frame-b.row.cues.small-10*j)/32);
      // The six preceding trial bars lift off the ledger baseline and land on measured sites.
      const p=at(t); sample(g,p[0],mix(base-9,p[1],lit),color,lit,8);
    });
    const [tx,ty]=at(.965);
    ring(g,tx,ty,i?10:8,P.gold,extrap);
    const xx=mix(measured[4],.80,inspect);
    const projection=ease((xx-split+.014)/.028),probe=inspect*retire(b,'history');
    sample(g,...at(xx),color,probe*(1-projection),8);
    ring(g,...at(xx),9,color,probe*projection);
    calipers.push(at(xx));
  }
  const [low,high]=calipers,ordering=travel(b,'hold','confidence')*retire(b,'engineer');
  g.line([low[0],low[1]-12,high[0],high[1]+12],P.white,1.8,ordering,true);
  text(g,'Recipe A',394,705,26,lab);
  g.data([277,696,39,16],P.green,.89*lab);
  text(g,'Recipe B',644,705,26,lab);
  g.data([524,696,39,16],P.orange,.89*lab);
  text(g,'10,000 B200',R,702,28,target,'right');
  // A crossing would invalidate transport of the observed ordering.
  const unsafe=(t:number):XY=>point(t,.127*2**(-.30*(t-split)/.066)+3.8*(t-split)**2);
  trace(g,unsafe,P.purple,.20*appear(b,'tied')*(1-.65*appear(b,'history')),split,.94,3,true);
  text(g,'跨尺度稳健规律 · Robust Regularity',L,799,32,robust*retire(b,'empirical'),'left');
  text(g,'实测区与外推区 · Measured vs Extrapolated',R+18,799,29,appear(b,'tied')*retire(b,'empirical'),'right');
  const history=appear(b,'empirical');
  text(g,'经验样本复杂度 · Empirical Sample Complexity',L,799,34,history,'left');
  // The two short loss troughs share an η scale; their minima move with the scale of the run.
  const opt=appear(b,'tune')*retire(b,'history');
  for(let i=0;i<2;i++){
    const xx=1115+212*i,center=mix(.26,.65,i*inspect);
    trace(g,t=>[xx+123*t,741-72*(t-center)**2],i?P.gold:P.green,opt);
    sample(g,xx+123*center,741,i?P.gold:P.green,opt,5);
  }
  text(g,'η*',1070,732,25,opt);
  const past=appear(b,'history'), span=travel(b,'classic','decades');
  const bx=mix(L+38,L+606,span);
  g.path([[L+41,578],[L+41,602],[bx+21,602],[bx+21,578]],P.lightCyan,2.7,past,true);
  text(g,'m',L+83,548,26,past,'left',P.white,'formula');
}

const plot={left:990,right:1690,top:329,bottom:692};
const px=(t:number)=>mix(plot.left+23,plot.right-25,t);
const py=(e:number)=>plot.bottom-16-323*e/.18;
const samplesAt=(t:number)=>1000+15000*t;
const train=0; // h₃ correctly separates the training patterns shown on the left.
const bound=(t:number)=>train+2*Math.sqrt(Math.log(2*5/.05)/samplesAt(t));
const upperY=(t:number)=>py(bound(t));
const realY=(t:number)=>py(digitError(Math.log(samplesAt(t))));
const upper=(t:number):XY=>[px(t),upperY(t)];
const real=(t:number):XY=>[px(t),realY(t)];

function errorAxes(g:Stage,a:number) {
  axes(g,plot,a);
  for(let i=0;i<5;i++)g.line([px(i/4),plot.bottom,px(i/4),plot.bottom+8],P.axis,1.5,a);
  text(g,'Error ε',plot.left,plot.top-43,29,a,'left');
  text(g,'Training Samples m',plot.right,749,29,a,'right');
}
function boundFormula(g:Stage,x:number,y:number,a:number) {
  // Typeset a fraction *inside* the radical: m divides the logarithm before the square root.
  // Draw an explicit centered circumflex over the empirical-error ε so Skia never shifts U+0302 into "(".
  text(g,'ε(ĥ)  ≤  ε(ĥ)  +  2',x,y,37,a,'left',P.white,'formula');
  const hatX=x+154.3;
  g.path([[hatX-6.5,y-12.5],[hatX,y-19.5],[hatX+6.5,y-12.5]],P.white,2.1,a);
  const root=x+354;
  g.path([[root,y+6],[root+10,y+3],[root+19,y+25],[root+30,y-60],[root+232,y-60]],P.white,2.6,a);
  text(g,'log(2k/δ)',root+132,y-21,31,a,'center',P.white,'formula');
  g.line([root+55,y+17,root+208,y+17],P.white,1.9,a);
  text(g,'m',root+132,y+54,29,a,'center',P.white,'formula');
}
const incident=[.08,.17,.28,.39,.48,.59,.70,.81,.93];
const truth=incident.map(x=>x>=.48);
const threshold=[.15,.32,.46,.67,.85];
function labeledSamples(g:Stage,b:Clock) {
  const a=appear(b,'opening',18), model=appear(b,'model'), unseen=appear(b,'unseen');
  const selected=appear(b,'best'), samples=travel(b,'sample','grows');
  g.tex('\\mathcal{H} = \\{h_1, h_2, \\dots, h_k\\}',225,171,40,'formula',{a:appear(b,'math'),align:'left',color:P.white});
  const boxes=['h₁','h₂','h₃','h₄','hₖ'];
  boxes.forEach((name,j)=>{
    const left=232+j*122;
    glass(g,[left,226,94,120],P.cyan,a*(j===2?1-selected:1));
    if(j===2)glass(g,[left,226,94,120],P.gold,selected);
    const cut=left+18+58*threshold[j];
    g.line([left+18,251,left+76,251],P.lightCyan,1.5,a);
    g.line([cut,244,cut,258],P.white,2,a);
    text(g,name,left+47,303,32,a);
    const n=incident.filter((v,k)=>(v>=threshold[j])!==truth[k]).length;
    for(let e=0;e<n;e++)g.data([left+6+19*e,372,13,15],P.coral,.87*model);
    if(j===2){
      g.rect([left-9,217,112,138],P.gold,2.7,selected,true);
      text(g,'ĥ',left+47,399,29,selected);
    }
  });
  text(g,'Training Samples',230,443,28,appear(b,'theory'),'left');
  text(g,'Unseen Test Stream',230,577,28,unseen,'left');
  const first=244,last=808;
  for(const [i,isTest] of [false,true].entries()){
    const yy=505+130*i,show=isTest?unseen:a;
    g.line([first,yy,last,yy],P.axis,1.6,show,true,true);
    for(const [j,v] of incident.entries()){
      const xx=first+v*(last-first), sign=isTest?(v>.5):truth[j];
      const amount=isTest?1:mix(.55,1,ease(samples*2-j/9));
      // Hollow and solid samples encode the two labels, so color is not the only cue.
      if(sign)sample(g,xx,yy,P.cyan,show*amount,9);
      else ring(g,xx,yy,8,P.lightCyan,show*amount,2);
    }
    const x=mix(first+40,mix(first,last,threshold[2]),selected);
    g.line([x,yy-23,x,yy+23],P.gold,2.3,show*selected);
  }
  text(g,'有限假设类 · Finite Hypothesis Class',228,755,31,appear(b,'finite'),'left');
}

export function finiteClass(g:Stage,b:Clock) {
  labeledSamples(g,b);
  const a=appear(b,'opening',18), guarantee=appear(b,'bound',42),training=appear(b,'train');
  errorAxes(g,a);
  boundFormula(g,991,162,guarantee);
  const span=travel(b,'bound','gap'), idx=mix(.06,.91,travel(b,'sample','grows'));
  band(g,px(0),px(1),upperY,()=>py(train),P.cyan,.30*guarantee);
  trace(g,upper,P.gold,guarantee,0,mix(.12,1,span),4);
  g.line([px(0),py(train),px(1),py(train)],P.cyan,3.4,a,false,true);
  g.line([plot.left+22,748,plot.left+66,748],P.cyan,3.3,training);
  text(g,'Training Error',plot.left+94,748,25,training,'left');
  text(g,'理论泛化上界 · Generalization Bound',1684,264,27,guarantee,'right');
  g.line([px(idx),upperY(idx),px(idx),py(train)],P.white,2.2,guarantee);
  sample(g,px(idx),upperY(idx),P.gold,guarantee,8);
  sample(g,px(idx),py(train),P.cyan,guarantee,7);
  const density=appear(b,'smooth')*retire(b,'crucial');
  trace(g,t=>[248+535*t,699-43*Math.exp(-((t-.43)**2)/.056)],P.lightCyan,density);
  ring(g,px(idx),upperY(idx),14,P.gold,appear(b,'upper'));
  text(g,'样本量收紧保证 · Sample-Size Guarantee',1687,826,32,appear(b,'sample'),'right');
}

export function ceiling(g:Stage,b:Clock) {
  const a=appear(b,'now'), measured=appear(b,'data',54), gap=appear(b,'gap',40);
  const compare=appear(b,'same'), seek=travel(b,'collect','forecast'), leave=retire(b,'scale',40);
  errorAxes(g,1);
  boundFormula(g,991,162,retire(b,'data'));
  trace(g,upper,P.gold,leave);
  const draw=travel(b,'data','same');
  trace(g,real,P.green,measured,0,draw,3.9);
  digitErrors.filter(([n])=>n<=16000).forEach(([n,e],j)=>{
    const t=(n-1000)/15000,alpha=ease((b.frame-b.row.cues.data-8*j)/23);
    sample(g,px(t),py(e),P.green,alpha,8);
  });
  const t=.19,x=px(t),high=upperY(t),low=realY(t);
  const lane=.042;
  band(g,px(t-lane),px(t+lane),u=>upperY(t-lane+2*lane*u),u=>realY(t-lane+2*lane*u),P.magenta,.32*gap*leave);
  g.line([x,high+5,x,low-5],P.white,2.8,compare*leave,true);
  g.line([x,low-5,x,high+5],P.white,2.8,compare*leave,true);
  g.line([x,low+13,x,plot.bottom],P.white,1.4,compare,false,false,true);
  text(g,'m₀',x,740,28,compare,'center',P.white,'formula');
  ring(g,x,high,13,P.gold,compare*leave);
  ring(g,x,low,13,P.green,appear(b,'classifier'));
  text(g,'Empirical Learning Curve',1690,265,30,measured,'right');
  text(g,'Theoretical Upper Bound',227,157,39,appear(b,'theory'),'left');
  // An enlarged reading of the same two jaws. The m₀ caliper stays fixed even
  // when a separate green cursor follows the forecast for a bigger training set.
  const rulerX=272,top=231,bot=623;
  g.data([rulerX-15,top-10,549,20],P.gold,.87*a*leave);
  g.data([rulerX-15,bot-9,549,18],P.green,.86*measured);
  g.items.push({kind:'rect',box:[rulerX+32,top+13,486,bot-top-25],fill:P.magenta,st:0,a:.32*gap*leave,main:true});
  g.line([rulerX,top,rulerX,bot],P.white,2.6,a,false,true);
  for(let i=0;i<=16;i++){
    const y=mix(top,bot,i/16);
    g.line([rulerX-14,y,rulerX+(i%4===0?29:12),y],P.white,1.6,a);
  }
  ring(g,mix(552,735,travel(b,'ceiling','error')),top,12,P.gold,appear(b,'ceiling')*leave);
  sample(g,735,bot,P.green,measured,9);
  text(g,'最坏情况天花板 · Worst-Case Ceiling',330,314,25,appear(b,'ceiling'),'left');
  text(g,'ε(bound) − ε(test)',330,425,38,gap,'left',P.white,'formula');
  const readGap=travel(b,'inside','curve');
  g.line([885,top+24,885,bot-24],P.magenta,1.8,gap);
  g.line([869,mix(top+24,bot-24,readGap),901,mix(top+24,bot-24,readGap)],P.white,2.6,gap);
  text(g,'真实实测落点 · Actual Forecast',330,543,30,appear(b,'classifier'),'left');
  text(g,'Actual Classifier Error',227,691,32,measured,'left');
  ring(g,...real(mix(t,.85,seek)),16,P.green,appear(b,'collect'),2.4+appear(b,'land'));
  text(g,'理论与实测鸿沟 · Theory-Practice Gap',227,778,33,gap,'left');
  text(g,'ε(m₀)',1687,175,43,appear(b,'forecast'),'right',P.white,'formula');
}

export function bellLabs(g:Stage,b:Clock) {
  const a=appear(b,'trace'),past=appear(b,'bell'),sub=appear(b,'smaller'),classifier=appear(b,'classifier');
  const cost=appear(b,'cost'),fit=appear(b,'fit',40),full=travel(b,'estimate','target');
  const x0=954,x1=1672,y0=692,yTop=220;
  const pos=(n:number)=>mix(x0+28,x1-35,Math.log(n/1000)/Math.log(60));
  const yy=(e:number)=>y0-32-(e-.018)*5900;
  axes(g,{left:x0,right:x1+28,top:yTop,bottom:y0},1);
  text(g,'Test Error',x0,170,31,a,'left');
  text(g,'Training Set Size n',x1+25,744,28,a,'right');
  // The classic task in Cortes et al. is handwritten digit recognition. These
  // are the ten class labels in its dataset index; they are not facsimiles of samples.
  const archive=a*retire(b,'instead',46);
  text(g,'Digit Classes',x0+60,354,30,archive,'left');
  for(let i=0;i<10;i++){
    const col=i%5,row=(i-col)/5,xx=x0+60+col*112,cy=398+row*100;
    glass(g,[xx,cy,88,73],P.blue,archive);
    text(g,String(i),xx+44,cy+36,31,archive);
  }
  text(g,'Bell Labs',215,157,39,past*retire(b,'year'),'left');
  text(g,'贝尔实验室 1993 · Cortes & Vapnik 1993',215,157,36,appear(b,'year'),'left');
  text(g,'Training Subsets',228,255,31,a,'left');
  const pools=[1,2,4,8],pp=['n₁','n₂','n₃','n₄'];
  pools.forEach((count,i)=>{
    const x=244+i*150,base=422,obs=ease((b.frame-b.row.cues.smaller-10*i)/23);
    for(let k=0;k<4*count;k++){
      const col=k%4,row=(k-col)/4;
      g.data([x+col*17,base-row*17,13,13],i%2?P.cyan:P.blue,.86*a);
    }
    text(g,pp[i],x+24,475,29,a,'center',P.white,'formula');
    g.path([[x+22,502],[x+22,533],[482,533],[482,563]],P.cyan,2,obs*.80,true);
    const duration=b.row.cues.decay-b.row.cues.pools;
    const flight=ease((b.frame-b.row.cues.pools-i*14)/(duration*.52));
    const xx=mix(x+22,482,flight);
    g.dot(xx,533,5,P.gold,obs*Math.sin(Math.PI*flight));
  });
  glass(g,[233,576,506,96],P.cyan,a);
  text(g,'Classic Classifier',486,625,33,a);
  text(g,'n₁ < n₂ < n₃ < n₄',486,717,26,classifier*retire(b,'modern'),'center',P.white,'formula');
  text(g,'Pre-Transformer',486,717,25,appear(b,'modern'));
  text(g,'子样本曲线外推 · Subsample Extrapolation',225,804,31,sub,'left');
  // The four displayed errors are samples from the 1993 test series, independent of the fit.
  digitErrors.slice(0,4).forEach(([n,e],i)=>{
    const t=ease((b.frame-b.row.cues.pools-13*i)/29); sample(g,pos(n),yy(e),P.cyan,t,9);
  });
  const limit=(n:number):XY=>[pos(n),yy(bellForecast(n))];
  trace(g,t=>limit(1000*8**t),P.gold,fit,0,fit,3.8);
  trace(g,t=>limit(8000*(60000/8000)**t),P.gold,fit,0,full,3.8,true);
  const fx=pos(60000),fy=yy(bellForecast(60000));
  g.rect([fx-41,yTop+34,82,y0-yTop-65],P.coral,2+appear(b,'full'),cost,true,true);
  ring(g,fx,fy,14,P.gold,appear(b,'target'));
  text(g,'Full Dataset (Expensive)',1688,204,26,cost,'right');
  g.tex('e(n) = e_\\infty + a \\cdot n^{-\\alpha}',1695,135,34,'formula',{a:fit,align:'right',color:P.white,write:appear(b,'fit',44)});
  const floor=appear(b,'floor');
  g.line([x0+25,yy(.0255),fx+18,yy(.0255)],P.gold,1.9,floor,false,true,true);
  text(g,'渐近误差底线 · Asymptotic Floor e∞',x1+25,798,29,floor,'right');
  source(g,'Cortes, Vapnik et al., 1993 · Bell Labs',appear(b,'authors'));
}
