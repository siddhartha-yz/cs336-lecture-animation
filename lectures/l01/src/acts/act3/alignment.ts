// A response is first a training target, then a candidate, then a dated rollout.
// Keep the two notions of feedback distinct: an offline preference is not a verifier score.
import {fruit} from '../../data/specimens';
import {type Painter, type Point, Stage, P, at, span, tail, ease, clamp, mix, term, label,
  math, code, seg, arrow, track, tick, bracket} from './ink';

export const supervision:Painter=(g,b)=>{
  const a=b.intro(.26)*tail(b,26), sft=at(b,'sft',30), weak=at(b,'weak',43), l=a*(1-.79*weak);
  const x=261,w=661;
  term(g,'监督微调','SFT Imitation',x,195,39,P.lightCyan,l);
  const turns=[['system','You are a helpful assistant.'],['user','What is 1 + 1?'],['assistant','The answer is 2.']];
  // The real ChatExample in lecture_01.py; first two Turns condition the last.
  turns.forEach(([role,s],i)=>{
    const y=270+i*111,op=l*(i===2?.55+.45*sft:1);
    g.glass([x,y,w,87],i===2&&sft?P.green:P.blue,op);
    label(g,role,x+26,y+44,24,P.white,op); code(g,s,x+176,y+44,25,P.white,op);
  });
  const pred=span(b,'next','sft')*(1-sft);
  if(pred){const q=x+182+263*pred;seg(g,q,562,q+23,562,P.gold,3,l*pred);}
  const loss=at(b,'loss',34);
  bracket(g,x+176,x+w-26,610,P.green,l*loss);
  g.tex('p(y \\mid x)',x+w/2,689,58,'formula',{color:P.white,a:l*loss,align:'center'});
  label(g,'LIMA',x+w-25,765,28,P.lightCyan,l*at(b,'lima'),'right');

  const r=1021, xx=1640, cy=421;
  term(g,'弱监督','Weak Supervision',r,195,39,P.orange,a*(.25+.75*weak));
  label(g,'Proof search',r,260,26,P.orange,a*(.30+.70*weak));
  const develop=span(b,'generate','verify'), chosen=at(b,'verify',27);
  const level=(d:number,j:number):Point=>[r+18+d*(xx-r-18)/4,cy+((j+.5)/(2**d)-.5)*271];
  // Four levels of alternatives; one certificate is enough for the lower lane.
  for(let d=0;d<=4;d++)for(let j=0;j<2**d;j++){
    const pathIndex=9>>(4-d),onRoute=j===pathIndex;
    const [u,v]=level(d,j);
    const growth=d?clamp(develop*4.2-d+1):1;
    const op=a*(.18+.82*weak)*(onRoute?1:1-.82*chosen);
    if(d){
      const parent=level(d-1,Math.floor(j/2));
      g.path([parent,[u,v]],P.orange,1.6,op*.48);
      track(g,[parent,[u,v]],growth,P.orange,2.8,op);
      if(onRoute)track(g,[parent,[u,v]],clamp(chosen*4-d+1),P.gold,3.7,op*chosen);
    }
    g.dot(u,v,d===4?4.9:6.8,onRoute&&chosen?P.gold:P.orange,op*(.55+.45*growth),true);
  }
  term(g,'生成与验证','P vs NP',r,605,31,P.white,a*at(b,'np'));
  const verify=at(b,'verify',24),seam=1-tail(b,37),fadeText=tail(b,55);
  // Carry the verifier itself into the next policy bench. Its text clears
  // before the channel changes aspect ratio; no squeeze or overprinted labels.
  const morph=ease((seam-.24)/.76);
  g.glass([mix(r,735,morph),mix(666,555,morph),mix(xx-r,336,morph),mix(84,69,morph)],P.green,
    b.intro(.26)*(.20+.80*verify)*(1-.82*seam));
  code(g,'check(goal, proof)',r+22,708,26,P.white,b.intro(.26)*fadeText*(1-seam)*(.22+.78*verify));
  label(g,'PASS',xx-22,708,31,P.white,b.intro(.26)*fadeText*(1-seam)*verify,'right');
};

