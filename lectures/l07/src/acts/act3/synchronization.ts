import {P, bracket, heading, label, mix, on, ranks, span, term, trace, type Ink, type Point, type Scene, type Stage} from './drawing';

// Elapsed time runs left to right. Different kernel tails intentionally leave
// the host clocks at different positions if the rendezvous happens too soon.
const launches=[.09,.15,.04,.20];
const completions=[.77,.86,.70,.94];
function rail(g:Stage,x:number,end:number,y:number,a=1){
  g.line([x,y,end,y],P.axis,1.6,a,false,true);
}
function tick(g:Stage,x:number,y:number,h:number,ink:Ink,a=1){
  g.line([x,y-h,x,y+h],ink,2.6,a);
}

export const syncQuestion:Scene=(g,b)=>{
  heading(g,b,'谁在等谁？','Two asynchronous clocks');
  const size=on(b,'size'),mib=on(b,'mib'),nested=on(b,'nested'),gpu=on(b,'cuda');
  const cpu=on(b,'processes'),gate=on(b,'barrier'),local=on(b,'sync'),question=on(b,'question');
  g.tex('100 \\times 1024^2\\text{ FP32}',1165,95,30,'formula',{color:P.white,a:.34+.18*on(b,'bench')+.48*size});
  label(g,'400 MiB / rank',1600,95,38,P.gold,mib);
  const start=343,end=1288,w=end-start,gateX=start+.40*w;
  term(g,'主机','Python',180,260,32,P.lightCyan,.58+.42*nested,'left');
  term(g,'显卡','CUDA',180,513,32,P.green,.58+.42*gpu,'left');
  const dispatch=span(b,'nested','python'),after=span(b,'barrier','question');
  for(const r of ranks){
    const hostY=323+37*r,deviceY=572+37*r;
    const launch=start+launches[r]*w,finish=start+completions[r]*w;
    label(g,'R'+r,312,hostY,23,P.gloss,.46+.54*on(b,'ranks'),'right','mono');
    label(g,'R'+r,312,deviceY,23,P.gloss,.46+.54*on(b,'ranks'),'right','mono');
    rail(g,start,end,hostY);rail(g,start,end,deviceY);
    const h=mix(start,launch,dispatch);
    g.line([start,hostY,h,hostY],P.lightCyan,5,.58+.42*cpu);
    tick(g,launch,hostY,9,P.lightCyan,gpu);
    // An enqueue is short on the host; the corresponding CUDA interval keeps running.
    const early=span(b,'launch','processes');
    g.line([launch,hostY,mix(launch,gateX,early),hostY],P.lightCyan,3,cpu*(.52+.48*on(b,'async')));
    const filled=mix(launch,mix(gateX,finish,after),early);
    g.glass([launch,deviceY-8,finish-launch,16],P.green,.18+.22*gpu);
    g.data([launch,deviceY-8,Math.max(0,filled-launch),16],P.green,gpu*.88);
    tick(g,finish,deviceY,14,P.lightCyan,local);
    g.line([gateX,hostY,mix(gateX,finish,local),hostY],P.coral,2,local,false,false,true);
    tick(g,finish,hostY,10,P.coral,local);
  }
  g.line([gateX,296,gateX,464],P.gold,3,gate);
  g.line([gateX,541,gateX,711],P.gold,1.8,gate,false,false,true);
  label(g,'barrier',gateX,258,26,P.gold,gate,'center','mono');
  g.line([start,754,end,754],P.axis,2,.83,true,true);
  label(g,'t',end+33,752,26,P.white);
  const codeX=1351;
  g.line([codeX-30,272,codeX-30,696],P.axis,2,on(b,'timer'));
  label(g,'dist.barrier()',codeX,343,28,P.gold,gate,'left','mono');
  label(g,'↓',codeX+147,411,35,P.gloss,local);
  label(g,'cuda.synchronize()',codeX,481,28,P.lightCyan,local,'left','mono');
  g.tex('\\Delta t = ?',codeX+140,641,60,'formula',{color:P.coral,a:question});
  // Keep the centre of the lower margin clear for the compositor's post-roll ring.
};

