import {P, Stage, arriving, bracket, heading, label, leaving, mix, on, ranks, span, term,
  trace, type Point, type Scene} from './drawing';

function fraction(g:Stage,numerator:string,denominator:string,x:number,y:number,_w:number,size:number,a:number){
  const toTex=(s:string)=>s.replace(/·/g,'\\cdot ').replace(/−/g,'-');
  g.tex(`\\frac{${toTex(numerator)}}{${toTex(denominator)}}`,x,y,Math.round(size*0.92),'formula',{color:P.bg,a});
}
const correction=(world:number)=>2*(world-1)/world;
const factorX=(world:number)=>665+(world-1)*385/15;
const factorY=(world:number)=>684-93*correction(world);
const factorCurve:Point[]=Array.from({length:81},(_,i)=>{
  const world=1+15*i/80;
  return [factorX(world),factorY(world)];
});

export const busBandwidth:Scene=(g,b)=>{
  heading(g,b,'有效总线带宽','Effective bus bandwidth');
  const source=on(b,'source'),sum=on(b,'total'),divide=on(b,'divide'),simple=on(b,'simplify');
  const four=on(b,'world'),result=on(b,'result'),limit=on(b,'limit',18);
  g.paper([173,217,970,589]);
  label(g,'busbw',236,282,25,P.axis,.54+.46*source,'left','mono');
  g.tex('B =',237,360,44,'formula',{color:P.bg,a:.67+.33*on(b,'bus'),align:'left'});
  const knownTime=on(b,'time');
  g.tex('?',505,361,50,'formula',{color:P.axis,a:leaving(knownTime)});
  fraction(g,'?','t',509,362,180,39,knownTime*leaving(sum));
  fraction(g,'S · 2(W − 1)','W · t',509,362,277,39,arriving(sum));
  g.tex('= \\frac{2(W - 1)}{W} \\cdot \\frac{S}{t}',890,362,36,'formula',{color:P.bg,a:simple,write:on(b,'simplify',42)});

  // Three of the four chunks leave each rank in each phase. Their areas
  // account for the numerator, independently of the clock on the right.
  for(const [i,name,ink,cue] of [[0,'Reduce-scatter',P.blue,'reduce'],[1,'All-gather',P.green,'gather']] as const){
    const y=491+113*i,light=on(b,cue);
    label(g,name,239,y,28,P.bg,.51+.49*light,'left');
    for(const j of ranks){
      const x=239+74*j;
      g.rect([x,y+32,66,35],P.axis,1.4,.42+.23*on(b,'size'),true,j===3);
      if(j<3)g.data([x,y+32,66,35],ink,on(b,cue,26,7*j)*.94);
    }
  }
  g.tex('S / W',337,716,24,'formula',{color:P.bg,a:on(b,'steps')});
  const graph=.24+.76*simple;
  g.line([665,687,1079,687],P.axis,2,graph,true,true);
  g.line([665,687,665,473],P.axis,2,graph,true,true);
  label(g,'B',630,453,25,P.bg,graph);
  label(g,'W',1096,720,25,P.bg,graph);
  g.line([675,498,1062,498],P.axis,1.6,simple,false,false,true);
  g.tex('2S / t',1028,465,26,'formula',{color:P.bg,a:on(b,'rate')});
  g.path(factorCurve,P.axis,1.6,.42*graph);
  trace(g,factorCurve,span(b,'simplify','limit'),P.bg,simple,2.8);
  const x=factorX(4),y=factorY(4);
  g.line([x,680,x,y+9],P.axis,1.5,four,false,false,true);
  label(g,'4',x,716,24,P.bg,four);
  g.dot(x,y,7,P.green,four);
  g.tex('W \\to \\infty',977,589,30,'formula',{color:P.bg,a:limit});
  g.text('NVIDIA nccl-tests · PERFORMANCE.md  /  lecture_08.py L203–207',1107,774,18,'source',
    {color:P.bg,font:'serif',align:'right',a:.55+.45*source});

  const xRead=1232;
  label(g,'t ≈ 1.6 ms',xRead,300,49,P.white,.42+.58*on(b,'time'),'left');
  const elapsed=span(b,'open','time');
  g.line([xRead,346,xRead+329,346],P.axis,1.5,.7);
  g.line([xRead,346,xRead+329*elapsed,346],P.gold,2,.9);
  g.dot(xRead+329*elapsed,346,5,P.gold);
  label(g,'S = 400 MiB',xRead,395,49,P.white,on(b,'mib'),'left');
  label(g,'W = 4',xRead,489,49,P.white,four,'left');
  label(g,'1.5 × 400 MiB',xRead,592,40,P.gold,on(b,'factor'),'left');
  g.line([xRead,631,1555,631],P.gold,2,on(b,'payload'));
  label(g,'1.6 ms',1390,669,37,P.gold,on(b,'measured'));
  label(g,'≈ 400 GB/s',xRead,777,76,P.green,result,'left');
  g.path([[1158,362],[1180,362],[1180,592],[1204,592]],P.axis,1.6,divide);
  g.line([1180,592,1204,592],P.gold,2,on(b,'factor'),true);
};

