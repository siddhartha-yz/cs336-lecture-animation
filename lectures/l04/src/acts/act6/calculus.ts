import {P, Stage, type Scene, type Pt, EIGHT, expert, beat, through, until, ease, clamp, mix,
  label, term, seg, line, solid, flow, aux, arc, indexed} from './ink';

const n=8,total=32,counts=[2,3,13,2,3,2,4,3];
const hard=counts.map(k=>k/total);
// In this batch each token initially assigns .65 to its winning expert and .05 to each of the rest.
const soft=hard.map(f=>.05+.6*f);
const gx=(i:number)=>600+i*142;
const baseline=(g:Stage,y:number,a=1)=>seg(g,[524,y],[1666,y],P.axis,1.7,a);
function sumFormula(g:Stage,x:number,y:number,a:number,alpha=1,sum=1,f=1,p=1){
  g.tex('\\mathcal{L}_{\\text{aux}} =',x-188,y,52,'formula',{color:P.white,a});
  g.tex('\\alpha N',x-23,y,52,'formula',{color:P.white,a:a*alpha});
  g.tex('\\displaystyle\\sum_{i=1}^{N}',x+103,y,44,'formula',{color:P.white,a:a*sum});
  g.tex('f_i',x+197,y,54,'formula',{color:P.orange,a:a*f});
  g.tex('P_i',x+281,y,54,'formula',{color:P.cyan,a:a*p});
}

export const staircase:Scene=(g,b)=>{
  const batch=beat(b,'batch',40), hardF=beat(b,'fraction',35),q=beat(b,'ask',30);
  term(g,'实际派发','Hard Fraction',572,137,42);
  const x0=312,y0=686,step=91,dy=53;
  seg(g,[x0-62,y0],[x0+7*step+44,y0],P.axis,2,1,true);
  seg(g,[x0-62,y0],[x0-62,251],P.axis,2,1,true);
  g.tex('f_i',x0-62,205,42,'formula',{color:P.orange});
  g.tex('W_{\\text{router}}',x0+7*step+48,y0+47,34,'formula',{color:P.white});
  // Vary one router weight along a line; each threshold dispatches one more token to i.
  const stairs:Pt[]=[];
  for(let j=0;j<7;j++){const y=y0-(j+1)*dy;stairs.push([x0+j*step,y],[x0+(j+1)*step,y]);}
  line(g,stairs,P.orange,5,.78+.22*batch);
  const targetY=y0-dy*4;
  seg(g,[x0-60,targetY],[x0+7*step+23,targetY],P.green,1.8,beat(b,'target')*.72,false,true);
  g.tex('1/N',175,targetY,28,'formula',{color:P.green,a:beat(b,'target')});
  g.tex('T = 32',371,763,31,'formula',{color:P.white,a:batch});
  g.tex('N = 8',599,763,31,'formula',{color:P.white,a:batch});
  g.tex('K = 1',801,763,31,'formula',{color:P.white,a:batch});
  const t=.065+.85*through(b,'fraction','ask'),pos=7*t,j=Math.floor(pos);
  const px=x0+step*pos,py=y0-(j+1)*dy;
  seg(g,[px,y0-9],[px,py],P.lightCyan,1.6,hardF,false,true);
  g.dot(px,py,9,P.gold,hardF,true);
  const tangent=beat(b,'derivative',24);
  // Flat-segment derivative only; the kink itself has no derivative.
  if(tangent){
    const l=Math.max(x0+j*step+2,px-32),r=Math.min(x0+(j+1)*step-2,px+32);
    seg(g,[l,py],[r,py],P.gold,6,tangent);
  }
  const rx=1426;
  term(g,'离散计数','Hard Dispatch',rx,200,38,P.white,until(b,'ask'));
  g.tex('f_i = \\frac{1}{T}\\sum_t \\mathbf{1}[i \\in \\operatorname{Top\\text{-}K}_t]',rx,314,36,'formula',{color:P.orange,a:.40+.60*hardF});
  g.tex(`f_i = \\frac{${j+1}}{32}`,rx,412,34,'formula',{color:P.white,a:hardF*until(b,'zero')});
  g.tex('\\frac{\\partial f_i}{\\partial W_{\\text{router}}} = 0',rx,413,36,'formula',{color:P.coral,a:beat(b,'zero')});
  term(g,'几乎处处','Almost Everywhere',rx,481,28,P.white,beat(b,'zero'));
  // The answer slot moves intact into the next shot; the lower central area stays clear for the shared ring.
  g.rect([1124,542,603,144],P.gold,2,.32+.68*q,true,true);
  g.tex('\\mathcal{L}_{\\text{aux}} =\\; ?',1426,611,54,'formula',{color:P.gold,a:.65+.35*q});
  term(g,'可微惩罚','Differentiable Penalty?',rx,759,34,P.gold,beat(b,'penalty'));
};

