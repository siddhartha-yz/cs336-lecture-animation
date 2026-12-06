import {Stage, Clock, P, clamp, ease, mix, at, during, txt, ref, line, dot, curve, span,
  type Ink, type Pt} from './marks';
import {checkpoints,constantLoss,cosineLoss} from './measurements';

const colors=[P.orange,P.green,P.cyan] as const;
const px=(v:number)=>282+(v-3.25)*910, py=(v:number)=>713-(v-3.25)*910;

// The square plot is shared by the two adjoining shots, at identical coordinates.
function validation(g:Stage,a:number,points:number,diagonal:number,projection:number) {
  txt(g,'验证损失 · Validation loss',253,149,34,P.white,a,'left');
  line(g,282,716,282,202,P.axis,a,2,false,true);
  line(g,277,713,799,713,P.axis,a,2,false,true);
  txt(g,'训练损失 · Training loss',785,810,28,P.white,a,'right');
  for(const v of [3.3,3.5,3.7]){
    line(g,px(v),713,px(v),722,P.axis,a);txt(g,v.toFixed(1),px(v),752,22,P.white,a);
    line(g,272,py(v),282,py(v),P.axis,a);txt(g,v.toFixed(1),257,py(v),22,P.white,a,'right');
  }
  const edge=3.25+.545*diagonal;
  line(g,282,713,px(edge),py(edge),P.white,a*diagonal,2.5,true);
  txt(g,'y = x',706,240,29,P.white,a*diagonal,'center','formula');
  checkpoints.forEach(({train,val},i)=>{
    const u=ease(points*1.65-i*.13);
    const X=px(train), measured=py(val), Y=mix(measured,py(train),projection);
    if(projection>0){
      // Keep the original sample as a small mark; the projection demonstrates
      // what a strictly zero gap would measure without rounding away the data.
      line(g,X,measured,X,Y,colors[i>>1],a*u*projection,1.8);
      dot(g,X,measured,3.5,P.white,a*u*projection);
    }
    dot(g,X,Y,8,colors[i>>1],a*u);
  });
  txt(g,'GPT-2 · 124M',305,249,23,P.white,a*points,'left');
}
export function gapPlot(g:Stage,b:Clock) {
  const a=at(b,'open',27), sweep=at(b,'sweep',60), dots=at(b,'points',62),
    diag=at(b,'diagonal',39), gap=at(b,'gap',36), zero=at(b,'zero',36),
    monitor=at(b,'monitor',38), close=at(b,'regularizer',40);
  validation(g,a,dots,diag,diag*(1-gap));
  txt(g,'权重衰减 · Weight decay',1040,167,36,P.white,a,'left','anchor',a);
  for(let i=0;i<3;i++){
    const x=1050+i*200;
    dot(g,x,247,7.5,colors[i],sweep);txt(g,'λ = '+['0','0.1','0.3'][i],x+18,246,25,P.white,sweep,'left','formula');
  }
  const x=1057,w=548, cursor=during(b,'points','zero')*5;
  const i=Math.floor(cursor), j=Math.min(5,i+1), f=ease(clamp((cursor-i-.66)/.34));
  const sample={train:mix(checkpoints[i].train,checkpoints[j].train,f),
    val:mix(checkpoints[i].val,checkpoints[j].val,f)};
  const read=(v:number)=>x+w*(v-3.25)/.55;
  // Two loss scales with the same origin. The distance between the tips, not
  // either length alone, is the generalization gap.
  const probe=at(b,'points',54);
  const gauges: [number,number,string,Ink][]=[
    [sample.train,422,'Train',P.cyan],
    [mix(sample.val,sample.train,diag*(1-gap)),533,'Val',P.green],
  ];
  gauges.forEach(([v,Y,name,ink])=>{
    txt(g,name,x,Y-39,27,P.white,probe,'left');
    line(g,x,Y,x+w,Y,P.axis,a,2);line(g,x,Y-7,x,Y+7,P.axis,a,2);
    const end=mix(x,read(v),probe);
    if(probe>0)g.data([x,Y-8,end-x,16],ink,probe);
    dot(g,end,Y,6,ink,probe);
  });
  txt(g,'y = x   ⇒   Val − Train = 0.000',1047,652,35,P.white,diag*(1-gap),'left','formula');
  txt(g,'Val − Train ≈ 0',1047,656,50,P.green,gap,'left','formula');
  txt(g,'泛化缺口 · Generalization gap',1047,731,28,P.white,zero*(1-close),'left','anchor',zero);
  txt(g,'优化效应 · Optimization',1047,731,30,P.gold,close,'left','anchor',close);
  if(monitor>0)line(g,x,452,read(sample.train),452,P.cyan,monitor*.9,1.5);
}