export const halfTime:Scene=(g,b)=>{
  heading(g,b,'半数的字节，半数的时间','Reduce-scatter at the same input size');
  // Stanford's published run allocates [N] versus [W, N]. This comparison
  // fixes the input at 400 MiB/rank; 0.8 ms is inferred at equal bus bandwidth.
  // https://github.com/stanford-cs336/lectures/blob/de53a9f979a6ee35f7d13a5e1aadee5ea1afc58e/var/traces/lecture_07_stdout.txt#L48-L63
  term(g,'等输入折算','S = 400 MiB / rank',1710,107,31,P.lightCyan,.70+.30*on(b,'size'),'right');
  const half=on(b,'half'),bytes=on(b,'bytes'),time=on(b,'ms');
  const normalization=span(b,'ratio','bandwidth'),same=on(b,'bandwidth');
  const baseline=661,full=350,halfHeight=full/2;
  const centers=[600,1316],width=255;
  for(const [i,x] of centers.entries()){
    const ar=i===0,h=ar?full:halfHeight;
    const visible=ar?1:on(b,'scatter');
    label(g,ar?'all_reduce':'reduce_scatter',x,224,37,P.white,.45+.55*visible,'center','mono');
    // Before dividing by elapsed time, one coloured slab is one ring phase.
    g.rect([x-width/2,baseline-full,width,full],P.axis,1.6,visible*(ar?1:1-normalization),true,true);
    g.data([x-width/2,baseline-halfHeight,width,halfHeight],P.blue,visible*leaving(normalization));
    if(ar)g.data([x-width/2,baseline-full,width,halfHeight-4],P.green,leaving(normalization));
    if(!ar){
      const omitted=on(b,'gather',54);
      g.glass([x-width/2,baseline-halfHeight-halfHeight*(1-omitted),width,halfHeight*(1-omitted)],
        P.green,visible*.30*(1-omitted));
    }
    // After division both heights are measured on one bus-bandwidth scale.
    const normH=mix(h,full,normalization);
    g.glass([x-width/2,baseline-normH,width,normH],P.gold,normalization*(.62+.38*on(b,'cancel')));
    g.line([x-width/2,baseline-normH,x+width/2,baseline-normH],P.gold,5,normalization);
    label(g,ar?'600 MiB':'300 MiB',x,baseline-(ar?full:h)-34,30,P.white,(ar?1:bytes)*leaving(normalization));
    label(g,ar?'600 MiB / 1.6 ms':'300 MiB / 0.8 ms',x,709,36,P.white,ar?1:time);
    const timed=ar?1:on(b,'duration'),elapsed=ar?1:.5*span(b,'duration','ms');
    const start=x-135,tip=start+270*elapsed;
    g.line([start,755,start+270,755],P.axis,1.8,timed);
    g.line([start,755,tip,755],P.lightCyan,3,timed);
    g.line([x,748,x,762],P.lightCyan,1.6,on(b,'halfTime'));
    g.dot(tip,755,5,P.lightCyan,timed);
    g.tex(ar?'2 \\cdot \\frac{W - 1}{W} \\cdot S':'\\frac{W - 1}{W} \\cdot S',x,806,28,'formula',{color:P.lightCyan,a:ar?1:on(b,'factor')});
  }
  g.line([281,baseline+1,1640,baseline+1],P.axis,2,1,false,true);
  g.line([290,baseline-full,1630,baseline-full],P.gold,2.3,same,false,true,true);
  label(g,'≈ 400 GB/s',958,baseline-full-43,44,P.gold,same);
  const diff=half*(1-normalization);
  g.path([[1496,baseline-full],[1510,baseline-full],[1510,baseline-halfHeight],[1496,baseline-halfHeight]],P.axis,2,diff,true);
  label(g,'1/2',1567,baseline-full+.5*halfHeight,38,P.lightCyan,diff);
};

