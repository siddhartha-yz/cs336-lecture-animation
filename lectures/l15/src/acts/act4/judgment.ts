import {Clock, Stage, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {along, headings, ledger, math, section, source, trace, type Point} from './drawing';

function reply(g:Stage, x:number, y:number, sub:'w'|'l', alpha:number) {
  math(g,'y',x-6,y,35,alpha);
  math(g,sub,x+12,y+12,20,alpha);
}

function preference(g:Stage,x:number,y:number,alpha:number) {
  reply(g,x-62,y,'w',alpha);
  math(g,'≻',x,y,33,alpha);
  reply(g,x+62,y,'l',alpha);
}

const writerShares = [50.4,43.0,45.2,49.4,54.7,55.1,56.9];

export function writers(g:Stage,b:Clock) {
  const study=b.fade('study'), blind=b.fade('blind'), chart=b.fade('overall',.85);
  headings(g,b,[
    ['overall','专业写手与模型几乎平分秋色','50.4% Writers vs 49.6% Model'],
    ['own','写手也会偏爱 AI 摘要胜过自己的稿件','Writers Picked AI Over Their Own'],
    ['skills','亲手写与慧眼挑是不同的本事','Generating ≠ Recognizing Good'],
  ],P.cyan);
  // Manuscripts become anonymous before a single preference is shown.
  [P.cyan,P.purple].forEach((color,i)=>{
    const x=327+704*i, y=298, a=1-chart;
    const bars=i?[.91,.77,.84,.58]:[.88,.69,.91,.53];
    g.glass([x,y,556,369],color,a);
    math(g,i?'Instruct Davinci':'Freelance writer',x+278,y+60,34,a*(1-blind));
    math(g,i?'B':'A',x+278,y+60,38,a*blind);
    g.line([x+42,y+107,x+514,y+107],color,2,a*.8);
    ledger(g,x+64,y+148,432,bars,P.white,a*(.4+.6*study));
    ledger(g,x+64,y+263,432,bars.slice(1),color,a*b.fade('demos'));
  });
  math(g,'News summarization',960,236,32,study*(1-chart));
  const l=572,r=1340,w=r-l;
  section(g,335,239,'自由撰稿人   Freelance writers',P.cyan,chart);
  section(g,1091,239,'模型   Instruct Davinci',P.purple,chart);
  const detail=b.fade('raters',1.15);
  writerShares.forEach((v,i)=>{
    const y=i===0?318:367+i*59;
    const a=chart*(i===0?1:detail);
    const pct=v/100;
    g.text(i===0?'综合评审':'评审 '+i,290,y,26,'anchor',{align:'left',a});
    const figures=i===0?a*b.fade('shares'):a;
    math(g,v.toFixed(1)+'%',485,y,i===0?32:26,figures);
    math(g,(100-v).toFixed(1)+'%',1433,y,i===0?32:26,figures);
    const height=i===0?48:28;
    const seam=l+w*pct;
    g.data([l,y-height/2,seam-l,height],P.cyan,.88*a);
    g.data([seam,y-height/2,r-seam,height],P.purple,.84*a);
  });
  const mid=(l+r)/2;
  g.line([mid,285,mid,754],P.white,1.6,chart*.78,false,true,true);
  math(g,'50%',mid,792,25,chart);
  g.line([287,377,1616,377],P.axis,1.2,chart,false,true);
  // Compare the published shares and the interview in distinct regions.
  const interview=b.fade('interview');
  section(g,290,839,'写手回访   ·   读完 AI 草稿后重新选择',P.green,interview);
  source(g,'Zhang et al., 2023 · Fig. 5',study);
}

export function balance(g:Stage,b:Clock) {
  headings(g,b,[
    ['generate','从头构造证明难度很高','Generating a Proof Is Hard'],
    ['verify','核查现成证明容易得多','Verification Is Far Easier'],
    ['self','DeepSeek 借助自验证','Self-Verification Advantage'],
  ],P.green);
  const tilt=.112*b.fade('asymmetry',2.2)+.037*b.fade('easier',1.2);
  const fulcrum:Point=[960,351], arm=510;
  g.path([[875,752],[960,365],[1045,752],[875,752]],P.gloss,3,.87,true);
  g.line([802,762,1118,762],P.white,3,.85,false,true);
  const tips:Point[]=[-1,1].map(sign=>[fulcrum[0]+sign*arm*Math.cos(tilt),fulcrum[1]-sign*arm*Math.sin(tilt)]);
  g.path(tips,P.white,6,.9,true);
  g.dot(...fulcrum,11,P.gold,1,true);
  tips.forEach(([x,y],i)=>{
    const color=i?P.green:P.cyan;
    const pan=y+273;
    g.dot(x,y,6,color);
    g.line([x,y,x-190,pan],P.gloss,1.8,.85,false,true);
    g.line([x,y,x+190,pan],P.gloss,1.8,.85,false,true);
    g.path([[x-190,pan],[x-140,pan+23],[x+140,pan+23],[x+190,pan],[x-190,pan]],color,3,1,true);
    const base=pan-37;
    if(i===0) {
      // Unexplored branches remain visible while the selected proof path resolves.
      const root:Point=[x-84,base];
      const partial:Point=[x-20,base-48];
      const ends:Point[]=[[x+70,base-62],[x+73,base-25],[x+27,base-94]];
      g.path([root,partial],P.cyan,3,1,true);
      ends.forEach((e,j)=>{
        const u=b.fade(j===2?'search':'generate',1.2);
        g.path([partial,along(partial,e,u)],j===1?P.white:P.cyan,2.6,.32+.62*u,true);
        g.dot(...along(partial,e,u),5,P.cyan,u);
      });
      g.dot(...root,6,P.white);g.dot(...partial,6,P.cyan);
    } else {
      const path:Point[]=[[x-82,base],[x-25,base-29],[x+23,base-18],[x+75,base-51]];
      g.path(path,P.white,2.3,.72,true);
      const u=b.fade('verify',2.6)*(path.length-1);
      path.forEach((p,j)=>{
        const checked=Math.max(0,Math.min(1,1+u-j))*b.fade('verify');
        g.dot(...p,6,P.white,.85);g.dot(...p,7,P.green,checked);
        if(j>0)g.path([path[j-1],along(path[j-1],p,Math.max(0,Math.min(1,u-j+1)))],P.green,4,checked);
      });
    }
    math(g,i?'Verify a supplied proof':'Generate a proof',x,pan+78,31);
  });
  math(g,'DeepSeekMath-V2',1459,727,32,b.fade('self'));
  source(g,'Shao et al., 2025 · DeepSeekMath-V2',b.fade('self'));
}

export function sample(g:Stage,b:Clock) {
  headings(g,b,[
    ['temperature','微调后以温度 1 采样','Sample Candidates at T = 1'],
    ['distinct','保留合理回复的多样性','Distinct Plausible Replies'],
    ['rater','人类评审并排标定胜负','Rater Supplies Pairwise Choice'],
  ],P.cyan);
  const prompt=b.fade('prompt'), model=b.fade('model');
  const sampling=b.fade('sample',1.5), rater=b.fade('rater'), choice=b.fade('choice');
  const ys=[278,421,564,707];
  const lengths=[[.8,.49,.64],[.65,.85,.38],[.89,.57,.76],[.58,.86,.49]];
  g.glass([263,356,353,292],P.cyan,.76+.24*model);
  math(g,'Post-SFT model',439,404,34);
  const center:Point=[439,557], radius=82;
  const dial=(t:number):Point=>[center[0]+radius*Math.cos(Math.PI*(1+t)),center[1]+radius*Math.sin(Math.PI*(1+t))];
  g.path(trace(dial),P.gloss,2.3,.85,true);
  for(let j=0;j<9;j++) {
    const p=dial(j/8);
    g.path([along(center,p,.90),p],P.white,2);
  }
  const temp=b.fade('temperature',1.25);
  g.path([center,along(center,dial(mix(.12,.5,temp)),.77)],P.gold,3.5,.85);
  g.dot(...center,6,P.gold);
  g.tex('T = 1.0', 439, 603, 29, 'formula', {color: P.white, a: temp});
  g.tex('x', 320, 308, 42, 'formula', {color: P.white, a: prompt});
  g.line([357,307,439,307],P.white,2,prompt);
  g.line([439,307,439,334],P.white,2,prompt,true);
  const weight=[.17,.37,.27,.19];
  ys.forEach((y,i)=>{
    const route=(u:number):Point=>[mix(616,919,u),mix(501,y,u*u*(3-2*u))];
    g.path(trace(route,1,40),P.cyan,1+weight[i]*7,.23+.56*sampling,true);
    const tip=route(sampling);
    g.dot(...tip,6,P.gold,sampling*(1-sampling)*4);
    const a=.18+.82*sampling;
    g.glass([940,y-54,260,108],P.cyan,a);
    g.tex(['y_1','y_2','y_3','y_4'][i], 990, y, 29, 'formula', {color: P.white, a});
    ledger(g,1033,y-19,148,lengths[i],P.white,a);
    if(i===1||i===2) {
      const targetY=i===1?453:563;
      g.path(trace(u=>[mix(1223,1367,u),mix(y,targetY,u*u*(3-2*u))],1,30),P.purple,2.6,rater,true);
    }
  });
  g.glass([1390,355,279,286],P.purple,.18+.82*rater);
  math(g,'Human rater',1529,409,31,rater);
  g.tex('y_2 \\succ y_3', 1529, 508, 42, 'formula', {color: P.white, a: choice});
  preference(g,1529,591,choice);
}

export function ranking(g:Stage,b:Clock) {
  headings(g,b,[
    ['start','离散胜负对化作连续分数','Pairwise Clicks → Scalar Score'],
    ['model','Bradley–Terry 曲线拟合胜率','P(y₁ ≻ y₂ | x) = σ(r₁ − r₂)'],
    ['trained','训练奖励打分器，再优化策略','Train the Scorer, Then Climb'],
  ],P.purple);
  const clicks=b.fade('clicks'), win=b.fade('winner'), model=b.fade('model');
  g.glass([263,263,413,444],P.purple,.8);
  section(g,302,322,'评审选择',P.purple);
  [0,1].forEach(i=>{
    const y=434+126*i;
    g.rect([309,y-40,320,80],i?P.axis:P.green,2,.48+.52*clicks);
    reply(g,391,y,i?'l':'w',1);
    ledger(g,463,y-9,128,i?[.72,.94]:[.9,.63],P.white,.72);
  });
  preference(g,471,785,win);
  g.line([704,491,838,491],P.purple,3,b.fade('infer'),true,true);
  const x0=901,x1=1609,bottom=716,top=263;
  const at=(u:number):Point=>[mix(x0,x1,u),mix(bottom,top,1/(1+Math.exp(-8*(u-.5))))];
  const mid=at(.5);
  g.line([x0,bottom,x1+22,bottom],P.white,1.8,.9,true,true);
  g.line([x0,bottom,x0,top-19],P.white,1.8,.9,true,true);
  g.tex('P(y_1 \\succ y_2 \\mid x)', 1050, 221, 30, 'formula', {color: P.white});
  g.tex('r_1 - r_2', 1551, 766, 29, 'formula', {color: P.white});
  const curve=b.fade('sigmoid',1.8);
  g.path(trace(at),P.purple,2,.24*model,true);
  g.path(trace(at,curve),P.purple,5,curve,true);
  const tie=b.fade('tie'), climb=b.fade('climb',1.65);
  const p=at(.5+.34*climb);
  g.line([x0,mid[1],mid[0],mid[1]],P.gloss,1.6,tie,false,false,true);
  g.line([mid[0],mid[1],mid[0],bottom],P.gloss,1.6,tie,false,false,true);
  g.tex('\\frac{1}{2}', 861, mid[1] + 46, 24, 'formula', {color: P.white, a: tie});
  math(g,'0',mid[0],766,27,tie);
  g.dot(...p,8,P.gold,tie,true);
  const trained=b.fade('trained');
  g.tex('r_\\phi(x, y)', 1435, 834, 36, 'formula', {color: P.white, a: trained});
}