export const syncProtocol:Scene=(g,b)=>{
  heading(g,b,'先等本卡，再等全员','Timing a collective');
  const wrong=on(b,'wrong'),warm=on(b,'warmup'),sync=on(b,'sync'),gate=on(b,'barrier',18);
  const accurate=on(b,'accurate'),bracketed=on(b,'bracket');
  const left=217,right=1005,w=687;
  term(g,'路障在先','Barrier first',left+w/2,224,31,P.coral,.72+.28*wrong);
  term(g,'本卡在先','CUDA first',right+w/2,224,31,P.green,.34+.66*accurate);
  // A paired CPU and GPU track for each rank, with the same launch pattern in both trials.
  for(const correct of [false,true]){
    const x=correct?right:left,opacity=correct?.23+.77*accurate:1-.40*accurate;
    const start=x+123, end=x+w-20,width=end-start;
    const startGate=start+width*.16,earlyGate=start+width*.41,finalGate=end-2;
    for(const r of ranks){
      const y=286+105*r,host=y,device=y+40;
      label(g,'R'+r,x+26,y+15,26,P.white,opacity,'center','mono');
      rail(g,x+74,end,host,opacity);rail(g,x+74,end,device,opacity);
      const launch=startGate+launches[r]*.56*width,finish=start+completions[r]*width;
      const dispatched=correct?bracketed:span(b,'launch','host');
      g.line([startGate,host,mix(startGate,launch,dispatched),host],P.lightCyan,4,opacity);
      const localProgress=correct?span(b,'bracket','drain'):span(b,'micro','unfinished');
      g.glass([launch,device-7,finish-launch,14],P.green,.26*opacity);
      g.data([launch,device-7,(finish-launch)*localProgress,14],P.green,(.70+.20*on(b,'streaming'))*opacity);
      if(correct){
        // Warmup lives outside t0. Each local drain returns to its own worker
        // before that worker participates in the final, common barrier.
        const warmX=x+76;
        g.data([warmX,device-6,(startGate-warmX-26)*on(b,'warmup',78,r*7),12],P.purple,.74*warm);
        tick(g,startGate-20-(r%2)*12,device,10,P.lightCyan,sync);
        g.line([finish,device-10,finish,host],P.lightCyan,2.6,sync);
        g.line([finish,host,mix(finish,finalGate,gate),host],P.gold,3,gate);
      }else{
        g.line([launch,host,earlyGate,host],P.lightCyan,3,wrong*opacity);
        g.line([earlyGate,host,finish,host],P.coral,1.8,wrong*opacity,false,false,true);
        tick(g,finish,host,9,P.coral,on(b,'unfinished')*opacity);
      }
    }
    if(correct){
      for(const stop of [startGate,finalGate])g.line([stop,261,stop,660],P.gold,2.2,gate);
      bracket(g,startGate,finalGate,685,-12,P.gold,gate);
      label(g,'start_time',startGate,730,23,P.gloss,bracketed,'center','mono');
      label(g,'end_time',finalGate,730,23,P.gloss,bracketed,'center','mono');
      label(g,'≈ 1.6 ms',(startGate+finalGate)/2,730,46,P.gold,on(b,'align',18));
    }else{
      g.line([earlyGate,261,earlyGate,660],P.coral,2.8,wrong);
      label(g,'dist.barrier()',earlyGate,719,27,P.coral,wrong,'center','mono');
    }
  }
  label(g,'CPU',174,286,20,P.lightCyan);
  label(g,'GPU',174,326,20,P.green);
  const y=821;
  const ring:Point[]=[[243,y-27],[270,y],[243,y+27],[216,y],[243,y-27]];
  trace(g,ring,span(b,'warmup','ring'),P.purple,warm,2.5);
  for(const [x,cy] of ring.slice(0,4))g.dot(x,cy,4,P.purple,warm);
  label(g,'Untimed warmup',410,y,30,P.purple,warm);
  g.line([574,y,701,y],P.axis,2,sync,true);
  label(g,'torch.cuda.synchronize()',950,y,28,P.lightCyan,sync,'center','mono');
  g.line([1194,y,1314,y],P.axis,2.2,gate,true);
  label(g,'dist.barrier()',1485,y,28,P.gold,gate,'center','mono');
};
