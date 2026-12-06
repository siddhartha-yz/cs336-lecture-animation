import {Clock, Stage, P, clamp, ease, glass, grid, head, label, leaving, mix, phase, rail, railY, source, span, type Point} from './marks';

function currencyRail(g:Stage,a:number){
  rail(g,railY,a);
  // $10^8 and $10^9 are one (logarithmic) decade apart.
  for(const [x,s] of [[535,'$100M'],[1435,'$1B']] as const){
    g.line([x,railY-10,x,railY+12],P.white,2,a,true);
    label(g,s,x,railY+46,35,P.white,a,'center','number');
  }
  for(let n=2;n<=9;n++){
    const x=535+900*Math.log10(n);
    g.line([x,railY,x,railY+9],P.axis,1.5,a);
  }
  label(g,'训练预算 · Training budget (USD)',230,822,25,P.white,a);
}
export function industry(g:Stage,b:Clock){
  const a=b.intro(.32),gpt=phase(b,'gpt'),param=phase(b,'params',20),cost=phase(b,'cost',32);
  const year=phase(b,'frontier'),bil=phase(b,'billion',32),cluster=phase(b,'cluster',70);
  const shut=phase(b,'curtain',52),report=phase(b,'report',28);
  currencyRail(g,a);
  head(g,'工业化壁垒 · Industrialization',a);
  // A report's silence is distinct from the course's estimates of its budget.
  const x=390,w=290;
  g.rect([x,292,w,370],P.blue,2,a*(.38+.62*gpt),true);
  for(let j=1;j<=4;j++)g.line([x,292+74*j,x+18,292+74*j],P.blue,2,a*.8);
  if(cost>0)g.data([x,662-196*cost,w,196*cost],P.blue,.88*a);
  label(g,'GPT-4',x+12,223,54,P.white,a*(.45+.55*gpt));
  label(g,'2023  /  Reported',x+12,268,25,P.lightCyan,a*(.45+.55*gpt));
  if(gpt<1){
    const k=a*(1-gpt);
    label(g,'Academic code',x+w/2,391,32,P.lightCyan,k,'center');
    label(g,'loss.backward()',x+w/2,465,28,P.white,k,'center','sample');
    label(g,'optimizer.step()',x+w/2,519,28,P.white,k,'center','sample');
  }
  label(g,'≈ $100M',x+w/2,560,41,P.white,a*ease((cost-.62)/.38),'center','number');
  label(g,'≈ 1.8T',x+w/2,366,50,P.lightCyan,a*param,'center','number');
  label(g,'parameters',x+w/2,410,25,P.white,a*param,'center');
  g.line([535,664,535,railY],P.blue,2,a);
  // A cell is a bundle of one thousand H100s. The lattice is a count, not
  // the dollar height of a bar or a claim about the cost of this cluster.
  const frontLabels=leaving(b,'curtain'),compact=1-leaving(b,'curtain',30);
  const gridY=mix(341,570,compact),gridH=mix(299,88,compact);
  const gx=1004,gw=621;
  label(g,'Frontier',gx,220,54,P.white,a*frontLabels);
  label(g,'≈ $1B',gx+gw,220,53,P.gold,a*bil*frontLabels,'right','number');
  label(g,'2026  /  Budget',gx,268,25,P.gold,a*year*frontLabels);
  g.rect([gx,gridY,gw,gridH],P.gold,2,a*(.53+.47*bil),true);
  if(!cluster){
    // The physically empty sockets show the difference between an interface
    // on a campus machine and provisioned accelerator capacity.
    for(let i=1;i<20;i++)g.line([gx+i*gw/20,gridY,gx+i*gw/20,gridY+gridH],P.gold,1,a*(.28+.27*phase(b,'capital',38)));
    for(let i=1;i<10;i++)g.line([gx,gridY+i*gridH/10,gx+gw,gridY+i*gridH/10],P.gold,1,a*(.28+.27*phase(b,'capital',38)));
  }
  grid(g,gx,gridY,20,10,gw,gridH,P.gold,.88*a,cluster);
  label(g,'200,000 × H100',gx,gridY-32,38,P.gold,a*cluster*frontLabels,'left','number');
  label(g,'xAI   /   1 cell = 1,000 GPUs',gx+gw,gridY+gridH+29,23,P.white,a*cluster,'right');
  g.line([1435,gridY+gridH+39,1435,railY],P.gold,2,a);
  if(shut>0){
    const y=176-90*(1-shut),k=a*shut;
    glass(g,[921,y,736,337],P.coral,k);
    label(g,'技术黑箱 · Closed details',953,y+52,34,P.white,k);
    const excerpt=['“no further details about the architecture','(including model size), hardware, training','compute, dataset construction …”'];
    excerpt.forEach((t,i)=>label(g,t,953,y+130+46*i,31,P.white,k*report,'left','sample'));
    source(g,'OpenAI, 2023',1620,y+300,k*report);
  }
}