export const feedback:Painter=(g,b)=>{
  const opening=b.intro(.34),a=opening*tail(b,28), sample=at(b,'sample',43), score=at(b,'score',22), shift=at(b,'shift',39);
  const pair=at(b,'pair',25),judge=at(b,'judge',25),verify=at(b,'verifier',27);
  const dpo=at(b,'dpo',33),ppo=at(b,'ppo',28), remove=at(b,'grpo',39), norm=at(b,'normalize',52);
  const px=252,py=425, xs=535, xe=647;
  term(g,'候选','Policy Samples',px,177,36,P.lightCyan,a);
  code(g,'1 + 1?',px,318,34,P.white,a);
  g.glass([px,py,189,104],P.cyan,a);
  g.tex('\\pi_\\theta',px+95,py+52,58,'formula',{color:P.white,a,align:'center'});
  const answers=[2,1,2,3];
  answers.forEach((val,i)=>{
    const y=299+i*99,u=clamp(sample*5-i*.32),alive=val===2,op=a*(.28+.72*u)*(alive?1:1-.50*shift);
    track(g,[[px+191,py+50],[px+217,py+50],[xs-19,y],[xs-2,y]],.38+.62*u,P.cyan,2.4,op);
    g.glass([xs,y-27,xe-xs,54],alive&&score?P.green:P.blue,op);
    code(g,String(val),xs+56,y,29,P.white,op,'center');
  });
  g.tex('\\pi(2 \\mid x)',px,668,29,'formula',{color:P.white,a:a*score,align:'left'});
  g.rect([px,704,391,20],P.axis,1.5,a*score);
  g.data([px,704,149+159*shift,20],P.green,a*score);
  // Feedback labels are centered on their own anchors, never on connecting arrows.
  const mx=735,mw=336;
  const sources=[['偏好','A ≻ B',P.gold,pair],['裁判','LM Judge',P.purple,judge],['验证器','RLVR',P.green,verify]] as const;
  sources.forEach(([cn,s,col,reveal],i)=>{
    const y=295+i*147,op=a*(.18+.82*reveal);
    g.glass([mx,y-34,mw,69],col,op+(i===2?.18*(1-opening):0));
    term(g,cn,s,mx+mw/2,y,28,P.white,op,'center');
  });
  // Each sampled answer reaches the collection rail. The three right-hand
  // branches are alternative sources of feedback, not three successive tests.
  const rail=xe+32;
  for(let i=0;i<4;i++)seg(g,xe+2,299+i*99,rail,299+i*99,P.lightCyan,1.7,a*sample);
  seg(g,rail,295,rail,596,P.lightCyan,2,a*sample);
  [pair,judge,verify].forEach((v,i)=>arrow(g,rail,295+i*147,mx-8,295+i*147,[P.gold,P.purple,P.green][i],a*v));
  const X=1160, R=1658;
  label(g,'Offline pairs',X,183,27,P.gold,a*at(b,'offline'));
  g.path([[mx+mw+5,295],[X-43,295],[X-43,258],[X-7,258]],P.gold,2.6,a*dpo);
  term(g,'直接偏好优化','DPO',X,258,39,P.gold,a*dpo);
  g.tex('\\log \\pi(A) - \\log \\pi(B) \\;\\uparrow',X,339,32,'formula',{color:P.white,a:a*dpo,align:'left'});
  seg(g,X,410,R,410,P.axis,1.4,a*(.35+.65*dpo),true);
  label(g,'Live rollouts',X,470,27,P.green,a*at(b,'live'));
  const gone=at(b,'grpo',24), critic=a*at(b,'critic',20)*(1-gone);
  g.path([[mx+mw+6,589],[X-43,589],[X-43,529],[X-10,529]],P.green,2.6,a*ppo);
  label(g,'PPO',X,539,44,P.white,a*ppo*(1-gone));
  g.glass([X+144,500,328,79],P.coral,critic);
  label(g,'Critic   V(x)',X+308,539,30,P.white,critic,'center');
  for(let j=0;j<3;j++)g.data([X+145,590+j*11,326,7],P.coral,critic);
  g.rect([X+143,500,330,123],P.gold,2.2,a*gone*(1-at(b,'normalize',20)),false,true);
  g.tex('A_i = \\frac{r_i - \\mu}{\\sigma}',X+26,557,38,'formula',{color:P.white,a:a*norm,align:'left'});
  term(g,'组相对优化','GRPO',X,690,36,P.gold,a*remove);
  const xx=X+22,base=776;
  seg(g,xx-10,base,R-31,base,P.axis,1.5,a*remove,true);
  answers.forEach((v,i)=>{
    const h=(v===2?-1:1)*44*norm;
    if(h)g.data([xx+i*111,base+Math.min(0,h),70,Math.abs(h)],v===2?P.green:P.coral,a);
  });
  g.tex('A_i',X-15,base,24,'formula',{color:P.white,a:a*norm,align:'right'});
};

