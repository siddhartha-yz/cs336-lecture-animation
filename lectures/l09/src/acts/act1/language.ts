import {Stage, Clock, P, appear, axes, clamp, ease, glass, mix, retire, ring, sample, source,
  text, trace, travel, type XY} from './geometry';
import {bleuSamples, learners} from './observations';

export function bankoBrill(g:Stage,b:Clock) {
  const a=appear(b,'history'),ctx=appear(b,'context'),choice=appear(b,'choose');
  const evidence=appear(b,'performance'),four=appear(b,'four');
  const scan=travel(b,'million','billion'),read=appear(b,'million',16),compare=appear(b,'data',43);
  text(g,'真实混淆词语境 · Real Context (then vs than)',208,157,29,ctx*retire(b,'data'),'left');
  const examples=['Better late than never.','I would rather go [ ___ ] stay','If not now, then when?'];
  for(const [i,sentence] of examples.entries()){
    const y=229+i*108, focus=i===1?1:.20;
    glass(g,[211,y,474,78],i===1?P.cyan:P.blue,a*focus);
    text(g,sentence,448,y+39,i===1?32:26,a*focus,'center',P.white,'sample');
  }
  text(g,'P(word | context) · Context Vote',214,565,26,choice,'left',P.white,'formula');
  // The worked context voter starts with one pseudocount per word. Each corpus
  // decade on the slice adds one comparative-context vote, not a reported
  // probability from the study. Fractional votes interpolate between tick marks.
  const votes=appear(b,'than')*(1+3*scan);
  const preference=(1+votes)/(2+votes);
  for(const [i,word] of ['then','than'].entries()){
    const y=622+i*73,lit=appear(b,word,20),prob=i===0?1-preference:preference;
    text(g,word,214,y,30,lit,'left');
    g.rect([309,y-15,286,30],i?P.gold:P.cyan,1.4,choice,true);
    g.data([309,y-15,286*prob,30],i?P.gold:P.cyan,.86*lit);
    if(i===1){
      const yes=appear(b,'than');
      g.rect([633,y-19,38,38],P.gold,2,yes,true);
      g.path([[641,y],[649,y+8],[663,y-10]],P.gold,3.4,yes);
    }
  }
  const L=806,R=1694,T=365,B=698;
  axes(g,{left:L,right:R+18,top:T-10,bottom:B},a);
  const x=(u:number)=>mix(L+22,R-9,u),y=(value:number)=>mix(B-8,T,(value-.75)/.22);
  for(const pct of [75,80,85,90,94,97]){
    const yy=y(pct/100);
    g.line([L-8,yy,L,yy],P.axis,1.4,a);
    // The top two ticks are close in value and still have independent baselines.
    text(g,pct+'%',L-34,yy,21,a,'right');
  }
  for(const [i,tick] of ['1M','10M','100M','1B'].entries()){
    const xx=x(i/3);
    g.line([xx,B,xx,B+8],P.axis,1.5,a);
    text(g,tick,xx,744,25,a);
  }
  text(g,'Disambiguation Accuracy',L,310,28,a,'left');
  text(g,'Words',R,795,25,a,'right');
  text(g,'四种学习器齐升 · 4 Learners (1M → 1B Words)',L,100,29,four,'left');
  const track=.03+.05*appear(b,'collect')+.15*travel(b,'more','tweaks')+.77*travel(b,'performance','corpus');
  for(const [i,s] of learners.entries()){
    const col=i%2,row=(i-col)/2,xx=L+col*446,yy=204+row*51;
    g.line([xx,yy,xx+50,yy],s.color,4,appear(b,'compare'));
    sample(g,xx+25,yy,s.color,four,5);
    text(g,s.name,xx+79,yy,26,four,'left');
    const at=(u:number):XY=>[x(u),y(s.accuracy(u))];
    trace(g,at,s.color,mix(.83,1,evidence)*a,0,track,4+appear(b,'climbed'));
    sample(g,...at(0),s.color,a,5.8);
  }
  const xx=x(scan);
  g.line([xx,T-4,xx,B-5],P.white,1.8,appear(b,'across'),false,true);
  for(const learner of learners)sample(g,xx,y(learner.accuracy(scan)),learner.color,read,6.5);
  // Compare different data sizes, including the best learner at 1M. Do not
  // force a crossing between two measured curves where the paper has none.
  const bestAt1M=learners[3].accuracy(0);
  g.line([x(0),y(bestAt1M),x(1),y(bestAt1M)],P.white,1.6,compare,false,false,true);
  ring(g,x(0),y(bestAt1M),12,P.gold,compare);
  ring(g,x(1),y(learners[0].accuracy(1)),12,P.gold,compare,2.4+appear(b,'improve'));
  text(g,'数据规模胜算法 · More Data Beats Tweaks',211,805,30,compare,'left');
  source(g,'Banko & Brill, 2001',appear(b,'banko'));
}

