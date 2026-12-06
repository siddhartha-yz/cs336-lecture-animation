import {type Painter, type Stage, type XY, P, clamp, ease, mix, on, cue, span, phase, label, wire, packet, bracket} from './ink';

// The warehouse is drawn in section: racks, a two-lane bottleneck, and a bank
// of five mostly idle machines. Only the station receiving stock spins up.
export const warehouse:Painter=(g,b)=>{
  const f=b.frame, sm=.18+.82*on(b,'workshops',48),bus=.16+.84*on(b,'bus',36);
  const run=on(b,'outbound'),back=on(b,'return'),jam=on(b,'jam',32);
  label(g,'显存仓库 · HBM warehouse',182,153,45,P.lightCyan,1,'left');
  label(g,'片上车间 · SM kernels',1258,153,42,P.green,sm,'left');
  const left=186,right=624;
  wire(g,[[left,324],[left,269],[394,199],[right,269],[right,324]],P.blue,1,4);
  g.glass([left,324,right-left,367],P.blue);
  for(let j=0;j<4;j++){
    const y=367+j*76;
    wire(g,[[216,y+39],[594,y+39]],P.lightCyan,.84,2.2);
    for(let i=0;i<7;i++){
      const busy=i===6&&j===1?run*(.5+.5*Math.cos(f/23)):0;
      g.data([224+i*53,y,40,30],(i+j*2)%5===0?P.lightCyan:P.blue,.92-.65*busy);
    }
  }
  label(g,'HBM',left,751,53,P.white,1,'left');
  const send:XY[]=[[649,426],[1166,426]],recv:XY[]=[[1166,502],[649,502]];
  wire(g,send,P.coral,bus,3,true);wire(g,recv,P.coral,bus,3,true);
  wire(g,[[624,426],[649,426]],P.coral,bus,2);
  wire(g,[[1166,426],[1208,426]],P.coral,bus,2);
  wire(g,[[1208,502],[1166,502]],P.coral,bus,2);
  wire(g,[[649,502],[624,502]],P.coral,bus,2);
  label(g,'双向总线 · Memory bus',905,354,32,P.coral,bus);
  // Opposing streams slow and bunch up towards the shared loading dock.
  for(let i=0;i<6;i++){
    const t=phase(f,245,i/6),s=phase(f,245,(i+.52)/6);
    packet(g,send,mix(t,1-(1-t)**2.25,jam*.9),P.blue,run,17);
    packet(g,recv,mix(s,1-(1-s)**2.25,jam*.9),P.coral,back,17);
  }
  wire(g,[[1208,233],[1208,719]],P.coral,bus*.6,2);
  const active=Math.floor(f/106)%5;
  for(let j=0;j<5;j++){
    const y=219+j*112,live=j===active?(Math.sin(Math.PI*(f%106)/106)**6):0;
    wire(g,[[1208,y+38],[1265,y+38]],P.coral,bus*.72,2,true);
    g.glass([1289,y,367,76],P.green,sm*(.46+.54*live));
    // Chuck, workpiece and tool rest are a cutter in section, not a status card.
    g.data([1314,y+21,28,34],P.green,sm*(.55+.45*live));
    wire(g,[[1344,y+38],[1462,y+38]],P.green,sm,3);
    for(let k=0;k<4;k++){
      const q=(k+.45+.42*Math.sin(f*.16+j)*live)*22;
      wire(g,[[1350+q,y+24],[1361+q,y+52]],P.lightCyan,sm*(.36+.64*live),2);
    }
    wire(g,[[1490,y+56],[1475,y+38],[1541,y+38]],P.green,sm,3);
    g.dot(1623,y+38,7,P.green,sm*(.18+.82*live),true);
  }
  label(g,'往返堵塞 · Round-trip bottleneck',910,596,31,P.white,on(b,'repeat',44));
};