const jobs=[
  [.012,.166,.266],[.026,.208,.321],[.038,.181,.261],[.049,.550,.918],
  [.060,.232,.323],[.077,.250,.363],[.087,.324,.456],[.100,.706,.976],
];
export const systems:Painter=(g,b)=>{
  const a=b.intro(.28)*tail(b,28), l=518,r=1651,xx=(t:number)=>l+(r-l)*t;
  const dispatch=span(b,'inference','verify'),verify=span(b,'verify','update');
  const train=span(b,'update','advance'),lag=span(b,'advance','stale');
  const play=mix(.095,.30,dispatch)+.12*verify+.32*train+.255*lag;
  const separate=at(b,'distributed',52), early=at(b,'supervised',24)*(1-separate);
  // Before RL, a known (x,y) can immediately supply a gradient. The same trainer
  // will have to wait for independently finishing jobs once the other lanes open.
  for(const [i,s] of ['(x, y)','∇L','θ′'].entries()){
    const x=xx(.085+i*.31);
    g.glass([x,680,177,72],P.gold,a*early);
    math(g,s,x+89,717,42,P.white,a*early,'center');
    if(i<2)arrow(g,x+195,718,xx(.085+(i+1)*.31)-14,718,P.gold,a*early);
  }
  const labels=[['异步采样','Inference',P.lightCyan,295],['验证沙箱','Sandbox',P.purple,507],['训练权重','Trainer',P.gold,716]] as const;
  labels.forEach(([zh,en,col,y])=>{
    term(g,zh,en,465,y,29,col,a,'right');
    seg(g,l,y-79,r,y-79,P.axis,1.2,a*.77,true);
  });
  label(g,'t',r+18,169,32,P.white,a);
  arrow(g,l,169,r,169,P.axis,a);
  for(let k=0;k<9;k++)tick(g,xx(k/8),169,0,k%2?4:8,P.axis,a);
  const late=at(b,'straggle',44);
  for(let i=0;i<8;i++){
    const [start,infEnd,testEnd]=jobs[i],ys=235+19*i,yv=449+19*i,slow=i===3||i===7;
    const col=slow&&late>.35?P.coral:P.purple;
    const bar=(begin:number,end:number,y:number,color:string,head:number)=>{
      const done=Math.min(end,head)-begin;
      if(done>0)g.data([xx(begin),y,Math.max(1,done*(r-l)),12],color,a);
    };
    // Each sandbox job begins at its own rollout's end on the very same time ruler.
    g.rect([xx(start),ys,(infEnd-start)*(r-l),12],P.lightCyan,1,a*(.12+.18*separate));
    g.rect([xx(infEnd),yv,(testEnd-infEnd)*(r-l),12],col,1,a*(.12+.18*separate));
    bar(start,infEnd,ys,P.lightCyan,play*separate);
    bar(infEnd,testEnd,yv,col,Math.min(play,mix(0,1,at(b,'verify',47))));
    if(slow&&play>=testEnd)g.dot(xx(testEnd),yv+6,8,P.coral,a*late,true);
  }
  const ver=[0,.29,.50,.73,1];
  const upp=at(b,'update',36),vtime=mix(0,play,upp);
  for(let j=0;j<4;j++){
    const x=xx(ver[j]),max=xx(ver[j+1])-x-5,width=Math.min(max,xx(vtime)-x);
    g.rect([x,698,max,42],P.gold,1.3,a*.25*(1-early));
    if(width>0){
      g.glass([x,698,width,42],P.gold,a);
      seg(g,x,743,x+width,743,P.gold,3,a*at(b,'throughput',15));
    }
    if(width>64)g.tex(`\\theta_${j+1}`,x+17,720,29,'formula',{color:P.white,a,align:'left'});
  }
  const now=xx(play);
  seg(g,now,191,now,636,P.white,1.5,a*.55);
  g.dot(now,169,5,P.white,a);
  const stale=at(b,'stale',24), barrier=at(b,'fresh',32);
  bracket(g,xx(jobs[7][0]),xx(jobs[7][2]),652,P.coral,a*stale*(1-ease(barrier/.45)));
  // Lockstep training would wait for the *last* sandbox. The eight completions
  // and four policy versions above stay fixed while this counterfactual is read.
  const start=xx(ver[1]),end=xx(jobs[7][2]);
  bracket(g,start,end,662,P.gold,a*barrier);
  label(g,'Barrier wait',start-18,661,25,P.gold,a*ease((barrier-.48)/.52),'right');
  term(g,'异策略陈旧度','Off-Policy Lag',l,811,31,P.coral,a*stale);
  g.tex('\\theta_1 \\to \\theta_4',r,812,42,'formula',{color:P.gold,a:a*stale,align:'right'});
};

