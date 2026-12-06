import {Stage,Clock,P,beat,travel,ramp,swapAt,cycle,ease,mix,clamp,light,text,formula,block,plus,sweep,type Pt} from './ink';
import {postLoss,preLoss,postGrad,preGrad} from './observations';

export function highway(g:Stage,b:Clock){
  const f=b.frame,back=beat(b,'back',26),showI=beat(b,'identity',15),showPost=beat(b,'post',30);
  const clean=beat(b,'clean',38),fallback=beat(b,'attenuate',22);
  // Bars and labels describe only the derivative along the direct path.
  // The sublayer contributes a separate Jacobian to the whole block.
  const pass=travel(b,'back','first');
  const next=cycle(f-b.row.cues.first,224);
  const preT=f<b.row.cues.back?0:f<b.row.cues.first?pass:next;
  const postT=f<b.row.cues.post?0:cycle(f-b.row.cues.post,256);
  for(const post of [true,false]){
    const x=post?375:1100,br=x+198,levelYs=[269,407,545,683];
    const a=post?.38+.62*showPost:1;
    text(g,post?'Post-Norm':'Pre-Norm',x+88,96,45,post?P.coral:P.cyan,a);
    text(g,post?'逐层重缩放 · Rescaling':'纯净主干 · Clean skip',x+88,148,26,post?P.coral:P.lightCyan,a);
    const ys=[200,...levelYs,746];
    // Each pair of horizontal edges remains connected to the same additive node.
    for(let i=0;i<ys.length-1;i++){
      const top=ys[i]+(i===0?0:11),bottom=ys[i+1]-(i===ys.length-2?0:11);
      const scale=post?1/(1+.51*i):1,w=post?3+4*scale:4.5;
      if(!post)g.line([x,top,x,bottom],P.cyan,14,.38*clean,false,true);
      if(post&&i<4){
        const gate=bottom-31;
        g.line([x,top,x,gate-14],P.white,w,a*.87,false,true);
        block(g,x,gate,82,28,P.coral,'LN',20,a);
        g.line([x,gate+14,x,bottom],P.white,w,a*.87,false,true);
      }else g.line([x,top,x,bottom],P.white,w,a,false,true);
    }
    for(const [i,y] of levelYs.entries()){
      plus(g,x,y,P.white,a,11);
      const c=post?P.purple:P.lightCyan,pick=post?P.coral:P.green;
      const forkY=i===3?744:post?y+80:y+107;
      if(post) g.path([[x,forkY],[br,forkY],[br,y+44]],c,1.8,a*.75,true);
      else {
        g.line([x,forkY,br-104,forkY],c,1.8,a*.75,false,true);
        g.path([[br-30,forkY],[br,forkY],[br,y+44]],c,1.8,a*.75,true);
      }
      block(g,br,y+26,73,35,c,'f',25,a*.84);
      g.path([[br,y+8],[br,y],[x+12,y]],c,1.8,a*.75,true);
      if(!post)block(g,br-67,forkY,73,30,P.green,'LN',20,a);
      const barX=x-165,len=post?111/(1+.52*i):111;
      g.line([barX-4,y+13,barX+114,y+13],P.axis,1.3,a);
      g.data([barX,y-6,len,12],pick,a*(post?.33+.62*showPost:.32+.65*showI));
    }
    const t=post?postT:preT,y=mix(189,743,t);
    const strength=post?1/(1+Math.max(0,Math.floor((y-224)/138)+1)*.61):1;
    const pa=light(t)*(post?showPost:back);
    if(pa>0){
      // Leave a short wake on the wire, not on the LN labels.
      const clipped=post?levelYs.reduce((v,l)=>Math.min(v,clamp((Math.abs(y-(l-42))-17)/12)),1):1;
      const col=post?P.coral:P.cyan;
      g.line([x,y-27,x,y],col,12*strength,pa*.44*clipped,true);
      g.dot(x,y,10*strength,col,pa*clipped);g.dot(x,y,4*strength,P.white,pa*clipped);
    }
    formula(g,post?'J(LN)':'J = I',x+93,803,40,post?.38+.62*fallback:showI,post?P.coral:P.green);
  }
  text(g,'直通项 · Skip path',1635,377,24,P.green,showI);
  g.tex('\\frac{\\partial \\mathcal{L}}{\\partial x}',1635,447,36,'formula',{color:P.white,a:back});
  // Sequential direct-path Jacobian factors, not measured training data.
  g.line([1507,503,1763,503],P.axis,1.4,back,false,true);
  g.tex('I \\cdot I \\cdot I = I',1635,555,31,'formula',{color:P.white,a:showI});
}

