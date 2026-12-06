import {P,Stage,type Scene,type Pt,beat,ease,mix,term,txt,solid,line,path,hbrace,signal,phase,incoming,outgoing} from './ink';

const mass=[4,2,1],sum=mass.reduce((v,w)=>v+w,0);
const winProb=mass[0]/sum;
function gradientWire(g:Stage,z:number,ok:number){
  const ax=1075,bx=1675,cx=1375,y=710;
  line(g,ax,y,cx-27,y,P.coral,3,z*(1-ok));
  line(g,cx+27,y,bx,y,P.coral,3,z*(1-ok));
  path(g,[[cx-12,y-12],[cx+12,y+12]],P.coral,4,z*(1-ok));
  path(g,[[cx+12,y-12],[cx-12,y+12]],P.coral,4,z*(1-ok));
  g.line([bx,y,ax,y],P.green,3,ok,true,true);
  g.tex('z_1',ax-43,y,31,'formula',{color:P.white,a:z});
  g.tex('g',bx+38,y,32,'formula',{color:P.white,a:z});
}
function pair(g:Stage,x:number,y:number,w:number,a:number){
  solid(g,x,y,w*2/3-2,33,P.gold,a);
  solid(g,x+w*2/3,y,w/3,33,P.cyan,a);
  txt(g,'⅔',x+w/3,y+65,30,P.gold,a);
  txt(g,'⅓',x+w*5/6,y+65,30,P.lightCyan,a);
}
export const normalization:Scene=(g,b)=>{
  const pick=beat(b,'pick',30),wrong=beat(b,'constant',24);
  const zero=beat(b,'zero',22),global=beat(b,'global',44),k=beat(b,'many',33);
  const frac=beat(b,'fraction',32),grad=beat(b,'gradient',25);
  const left=183,x0=left+51,y0=614,w=143,scale=263;
  term(g,'归一化顺序','Normalization order',left,137,44);
  g.tex('\\exp(z) = (4, 2, 1)',x0+256,229,38,'formula',{color:P.lightCyan,a:outgoing(global)});
  g.tex('p = (4, 2, 1) / 7',x0+256,229,38,'formula',{color:P.lightCyan,a:incoming(global)});
  line(g,x0-24,y0+8,x0+553,y0+8,P.axis,2);
  for(let i=0;i<3;i++){
    const x=x0+196*i;
    const alpha=i===0?1:1-.8*pick*(1-global)-.8*global*(i===2?1:1-k);
    const h=scale*mass[i]/4;
    solid(g,x,y0-h,w,h,i===0?P.gold:i===1?P.cyan:P.blue,alpha);
    txt(g,String(mass[i]),x+w/2,y0-h-33,39,P.white,outgoing(global),'center','number');
    txt(g,mass[i]+'/7',x+w/2,y0-h-33,39,P.white,incoming(global),'center','number');
    txt(g,'E'+(i+1),x+w/2,665,31,P.white,1,'center','anchor');
  }
  hbrace(g,x0,x0+w,716,-11,P.gold,pick*(1-k));
  hbrace(g,x0,x0+196+w,716,-11,P.gold,k);
  txt(g,'Top-1',x0+w/2,773,31,P.gold,pick*(1-k));
  txt(g,'Top-2',x0+(196+w)/2,773,31,P.gold,k);

  const rx=1366,one=beat(b,'one',25);
  term(g,'门控权重','Gate weight',rx,238,36,P.white,outgoing(k),'center');
  g.tex('g_i = \\frac{\\exp(z_i)}{\\sum_j \\exp(z_j)}',rx,374,38,'formula',{color:P.white,a:1-one});
  const bad=one*outgoing(global),good=incoming(global)*outgoing(k);
  txt(g,'Top-1 → Softmax',rx,335,42,P.lightCyan,bad);
  g.tex('g = \\frac{4}{4} = 1',rx,461,44,'formula',{color:P.white,a:wrong*bad});
  g.tex('\\frac{\\partial g}{\\partial z_1} = 0',rx,598,38,'formula',{color:P.coral,a:zero*bad});

  txt(g,'Softmax → Top-1',rx,335,42,P.lightCyan,good);
  g.tex('g = \\frac{4}{7} < 1',rx,461,44,'formula',{color:P.white,a:good});
  g.tex('\\frac{\\partial g}{\\partial z_1} = g(1 - g)',rx,568,36,'formula',{color:P.green,a:frac*outgoing(k)});
  g.tex('= \\frac{'+Math.round(winProb*(1-winProb)*sum*sum)+'}{'+(sum*sum)+'}',rx,638,30,'formula',{color:P.green,a:grad*outgoing(k)});
  gradientWire(g,zero*outgoing(k),global*outgoing(k));
  signal(g,[[1653,710],[1094,710]],phase(b,'global',116),P.green,grad*outgoing(k),6);

  term(g,'局部归一化','Top-K renorm',rx,200,37,P.white,incoming(k),'center');
  txt(g,'K ≥ 2',rx,267,30,P.lightCyan,incoming(k));
  txt(g,'Softmax → Top-2 → Renorm',rx,340,38,P.white,incoming(k));
  pair(g,1076,383,580,beat(b,'renorm',38));
  const local=beat(b,'local',30);
  txt(g,'Top-2 → Softmax',rx,556,38,P.white,incoming(k));
  pair(g,1076,601,580,local);
};

