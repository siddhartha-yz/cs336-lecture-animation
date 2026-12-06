import {Clock, Stage, P, bead, caliper, circle, glass, ink, mix, on, packet, ramp, ruler,
  span, tile, until, wire, type Point} from './engraving';

function dial(g:Stage,x:number,y:number,r:number,turn:number,a:number) {
  circle(g,x,y,r,P.white,a,2.5);
  circle(g,x,y,r-8,P.lightCyan,a*.6,1.4);
  for(let i=0;i<40;i++){
    const t=i*2*Math.PI/40, major=i%5===0, length=major?15:7;
    g.line([x+Math.sin(t)*(r-13),y-Math.cos(t)*(r-13),
      x+Math.sin(t)*(r-13-length),y-Math.cos(t)*(r-13-length)],major?P.white:P.blue,major?2.3:1.2,a);
  }
  const hand=-.85+turn*2.72;
  g.line([x-11*Math.sin(hand),y+11*Math.cos(hand),x+(r-34)*Math.sin(hand),
    y-(r-34)*Math.cos(hand)],P.gold,3.1,a,false,true);
  bead(g,x,y,6,P.gold,a);
}

export function servingEngines(g:Stage,b:Clock) {
  const ecosystem=on(b,'ecosystem');
  ink(g,'闭源与开源服务生态 · Closed vs Open Serving',225,106,33,
    (.65+.35*ecosystem)*until(b,'ten'),'left');
  const providers=[
    {x:225,title:'Closed API Providers',cue:'closed',activity:'fleet',col:P.cyan},
    {x:980,title:'Open-Weight Serving Providers',cue:'provider',activity:'open',col:P.green},
  ] as const;
  for(const [i,s] of providers.entries()){
    const a=.78+.22*on(b,s.cue);
    glass(g,[s.x,157,715,102],s.col,a);
    ink(g,s.title,s.x+28,208,i?32:36,a,'left');
    // One fleet behind an API port, or weights delivered to distinct serving ports.
    const cx=s.x+620,lit=on(b,s.activity);
    for(let k=0;k<3;k++){
      const yy=177+k*24;
      g.line([cx-33,yy,cx-14,yy],s.col,1.8,a);
      for(let j=0;j<(i?3:5);j++)tile(g,[cx-10+j*12,yy-5,8,10],s.col,.36+.64*lit);
    }
    wire(g,[[cx-33,176],[cx-33,225],[cx-56,225]],s.col,a);
  }
  const lanes=[
    {name:'vLLM',use:'General-purpose serving',col:P.cyan,cue:'vllm'},
    {name:'SGLang',use:'Agentic workloads',col:P.gold,cue:'sglang'},
    {name:'NVIDIA TensorRT-LLM',use:'Specialized GPU kernels',col:P.green,cue:'tensorrt'},
    {name:'llama.cpp',use:'Local CPU inference',col:P.purple,cue:'llama'},
  ] as const;
  ink(g,'四大主流推理引擎 · vLLM · SGLang · TRT · llama.cpp',225,318,31,
    on(b,'engines'),'left');
  const trunkX=1363, dialY=525;
  lanes.forEach((s,i)=>{
    const y=396+i*91, activity=on(b,s.cue), a=.80+.20*activity;
    glass(g,[225,y-32,425,64],s.col,a);
    ink(g,s.name,252,y,32,a,'left');
    if(i===2)tile(g,[613,y-12,14,24],s.col,on(b,'nvidia'));
    ink(g,s.use,690,y,28,a,'left');
    if(i===0){
      for(let r=0;r<3;r++)for(let k=0;k<6;k++)tile(g,[1120+k*25,y-19+r*14,18,9],s.col,a);
    }else if(i===1){
      for(let r=-1;r<=1;r++){
        wire(g,[[1119,y],[1140,y],[1163,y+r*17],[1220,y+r*17],[1243,y],[1263,y]],s.col,a,2);
      }
    }else if(i===2){
      for(let r=0;r<3;r++)for(let k=0;k<9;k++)tile(g,[1120+k*16,y-19+r*14,11,9],s.col,a);
    }else{
      glass(g,[1121,y-21,139,42],s.col,a);
      for(let k=0;k<4;k++)tile(g,[1136+k*31,y-9,18,18],s.col,.40+.60*on(b,'cpu'));
    }
    const feed:Point[]=[[1280,y],[trunkX,y],[trunkX,dialY],[1437,dialY]];
    wire(g,feed,s.col,.26+.74*activity,2.2);
    packet(g,feed,on(b,s.cue,65),s.col);
  });
  dial(g,1551,dialY,92,on(b,'speed',50),.80+.20*ecosystem);
  ink(g,'Time',1551,659,31);
  // One extra tenth of the same rate. None of the engine lanes is a benchmark.
  const ten=on(b,'ten',15);
  for(let i=0;i<11;i++){
    const x=225+i*48;
    g.rect([x,753,39,25],i===10?P.gold:P.blue,1.5,ten,true);
    tile(g,[x,753,39,25],i===10?P.gold:P.blue,i===10?on(b,'speed'):ten);
  }
  ink(g,'1.00×',225,815,25,ten,'left',P.white,'number');
  ink(g,'1.10×',744,815,25,ten,'right',P.gold,'number');
  ink(g,'提速 10% 即巨额红利 · Even 10% Speedup Matters',1694,805,34,on(b,'ten'),'right');
}

