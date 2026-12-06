import {Clock, Stage, P, beat, clamp, ease, mix, phase, spot, label, math, code, block,
        wire, arrow, trace, sample, packet, type Point} from './marks';
import {pillarsLanding} from './curriculum';

export function modernTransformer(g: Stage,b: Clock) {
  const into=beat(b,'inside',48), model=beat(b,'transformer',38), vintage=beat(b,'vanilla'),
        norm=beat(b,'norm'), pre=beat(b,'prenorm'), glu=beat(b,'swiglu'), rope=beat(b,'rope');
  if(into<1)pillarsLanding(g,into);
  const a=ease((into-.68)/.32), feed=a*(1-ease(model/.47));
  const join=beat(b,'tokens',45);
  label(g,'基础 · Basics',382,158,43,feed,P.cyan);
  const xs=[378,580,782,984];
  [116,104,101,32].forEach((n,i)=>{
    const xx=mix(xs[i],681,join);
    g.data([xx-69,380,138,96],P.lightCyan,feed*(1-join));
    code(g,String(n),xx,428,39,feed*(1-ease(join/.36)),P.bg,'center');
  });
  label(g,'UTF-8',681,528,32,feed*(1-join));
  block(g,[605,380,152,96],'258',P.cyan,feed*ease((join-.70)/.30),45);
  code(g,"b'the '",681,327,36,feed,P.white,'center');
  arrow(g,1092,428,1290,428,P.cyan,feed);
  if(into>=1)block(g,[1304,348,307,160],'Transformer',P.cyan,feed,42);

  const rig=ease((model-.53)/.47);
  const old=rig*mix(.56,1,vintage)*(1-.82*norm);
  label(g,'2017 · Post-Norm',437,149,37,old);
  const ink=P.lightCyan;
  wire(g,[[316,752],[316,545],[316,403]],P.white,old,4);
  wire(g,[[316,695],[566,695],[566,628]],ink,old);
  block(g,[460,514,212,109],'Attention',ink,old,31);
  wire(g,[[566,514],[566,432],[316,432]],ink,old);
  g.dot(316,432,7,P.white,old,true);
  block(g,[239,298,154,83],'Norm',P.cyan,old,29);
  arrow(g,316,298,316,227,P.white,old);
  arrow(g,316,404,316,383,P.white,old);

  // Two residual adds. Neither the attention norm nor the FFN norm interrupts the white rail.
  const curr=rig*spot(norm);
  label(g,'现代残差流 · Pre-Norm',885,149,40,curr,P.cyan);
  arrow(g,813,759,813,213,P.white,curr,5);
  const stage=(low:number, normY:number, opY:number, add:number, name:string, color:string, strength:number)=>{
    wire(g,[[813,low],[1061,low],[1061,normY+50]],color,strength);
    block(g,[953,normY,216,50],'RMSNorm',P.cyan,strength,28);
    arrow(g,1061,normY,1061,opY+55,color,strength);
    block(g,[953,opY,216,54],name,color,strength,31);
    wire(g,[[1061,opY],[1061,add],[813,add]],color,strength);
    g.dot(813,add,8,P.white,strength,true);
  };
  stage(738,652,556,523,'Attention',P.gold,curr);
  stage(491,412,320,264,glu>.5?'SwiGLU':'FFN',P.green,curr);
  const flow=phase(b.frame-b.row.cues.norm,128);
  if(norm>0)g.dot(813,mix(742,218,flow),7,P.lightCyan,curr*norm,true);

  label(g,'前置归一化 · RMSNorm',1463,212,31,pre,P.cyan);
  g.tex('\\frac{x}{\\sqrt{\\operatorname{mean}(x^2)}}',1463,274,34,'formula',{color:P.white,a:pre,align:'center'});
  // SwiGLU: two inputs, one product; the input branch alone carries SiLU.
  const gy=435;
  label(g,'门控 · SwiGLU',1463,349,30,glu,P.green);
  g.tex('\\operatorname{SiLU}(x W_1)',1359,gy-30,27,'formula',{color:P.white,a:glu,align:'center'});
  g.tex('x W_3',1359,gy+35,28,'formula',{color:P.white,a:glu,align:'center'});
  wire(g,[[1435,gy-30],[1462,gy-30],[1505,gy]],P.green,glu);
  wire(g,[[1411,gy+35],[1462,gy+35],[1505,gy]],P.green,glu);
  g.tex('\\times',1527,gy,37,'formula',{color:P.white,a:glu,align:'center'});
  arrow(g,1551,gy,1645,gy,P.green,glu);
  // The angle on Q relative to K changes by (m−n)θ, independent of the common rotation.
  const cx=1438,cy=672,r=86,rotation=phase(b.frame-b.row.cues.rope,780)*Math.PI*2;
  wire(g,sample(64,t=>[cx+r*Math.cos(2*Math.PI*t),cy-r*Math.sin(2*Math.PI*t)]),P.gold,rope*.7,2);
  g.line([cx-r-18,cy,cx+r+18,cy],P.axis,1.5,rope,false,true);
  g.line([cx,cy+r+16,cx,cy-r-16],P.axis,1.5,rope,false,true);
  const u=.25+rotation, delta=.96;
  for(const [ang,c] of [[u,P.lightCyan],[u+delta,P.gold]] as const)
    arrow(g,cx,cy,cx+r*Math.cos(ang),cy-r*Math.sin(ang),c,rope,4);
  wire(g,sample(22,t=>[cx+34*Math.cos(u+t*delta),cy-34*Math.sin(u+t*delta)]),P.gold,rope,3);
  label(g,'旋转位置 · RoPE',1457,539,31,rope,P.gold);
  g.tex('(m - n)\\theta',1600,685,30,'formula',{color:P.gold,a:rope,align:'center'});
  wire(g,[[1169,583],[1222,583],[1222,670],[1323,670]],P.gold,rope*.8,2,true);
}

