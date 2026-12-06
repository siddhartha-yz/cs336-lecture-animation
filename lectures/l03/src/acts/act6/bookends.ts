import {Clock, Stage, P, clamp, ease, mix, on, between, handoff, plot, text, term, wire, bracket, block} from './ink';

const loss=(t:number)=>.10+.78*Math.exp(-4.3*t)+.012*Math.sin(69*t)+.006*Math.sin(153*t);
const peaks=[.517,.555,.602];
const peak=(t:number,w:number)=>Math.max(0,...peaks.map((c,i)=>(.77+i*.045)*Math.max(0,1-Math.abs(t-c)/w)));
function scope(g:Stage, step:number,broken:boolean,a:number,grad:number){
  const x0=246,x1=1680,x=(s:number)=>mix(x0,x1,s);
  const y=(t:number)=>507-299*Math.min(1.08,loss(t)+(broken?peak(t,.010):0));
  const gy=(t:number)=>722-134*(.07+.014*Math.sin(98*t)+(broken?peak(t,.009):0));
  g.line([x0,514,x0,178],P.axis,2,a,true,true);
  g.line([x0,514,x1,514],P.axis,1.6,a,false,true);
  g.line([x0,735,x1,735],P.axis,2,a,true,true);
  for(const t of [0,.25,.5,.75,1]){
    const xx=x(t);
    g.line([xx,735,xx,747],P.axis,2,a);
    if(t===0||t===.5||t===1)text(g,t===0?'0':(t*100)+'%',xx,778,26,P.white,a,'center','number');
  }
  term(g,'训练损失','Training loss',x0,142,40,P.lightCyan,a);
  g.tex('\\|\\nabla W\\|',x0,564,31,'formula',{color:P.white,a,align:'left'});
  text(g,'Steps',x1,825,29,P.white,a,'right');
  const trace=(from:number,to:number,fn:(t:number)=>number,col:string,alpha:number,w:number)=>{
    if(to<=from)return;
    const n=Math.max(2,Math.ceil((to-from)*175));
    const knots=Array.from({length:n},(_,i)=>mix(from,to,i/(n-1)));
    if(broken)for(const c of peaks)for(const s of [c-.01,c-.009,c,c+.009,c+.01])if(s>from&&s<to)knots.push(s);
    g.path(knots.sort((p,q)=>p-q).map(t=>[x(t),fn(t)]),col,w,alpha,true);
  };
  if(broken){
    trace(0,Math.min(.5,step),y,P.lightCyan,a,4.5);
    trace(.5,step,y,P.coral,a,5);
    trace(0,Math.min(.5,step),gy,P.blue,a*.84,3);
    trace(.5,step,gy,P.coral,a*(.5+.5*grad),3.6);
  }else{
    trace(0,step,y,P.green,a,4.7);trace(0,step,gy,P.blue,.85*a,3);
  }
  g.dot(x(step),y(step),6,broken&&step>.5?P.coral:broken?P.lightCyan:P.green,a,true);
}
export function spikes(g:Stage,b:Clock){
  const {out:card,into:chart}=handoff(b,'monitor',32,12),letters=on(b,'open',26);
  if(card>0){
    term(g,'第六幕','Act VI',232,243,35,P.gold,card);
    g.text('驯服指数爆炸',225,368,94,'format',{a:card,align:'left',font:'serif',rise:letters});
    text(g,'Taming Exponentials',232,482,59,P.lightCyan,card);
    text(g,'Z-Loss    /    QK-Norm    /    Soft-Capping',237,649,30,P.white,card);
    const p=.20+.80*clamp(b.frame/b.row.cues.monitor);
    g.line([1092,690,1640,690],P.axis,2,card,true,true);
    g.path(plot(62,u=>[1107+505*u,685-533*(Math.exp(4*u)-1)/(Math.exp(4)-1)],p),P.coral,5,card,true);
    g.dot(1107+505*p,685-533*(Math.exp(4*p)-1)/(Math.exp(4)-1),8,P.gold,card,true);
  }
  if(chart<=0)return;
  const t=.032+.27*between(b,'monitor','basin')+.18*between(b,'basin','curve')+
    .025*between(b,'curve','eruption')+.145*on(b,'eruption',155);
  scope(g,t,true,chart,on(b,'gradient',27));
  const budget=on(b,'budget',32),dead=on(b,'dead',25),burn=on(b,'spent',24);
  term(g,'预算情景','Run budget',1680,117,28,P.white,chart*budget,'right');
  text(g,'$5,000,000+',1680,178,53,P.gold,chart*budget,'right','number');
  text(g,'Burned',1680,237,33,P.coral,chart*burn,'right','anchor');
  const m=chart*on(b,'eruption',45);
  g.line([963,543,963,707],P.axis,1.5,m,false,false,true);
  text(g,'NaN',1307,605,56,P.coral,chart*dead);
  text(g,'Unrecoverable',1307,670,35,P.coral,chart*dead);
}