export function translation(g:Stage,b:Clock) {
  const a=appear(b,'other'), parallel=appear(b,'corpus'),bleu=appear(b,'bleu');
  const score=travel(b,'bleu','fit'), power=appear(b,'power'),three=appear(b,'three',20);
  const four=ease((b.frame-(b.row.cues.four-18))/24), bTerm=appear(b,'shift',24);
  text(g,'机器翻译平行语料 · Parallel Corpus & BLEU ↑',219,151,30,parallel*retire(b,'cubic'),'left');
  glass(g,[218,221,607,145],P.cyan,a);
  text(g,'EN   Scaling laws predict loss.',247,262,28,a,'left',P.white,'sample');
  text(g,"FR   Les lois d’échelle prédisent la perte.",247,324,27,a,'left',P.white,'sample');
  const cost=travel(b,'corpus','growing');
  text(g,'Human Translation Cost',220,414,26,appear(b,'translation'),'left');
  g.line([223,458,820,458],P.orange,2.2,a,false,true);
  for(let i=0;i<=12;i++){
    const x=224+i*49;
    g.line([x,452,x,465],P.orange,1.7,a);
  }
  g.data([223,447,574*cost,22],P.orange,.85*parallel);
  // Same axes and score throughout. Only the family and its one extra degree of freedom change.
  text(g,'Pow3',226,536,34,three,'left',P.gold);
  text(g,'y =',379,536,36,three,'left',P.white,'formula');
  text(g,'−',510,536,36,three,'left',P.white,'formula');
  text(g,'·',620,536,36,three,'left',P.white,'formula');
  for(const [value,x,key,ink] of [
    ['c',461,'c',P.green],['a',567,'a',P.cyan],['x⁻ᵅ',659,'alpha',P.gold],
  ] as const){
    const color=appear(b,key,16);
    text(g,value,x,536,36,three*(1-color),'left',P.white,'formula');
    text(g,value,x,536,36,three*color,'left',ink,'formula');
  }
  text(g,'Pow4',226,613,34,four,'left',P.purple);
  g.tex('y = c - (-ax + b)^{-\\alpha}',379,613,34,'formula',{a:four,align:'left',color:P.white,write:appear(b,'four',42)});
  const terms=[
    {symbol:'c',ink:P.green,key:'c'},{symbol:'a',ink:P.cyan,key:'a'},
    {symbol:'α',ink:P.gold,key:'alpha'},{symbol:'b',ink:P.purple,key:'shift'},
  ];
  for(const [i,t] of terms.entries()){
    const x=225+i*83,v=appear(b,t.key,18);
    glass(g,[x,676,60,69],t.ink,v);
    text(g,t.symbol,x+30,710,30,v);
  }
  const count=appear(b,'count');
  text(g,'3 Params',623,710,31,count*retire(b,'shift'),'left');
  text(g,'4 Params',623,710,31,bTerm,'left');
  text(g,'三参与四参幂律 · Pow3 (3) & Pow4 (4 Params)',218,806,28,four,'left');
  const L=991,R=1694,T=294,B=694,x=(u:number)=>mix(L+25,R-16,u);
  const y=(v:number)=>mix(B-17,T+16,(v-.14)/.09);
  axes(g,{left:L,right:R+16,top:T,bottom:B},a);
  const shapes=a*retire(b,'bleu',32), explore=travel(b,'author','forms');
  text(g,'f(x)',L,207,39,shapes,'left',P.white,'formula');
  text(g,'x',R,749,29,shapes*retire(b,'corpus'),'right',P.white,'formula');
  trace(g,t=>[x(t),B-47-244*(1-(1+6*t)**(-.88))],P.gold,shapes,0,mix(.35,1,explore),4);
  trace(g,t=>[x(t),B-47-250*(1-Math.exp(-2.7*t))],P.cyan,shapes,0,mix(.35,1,explore),3,true);
  text(g,'BLEU Score ↑',L,180,39,bleu,'left');
  text(g,'EN → FR',R+9,183,26,bleu,'right');
  text(g,'Parallel Corpus Size',R+10,755,29,parallel,'right');
  for(const tick of [15,18,21]){
    const yy=y(tick/100);g.line([L-8,yy,L,yy],P.axis,1.5,bleu);
    text(g,String(tick),L-30,yy,24,bleu,'right');
  }
  for(let i=0;i<5;i++)g.line([x(i/4),B,x(i/4),B+9],P.axis,1.5,a);
  const p3=(u:number)=>.75-.53271238*u**(-.02785848);
  // The shifted power has the paper's Pow4 form after a change of units in x.
  const p4=(u:number)=>.75-.53215928*(u+.00464759)**(-.0295263);
  const from=bleuSamples[0][0],fit=travel(b,'fit','three');
  trace(g,t=>[x(t),y(p3(t))],P.gold,power*(1-.76*bTerm),from,mix(from,1,fit),4);
  trace(g,t=>[x(t),y(p4(t))],P.purple,four,from,mix(from,1,four),4);
  for(const [u,v] of bleuSamples){
    const lit=ease((score-u*.82)/.18);
    sample(g,x(u),y(v),P.cyan,bleu*lit,6.7);
  }
  text(g,'≠ x³',R-91,260,35,appear(b,'cubic'),'right',P.coral,'formula');
  text(g,'x⁴',R,260,35,appear(b,'quartic'),'right',P.coral,'formula');
  const residual=appear(b,'predictive');
  for(const [u,v] of bleuSamples.slice(-3)){
    g.line([x(u),y(p4(u)),x(u),y(v)],P.white,2.3,residual);
    ring(g,x(u),y(v),10,P.cyan,residual,1.8);
  }
  text(g,'参数数非高次幂 · Parameter Count ≠ x³, x⁴',R+12,803,28,appear(b,'cubic'),'right');
  source(g,'Kolachina et al., 2012',appear(b,'year'));
}