export function attentionExperts(g:Stage,b:Clock){
  const full=beat(b,'quadratic'),window=beat(b,'window',50),heads=beat(b,'gqa'),
    latent=beat(b,'mla'),linear=beat(b,'linear'),mlp=beat(b,'mlp'),split=beat(b,'experts',59),route=beat(b,'route',44);
  const L=265,top=235,n=12,pitch=27;
  label(g,'注意力 · Attention',L,138,43,1,P.lightCyan,'left');
  label(g,'N × N',L+n*pitch/2,top-47,34,1);
  const extent=6+6*beat(b,'context',168);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const size=ease(extent-Math.max(i,j)),on=j<=i,near=on&&i-j<=2,box:[number,number,number,number]=[L+j*pitch,top+i*pitch,24,24];
    if(on){
      if(near){
        g.data(box,P.coral,size*(1-window));
        g.data(box,P.lightCyan,window);
      }else g.data(box,P.coral,size*(1-.84*window));
    }else g.rect(box,P.coral,1,size*.18*(1-.6*window),true);
  }
  const scan=full*(1-window), row=Math.floor(phase(b.frame-b.row.cues.quadratic,128)*n);
  if(scan)g.rect([L-3,top+row*pitch-2,(row+1)*pitch,28],P.white,2,scan,true);
  label(g,'滑动窗口 · Window',L+160,594,29,window,P.lightCyan);
  const hx=783;
  label(g,'GQA',hx,219,33,heads,P.cyan);
  for(let j=0;j<4;j++){
    const x=hx+(j-1.5)*51, dest=hx+(Math.floor(j/2)-.5)*114;
    g.data([x-14,275,28,23],P.cyan,heads);
    wire(g,[[x,299],[x,315],[dest,345]],P.cyan,heads,2.5);
  }
  for(let i=0;i<2;i++)g.glass([hx+(i-.5)*114-35,346,70,36],P.cyan,heads);
  label(g,'Q',hx+134,287,24,heads);
  label(g,'KV',hx+134,365,24,heads);
  label(g,'MLA',hx,445,33,latent,P.gold);
  for(let j=0;j<5;j++){
    const x=hx+(j-2)*37;
    g.data([x-12,478,24,16],P.gold,latent);
    wire(g,[[x,495],[hx+(j-2)*3,527]],P.gold,latent,2);
  }
  g.data([hx-15,528,30,29],P.gold,latent);
  g.tex('c_t',hx+48,543,29,'formula',{color:P.white,a:latent,align:'center'});
  const baseY=731;
  label(g,'状态递推 · Mamba / DeltaNet',L,651,29,linear,P.lightCyan,'left');
  for(let j=0;j<5;j++){
    const x=L+15+j*134;
    block(g,[x,baseY-29,70,58],['h₀','h₁','h₂','h₃','h₄'][j],P.blue,linear,28);
    if(j<4){arrow(g,x+70,baseY,x+126,baseY,P.lightCyan,linear,2.4);
      packet(g,[x+72,baseY],[x+120,baseY],phase(b.frame-b.row.cues.linear-j*11,90),P.gold,linear,8);}
  }

  const rx=1052, y=450;
  label(g,split>.5?'混合专家 · Sparse MoE':'前馈层 · Dense MLP',rx,138,39,spot(mlp),split>.5?P.green:P.white,'left');
  block(g,[rx,411,143,78],split>.3?'Router':'Token',P.cyan,spot(mlp),32);
  label(g,'Top-2',rx+72,545,35,route,P.gold);
  const dims=spot(mlp), dense=(1-split);
  block(g,[1392,330,245,247],'MLP',P.green,dims*dense,48);
  arrow(g,rx+145,y,1390,y,P.green,dims*dense);
  for(let i=0;i<8;i++){
    const yy=mix(y,207+i*67,split),selected=i===2||i===5;
    const lit=split*(selected?1:1-.84*route);
    wire(g,[[rx+145,y],[1254,y],[1392,yy]],selected?P.green:P.lightCyan,lit*(selected?1:.62),selected?3:1.8);
    g.data([1394,yy-17,201,34],selected?P.green:P.lightCyan,lit);
    math(g,'E'+String(i+1),1635,yy,27,lit*ease((split-.73)/.27));
    if(selected)packet(g,[1254,y],[1384,yy],phase(b.frame-b.row.cues.route,81),P.gold,route,10);
  }
}