const bx=[420,1062],bw=317,barTop=209,barBottom=651,barH=barBottom-barTop;
export function shares(g:Stage,b:Clock){
  const a=.28+.72*b.intro(.42),left=phase(b,'fortyFour',36),right=phase(b,'eighty',45);
  const small=phase(b,'small'),big=phase(b,'big'),compare=phase(b,'grow',75);
  head(g,'多即不同 · More is different',a);
  label(g,'训练算力占比 · Share of training FLOPs',bx[0],163,30,P.white,a);
  for(const [i,x] of bx.entries()){
    const k=i?mix(.24,1,compare):1;
    g.rect([x,barTop,bw,barH],P.lightCyan,2,a*k,true);
    const fill=i?compare:left, frac=i?mix(.44,.80,right):.44;
    // Before a share is stated, actually show what these two matrix products
    // do; an empty percentage column would explain nothing for 18 seconds.
    const sample=a*(1-ease(fill*3))*k;
    if(sample>0){
      const step=phase(b,'small',55),r=phase(b,'roller',60);
      for(let j=0;j<4;j++)grid(g,x+38,barTop+40+27*j,j+1,1,26*(j+1),24,P.cyan,sample*(.64+.24*step));
      g.tex('Q K^\\top',x+202,barTop+98,38,'formula',{color:P.lightCyan,a:sample,align:'left'});
      grid(g,x+38,barTop+261,5,3,129,90,P.orange,sample*(.62+.26*r));
      g.tex('x W',x+202,barTop+308,38,'formula',{color:P.orange,a:sample,align:'left'});
    }
    if(fill>0){
      const h=frac*barH*fill, blue=barH*fill-h;
      g.data([x,barBottom-h,bw,h],P.orange,a*.86*k);
      g.data([x,barBottom-h-blue,bw,blue],P.cyan,a*.86*k);
      const ready=i?right:left;
      if(ready>.85){
        label(g,i?'80%':'44%',x+bw/2,barBottom-h/2,61,P.white,a*k*ready,'center','number');
        label(g,i?'20%':'56%',x+bw/2,barTop+blue/2,i?34:44,P.white,a*k*ready,'center','number');
      }
    }
    g.line([x+bw/2,barBottom+1,x+bw/2,railY],i?P.gold:P.lightCyan,2,a*k);
  }
  for(const [v,s] of [[0,'0'],[.5,'50'],[1,'100%']] as const){
    const y=barBottom-v*barH;
    g.line([bx[0]-13,y,bx[0]-2,y],P.axis,2,a);
    label(g,s,bx[0]-28,y,25,P.white,a,'right','number');
  }
  rail(g,railY,a);
  const slider=mix(bx[0]+bw/2,bx[1]+bw/2,compare);
  g.dot(slider,railY,9,P.gold,a,true);
  label(g,'< 1B',bx[0]+bw/2,768,39,P.lightCyan,a*(.3+.7*small),'center','number');
  label(g,'175B',bx[1]+bw/2,768,39,P.gold,a*(.24+.76*big),'center','number');
  const xx=1458;
  label(g,'Attention',xx,322,29,P.cyan,a);
  label(g,'+ other',xx,360,25,P.white,a);
  label(g,'MLP',xx,521,36,P.orange,a);
  source(g,'Roller, 2022',1675,817,a*phase(b,'roller'));
}