function sample(series:number[],t:number) {
  const q=clamp(t)*(series.length-1),i=Math.floor(q);
  return mix(series[i],series[Math.min(i+1,series.length-1)],q-i);
}
const X=(t:number)=>1006+669*t, Y=(v:number)=>515-(v-3.26)*646;
const chartPoint=(t:number,loss:number):Pt=>[X(t),Y(loss)];
function trace(g:Stage,series:number[],end:number,ink:Ink,a=1,from=0,project=chartPoint) {
  if(end<=from||a<=0)return;
  const p=(t:number):Pt=>project(t,sample(series,t));
  const pts:Pt[]=[p(from)];
  for(let j=1;j<series.length-1;j++){const t=j/(series.length-1); if(t>from&&t<end)pts.push(p(t));}
  pts.push(p(end));g.path(pts,ink,3.6,a,true);
}
const lr=(t:number)=>.1+.9*(1+Math.cos(Math.PI*(.2+.8*t)))/2;

export function cooldown(g:Stage,b:Clock) {
  const a=at(b,'open',31), constant=at(b,'constant',32), change=at(b,'cosine',43),
    early=at(b,'early',70), norm=at(b,'norm',34), cool=at(b,'plunge',130), finish=at(b,'lower',44);
  validation(g,mix(1,.65,constant),1,1,0);
  txt(g,'训练损失 · Training loss',984,114,34,P.white,a,'left','anchor',a);
  ref(g,"D'Angelo et al., 2024",1705,118,a);
  line(g,1006,514,1006,187,P.axis,a,2,false,true);
  line(g,996,515,1697,515,P.axis,a,2,false,true);
  for(const n of [3.3,3.5,3.7])txt(g,n.toFixed(1),987,Y(n),22,P.white,a,'right');
  const yLR=(v:number)=>748-v*100;
  line(g,996,748,1697,748,P.axis,a,2,false,true);
  txt(g,'学习率 · LR',1005,592,28,P.white,a,'left');
  txt(g,'Constant',1682,592,26,P.gold,constant*(1-change),'right');
  txt(g,'Cosine  /  10×',1682,592,26,P.gold,change,'right');
  // Constant LR and cosine are distinct runs, not two consecutive segments
  // of one empirical trace. Fade out the control when changing schedules.
  const controlEnd=at(b,'constant',120);
  trace(g,constantLoss[0],controlEnd,P.orange,constant*(1-change));
  trace(g,constantLoss[1],controlEnd,P.cyan,constant*(1-change));
  line(g,X(0),yLR(1),X(controlEnd),yLR(1),P.gold,constant*(1-change),3.5);
  curve(g,t=>[X(t),yLR(lr(t))],change,P.gold,3,change*.65);
  const front=change*(.29*at(b,'watch',110)+.23*early+.48*cool);
  const turn=.52;
  trace(g,cosineLoss[0],front,P.orange,change);
  trace(g,cosineLoss[1],Math.min(front,turn),P.cyan,change);
  trace(g,cosineLoss[1],front,P.green,change,turn);
  if(front>0) {
    const x=X(front);
    line(g,x,Y(sample(cosineLoss[1],front)),x,515,P.white,.46,1.5,true);
    line(g,x,638,x,yLR(lr(front)),P.white,.46,1.5,true);
    dot(g,x,yLR(lr(front)),5.5,P.gold);
    dot(g,x,Y(sample(cosineLoss[0],front)),5,P.orange);
    dot(g,x,Y(sample(cosineLoss[1],front)),6,front<=turn?P.cyan:P.green);
  }
  txt(g,'λ = 0',1198,171,24,P.orange,constant);
  txt(g,'λ = 0.3',1349,171,24,cool>.5?P.green:P.cyan,constant);
  txt(g,'10k',X(0),789,23,P.white,constant);
  txt(g,'50k',X(1),789,23,P.white,constant);
  txt(g,'训练步 · Iteration',X(.5),792,26,P.white,constant);
  g.tex('\\eta / \\|W\\|^2',1383,601,34,'formula',{color:P.lightCyan,a:norm*(1-cool)});
  // The endpoint difference is small on the true y-scale. Two numeric
  // annotations resolve the ordering without changing the axis underneath it.
  if(finish>0) {
    const x=1532, y=(v:number)=>389-(v-3.28)*3700;
    txt(g,'50k · Loss',x-48,239,25,P.white,finish,'left');
    line(g,x,y(3.28),x,y(3.31),P.axis,finish);
    [0,1].forEach(i=>{
      const v=cosineLoss[i][24], ink=i?P.green:P.orange;
      line(g,x-12,y(v),x+10,y(v),ink,finish,2.5);dot(g,x,y(v),4.5,ink,finish);
      txt(g,'≈ '+v.toFixed(2),x+19,y(v),26,ink,finish,'left','number');
    });
  }
}