export function firstToken(g:Stage,b:Clock) {
  const t0=275,t1=1035,end=1693,axis=485;
  const defined=on(b,'define'), metric=on(b,'metric'), sent=on(b,'send',12), first=on(b,'first',12);
  const progress=span(b,'send','first'), cursor=mix(t0,t1,progress);
  ink(g,'首词元等待延迟 · Time to First Token (TTFT)',225,115,34,
    metric*until(b,'interactive'),'left');
  ink(g,'Request clock',1693,116,32,.55+.45*on(b,'fast'),'right');
  g.tex('\\text{TTFT} = t_1 - t_0',t0+330,206,46,'formula',{a:on(b,'ttft'),color:P.white,write:on(b,'ttft',42)});
  ink(g,'seconds',t1,208,27,on(b,'ttft'),'right');
  // The moving right jaw is locked to the leading edge of the first readable token.
  g.line([t0,255,t0,285],P.gold,2.2,metric,false,true);
  caliper(g,t0,cursor,270,P.gold,sent,15);
  g.line([t0,291,t0,axis-18],P.cyan,1.5,sent,false,true,true);
  g.line([cursor,291,cursor,311],P.gold,1.7,sent,false,true);
  g.line([cursor,449,cursor,axis-18],P.gold,1.7,sent,false,true);
  ruler(g,t0,end,axis,50,.68+.32*defined);
  bead(g,t0,axis,9,P.cyan,.65+.35*on(b,'query'));
  bead(g,cursor,axis,6,P.gold,sent);
  g.tex('t_0',t0,539,32,'formula',{a:.7+.3*sent,color:P.cyan});
  g.tex('t_1',t1,539,32,'formula',{a:first,color:P.green});
  ink(g,'Query sent',t0,592,29,.55+.45*sent);
  g.rect([355,334,596,99],P.coral,1.6,.42+.58*on(b,'wait'),true,true);
  // The moving jaw uses the upper channel while the blank-screen legend stays below it.
  ink(g,'Blank Screen · Waiting…',653,383,35,.81+.19*on(b,'blank'),'center',P.white);
  for(let i=0;i<4;i++){
    const x=t1+i*167, lit=i===0?first:on(b,'stream',13+i*8);
    g.rect([x,350,140,68],P.green,1.3,.31,true);
    glass(g,[x,350,140,68],P.green,lit);
    ink(g,'Token '+(i+1),x+70,384,28,lit);
    g.line([x,430,x,axis-12],P.green,1.8,lit);
    bead(g,x,axis,5,P.green,lit);
  }
  ink(g,'空白屏幕静默痛点 · Blank-Screen Wait',579,662,30,on(b,'wait'));
  ink(g,'交互体验首要指标 · Key Interactive Metric',1693,662,29,on(b,'interactive'),'right');
  const base=741, reading=on(b,'read'),wave=span(b,'read','generate');
  g.line([t0,base,t1,base],P.coral,2.1,.50+.50*on(b,'blank'),false,true);
  for(let i=0;i<=9;i++){
    const x=mix(t0,t1,i/9);
    g.line([x,base-6,x,base+6],P.coral,1.5,.5+.5*on(b,'blank'));
  }
  g.line([t1,base,end,base],P.axis,1.4,.8,false,true);
  const trace:Point[]=[];
  for(let i=0;i<=100;i++){
    const u=i/100*wave;
    trace.push([mix(t1,end,u),base-32*Math.sin(5*Math.PI*u)**2]);
  }
  wire(g,trace,P.green,reading,3.3);
  bead(g,...trace[trace.length-1],6,P.green,reading);
  ink(g,'Waiting',t0,805,27,on(b,'wait'),'left',P.coral);
  ink(g,'Reading while generating',end,805,28,reading,'right',P.green);
}