const pillarColors=[P.lightCyan,P.cyan,P.gold,P.purple,P.green];
const pillarNames=[['基础','Basics'],['系统','Systems'],['缩放','Scaling'],['数据','Data'],['对齐','Alignment']];
function engraving(g:Stage,i:number,x:number,y:number,col:string,a:number,u:number,kv:number){
  if(i===0){
    // Two expressions occupy this engraving in succession, not as a dissolve.
    const chips=1-ease(kv/.43),memory=ease((kv-.57)/.43);
    let start=x+8;
    fruit.forEach(([s])=>{const w=16+s.length*13;g.glass([start,y+30,w,48],col,a*chips);code(g,s,start+w/2,y+54,21,P.white,a*chips,'center');start+=w+4;});
    if(memory)for(let j=0;j<2;j++){
      const Y=y+27+j*39;code(g,j?'V':'K',x+7,Y,24,P.white,a*memory);
      for(let n=0;n<4;n++)g.data([x+36+n*35*(1-u),Y-10,30,20],col,a*memory);
    }
  }else if(i===1){
    for(let r=0;r<3;r++)for(let c=0;c<6;c++)g.data([x+31+c*23,y+24+r*22,15,15],col,a*(.23+.77*clamp(6*u-c+1)));
  }else if(i===2){
    track(g,[[x+24,y+26],[x+72,y+44],[x+126,y+66],[x+177,y+81]],.29+.71*u,col,2.8,a);
    for(let j=0;j<3;j++)g.dot(x+32+48*j,y+29+17*j,5,col,a,true);
  }else if(i===3){
    for(let j=0;j<4;j++){const yy=y+24+j*20;track(g,[[x+21,yy],[x+66,yy],[x+109,y+57],[x+175,y+57]],.40+.60*u,col,2.5,a);}
  }else{
    seg(g,x+20,y+57,x+180,y+57,col,1.5,a);
    [31,-22,31,-22].forEach((height,j)=>{const h=height*(.35+.65*u);g.data([x+32+j*37,y+57-Math.max(0,h),21,Math.abs(h)],col,a);});
  }
}
export const synthesis:Painter=(g,b)=>{
  const pull=at(b,'open',61), dive=at(b,'dive',40), zoom=at(b,'gate',40);
  const approach=span(b,'dive','gate'),move=ease((approach-.25)/.75);
  const leave=1-at(b,'dive',43),enter=at(b,'gate',26),w=212,top=335,base=687;
  const xs=[245,550,854,1159,1464];
  if(!dive)g.camera(mix(1.055,1,pull),0,0,[940,465]);
  const eq=at(b,'equation',31), trio=at(b,'hardware',34);
  math(g,'Accuracy = Efficiency × Resources',960,165,65,P.gold,eq*leave,'center');
  const finite=at(b,'finite',24);
  label(g,'Hardware × Algorithms × Data',960,254,35,P.white,trio*(1-finite)*leave,'center');
  label(g,'FLOPs · bytes',1370,254,34,P.gold,finite*leave,'center');
  const cues=['fused','arch','scale','data','align'],focusIndex=[1,0,2,3,4];
  let f=-1;
  for(let j=0;j<cues.length;j++)if(b.frame>=b.row.cues[cues[j]])f=j;
  const all=at(b,'every',45);
  for(let j=0;j<5;j++){
    const x=xs[j],col=pillarColors[j],selected=f<0||focusIndex[f]===j;
    let op=selected?1:mix(.18,1,all);
    if(j>0)op*=mix(1,.16,dive)*(1-at(b,'dive',36,38));
    const xx=j===0?mix(x,847,move):x;
    const width=j===0?mix(w,221,zoom):w,yy=j===0?mix(top,288,zoom):top;
    const h=j===0?mix(base-top,416,zoom):base-top;
    g.glass([xx,yy,width,h],col,op);
    // Each pier carries a functioning miniature of its own instrument.
    const letters=j===0?op*(1-at(b,'gate',22,-37)):op;
    engraving(g,j,xx+6,top+53,col,letters,at(b,cues[focusIndex.indexOf(j)],53),at(b,'arch',20)*(1-at(b,'scale',20)));
    label(g,pillarNames[j][1],xx+w/2,top+211,34,P.white,letters,'center');
    label(g,pillarNames[j][0],xx+w/2,top+268,28,P.white,letters,'center');
  }
  seg(g,245,base+2,1676,base+2,P.axis,2,1-approach,true);
  code(g,'strawberry',246,263,48,P.white,ease((approach-.29)/.58));
  if(!enter)return;
  term(g,'分词器','Tokenizer',958,221,42,P.lightCyan,at(b,'tokenizer',18),'center');
  label(g,'UTF-8',245,350,27,P.white,enter);
  const bytes=at(b,'byte',40), out=at(b,'tokenizer',49);
  label(g,'GPT-2 IDs',1197,350,29,P.lightCyan,out);
  fruit.forEach(([s,id],i)=>{
    const y=427+i*103;
    const hex=Array.from(s,c=>c.charCodeAt(0).toString(16)).join(' ');
    code(g,hex,248,y,35,P.white,enter*bytes);
    bracket(g,248,248+hex.length*21,y+34,P.lightCyan,enter*bytes);
    const u=clamp(bytes*3-i*.45),v=clamp(out*3-i*.68);
    track(g,[[621,y],[838,y]],u,P.lightCyan,2.2,enter);
    g.dot(mix(621,838,u),y,5,P.lightCyan,enter*bytes);
    code(g,s,957,y,33,P.white,enter*bytes,'center');
    track(g,[[1074,y],[1180,y]],v,P.lightCyan,2.3,enter);
    g.glass([1198,y-34,400,69],P.lightCyan,enter*v);
    code(g,String(id),1398,y,35,P.white,enter*v,'center');
  });
};