// Five independent launch slots share the same HBM rail in the two shots.
// An arrow is one *full-tensor* pass; add consumes both previous squares.
const xs=[293,508,723,938,1153], names=['sin','cos','sq₁','sq₂','add'];
const idle=.19;
const opY=347, HBM=685;
const xsFor=(i:number)=>i===4?[-49,-5,44]:[-32,32];
function memory(g:Stage,lower=1,wide=1){
  const x=187,y=mix(324,HBM,lower),w=mix(438,1073,wide),h=mix(367,78,lower);
  g.glass([x,y,w,h],P.blue);
  // Lower the intact shelves before unrolling the address bank. Individual
  // words never cross one another while four shelves become one row.
  const old=1-ease(wide*4),fresh=ease((wide-.25)/.5);
  if(old>0)for(let j=0;j<4;j++)for(let i=0;i<7;i++)
    g.data([x+37+i*53,y+(43+j*76)*h/367,40,30*h/367],(i+j*2)%5===0?P.lightCyan:P.blue,.92*old);
  if(fresh>0)for(let i=0;i<19;i++)
    g.data([x+(224+43*i)*w/1073,y+26,30*w/1073,25],P.blue,.91*fresh);
  label(g,'HBM',226,HBM+39,39,P.white,fresh,'left');
}
function formula(g:Stage,intro=1,sine=1,cosine=1){
  const parts:[string,number,number][]=[['y =',185,intro],['sin²(x)',318,sine],
    ['+',529,cosine],['cos²(x)',609,cosine]];
  for(const [text,x,a] of parts)label(g,text,x,118,66,P.white,a,'left','math','formula');
}
function op(g:Stage,i:number,x:number,y:number,a:number,w=146,h=84){
  g.glass([x-w/2,y-h/2,w,h],P.green,a);
  label(g,names[i],x,y,39,P.white,a);
}
function tripPath(i:number,k:number):XY[]{
  const offsets=xsFor(i),x=xs[i]+offsets[k],down=k===offsets.length-1;
  return down?[[x,opY+67],[x,HBM-25]]:[[x,HBM-25],[x,opY+67]];
}
function bankLabel(g:Stage,mode:string,a=1){
  label(g,mode,187,219,34,P.lightCyan,a,'left');
}
function meter(g:Stage,n:number,r:number,w:number,la:number,a=1,
  readsFocus=0,writesFocus=0,totalFocus=1){
  const trips=['r','w','r','w','r','w','r','w','r','r','w'];
  const l=1363;
  label(g,'全张量访存',l,234,36,P.white,a,'left');
  label(g,'Full-tensor passes',l,287,31,P.lightCyan,a,'left');
  label(g,String(n),l-2,410,124,n===11?P.coral:P.white,a,'left','math','number');
  for(let i=0;i<11;i++){
    const x=l+i*31;g.rect([x,505,22,36],P.blue,1.3,.6*a,true);
    if(i<n){
      const read=trips[i]==='r',color=read?P.cyan:P.green;
      const focused=1-.8*(read?writesFocus:readsFocus);
      g.data([x,505,22,36],color,focused*a*(1-totalFocus));
      g.data([x,505,22,36],P.coral,a*totalFocus);
    }
  }
  label(g,r+' reads  +  '+w+' writes',l,604,34,P.white,a,'left');
  label(g,la+' kernel launch'+(la===1?'':'es'),l,694,32,P.gold,a,'left');
}
export const eager:Painter=(g,b)=>{
  const across=ease(span(b,'open','spread')),stack=ease(span(b,'spread','daily'));
  const ready=ease((stack-.88)/.12);
  memory(g,ease(span(b,'open','roundTrip')),ease(span(b,'automatic','daily')));formula(g,on(b,'example',28),on(b,'formula',16),on(b,'cosTerm',18));
  bankLabel(g,'即时执行 · Eager PyTorch',ready);
  const starts=['sin','cos','squareS','squareC','add'].map(k=>cue(b,k));
  let r=0,w=0,launch=0;
  for(let i=0;i<5;i++){
    // The first four launches each have a distinct read and write. The last
    // launches both reads before it may write y.
    const t=b.frame-starts[i],len=i===1?36:49;
    const a=.39+.61*ease((t+5)/13);
    if(ready<1){
      // Spread the stations at their original heights, then lift each into
      // its own column. A diagonal tween would cross two casing edges.
      const cx=mix(1472.5,xs[i],across),cy=mix(257+112*i,opY,stack);
      g.glass([cx-mix(183.5,73,across),cy-mix(38,42,stack),mix(367,146,across),mix(76,84,stack)],P.green,a);
      label(g,names[i],cx,cy,39,P.white,a*ready);
    }else op(g,i,xs[i],opY,a);
    const n=xsFor(i).length;
    for(let k=0;k<n;k++){
      const down=k===n-1;
      const start=n===3?[-4,10,30][k]:k*(len/2);
      const duration=n===3?18:len/2-2;
      const u=clamp((t-start)/duration),path=tripPath(i,k);
      wire(g,path,down?P.green:P.cyan,ready*(idle+(1-idle)*ease((t-start+4)/10)),2.8,true);
      if(u>0&&u<1)packet(g,path,u,down?P.green:P.cyan,1,15);
      if(t>=start+duration)down?w++:r++;
    }
    if(t>=0)launch++;
  }
  // Follow a single materialization before counting the whole expression.
  // The preview is retired before the dispatch ledger opens.
  const ledger=on(b,'dispatch',28),preview=ready*(1-ledger);
  if(preview>0){
    const u=phase(b.frame-162,136);
    const down=u>.5,path=tripPath(0,down?1:0);
    wire(g,path,down?P.green:P.cyan,preview,3,true);
    packet(g,path,(u*2)%1,down?P.green:P.cyan,preview,17);
    label(g,'张量 · Tensor',1363,289,36,P.white,preview,'left');
    label(g,'Read x',1363,403,35,P.lightCyan,preview,'left');
    label(g,'Write sin(x)',1363,483,35,P.green,preview,'left');
  }
  const subR=on(b,'six',15),subW=on(b,'writes',15),sum=on(b,'eleven',15);
  meter(g,r+w,r,w,launch,ledger,subR*(1-subW),subW*(1-sum),sum);
  const launchFee=on(b,'launches',18);
  for(let i=0;i<5;i++)g.data([1363+i*35,746,22,13],P.gold,launchFee);

  // The CPU dispatch comb is revealed before the read/write replay.
  const comb=on(b,'dispatch',36);
  for(let i=0;i<5;i++)wire(g,[[xs[i],266],[xs[i],282]],P.gold,comb*(i<launch?1:.28),3,true);
  // Once the total is spoken the five write destinations remain inspectable.
  const tags=['s','c','s²','c²','y'];
  for(let i=0;i<5;i++)label(g,tags[i],xs[i]+78,551,29,P.green,on(b,'six',22));
};