function miniature(g:Stage,i:number,x:number,y:number,w:number,a:number) {
  const pts=[.22,.46,.55,.63];
  line(g,x,y,x+w,y,P.axis,a,2);
  if(i===0){
    g.data([x+.32*w,y-7,w*.34,14],P.green,a);
    [2.5,8/3,3.5,4].forEach(v=>dot(g,x+w*(.32+(v-2.5)*.34/1.5),y,5,P.gold,a));
  }else if(i===1){
    for(let j=0;j<16;j++)g.data([x+j*w/16,y-13,w/16-2,26],P.cyan,a);
    line(g,x+w/2,y-25,x+w/2,y+24,P.green,a,3);
  }else if(i===2){
    curve(g,t=>[x+w*t,y-26+32*(1-(2*t-1)**4)],1,P.green,3,a);
    line(g,x+w/2,y-20,x+w/2,y+12,P.gold,a,2);
  }else{
    pts.forEach((v,j)=>g.data([x+w*(.14+j*.2),y-56*v,25,56*v],j?P.green:P.blue,a));
    span(g,x+w*.32,x+w*.86,y+10,P.green,a,4);
  }
}
export function coupling(g:Stage,b:Clock) {
  const a=at(b,'open',28), scheduling=at(b,'schedule',60), collect=at(b,'together',88),
    consensus=at(b,'basins',42), optim=at(b,'optimizer',45), risk=at(b,'millions',42),
    spike=at(b,'spikes',47);
  // The last training pen recedes into the optimizer half as the four
  // structural instruments return. No cards and no independent plot clocks.
  const pull=at(b,'pullBack',110);
  const left=mix(mix(1006,337,pull),1110,collect),w=mix(mix(669,1185,pull),575,collect);
  const base=mix(mix(515,612,pull),619,collect);
  const project=(t:number,loss:number):Pt=>[left+w*t,base-mix(646,470,pull)*(loss-3.26)];
  const quiet=1-risk*.82;
  // Emit the very same sampled paths (including the colour change), so the
  // shared dissolve can retain them rather than double-exposing two graphs.
  line(g,left-10,base,left+w+22,base,P.axis,1,2,false,true);
  trace(g,cosineLoss[0],1,P.orange,quiet,0,project);
  trace(g,cosineLoss[1],.52,P.cyan,quiet,0,project);
  trace(g,cosineLoss[1],1,P.green,quiet,.52,project);
  for(const [i,s] of cosineLoss.entries()){
    const [cx,cy]=project(1,s[s.length-1]);dot(g,cx,cy,i?6:5,i?P.green:P.orange,quiet);
  }
  const title=at(b,'pullBack',46);
  txt(g,'权重衰减 × 学习率',left,mix(143,247,pull),40,P.white,title*(1-risk),'left','anchor',title);
  g.tex('\\lambda(t) \\times \\eta(t)',left,315,42,'formula',{color:P.gold,a:scheduling*(1-risk),align:'left'});
  if(scheduling>0 && collect<1){
    const show=scheduling*(1-collect);
    curve(g,t=>[left+w*t,base+78-40*lr(t)],1,P.gold,2.8,show);
    g.tex('\\eta(t)',left-18,base+42,26,'formula',{color:P.gold,a:show,align:'right'});
    // A separate WD schedule can change in mid-training (no fixed λ–η law).
    const u=at(b,'schedule',110), route:Pt[]=[[left,base+117],[left+w*.52,base+117],
      [left+w*.52,base+117-21*u],[left+w,base+117-21*u]];
    g.path(route,P.cyan,2.8,show,true);g.tex('\\lambda(t)',left-18,base+117,26,'formula',{color:P.cyan,a:show,align:'right'});
  }
  txt(g,'结构盆地 · Shape basins',231,166,38,P.white,collect,'left','anchor',collect);
  const names=['FFN','Head ratio','Aspect','Vocab'];
  const values=['2.67–4×','1.0','≈ 100','100k–200k'];
  names.forEach((name,i)=>{
    const r=at(b,['ffn','unit','aspect','basins'][i],44);
    const u=collect*(.22+.78*r),Y=309+119*i;
    txt(g,name,232,Y,31,P.white,u,'left');miniature(g,i,447,Y,272,u);
    txt(g,values[i],955,Y,36,P.green,u,'right');
    dot(g,1000,Y,6,P.green,consensus);
  });
  txt(g,'优化耦合 · Optimizer coupling',1108,166,33,P.white,optim*(1-risk),'left','anchor',optim);
  txt(g,'训练尖峰 · Loss spike',1108,166,37,P.coral,risk,'left','anchor',risk);
  txt(g,'$1M+',1111,276,69,P.coral,risk,'left','number');
  const shock=(t:number):Pt=>[left+w*t,base-41+16*t+5*Math.sin(25*t)
    -237*Math.exp(-(((t-.785)/.04)**2))];
  curve(g,shock,clamp(.65*risk+.35*spike),P.coral,4,risk);
  if(spike>0){
    const [cx,cy]=shock(.785);dot(g,cx,cy,7,P.coral,spike);
    const pulse=during(b,'spikes','next');
    for(let k=0;k<2;k++) {
      const p=clamp((pulse-k*.21)*1.4),r=10+53*ease(p);
      curve(g,t=>[cx+r*Math.cos(t*2*Math.PI),cy+r*Math.sin(t*2*Math.PI)],1,P.coral,2,spike*(1-p));
    }
  }
}