// Single model family (LaMDA), read from the vector paths and log-axis ticks
// in Wei et al., TMLR 2022, Figs. 2A, 2C and 3A (CoT). Pairs are
// [log10(training FLOPs), score %]. Do not extrapolate into unmeasured ranges.
const series:Point[][]=[
  [[18.52,.3],[19.5,.3],[19.95,.2],[20.15,.1],[20.61,.4],[20.62,.3],[20.96,.4],[21.24,.6],[21.46,.7],[21.83,.8],[22.36,.9],[23.08,7.6],[23.74,15.7]],
  [[18.52,.9],[19.51,0],[19.95,0],[20.15,0],[20.61,.3],[20.62,.3],[20.96,.7],[21.23,1],[21.47,1.2],[21.83,2.3],[22.36,1.9],[23.08,10.7],[23.73,12.3]],
  [[20.6,1.0],[21.23,1.8],[21.83,1.7],[23.08,11.7],[23.74,20.6]],
];
const chartX=(log:number)=>575+(log-18)/6*1075;
const exps=['¹⁸','¹⁹','²⁰','²¹','²²','²³','²⁴'];
export function emerge(g:Stage,b:Clock){
  const a=.35+.65*b.intro(.4),ordered=span(b,'tasks','orders'),random=phase(b,'random',36);
  const crit=span(b,'orders','critical'),jump=span(b,'critical','emergent');
  const reveal=18.8+2.7*ordered+.85*crit+1.65*jump;
  head(g,'涌现能力 · Emergent abilities',a);
  label(g,'LaMDA   /   task performance (%)',575,167,26,P.white,a);
  const xs=chartX(reveal);
  g.line([xs,210,xs,railY],P.gold,2.5,a,true,true);
  const names=[['算术','Arithmetic'],['词序还原','Unscramble'],['多步推理','GSM8K · CoT']];
  const colors=[P.green,P.lightCyan,P.magenta];
  for(const [i,data] of series.entries()){
    const y=338+161*i,c=colors[i];
    label(g,names[i][0],235,y-65,33,P.white,a);
    label(g,names[i][1],236,y-20,29,c,a);
    g.line([chartX(18),y,chartX(24),y],P.axis,1.7,a,false,true,true);
    const overlap=phase(b,'critical',30);
    data.forEach(([log,v],j)=>{
      if(j===0)return;
      const [last,u]=data[j-1]; if(reveal<last)return;
      const t=clamp((reveal-last)/(log-last));
      const alpha=a*(log<22.36?mix(.86,.2,overlap):.98);
      g.line([chartX(last),y-5.4*u,chartX(mix(last,log,t)),y-5.4*mix(u,v,t)],c,3.2,alpha,false,true);
      if(t===1)g.dot(chartX(log),y-5.4*v,4.5,c,alpha,true);
      if(j===1)g.dot(chartX(last),y-5.4*u,4.5,c,alpha,true);
    });
    const tickY=y-108;
    g.line([chartX(18)-5,tickY,chartX(18)+8,tickY],P.axis,1.5,a);
    label(g,'20',chartX(18)-17,tickY,22,P.white,a,'right','number');
    const endpoint=data[data.length-1];
    label(g,endpoint[1]+'%',chartX(endpoint[0])-8,y-5.4*endpoint[1]-25,25,c,a*phase(b,'emergent',32),'right','number');
    label(g,'0',chartX(18)-17,y,22,P.white,a,'right','number');
  }
  label(g,'随机基线 · Random chance',790,361,22,P.white,a*random);
  const cx=chartX(23);
  g.line([cx,215,cx,railY],P.gold,1.5,a*phase(b,'critical'),false,true,true);
  label(g,'临界规模 · Critical scale',cx,192,24,P.gold,a*phase(b,'critical'),'center');
  rail(g,railY,a);
  for(let i=0;i<=6;i++){
    const x=chartX(18+i);g.line([x,railY,x,railY+11],P.axis,2,a);
    label(g,'10'+exps[i],x,756,28,P.white,a,'center','number');
  }
  label(g,'训练算力 · Training FLOPs',575,820,27,P.white,a);
  source(g,'Wei et al., 2022',1675,820,a*phase(b,'study'));
}
