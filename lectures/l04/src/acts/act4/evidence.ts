import {P,type Pt,type Painter,mix,ease,on,travel,focus,text,term,
  axis,tickX,tickY,trace,source} from './ink';

// Fedus, Zoph & Shazeer, JMLR 2022, Fig. 4. Left: perplexity (not log perplexity).
// Right: the reported negative log perplexity is sign-flipped to plot loss ↓.
// Coordinates sampled at labelled ticks; curves stop where the published series stop.
const counts=[1,8,32,128,256],ppl=[6.00,5.50,5.13,4.92,4.85];
const steps=[20,30,45,60,80,110,150,210,280,360,450];
const t5=[1.953,1.859,1.787,1.747,1.709,1.676,1.644,1.616,1.592,1.575,1.561];
const switch64=[1.780,1.688,1.609,1.559,1.517,1.475,1.439,1.404,1.376,1.355,1.338];

export const scaling:Painter=(g,b)=>{
  const loc=[272,880,1506],hist=[on(b,'shazeer'),on(b,'gshard'),on(b,'switch')];
  const labels=['Shazeer · 2017','GShard · 2020','Switch · 2022'];
  g.line([loc[0],195,loc[2],195],P.axis,2,.9,false,true);
  for(let i=0;i<3;i++){
    const a=focus(hist[i],.23);
    g.dot(loc[i],195,8,P.gold,a,true);
    text(g,labels[i],loc[i],139,41,P.white,a,'center','anchor');
  }
  const x=248,r=827,y=653,top=319;
  const X=(n:number)=>x+27+Math.log2(n)/8*(r-x-57);
  const Y=(v:number)=>y-19-(v-4.8)/1.2*(y-top-45);
  const keys=['one','eight','thirtytwo','onetwentyeight','twofiftysix'];
  term(g,'测试困惑度','Test perplexity',x,267,35,P.cyan);
  axis(g,x,top,r,y);[5,5.5,6].forEach(v=>tickY(g,x,Y(v),String(v)));
  const points=counts.map((n,i):Pt=>[X(n),Y(ppl[i])]);
  counts.forEach((n,i)=>{
    const sel=on(b,keys[i],12);
    tickX(g,X(n),y,String(n),focus(sel,.45));
    if(i>0){
      trace(g,[points[i-1],points[i]],1,P.cyan,.20,3);
      trace(g,[points[i-1],points[i]],sel,P.cyan,1,4.5);
    }
    g.dot(...points[i],7.5,P.cyan,focus(sel,.22),true);
  });
  text(g,'Experts',530,737,33,P.white);
  text(g,'≈4.85',points[4][0],points[4][1]-43,27,P.cyan,on(b,'test'),'center','number');
  text(g,'1× active FLOPs',530,795,33,P.gold,focus(on(b,'fixed'),.28));
  const l=1042,rr=1704,rx=(s:number)=>l+14+s/450*(rr-l-40);
  const ry=(s:number)=>y-14-(s-1.3)/.7*(y-top-38);
  const series=(v:number[])=>steps.map((n,i):Pt=>[rx(n),ry(v[i])]);
  term(g,'测试损失','Log perplexity',l,267,35,P.green);
  axis(g,l,top,rr,y);
  [1.4,1.6,1.8,2.0].forEach(v=>tickY(g,l,ry(v),v.toFixed(1)));
  [0,150,300,450].forEach(v=>tickX(g,rx(v),y,v===0?'0':v+'k'));
  text(g,'Training steps  ∝  total FLOPs',1362,737,32,P.white);
  const base=on(b,'history',45),sw=on(b,'switch',44);
  trace(g,series(t5),1,P.lightCyan,.22,3.2);
  trace(g,series(t5),base,P.lightCyan,1,3.2);
  trace(g,series(switch64),1,P.green,.18,4);
  trace(g,series(switch64),sw,P.green,1,4);
  text(g,'T5-Base',rr-31,ry(1.561)-27,27,P.lightCyan,focus(base,.26),'right','anchor');
  text(g,'Switch · 64',rr-31,ry(1.338)-28,27,P.green,focus(sw,.23),'right','anchor');
  const hit=on(b,'convergence',36),qy=ry(1.56);
  g.line([rx(60),qy,rx(450),qy],P.gold,2.2,hit,false,false,true);
  [60,450].forEach(v=>{
    g.dot(rx(v),qy,6.5,P.gold,hit,true);
    g.line([rx(v),qy,rx(v),y],P.gold,1.8,hit,false,false,true);
  });
  text(g,'60k',rx(60),y+28,25,P.gold,on(b,'speed'));
  source(g,'Shazeer et al., 2017; Fedus et al., 2022',1700);
};