// Move one token at a time from an overfull bin to a deficient one. Every intermediate hard
// vector is a feasible dispatch of exactly 32 tokens, unlike eight independently rounded bars.
const states:number[][]=[counts.slice()];
while(states.at(-1)!.some(c=>c!==total/n)){
  const v=states.at(-1)!.slice(),hi=v.findIndex(c=>c>4),lo=v.findIndex(c=>c<4);
  v[hi]--;v[lo]++;states.push(v);
}
export const switchLoss:Scene=(g,b)=>{
  const up=beat(b,'loss',72),cx=mix(1426,991,up),cy=mix(612,142,up);
  const enter=beat(b,'open',50);
  const slot=1-up;
  if(slot>0){
    g.rect([cx-302,cy-70,604,141],P.gold,2,slot,true,true);
    g.tex('\\mathcal{L}_{\\text{aux}} =\\; ?',cx,cy,54,'formula',{color:P.gold,a:slot});
  }
  label(g,'Switch · Top-1',292,147,34,P.white,up);
  sumFormula(g,cx,cy,up,beat(b,'alpha',20),beat(b,'sum',22),beat(b,'hardTerm',22),beat(b,'softTerm',22));
  const product=beat(b,'pair',48),pairT=clamp((b.frame-b.row.cues.pair)/(b.row.cues.hard-b.row.cues.pair)),
    stop=beat(b,'stop',32),softOn=beat(b,'soft',40),balanced=through(b,'uniform','one');
  const a=enter, hardIndex=Math.min(states.length-1,Math.floor(balanced*(states.length-1)+.00001));
  const f=states[hardIndex].map(c=>c/total),p=soft.map(v=>mix(v,1/n,balanced));
  // The two channels are still visible while the question slot unfolds into the expression.
  const shift=(1-up)*(-280),squeeze=mix(.53,1,up),bx=(i:number)=>gx(0)+shift+(gx(i)-gx(0))*squeeze;
  const rows=[{y:407,vs:f,col:P.orange},{y:714,vs:p,col:P.cyan}];
  for(const [r,{y,vs,col}] of rows.entries()){
    const dim=r===0?1:.30+.70*Math.max(product*.6,softOn);
    seg(g,[bx(0)-54,y],[bx(7)+54,y],P.axis,1.8,a);
    for(let i=0;i<n;i++){
      const x=bx(i),h=vs[i]*410, w=56*squeeze;
      solid(g,x-w/2,y-h,w,h,col,dim*a);
      if(r===0)label(g,expert(i),x,y+30,23,P.white,up);
    }
  }
  const side=up;
  term(g,'硬占比','Hard Fraction',291,337,31,P.white,side);
  g.tex('f_i',291,399,52,'formula',{color:P.orange,a:side});
  label(g,'stop-grad',291,457,30,P.orange,side*stop);
  term(g,'软均值','Soft Mean',291,559,31,P.white,side);
  g.tex('P_i = \\frac{1}{T}\\sum_t s_{t,i}',291,635,34,'formula',{color:P.cyan,a:side});
  const pair=Math.min(7,Math.floor(pairT*8));
  const pairing=product*(1-beat(b,'hard',32));
  for(const i of EIGHT){
    const x=bx(i),focus=pair===i?1:.17;
    if(pairing>0){
      seg(g,[x,499],[x,534],P.gold,2.2,pairing*focus);
      label(g,'×',x,556,28,P.gold,pairing*focus);
    }
  }
  label(g,'13/32',bx(2),407-hard[2]*410-33,29,P.orange,beat(b,'hard')*until(b,'uniform'));
  label(g,soft[2].toFixed(3),bx(2),714-soft[2]*410-36,29,P.cyan,softOn*until(b,'uniform'));
  const sumStop=product&&pairT<1?pair:7;
  // Each little strip is that column's contribution to the running dot product, not a second score.
  for(const i of EIGHT){
    const x=bx(i),weight=n*f[i]*p[i];
    if(i<=sumStop)solid(g,x-39,747,Math.max(1.3,weight*105),7,P.gold,product*.9);
  }
  const value=n*f.reduce((s,c,i)=>s+(i<=sumStop?c*p[i]:0),0);
  g.tex('N \\sum f_i P_i = '+value.toFixed(2),1043,800,42,'formula',{color:P.gold,a:product});
  g.tex('f_i, P_i \\to 1/N',1560,803,30,'formula',{color:P.green,a:beat(b,'uniform',25)*until(b,'one',14)});
  g.tex('f_i = P_i = 1/N',1560,803,30,'formula',{color:P.green,a:beat(b,'one',15)});
};