export function optimizers(g:Stage,b:Clock){
  const blows=beat(b,'blows',38),prediction=beat(b,'predict'),multi=beat(b,'multi'),adam=beat(b,'adam'),
        muon=beat(b,'muon'),ortho=beat(b,'orthogonal',95),sched=beat(b,'schedule'),
        goal=beat(b,'zone',60),balance=beat(b,'balance',38);
  const L=246;
  label(g,'AdamW',L+135,168,43,spot(adam),P.blue);
  label(g,'Muon · Kimi K2',L+495,168,39,spot(muon),P.purple);
  const bars=[.37,.88,.54,1,.66,.26];
  bars.forEach((h,i)=>{
    const ht=140*h*(1+adam*.10*Math.sin(b.frame/34+i));
    g.data([L+i*42,395-ht,27,ht],P.blue,spot(adam));
  });
  wire(g,[[L-12,396],[L+254,396]],P.axis,.9,2);
  const x=727,y=328,phi=mix(.34,.18,ortho),psi=mix(.83,Math.PI/2+.18,ortho);
  wire(g,[[x-110,y],[x+132,y]],P.axis,.7,2);
  wire(g,[[x,y+78],[x,y-112]],P.axis,.7,2);
  for(const [r,ang,col] of [[mix(117,95,ortho),phi,P.purple],[mix(65,95,ortho),psi,P.lightCyan]] as const)
    arrow(g,x,y,x+r*Math.cos(ang),y-r*Math.sin(ang),col,spot(muon),4.5);
  const p:Point=[Math.cos(phi)*15,-Math.sin(phi)*15],q:Point=[Math.cos(psi)*15,-Math.sin(psi)*15];
  wire(g,[[x+p[0],y+p[1]],[x+p[0]+q[0],y+p[1]+q[1]],[x+q[0],y+q[1]]],P.gold,ortho,2);
  g.tex('U V^\\top',760,419,37,'formula',{color:P.purple,a:muon,align:'center'});

  label(g,'学习率 · Learning rate',L,509,29,sched,P.white,'left');
  const ax=L, ay=657, curve=(u:number)=>[ax+u*366,ay-107*(1+Math.cos(u*Math.PI))/2] as Point;
  wire(g,[[ax,548],[ax,ay],[ax+375,ay]],P.axis,spot(sched),2);
  trace(g,sample(42,curve),sched,P.lightCyan,1,3.3);
  trace(g,[[ax,ay],[ax+47,ay-101],[ax+250,ay-101],[ax+363,ay-7]],sched,P.gold,1,3.1);
  label(g,'Cosine',L+433,570,23,sched,P.lightCyan);
  label(g,'WSD',L+434,625,24,sched,P.gold);
  block(g,[L,728,122,58],'hₜ',P.blue,spot(prediction),33);
  arrow(g,L+122,755,L+205,736,P.cyan,prediction);
  arrow(g,L+122,760,L+205,795,P.gold,multi);
  math(g,'t + 1',L+266,733,32,prediction);
  math(g,'t + 2',L+266,795,32,multi,P.gold);

  const X=1026,Y=574,w=597,h=308;
  g.tex('\\|\\nabla W\\|',X,167,43,'formula',{color:P.white,a:1,align:'left'});
  label(g,'Goldilocks',X+w,167,40,goal,P.gold,'right');
  wire(g,[[X,Y-h-38],[X,Y],[X+w+24,Y]],P.axis,1,2.5);
  const corridorY=Y-130;
  g.glass([X+2,corridorY-19,w,38],P.gold,.32+.62*goal);
  const seed=ease((b.frame-b.head)/190);
  trace(g,sample(25,t=>[X+6+t*w*.25,corridorY-4*Math.sin(t*10)]),seed,P.white,1-blows,3,7);
  trace(g,sample(60,t=>[X+6+t*(w-56),corridorY-187*(Math.exp(5*t)-1)/(Math.exp(5)-1)]),blows,P.coral,1,4.5,6);
  trace(g,sample(48,t=>[X+6+t*(w-8),Y-6-124*Math.exp(-5*t)]),blows,P.blue,1,4,6);
  const steady=(t:number):Point=>[X+6+t*(w-8),corridorY+8*Math.sin(t*17)*Math.exp(-1.3*t)];
  trace(g,sample(70,steady),goal,P.gold,1,5.5,7);
  label(g,'训练步 · Updates',X+w,Y+35,26,1,P.white,'right');

  const tri:Point[]=[[1351,659],[1176,793],[1526,793],[1351,659]];
  wire(g,tri,P.gold,spot(balance),2.4);
  label(g,'Expressivity',1313,635,25,balance);
  label(g,'Stability',1142,809,25,balance,P.white,'right');
  label(g,'Speed',1555,809,25,balance,P.white,'left');
  g.dot(1351,749,8,P.gold,balance,true);
}