// OLMoE, arXiv:2409.02060v2, Fig. 4 (bottom centre): C4 loss vs wall time
// on 128 H100s. ~2× is time to quality; the paper's token-budget ratio is ~3×.
const hours=[.5,.65,.8,1,1.25,1.5,2,2.5,3,3.5,4,4.5,5,5.5,6,6.5,7];
const moe=[3.84,3.59,3.43,3.32,3.20,3.11,3.04,2.98,2.94,2.90,2.88,2.86,2.84,2.82,2.80,2.79,2.78];
const dense=[3.65,3.43,3.33,3.25,3.17,3.13,3.08,3.03,3.00,2.97,2.95,2.93,2.91,2.90,2.89,2.88,2.87];
function timeAt(values:number[],target:number){
  const i=values.findIndex(v=>v<=target);
  if(i<1)throw Error('C4 target must be crossed inside the sampled run');
  return mix(hours[i-1],hours[i],(values[i-1]-target)/(values[i-1]-values[i]));
}
// Same paper, Table 4: arithmetic mean of the six 5-shot accuracies, not an
// author-reported aggregate. Both 7B peers are named rather than pooled.
const peers=[
  {name:'Qwen1.5-MoE',active:2.7,scores:[62.4,80.0,77.4,91.6,81.0,72.3]},
  {name:'OLMo-7B',active:6.9,scores:[54.9,80.5,68.0,85.7,79.3,73.2]},
  {name:'Llama 2-7B',active:6.7,scores:[46.2,78.9,54.2,84.0,77.5,71.7]},
];
const mean=(xs:number[])=>xs.reduce((s,v)=>s+v,0)/xs.length;
const quality=dense[dense.length-1];
export const openEvidence:Painter=(g,b)=>{
  const study=on(b,'study'),match=on(b,'match'),speed=on(b,'twice',15);
  const q=on(b,'qwen',30),active=on(b,'active'),cmp=on(b,'peers',24);
  // The measured traces live on black glass, with no paper insert at this join.
  g.glass([162,235,759,477],P.blue,.52);
  g.glass([998,235,754,477],P.blue,.52);
  term(g,'训练用时','Time to quality',169,134,46,P.white);
  text(g,'OLMoE  /  C4',170,195,32,P.lightCyan,1,'left','anchor');
  const lx=254,rr=875,y=619,tt=289;
  const X=(v:number)=>lx+v/7.3*(rr-lx-8);
  const Y=(v:number)=>y-(v-2.70)/1.22*(y-tt);
  axis(g,lx,tt,rr,y);[2.8,3.2,3.6].forEach(n=>tickY(g,lx,Y(n),n.toFixed(1)));
  [1,3,5,7].forEach(n=>tickX(g,X(n),y,n+' h'));
  text(g,'Validation loss ↓',lx+12,260,26,P.white,1,'left','anchor');
  const coords=(arr:number[])=>hours.map((v,i):Pt=>[X(v),Y(arr[i])]);
  [dense,moe].forEach((v,i)=>{
    const c=i?P.green:P.lightCyan;
    trace(g,coords(v),1,c,.20,3);
    trace(g,coords(v),i?travel(b,'study','match'):on(b,'study',50),c,1,4.5);
  });
  // Key the two series inside the large empty upper-right corner of the plot.
  [P.lightCyan,P.green].forEach((c,i)=>{
    const yy=315+43*i;g.line([646,yy,697,yy],c,3.5,focus(study));
    text(g,i?'OLMoE':'Dense',713,yy,31,c,focus(study),'left','anchor');
  });
  const cx=X(timeAt(moe,quality)),cy=Y(quality),last=X(7);
  g.line([cx,cy,last,cy],P.gold,2,match,false,true,true);
  for(const xx of [cx,last]){
    g.line([xx,cy,xx,y],P.gold,2.0,match,false,false,true);g.dot(xx,cy,7,P.gold,match,true);
  }
  text(g,'≈2×',305,770,79,P.gold,speed,'center','number');
  text(g,'faster',450,779,43,P.gold,speed,'center','anchor');
  const setup=1-ease((b.frame-b.row.cues.qwen+37)/27);
  if(setup>0){
    term(g,'激活预算','Active budget',1008,134,43,P.white,setup);
    text(g,'128 H100s',1009,195,31,P.lightCyan,setup,'left','anchor');
    const bx=1082,bw=563,aw=bw*1.3/6.9,control=on(b,'control',24);
    for(let i=0;i<2;i++){
      const yy=382+i*169;
      text(g,i?'OLMoE':'Dense',bx,yy-50,36,P.white,setup,'left','anchor');
      g.data([bx,yy-12,aw,43],P.gold,setup);
      if(i)g.glass([bx+aw,yy-12,bw-aw,43],P.lightCyan,setup*focus(control,.30));
      text(g,'1.3B active',bx,yy+66,28,P.gold,setup,'left','number');
      if(i)text(g,'6.9B total',bx+bw,yy+66,28,P.white,setup*control,'right','number');
    }
  }
  // Keep the per-model MMLU comparison on its own axes. Fig. 4 reports C4 and
  // HellaSwag over wall time, not MMLU. Table 4 supplies the MMLU observations.
  const mmlu=q*(1-ease((b.frame-b.row.cues.deepseek+33)/23));
  const six=on(b,'deepseek',20);
  term(g,'下游评测','MMLU',1008,134,43,P.white,mmlu);
  term(g,'下游均分','Six-task mean',1008,134,43,P.white,six);
  text(g,'5-shot accuracy (%)',1009,195,31,P.lightCyan,q,'left','anchor');
  const ax=1080,ar=1706,az=619,px=(n:number)=>ax+(n-1)/7.2*(ar-ax);
  axis(g,ax,284,ar,az,q);
  [2,4,6,8].forEach(n=>tickX(g,px(n),az,n+'B',q));
  text(g,'Active parameters',1400,686,26,P.white,q,'center','anchor');
  for(const [aggregate,opacity] of [[false,mmlu],[true,six]] as const){
    if(opacity<=0)continue;
    const py=(n:number)=>az-(aggregate?(n-64)/16:(n-40)/28)*302;
    (aggregate?[68,72,76]:[45,55,65]).forEach(n=>tickY(g,ax,py(n),String(n),opacity));
    peers.forEach((p,i)=>{
      const a=(i===0?active:cmp)*opacity,xx=px(p.active),yy=py(aggregate?mean(p.scores):p.scores[0]);
      const c=i===0?P.gold:P.cyan;
      g.line([xx,yy,xx,az],c,1.5,a*.6,false,false,true);
      g.dot(xx,yy,10,c,a,true);
      if(i===0){
        text(g,p.name,xx+20,yy-22,31,c,a,'left','anchor');
        text(g,'2.7B',xx+18,yy+28,29,P.white,a,'left','number');
      }else{
        text(g,p.name,xx-18,yy+(i===1?-16:19),27,P.white,a,'right','anchor');
      }
    });
  }
  const models=['DeepSeek-V2','Llama 4','GPT-OSS'],k=['deepseek','llama','gpt'];
  models.forEach((s,i)=>text(g,s,[858,1195,1550][i],773,38,P.white,on(b,k[i]),'center','anchor'));
  source(g,'Muennighoff et al., 2024',1743,838,focus(study,.28));
};