const gradientY=(logNorm:number)=>596-95*logNorm;

// Crop the time-domain curves at the same observed iteration. Independent
// path decimation retained unequal point counts; zipping by index would drift.
function gradientTrace(g:Stage,series:Pt[],t:number,ink:string,a:number){
  if(a<=0||t<=0)return;
  const stop=t*1244,pts:Pt[]=[];
  const xy=(step:number,z:number):Pt=>[1104+600*step/1244,gradientY(z)];
  for(let i=0;i<series.length;i++){
    const [x,y]=series[i];
    if(x>stop&&i){const [px,py]=series[i-1];pts.push(xy(stop,mix(py,y,(stop-px)/(x-px))));break;}
    pts.push(xy(x,y));
  }
  g.path(pts,ink,2.8,a,true);
}
export function experiments(g:Stage,b:Clock){
  const enter=ramp(b.frame,14,36),post=beat(b,'post',145),pre=beat(b,'pre',132);
  const [scheduleOut,tableIn]=swapAt(b,'paper',14,16);
  const [tableOut,lossIn]=swapAt(b,'loss',16,18);
  const sched=enter*scheduleOut,tableA=enter*tableIn*tableOut,lossA=enter*lossIn;
  // The 2019 paper reports the no-warmup comparison by depth as BLEU,
  // not loss. Turn the same leaf to the actual loss checkpoints from Xiong.
  g.paper([174,139,802,643],enter);
  text(g,'无预热 · No warmup',230,209,39,P.bg,enter,'left');
  if(sched>0){
    text(g,'学习率 · Learning rate',235,312,27,P.bg,sched,'left');
    g.line([299,631,868,631],P.axis,1.8,sched,true);
    g.line([299,631,299,354],P.axis,1.8,sched,true);
    const z=beat(b,'warmup',52);
    const warm:Pt[]=[[300,625],[842,389]];
    g.path(warm,P.purple,3.4,sched*(1-.76*z),true,true);
    const cold:Pt[]=[[300,389],[842,389]];
    sweep(g,cold,z,P.cyan,3.5,sched,false,4);
    text(g,'Warmup',544,574,26,P.bg,sched*(1-.8*z));
    text(g,'Training step',832,675,23,P.bg,sched);
  }
  if(tableA>0){
    text(g,'English → Vietnamese',230,279,28,P.bg,tableA,'left');
    text(g,'Dev BLEU',891,279,23,P.bg,tableA,'right');
    g.line([230,318,911,318],P.axis,1.4,tableA);
    const xs=[559,694,828];
    ['4 layers','5 layers','6 layers'].forEach((s,i)=>text(g,s,xs[i],374,24,P.bg,tableA));
    text(g,'Post-Norm',244,464,31,P.bg,tableA,'left');
    text(g,'Pre-Norm',244,552,31,P.bg,tableA,'left');
    ['18.31','fails','fails'].forEach((s,i)=>text(g,s,xs[i],464,32,P.bg,tableA));
    ['28.33','28.13','28.32'].forEach((s,i)=>text(g,s,xs[i],552,32,P.bg,tableA));
    g.line([235,594,896,594],P.axis,1.4,tableA);
    text(g,'Transformers without Tears',230,674,26,P.bg,tableA,'left');
    g.text('Nguyen & Salazar, 2019',934,738,20,'source',{color:P.bg,a:tableA,align:'right',font:'serif'});
  }
  if(lossA>0){
    text(g,'IWSLT14 de → en · Adam',230,269,26,P.bg,lossA,'left');
    text(g,'Validation loss',265,336,25,P.bg,lossA,'left');
    const x0=294,x1=834,y0=650,dy=48;
    g.line([x0,370,x0,y0],P.axis,1.8,lossA);
    g.line([x0,y0,x1+35,y0],P.axis,1.8,lossA,true);
    for(const [i,v] of [4,6,8].entries()){
      const y=y0-(v-3.5)*dy;g.line([x0-7,y,x0,y],P.axis,1.6,lossA);
      text(g,String(4+2*i),x0-21,y,21,P.bg,lossA,'right','number');
    }
    [1,5,10,15].forEach(v=>{
      const x=mix(x0,x1,(v-1)/14);
      g.line([x,y0,x,y0+7],P.axis,1.6,lossA);text(g,String(v),x,y0+25,21,P.bg,lossA);
    });
    for(const [series,t,ink,dash] of [[postLoss,post,P.purple,true],[preLoss,pre,P.cyan,false]] as const){
      const points=series.map((v,i):Pt=>[mix(x0,x1,i/14),y0-(v-3.5)*dy]);
      sweep(g,points,t,ink,4.2,lossA,dash,4);
    }
    // Ink stays legible on the pale leaf; the legend's lines carry palette hue.
    g.line([535,339,582,339],P.purple,3.4,lossA,false,false,true);
    text(g,'Post',592,339,23,P.bg,lossA,'left');
    g.line([698,339,745,339],P.cyan,3.4,lossA);
    text(g,'Pre',755,339,23,P.bg,lossA,'left');
    text(g,'Epoch',x1+33,y0+56,21,P.bg,lossA);
    g.text('Xiong et al., 2020',934,738,20,'source',{color:P.bg,a:lossA,align:'right',font:'serif'});
  }
  const grad=beat(b,'gradients',245),wake=beat(b,'warmup',45);
  text(g,'梯度范数 · Gradient norm',1101,211,35,P.white,enter,'left');
  text(g,'LayerNorm · log scale',1101,272,24,P.lightCyan,enter,'left');
  // An unplayed trace stays on the instrument while attention is on the paper.
  const t=.16*wake+.84*grad,a=enter*(.44+.56*grad);
  g.line([1104,301,1104,696],P.axis,1.6,enter,false,true);
  g.line([1104,696,1717,696],P.axis,1.6,enter,true,true);
  for(const z of [0,1,2,3]){
    const y=gradientY(z);g.line([1099,y,1108,y],P.axis,1.6,enter);
    text(g,String(z),1087,y,20,P.white,a,'right');
  }
  for(const it of [0,400,800,1200]){
    const x=1104+600*it/1244;
    g.line([x,693,x,704],P.axis,1.6,enter);
    text(g,String(it),x,726,21,P.white,a);
  }
  gradientTrace(g,postGrad,t,P.coral,a);gradientTrace(g,preGrad,t,P.green,a);
  const head=1104+600*t;
  g.line([head,308,head,696],P.gold,1.4,light(grad)*.72,false,false,true);
  g.line([1185,323,1220,323],P.coral,3.2,a);text(g,'Post',1230,323,22,P.white,a,'left');
  g.line([1308,323,1343,323],P.green,3.2,a);text(g,'Pre',1353,323,22,P.white,a,'left');
  text(g,'Iteration (×100)',1708,765,23,P.white,enter,'right');
  g.text('Nguyen & Salazar, 2019',1708,817,20,'source',{color:P.white,a:enter,align:'right',font:'serif'});
}