export function twoRates(g:Stage,b:Clock) {
  const latency=on(b,'latency'), through=on(b,'throughput');
  const times=[328,463,605,755,876,1043,1176], left=times[2],right=times[3];
  ink(g,'单请求词元间隔 · Latency (sec / token)',224,112,33,
    latency*until(b,'petabyte'),'left');
  const jaws=span(b,'latency','seconds');
  caliper(g,left,mix(left,right,jaws),217,P.gold,latency,11);
  ink(g,'Δt  (sec / token)',680,161,38,latency,'center',P.gold,'formula');
  g.line([257,287,1210,287],P.axis,1.6,1,false,true);
  for(const [i,x] of times.entries()){
    const a=.45+.55*ramp(b.frame,b.row.cues.latency+i*9,20);
    tile(g,[x-18,269,36,36],P.green,a);
    if(i===2||i===3)g.line([x,231,x,254],P.gold,1.9,latency);
  }
  ruler(g,257,1210,332,35,.72);
  ink(g,'One request',257,206,29,.55+.45*on(b,'individual'),'left');
  ink(g,'Interactive reader',1695,219,32,.56+.44*on(b,'individual'),'right');
  const reading=span(b,'individual','stream');
  for(let i=0;i<4;i++){
    const x=1388+i*72;
    tile(g,[x,265,46,40],P.green,.25+.75*ramp(reading,i*.18,.38));
  }

  ink(g,'全服总产出速率 · Throughput (tokens / sec)',224,405,33,
    through,'left');
  const start=mix(501,732,span(b,'total','concurrent')),width=222;
  const countOn=on(b,'total'), windowTop=495, windowBottom=759;
  glass(g,[start,windowTop,width,windowBottom-windowTop],P.cyan,countOn*.91);
  caliper(g,start,start+width,windowTop-12,P.cyan,countOn,6);
  ink(g,'1 second',start+width/2,452,25,countOn);
  let count=0;
  for(let r=0;r<6;r++){
    const y=519+r*44;
    ink(g,'q'+(r+1),226,y,25,.62+.38*through,'left',P.lightCyan,'formula');
    g.line([290,y,1210,y],P.axis,1.3,.89,false,true);
    for(let c=0;c<9;c++){
      const x=324+c*98+((r*37+c*13)%44);
      const distance=Math.min(x-start,start+width-x);
      if(distance>=0)count++;
      const selected=ramp(distance,-8,16)*countOn;
      g.rect([x-10,y-10,20,20],P.lightCyan,1.4,.61,true);
      tile(g,[x-10,y-10,20,20],P.cyan,selected);
    }
  }
  ink(g,'N = '+count,1694,413,46,countOn,'right',P.cyan,'number');
  ink(g,'N tokens / 1 s',1694,471,31,on(b,'server'),'right',P.white,'formula');
  const job=on(b,'offline'), size=on(b,'petabyte');
  glass(g,[1284,539,410,202],P.purple,job);
  ink(g,'Offline batch',1310,577,29,job,'left');
  ink(g,'1 PB',1310,651,48,size,'left',P.white,'number');
  for(let j=0;j<6;j++){
    const yy=611+j*15;
    g.rect([1460,yy,199,9],P.purple,1.1,job,true);
    tile(g,[1460,yy,199*on(b,'finish',28+j*6),9],P.purple,size);
  }
  ink(g,'交互体验对离线批处理 · Interactive vs 1 PB Batch',1694,817,32,
    size,'right');
  const focus=on(b,'reader');
  caliper(g,1388,1650,330,P.gold,focus,7);
  bead(g,mix(1390,1647,span(b,'answer','low')),330,6,P.gold,focus);
}