export function hestness(g:Stage,b:Clock) {
  const a=appear(b,'open'),year=appear(b,'year'),later=appear(b,'later');
  text(g,'2017 跨域神经缩放 · Hestness 2017 (3 Domains)',211,119,33,year,'left');
  text(g,'2017 · 3 Years Before 2020',1709,119,31,later,'right');
  // Independent log-ratio axes. Each fitted segment is anchored at a reference error
  // for its own task. Hestness et al. report −.299 (CER), −.128 (NMT), −.0936 (RHN).
  const tasks=[
    {name:'Speech Recognition',slope:.299,color:P.green,cue:'speech'},
    {name:'Machine Translation',slope:.128,color:P.cyan,cue:'translation'},
    {name:'Language Modeling',slope:.0936,color:P.gold,cue:'language'},
  ];
  const draw=travel(b,'trend','language');
  for(const [i,task] of tasks.entries()){
    const l=229+510*i,r=l+427,top=220,bot=402;
    text(g,task.name,l,177,29,a,'left');
    axes(g,{left:l,right:r,top,bottom:bot},a);
    const at=(v:number):XY=>[l+26+361*v,top+27+task.slope*411*v];
    const span=mix(.52,1,draw),lit=appear(b,task.cue);
    trace(g,at,task.color,a,0,span,4.6);
    ring(g,...at(span),7,task.color,lit);
    text(g,'log(ε/ε₀)',l+30,bot-32,20,a,'left');
    text(g,'log(n/n₀)',r,bot+34,20,a,'right');
    const metric=a*retire(b,'emergence',30), doubling=travel(b,'year','origin');
    text(g,['Character Error Rate','Translation Token Error','Character Cross-Entropy'][i],l,564,28,metric,'left');
    const normalized=a*(1-appear(b,'emergence',26));
    g.rect([l,638,400,55],task.color,1.8,normalized,true);
    g.data([l,638,400*2**(-task.slope*doubling),55],task.color,.86*normalized);
    text(g,'n → 2n',l,750,28,metric*year,'left',P.white,'formula');
    text(g,'β = −'+task.slope,r-26,750,27,metric*appear(b,'origin'),'right',P.white,'formula');
  }
  const fixed=appear(b,'compute'),speed=travel(b,'speed','systems'),final=appear(b,'accuracy',18);
  const device=appear(b,'emergence'),l=234,r=862,base=752,top=636;
  text(g,'Fixed Time Budget',l,488,33,device,'left');
  for(let i=0;i<2;i++){
    const y=550+41*i;
    text(g,i?'2×':'1×',l,y,23,i?appear(b,'speed'):device,'left');
    for(let j=0;j<8;j++){
      const x=l+82+j*55;
      g.data([x,y-8,50,16],i?P.green:P.blue,.86*device);
      if(i)g.line([x+25,y-8,x+25,y+8],P.white,1.2,appear(b,'speed'));
    }
  }
  g.line([l+528,531,l+528,607],P.gold,2.4,device);
  text(g,'T',l+574,571,31,device);
  axes(g,{left:l,right:r,top,bottom:base},device);
  const run=(t:number):XY=>[l+25+563*t,645+92*(1-Math.exp(-2.6*t))];
  trace(g,run,P.green,device,0,mix(.48,1,fixed),3.4);
  const here=mix(.43,.86,speed);
  g.line([run(.43)[0],run(.43)[1]+13,run(.43)[0],base-2],P.white,1.6,fixed,false,false,true);
  ring(g,...run(.43),9,P.white,fixed);
  sample(g,...run(here),P.green,fixed,9);
  text(g,'2× Faster Systems',r,487,25,appear(b,'speed'),'right');
  text(g,'速度即精度 · Systems Speed → Accuracy',l,812,30,appear(b,'systems'),'left');
  const L=1074,R=1692,T=603,B=754;
  axes(g,{left:L,right:R+12,top:T-9,bottom:B},device);
  text(g,'Smooth Loss → Discrete Accuracy',L,485,31,appear(b,'emergence'),'left');
  const crossing=(.97-.61)/.68;
  const advance=.10+(crossing-.10)*travel(b,'emergence','jump')+
    (.82-crossing)*travel(b,'jump','smooth')+.15*speed;
  const threshold=.61, y=(v:number)=>mix(B-12,T+8,v);
  const loss=(t:number,i:number)=>.97-.68*t+(i-1)*.052;
  g.line([L+8,y(threshold),R,y(threshold)],P.gold,2.1,appear(b,'discrete'),false,true,true);
  text(g,'Decision Threshold',R,553,25,appear(b,'discrete'),'right');
  for(let i=0;i<3;i++){
    const active=appear(b,'emergence'),score=loss(advance,i),xx=L+24+525*advance;
    const hit=clamp((threshold-score)/.014);
    const lampX=L+16+80*i;
    // Each indicator belongs to one example; its loss is continuous across the decision boundary.
    glass(g,[lampX,524,54,61],P.coral,active*(1-hit));
    glass(g,[lampX,524,54,61],P.green,active*hit);
    text(g,score<=threshold?'1':'0',lampX+27,554,24,active);
    const color=i===1?P.cyan:P.blue;
    trace(g,t=>[L+24+525*t,y(loss(t,i))],color,active*(i===1?1:.38),0,advance,i===1?3.7:1.8);
    sample(g,xx,y(score),color,active,4.8);
  }
  text(g,'平滑损失与离散涌现 · Smooth Loss vs Emergence',R+12,791,27,appear(b,'emergence'),'right');
  source(g,'Hestness et al., 2017',appear(b,'hestness'));
  // When the final accuracy word arrives the doubled-distance endpoint gets its own readout.
  ring(g,...run(here),15,P.gold,final);
}