// The flat arrays are weight entries: a checkpoint is copied, not re-trained.
const weights=[
  [ 1,-1, 2, 0, 1,-2],[-1, 2, 0,-2, 1, 1],
  [ 2, 1,-1, 0,-2, 2],[ 0,-2, 2, 1, 0,-1],
];
function weightTile(g:Stage,x:number,y:number,unit:number,a:number){
  bracket(g,x-8,y-5,6*unit+14,4*unit+10,a);
  weights.forEach((r,i)=>r.forEach((v,j)=>{
    const c=[P.orange,P.coral,P.blue,P.cyan,P.lightCyan][v+2];
    g.data([x+j*unit+1,y+i*unit+1,unit-2,unit-2],c,a);
  }));
}
const requests=[
  ['2 + 3 =','5'],['we know','that'],['2 × 3 =','6'],['of course','we','know'],
];
function serving(g:Stage,b:Clock,a:number,inPlace=true){
  const online=on(b,'users',42),decode=on(b,'tokens',34),wall=on(b,'bandwidth',46);
  const x=218,y=232;
  const docked=inPlace?1:ease((a-.74)/.26);
  term(g,'在线推理','Live serving',x,124,49,P.white,a*docked);
  text(g,'10³+ live sessions',1692,127,32,P.lightCyan,a*online,'right','number');
  if(inPlace)weightTile(g,x+25,y+75,33,a);
  text(g,'W',x+119,y+266,43,P.lightCyan,a*docked,'center');
  wire(g,[[488,381],[570,381]],P.lightCyan,3,a,true);
  block(g,[584,301,196,159],'HBM',P.blue,a,48);
  text(g,'W, K, V',682,516,33,P.lightCyan,a*wall,'center');
  block(g,[1008,324,166,115],'Decode',P.green,a,36);
  text(g,'GPU',1091,498,30,P.white,a,'center','anchor');
  const u=clamp((b.frame-b.row.cues.tokens)/(b.row.cues.out-b.row.cues.tokens));
  for(let i=0;i<5;i++){
    const yy=345+i*14;
    g.line([784,yy,992,yy],P.blue,2,a*.6,true);
    const t=(u*11+i/5)%1;
    g.data([788+t*183,yy-3,15,6],wall>.6?P.coral:P.lightCyan,a*decode);
  }
  text(g,'Bandwidth',891,304,26,P.white,a,'center');
  g.dot(890,460,9,P.green,a*(1-wall),false);
  g.dot(890,460,9,P.coral,a*wall,false);
  const lanes=[250,381,512,643];
  lanes.forEach((yy,i)=>{
    const entry=a*(.19+.81*online);
    const words=requests[i],pr=clamp((u*1.65-i*.14)*1.18);
    const total=118+Math.round(210*pr);
    wire(g,[[1178,381],[1192+i*8,381],[1192+i*8,yy],[1259,yy]],P.blue,2.2,entry,true);
    g.glass([1274,yy-39,421,78],P.cyan,entry);
    g.text(words[0],1296,yy,29,'sample',{align:'left',font:'mono',a:entry,color:P.white});
    const left=[1494,1484,1502,1509][i];
    for(let k=1;k<words.length;k++){
      const q=ease((pr-.22-(k-1)*.33)/.12);
      g.text(words[k],left+71*(k-1),yy,28,'sample',{align:'left',font:'mono',a:entry*q,color:P.green});
    }
    const slot=pr>.67&&words.length>2?2:pr>.34?1:0;
    const cursor=left+slot*(words.length===2?58:60);
    g.line([cursor,yy+23,cursor+18,yy+23],P.gold,3,entry*decode*(.50+.5*Math.cos(u*34-i)**2));
    // Tiny occupied token positions show the queue lengthening on the same clock.
    const n=8;for(let j=0;j<n;j++)g.line([1280+j*41,yy+48,1304+j*41,yy+48],j*41<total?P.lightCyan:P.axis,3,entry*.65);
  });
  text(g,'⋮',1475,749,34,P.white,a*online,'center');
  const next=on(b,'next',32);
  text(g,'KV cache    /    GQA    /    3:1',1138,826,35,P.gold,a*next);
}
export function bridge(g:Stage,b:Clock){
  const pan=on(b,'deploy',101),ready=on(b,'checkpoint',30),pack=on(b,'celebrate',42);
  if(pan<1){
    // Translate the old graph, then bring in the identical checkpoint on the new stage.
    const old=new Stage(g.bilingual),a=1-pan;
    scope(old,.46+.54*between(b,'open','checkpoint'),false,a*(1-.64*pack)*on(b,'enter',32),0);
    text(old,'Checkpoint Ready',1654,135,42,P.green,(1-ease(pan/.35))*ready,'right','anchor');
    if(pan===0)weightTile(old,1227,255,26,a*pack);
    const pose=old.pose;pose.camera={scale:1,dx:-417*pan,dy:0,pivot:[960,450]};
    // Both groups are real poses; the shared renderer applies the pan identically on either backend.
    if(pan>0){
      const live=new Stage(g.bilingual);serving(live,b,pan,false);
      live.camera(1,610*(1-pan),0);
      const copy=new Stage(g.bilingual);
      weightTile(copy,mix(1227,243,pan),mix(255,307,pan)-148*Math.sin(Math.PI*pan),mix(26,33,pan),1);
      return [pose,live.pose,copy.pose];
    }
    return [pose];
  }
  serving(g,b,1);return [g.pose];
}