const x0=379,x1=1678,y0=688,y1=237;
const sizeFromLog=(exponent:number)=>10**exponent;
const chartX=(exponent:number)=>mix(x0,x1,(exponent-3)/6);
const chartY=(bw:number)=>mix(y0,y1,(Math.log10(bw)+1)/(Math.log10(600)+1));
const sampleBytes=400*1024**2, sampleLog=Math.log10(sampleBytes);
// Only the 400 MiB observation is a measured point. The continuous line
// illustrates t = latency + bytes/rate, with the knee left uncalibrated.
function trend(exponent:number):Point {
  const relativeSize=sizeFromLog(exponent)/sampleBytes;
  const knee=.004;
  return [chartX(exponent),chartY(400*(1+knee)/(1+knee/relativeSize))];
}
function portion(from:number,to:number):Point[]{
  return Array.from({length:61},(_,i)=>trend(mix(from,to,i/60)));
}
const rising=portion(3,6.25),saturating=portion(6.25,9);

export const roofline:Scene=(g,b)=>{
  heading(g,b,'消息大小与带宽','Communication roofline');
  const roof=on(b,'roof'),large=on(b,'large'),small=on(b,'tiny'),latency=on(b,'latency');
  const pack=span(b,'group','next');
  label(g,'B (GB/s)',218,219,31,P.white);
  g.line([x0,y0,x1+45,y0],P.axis,2.5,1,true,true);
  g.line([x0,y0,x0,y1-32],P.axis,2.5,1,true,true);
  for(const v of [1,10,100,400]){
    const y=chartY(v);
    g.line([x0-7,y,x0+6,y],P.axis,2);
    label(g,String(v),x0-31,y,25,P.gloss,1,'right');
    if(v===400)g.line([x0+14,y,x1,y],P.green,1.7,.22+.28*on(b,'rate')+.40*roof,false,false,true);
  }
  for(const [i,unit] of ['1 KB','10 KB','100 KB','1 MB','10 MB','100 MB','1 GB'].entries()){
    const x=chartX(3+i);
    g.line([x,y0-5,x,y0+7],P.axis,2);
    label(g,unit,x,727,25,P.gloss);
  }
  g.path(rising,P.coral,3,.32+.68*small,true);
  g.path(saturating,P.green,3.8,.40+.60*roof,true);
  const measured=trend(sampleLog);
  g.dot(...measured,14,P.green,.25*large);g.dot(...measured,7,P.gold,large);
  term(g,'实测','400 MiB · ≈ 400 GB/s',1760,194,30,P.gold,large,'right');
  term(g,'延迟受限','Latency bound',681,327,33,P.coral,small);
  term(g,'带宽受限','Bandwidth bound',1116,200,30,P.green,on(b,'saturate')*(1-.44*on(b,'starve')));
  // Slide across log space; only the solid gold point denotes an observation.
  const sweep=span(b,'split','tiny');
  const probeExponent=mix(sampleLog,3.68,sweep*(1-pack));
  const [px,py]=trend(probeExponent);
  g.line([px,py+19,px,y0-18],P.gloss,1.4,(.32+.30*sweep)*large,false,false,true);
  const focus=large*(1-.8*pack);
  g.dot(px,py,12,P.lightCyan,.20*focus);
  g.dot(px,py,4.5,P.white,focus);
  // Each fragment pays its own launch. The same payload joins into one bucket.
  const y=806,start=530,w=57,number=8;
  const segmented=sweep*(1-pack),payload=on(b,'contiguous');
  g.tex('\\tau + \\frac{S}{B}',445,y+7,29,'formula',{color:P.lightCyan,a:latency,align:'right'});
  for(let j=0;j<number;j++){
    const x=mix(start+24+j*w,start+j*111,segmented);
    g.data([x,y-11,w-2,25],P.green,payload*(.74+.26*pack));
    const overhead=payload*(j===0?1:segmented)*(.42+.30*on(b,'launch')+.28*on(b,'handshake'));
    g.data([x-12,y-11,8,25],P.coral,overhead);
  }
  bracket(g,start+11,start+24+number*w,y+48,-9,P.gold,pack);
  term(g,'合桶','Bucket',1481,y,31,P.gold,on(b,'bucket'));
};