// One fixed synthetic router input, not model telemetry. Eight positive logits
// compete in the global softmax, but applying a sigmoid to one cannot change another.
// The local output is explicitly normalized over the selected set in both cases.
const winners=new Set([13,42,73,100,132,161,192,229]);
const logits=Array.from({length:256},(_,i)=>winners.has(i)?Math.log(9):-Math.log(99));
const sigmoid=(z:number)=>1/(1+Math.exp(-z));
const scores=logits.map(sigmoid);
const selectedMass=[...winners].reduce((s,i)=>s+scores[i],0);
const rulerX=184,rulerW=1040;
function ruler(g:Stage,y:number,arr:number[],op:number,amp:number,chosen:number){
  line(g,rulerX,y,rulerX+rulerW,y,P.axis,1.8,op);
  const pitch=rulerW/256;
  for(let i=0;i<256;i++){
    const x=rulerX+(i+.5)*pitch,win=winners.has(i),h=arr[i]*amp;
    line(g,x,y+6,x,y+((i%16===0)?17:11),P.lightCyan,1.2,op*(i%16===0?.85:.44));
    if(h>.35)line(g,x,y,x,y-h,win?P.cyan:P.blue,win?3:1.4,op);
    if(win&&chosen>0)g.dot(x,y-h,6,P.gold,chosen*op,true);
  }
}
function sigmoidPlot(g:Stage,a:number,s:number){
  const x=1384,y=523,w=337,h=181;
  path(g,[[x,y-h-10],[x,y],[x+w+8,y]],P.axis,2,a);
  const points:Pt[]=Array.from({length:61},(_,j)=>[x+j*w/60,y-h*sigmoid(-6+12*j/60)]);
  path(g,points,P.cyan,3.5,a);
  const z=logits[13];
  g.dot(x+w*(z+6)/12,y-h*sigmoid(z),7,P.gold,s,true);
  g.tex('\\sigma(z)',x+25,y-h-37,26,'formula',{color:P.lightCyan,a});
  g.tex('z',x+w+22,y+23,27,'formula',{color:P.white,a});
}
export const affinity:Scene=(g,b)=>{
  const pool=beat(b,'pool',38),soft=beat(b,'soft',42),ind=beat(b,'independent',52);
  // Keep E14's input fixed. As seven other experts match the token its softmax
  // falls; the sigmoid on that exact same input is still 0.90.
  const rivals=beat(b,'compete',95);
  const hi=logits[13],lo=logits[0],rivalMass=Math.exp(mix(lo,hi,rivals));
  const denom=Math.exp(hi)+7*rivalMass+248*Math.exp(lo);
  const globalScores=logits.map((z,i)=>(i===13?Math.exp(hi):winners.has(i)?rivalMass:Math.exp(z))/denom);
  const sig=beat(b,'sigmoid',27),top=beat(b,'top',28),norm=beat(b,'norm',66);
  term(g,'路由亲和度','Router affinity',rulerX,132,45,P.white,1-sig);
  term(g,'独立亲和度','Sigmoid affinity',rulerX,132,45,P.white,beat(b,'sigmoid',30,21),'left',sig);
  txt(g,'DeepSeek-V3',1732,132,39,P.lightCyan,1,'right','anchor');
  g.tex('\\operatorname{Softmax}(z)',rulerX,222,35,'formula',{color:P.white,align:'left'});
  g.tex('\\sum_i p_i = 1',rulerX+rulerW,222,32,'formula',{color:P.white,a:soft,align:'right'});
  ruler(g,393,globalScores,1-.78*ind,145,0);
  g.tex('\\max p = '+globalScores[13].toFixed(2),817,222,29,'formula',{color:P.lightCyan,a:soft});
  txt(g,'1',rulerX,426,23,P.white,pool);
  txt(g,'256',rulerX+rulerW,426,23,P.white,pool);
  g.tex('\\sigma(u^\\top e_i)',rulerX,504,37,'formula',{color:P.cyan,a:.22+.78*ind,align:'left'});
  txt(g,'Top-8',rulerX+rulerW,504,34,P.gold,top,'right');
  ruler(g,706,scores,.19+.81*ind,160*ind,top);
  txt(g,'1',rulerX,753,23,P.white,pool);
  txt(g,'256',rulerX+rulerW,753,23,P.white,pool);
  // Both banks use the same probability scale, hence several high affinities
  // can be read against the eight very short, globally competing probabilities above.
  sigmoidPlot(g,.32+.68*ind,sig);
  txt(g,'256 → 8',1550,236,51,P.gold,beat(b,'picks',26));
  g.tex('s = '+scores[13].toFixed(2),817,504,29,'formula',{color:P.cyan,a:sig});
  g.tex('T = \\operatorname{Top\\text{-}8}(s)',1549,573,27,'formula',{color:P.gold,a:norm});
  g.tex('g_i = \\frac{s_i}{\\sum_{j \\in T} s_j}',1545,668,38,'formula',{color:P.white,a:norm});
  const unit=beat(b,'unit',26),weight=scores[13]/selectedMass;
  for(let i=0;i<winners.size;i++)solid(g,1406+i*35,770,32,13,P.gold,unit);
  g.tex('8 \\times '+weight.toFixed(3)+' = 1',1545,824,31,'formula',{color:P.gold,a:unit});
};