function forceColumns(g:Stage,vals:number[],dispatch:number[],down:number,lm:number,ref:number,a=1) {
  const bottom=694,unit=780;
  baseline(g,bottom,a);
  const ty=bottom-unit/n;
  // Draw the reference behind the bars; text sits outside the columns.
  seg(g,[524,ty],[1666,ty],P.green,2,ref*.80*a,false,true);
  label(g,'1/N',462,ty,30,P.green,ref*a);
  for(const i of EIGHT){
    const x=gx(i),h=vals[i]*unit,top=bottom-h,pressure=dispatch[i]*224;
    solid(g,x-31,top,62,h,P.cyan,a);
    if(down>0)seg(g,[x,top-22-pressure*down],[x,top-21],P.coral,2.2+dispatch[i]*15,a*down,true);
    if(lm>0)seg(g,[x,bottom+55],[x,bottom+18],P.green,3.4,a*lm,true);
    label(g,expert(i),x,777,27,P.white,a);
  }
}
export const gradient:Scene=(g,b)=>{
  const deriv=beat(b,'derive',43),constant=beat(b,'constant',35),ans=beat(b,'answer',24);
  const done=through(b,'settle','equilibrium');
  const crowd=through(b,'derive','constant')*(1-done);
  const f=hard.map(v=>mix(1/n,v,crowd)),p=soft.map(v=>mix(1/n,v,crowd));
  sumFormula(g,964,147,1-deriv);
  if(deriv>0){
    // Differentiate one coordinate. The other seven summands vanish; stop-gradient f_i survives.
    g.tex('\\frac{\\partial \\mathcal{L}_{\\text{aux}}}{\\partial P_i} =',710,148,44,'formula',{color:P.white,a:deriv});
    g.tex('\\alpha N',924,148,54,'formula',{color:ans>.5?P.gold:P.white,a:deriv});
    g.tex('\\sum_j f_j \\frac{\\partial P_j}{\\partial P_i}',1216,148,42,'formula',{color:P.white,a:deriv*until(b,'answer')});
    g.tex('f_i',1008,148,54,'formula',{color:P.gold,a:ans});
    g.tex('\\frac{\\partial P_j}{\\partial P_i} = \\delta_{ij}',1419,236,28,'formula',{color:P.cyan,a:constant*until(b,'answer')});
    g.tex('f_i : \\text{stop-grad}',1351,149,30,'formula',{color:P.orange,a:ans});
  }
  const down=beat(b,'descent',58),lm=beat(b,'lm',56);
  forceColumns(g,p,f,down,lm,.58+.42*done);
  g.tex('E_3 : 8\\alpha \\times \\tfrac{13}{32} = 3.25\\alpha',1358,311,32,'formula',{color:P.gold,a:down*until(b,'settle')});
  term(g,'软概率','Mean Gate',295,387,34);
  g.tex('P_i',295,465,58,'formula',{color:P.cyan});
  g.tex('-\\alpha N f_i',295,568,44,'formula',{color:P.coral,a:down});
  g.tex('-\\nabla \\mathcal{L}_{\\text{LM}}',295,656,38,'formula',{color:P.green,a:lm});
  term(g,'拥挤反馈','Crowding Pressure',1004,840,31,P.coral,down*until(b,'settle'));
  term(g,'动态平衡','Dynamic Equilibrium',1004,841,35,P.green,beat(b,'settle',37));
};