// Approximate validation-loss trajectories from Clark et al., 2022, Fig. 7:
// 130M backbone, dense vs 8 experts, 15k–100k steps. The two trained
// routers nearly coincide at this size. The *policy update* displayed beside
// them is a separate mathematical object, not fabricated noisy loss data.
const kSteps=[15,20,25,35,50,70,85,100];
const curves=[
  [2.96,2.92,2.89,2.85,2.81,2.78,2.76,2.75],
  [2.91,2.86,2.82,2.78,2.74,2.71,2.69,2.67],
  [2.86,2.80,2.77,2.73,2.69,2.65,2.64,2.62],
];
export const alternatives:Painter=(g,b)=>{
  const hx=on(b,'hash'),map=on(b,'map',24),learn=on(b,'learned',22),rl=on(b,'rl',28);
  const x=225,r=1120,y=685,top=246;
  const X=(v:number)=>x+26+(v-15)/85*(r-x-63);
  const Y=(v:number)=>y-16-(v-2.60)/.40*(y-top-26);
  term(g,'验证损失','Validation loss',198,134,44,P.white);
  text(g,'130M    /    8 experts',201,196,29,P.white,1,'left','anchor');
  axis(g,x,top,r,y);[2.6,2.7,2.8,2.9,3].forEach(v=>tickY(g,x,Y(v),v.toFixed(1)));
  [25,50,75,100].forEach(v=>tickX(g,X(v),y,v+'k'));
  text(g,'Training steps',672,777,33,P.white);
  const parts=[on(b,'baselines',45),travel(b,'hash','win'),on(b,'learned',45)];
  curves.forEach((row,i)=>{
    const c=[P.white,P.lightCyan,P.green][i],pts=kSteps.map((s,j):Pt=>[X(s),Y(row[j])]);
    trace(g,pts,1,c,.17,2.5,0,i===0);
    trace(g,pts,parts[i],c,i===0?.75:1,3.7,0,i===0);
  });
  const legend=(label:string,c:string,yy:number,a:number,dashed=false)=>{
    g.line([755,yy,812,yy],c,3.5,a,false,false,dashed);text(g,label,830,yy,27,c,a,'left','anchor');
  };
  legend('Dense',P.white,260,1,true);legend('Fixed hash',P.lightCyan,302,focus(hx));
  legend('Learned · S-BASE',P.green,344,focus(learn));
  // At the precision of Fig. 7 the two learned 8-expert traces coincide.
  // Overlay the sampled RL-R trace; the noisy gradient belongs to the separate right axis.
  trace(g,kSteps.map((s,j):Pt=>[X(s),Y(curves[2][j])]),rl,P.orange,.90,2.3,0,true);
  legend('RL-R',P.orange,386,rl,true);
  term(g,'哈希路由','Hash routing',1203,189,35,P.lightCyan,focus(hx)*mix(1,.23,rl));
  text(g,'id mod N',1455,285,51,P.lightCyan,focus(map)*mix(1,.23,rl));
  const hashRows=[{id:17,e:1},{id:24,e:0},{id:33,e:1}];
  hashRows.forEach(({id,e},i)=>{
    const yy=369+76*i,a=focus(map,.17)*(1-rl);
    text(g,String(id),1273,yy,37,P.white,a,'center','sample','mono');
    g.line([1314,yy,1500,yy],P.lightCyan,2.5,a,true,true);
    text(g,'E['+e+']',1590,yy,37,P.lightCyan,a,'center','formula','mono');
  });
  const band=on(b,'bandit'),v=on(b,'variance');
  if(rl>0){
    term(g,'策略梯度','REINFORCE',1216,368,37,P.orange,rl);
    g.tex('(R - b)\\nabla \\log \\pi',1455,435,39,'formula',{color:P.white,a:band});
    // Two-action Bernoulli gate, positive unit advantage, p = 1/2:
    // d log π(a)/d logit = a − p. Each draw returns +1/2 or −1/2.
    const s=[1,0,1,1,0,0,1,0,1,0,0,1],xx=1244,dy=64,base=587;
    const pts=s.flatMap((n,j):Pt[]=>[[xx+32*j,base+(n? -dy:dy)],[xx+32*j+20,base+(n?-dy:dy)]]);
    g.line([1217,base,1665,base],P.axis,1.6,rl,false,true);
    text(g,'+½',1205,base-dy,24,P.white,v,'right');text(g,'−½',1205,base+dy,24,P.white,v,'right');
    trace(g,pts,travel(b,'bandit','gate'),P.orange,rl,3.4,4.4);
    text(g,'Sampled update',1455,712,30,P.orange,v,'center','anchor');
  }
  source(g,'Bengio et al., 2013; Clark et al., 2022',1711,829);
};