export const fused:Painter=(g,b)=>{
  formula(g);memory(g);
  const move=on(b,'unite',93),erase=on(b,'replace',34);
  const settle=on(b,'unite',26,71);
  bankLabel(g,'即时执行 · Eager PyTorch',1-erase);
  bankLabel(g,'融合核 · Fused kernel',on(b,'fused',25));
  // Lift the same five operators off the five bus ports, retaining both
  // branches of the expression. No interpolation of type or box glyphs.
  const end:XY[]=[[483,354],[483,493],[760,354],[760,493],[1049,423]];
  g.glass([187,269,1073,308],P.gold,move);
  for(let i=0;i<5;i++){
    const [ex,ey]=end[i],x=mix(xs[i],ex,ease(2*move-1)),y=mix(opY,ey,ease(2*move));
    for(let k=0;k<xsFor(i).length;k++)wire(g,tripPath(i,k),k===xsFor(i).length-1?P.green:P.cyan,1-erase,2.8,true);
    g.glass([x-73,y-42,146,84],P.green,1-move);
    label(g,names[i],x,y,39,P.white,(1-erase)+settle);
  }
  const leftX=290,rightX=1154;
  const a=settle,calc=on(b,'sin',10),finish=on(b,'add',10);
  for(const [i,y] of [354,493].entries()){
    const z=on(b,i===0?'sin':'cos',12);
    wire(g,[[328,423],[369,423],[369,y],[419,y]],P.lightCyan,a*(.48+.52*z),2.8,true);
    wire(g,[[539,y],[701,y]],P.green,a*(.4+.6*z),2.8,true);
    wire(g,[[824,y],[926,y],[926,423],[980,423]],P.green,a*(.4+.6*finish),2.8,true);
    const start=cue(b,i===0?'sin':'cos');
    if(b.frame>start&&b.frame<start+39)packet(g,[[548,y],[694,y]],(b.frame-start)/39,P.gold);
  }
  label(g,'x',leftX,423,42,P.white,a);
  wire(g,[[1105,423],[1123,423]],P.green,a*(.4+.6*calc),3,true);
  label(g,'y',rightX,423,41,P.white,a);
  label(g,'SM registers',723,539,27,P.white,a);
  const read=on(b,'read',14),write=on(b,'write',14);
  const up:XY[]=[[leftX,HBM-22],[leftX,600]],down:XY[]=[[rightX,600],[rightX,HBM-22]];
  wire(g,up,P.cyan,read,4,true);wire(g,down,P.green,write,4,true);
  label(g,'Read x',leftX+40,631,29,P.lightCyan,read,'left');
  label(g,'Write y',rightX-40,631,29,P.green,write,'right');
  for(const [p,k,c] of [[up,'read',P.cyan],[down,'write',P.green]] as const){
    const t=(b.frame-cue(b,k))/48;if(t>0&&t<1)packet(g,p,t,c,1,17);
  }
  const old=1-on(b,'unite',50);
  if(old>0){
    meter(g,11,6,5,5,old);
    for(let i=0;i<5;i++)g.data([1363+i*35,746,22,13],P.gold,old);
  }
  const l=1363,ar=on(b,'unite',50,46);
  label(g,'全张量访存',l,234,36,P.white,ar,'left');
  label(g,'Full-tensor passes',l,287,31,P.lightCyan,ar,'left');
  label(g,'11',l,383,65,P.coral,ar,'left');
  label(g,'→',l+100,383,49,P.white,read,'left');
  label(g,String(write>.5?2:1),l+168,388,88,P.green,read,'left','math','number');
  for(let i=0;i<11;i++){
    const x=l+i*31;g.rect([x,505,22,36],P.coral,1.5,ar*.65,true);
    if((i===0&&read)||(i===1&&write))g.data([x,505,22,36],P.green,i===0?read:write);
  }
  bracket(g,l,l+53,569,P.green,on(b,'twice',17));
  label(g,'1 read  +  1 write',l,612,34,P.white,write,'left');
  const ratio=on(b,'ratio',19);
  label(g,'5.5×',l,711,90,P.gold,ratio,'left','math','number');
  label(g,'less HBM traffic',l,803,34,P.white,ratio,'left');
};