function dial(g:Stage,x:number,y:number,r:number,v:number,a:number){
  const start=.79*Math.PI,range=1.42*Math.PI,t=start+v*range;
  arc(g,x,y,r,start,start+range,P.white,2.5,a);
  for(let i=0;i<=10;i++){
    const q=start+range*i/10,u=Math.cos(q),z=Math.sin(q);
    seg(g,[x+(r-8)*u,y+(r-8)*z],[x+(r+5)*u,y+(r+5)*z],P.axis,2,a);
  }
  seg(g,[x,y],[x+(r-18)*Math.cos(t),y+(r-18)*Math.sin(t)],P.gold,5,a,true);
  g.dot(x,y,6,P.gold,a,true);
}
export const dilemma:Scene=(g,b)=>{
  const high=beat(b,'high',75),low=beat(b,'low',75),back=beat(b,'back',42),
    knob=mix(mix(.50,.92,high),.08,low),q=beat(b,'ppl',22)*(1-low);
  const inherit=1-beat(b,'dial',34,-34);
  if(inherit>0){
    const old=new Stage(g.bilingual);
    forceColumns(old,hard.map(()=>1/n),hard.map(()=>1/n),1,1,1);
    term(old,'动态平衡','Dynamic Equilibrium',1004,841,35,P.green);
    old.tex('\\frac{\\partial \\mathcal{L}}{\\partial P_i} = \\alpha N f_i',961,152,44,'formula',{color:P.gold});
    for(const m of old.items){m.a*=inherit;g.items.push(m);}
    if(inherit===1)return;
  }
  const from=g.items.length;
  term(g,'均衡系数','Loss Weight',403,166,39);
  dial(g,409,405,137,knob,1);
  g.tex('\\alpha',409,566,64,'formula',{color:P.gold});
  g.tex('\\mathcal{L} = \\mathcal{L}_{\\text{LM}} + \\mathcal{L}_{\\text{aux}}',410,692,42,'formula',{color:P.white});
  // The displayed loss takes the dial's α through its auxiliary term.
  line(g,[[408,585],[408,623],[541,623],[541,648]],P.gold,2.3,.88);
  const wiring=1-low;
  if(wiring>0){
    term(g,'语言建模','Language Modeling',1212,153,36,P.white,wiring);
    // Separation of the two actual pathways: activation travels right, penalty gradient travels left.
    nodeBoxes(g,wiring);
    const pathA:Pt[]=[[838,413],[924,413],[924,315],[1124,315]];
    const pathB:Pt[]=[[838,413],[924,413],[924,514],[1124,514]];
    line(g,pathA,P.green,3,wiring*(1-.80*high));line(g,pathB,P.purple,3,wiring*(.20+.80*high));
    const diverted=beat(b,'divert',50);
    flow(g,pathA,b.frame,110,P.gold,wiring*(1-diverted),2,6);
    flow(g,pathB,b.frame,110,P.gold,wiring*diverted,2,6);
    label(g,'PPL',1551,336,40,P.white,wiring);
    const pts:Pt[]=[[1429,490],[1467,487],[1508,489],[1547,487],[1593,487-35*q],[1648,487-102*q]];
    line(g,pts,q>0?P.coral:P.green,4,wiring);
    g.dot(...pts[5],7,q>0?P.coral:P.green,wiring,true);
    const p:Pt[]=[[1189,596],[1189,664],[728,664],[728,494]];
    line(g,p,P.purple,3+4*high,wiring*back);
    flow(g,p,b.frame,99,P.purple,wiring*back,3,6);
    seg(g,[728,520],[728,494],P.purple,4,wiring*back,true);
    g.tex('\\nabla \\mathcal{L}_{\\text{aux}}',984,723,36,'formula',{color:P.purple,a:wiring*back});
    term(g,'梯度干扰','Gradient Interference',1190,815,32,P.purple,wiring*back);
  }
  if(low>0){
    term(g,'慢卡','Straggler GPU',1192,178,39,P.coral,low);
    const a=low,x=833,end=1583;
    const lens=[.48,.41,1,.34,.47,.36,.42,.32];
    for(const i of EIGHT){
      const y=280+i*53,col=i===2?P.coral:P.cyan,w=(end-x)*lens[i];
      label(g,'GPU '+i,748,y+12,24,P.white,a,'right');
      solid(g,x,y,w,24,col,a*(i===2?1:.83));
      if(i!==2){seg(g,[x+w+10,y+12],[end-11,y+12],P.lightCyan,1.5,a*.5,false,true);}
    }
    seg(g,[end+6,240],[end+6,704],P.coral,3,a);
    term(g,'同步屏障','Barrier',end-24,769,30,P.white,a);
  }
  if(inherit>0)for(const m of g.items.slice(from))m.a*=1-inherit;
};
function nodeBoxes(g:Stage,a:number){
  g.glass([649,348,167,132],P.blue,a);g.tex('u_t',732,412,52,'formula',{color:P.white,a});
  g.glass([1147,262,175,107],P.green,a);g.tex('\\operatorname{FFN}_3',1234,315,34,'formula',{color:P.white,a});
  g.glass([1147,460,175,107],P.purple,a);g.tex('\\operatorname{FFN}_7',1234,514,34,'formula',{color:P.white,a});
}
