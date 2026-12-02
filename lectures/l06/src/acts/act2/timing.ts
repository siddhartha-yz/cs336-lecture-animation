import {P, Stage, Clock, type Scene, label, mono, math, on, ramp, mix, trace, measure} from './ink';

export const loop:Scene=(g,b)=>{
  const end=b.row.cues.chapterEnd, card=1-ramp(b.frame,end-30,30);
  // A spoken chapter opening occupies the first 240 existing frames, not an extra slate.
  math(g,'II',510,431,152,P.gold,card);
  label(g,'科学测速与性能剖析',690,390,59,P.white,card,'left',b.intro());
  math(g,'Benchmarking  /  Profiling',694,509,48,P.lightCyan,card,'left');
  const body=ramp(b.frame,end-14,30);
  const spec=body*(1-.82*on(b,'loop',70));
  const page:[number,number,number,number]=[170,210,330,440];
  g.rect(page,P.gloss,2,spec,true);
  mono(g,'NVIDIA  B200',202,264,28,P.white,spec,'left');
  g.line([202,311,465,311],P.gloss,1.4,spec);
  label(g,'Peak FLOP/s',202,373,36,P.gloss,spec,'left');
  math(g,'148  SMs',202,470,40,P.white,spec,'left');
  math(g,'8  TB/s',202,553,43,P.white,spec,'left');
  const live=body*(.18+.82*on(b,'throughput',26));
  // Three experimental conditions replace the brochure, before the actual loop closes.
  const cond=live*(1-on(b,'loop',34));
  for(const [i,name] of ['PyTorch version','GPU generation','Tensor shape'].entries()){
    const q=on(b,['version','hardware','shape'][i]);
    label(g,name,695,300+i*103,38,q>.5?P.lightCyan:P.white,cond*(.23+.77*q),'left');
  }
  const a=on(b,'loop',40), one=on(b,'baseline'), two=on(b,'edit'), three=on(b,'verify');
  label(g,'实测闭环 · Measurement loop',860,169,33,P.white,a);
  const node=(box:[number,number,number,number],text:string,color:string,u:number)=>{
    const [x,y,w,h]=box;
    g.glass(box,color,a*(.35+.65*u));label(g,text,x+w/2,y+h/2,32,P.white,a*(.5+.5*u));
  };
  node([568,266,382,92],'Benchmark & Profile',P.cyan,one);
  node([868,445,280,90],'Optimize Code',P.gold,two);
  node([561,626,308,92],'Verify Again',P.cyan,three);
  trace(g,[[962,311],[1010,311],[1010,426]],two,P.gold,3,a,true);
  trace(g,[[1009,550],[1009,671],[888,671]],three,P.gold,3,a,true);
  trace(g,[[545,671],[526,671],[526,311],[548,311]],three,P.cyan,3,a,true);
  const model=on(b,'model',30);
  mono(g,'MLP(dim, num_layers)',1482,163,30,P.white,model);
  for(let i=0;i<4;i++){
    const isLinear=i%2===0, y=251+i*105, u=on(b,isLinear?'linear':'gelu',16,i>1?9:0);
    g.glass([1327,y,309,72],isLinear?P.cyan:P.green,model*(.18+.82*u));
    label(g,isLinear?'Linear':'GELU',1481,y+36,35,P.white,model*(.40+.60*u));
  }
  const fwd=on(b,'forward'),back=on(b,'backward');
  trace(g,[[1280,246],[1280,642]],fwd,P.cyan,3,model,true);
  trace(g,[[1684,645],[1684,246]],back,P.green,3,model,true);
  mono(g,'forward()',1340,731,26,P.lightCyan,fwd);
  mono(g,'backward()',1604,731,26,P.green,back);
};

// One horizontal coordinate represents the same instant on both rails.
const left=443,right=1685,hostY=310,deviceY=455;
function tracks(g:Stage, warmupLane=false){
  mono(g,'CPU',214,hostY,39,P.lightCyan,1,'left');
  mono(g,'GPU',214,deviceY,39,P.orange,1,'left');
  g.line([left-28,hostY,right+20,hostY],P.axis,2,1,true,true);
  if(warmupLane)g.line([left-28,deviceY,left-8,deviceY],P.axis,2,1,false,true);
  g.line([warmupLane?left+265+8:left-28,deviceY,right+20,deviceY],P.axis,2,1,true,true);
}
export const trap:Scene=(g,b)=>{
  tracks(g);
  const trap=on(b,'traps'),shape=on(b,'matrices'),start=on(b,'start'),launch=on(b,'launch',22),stop=on(b,'stop');
  mono(g,'time.time()',216,148,43,P.white,1,'left');
  label(g,'朴素计时 · Wall clock',216,211,28,P.lightCyan,1,'left');
  math(g,'16,384 × 16,384',1649,159,45,P.white,shape,'right');
  // The host stopwatch captures only the issue interval, not this lower bar.
  const x0=520,x1=774;
  measure(g,x0,x1,hostY-44,P.cyan,trap);
  mono(g,'a @ b',647,hostY-86,30,P.white,trap);
  g.data([x0,hostY-10,Math.max(1,(x1-x0)*launch),20],P.cyan,start);
  g.dot(x0,hostY,7,P.cyan,start,true);
  g.line([x1,hostY-19,x1,hostY+19],P.cyan,3,stop);
  const gpu=.08*on(b,'launch',85)+.92*on(b,'fast',218,20),gx=708;
  g.line([gx,hostY+22,gx,deviceY-36],P.gloss,1.5,launch,true,false,true);
  g.data([gx,deviceY-19,Math.max(1,(right-gx)*gpu),38],P.orange,launch);
  const fast=on(b,'fast');
  math(g,'0.012 ms',1144,hostY-78,63,P.lightCyan,fast);
  // Cold and repeated calls share this second, independent elapsed-time scale.
  const cy=604,cold=on(b,'cold',40),next=on(b,'repeats',30);
  label(g,'首次调用 · Cold',left-43,cy,27,P.white,.25+.75*cold,'right');
  label(g,'后续 · Warm',left-43,cy+91,27,P.white,.25+.75*next,'right');
  g.line([left,cy-31,left,cy+125],P.axis,2,1,false,true);
  g.data([left,cy-17,Math.max(1,900*cold),34],P.coral,cold);
  g.data([left,cy+74,106,34],P.green,next);
  math(g,'380 ms',1392,cy,38,P.coral,on(b,'slower'), 'left');
  label(g,'数十 ms',583,cy+91,32,P.green,next,'left');
  const q=on(b,'ask');
  for(const box of [[973,180,342,103],[1362,557,228,93]] as const){
    g.rect([...box],P.gold,2.3,q,false,true);
    math(g,'?',box[0]+box[2]+39,box[1]+box[3]/2,47,P.gold,q);
  }
  // The final diagram leaves the shared countdown at (960,836) entirely clear.
};

export const barriers:Scene=(g,b)=>{
  tracks(g,true);
  const cpu=on(b,'cpu'),enqueue=on(b,'enqueue',30),finish=on(b,'finish',30);
  mono(g,'run()',222,155,44,P.white,1,'left');
  const gateL=781,gateR=1527,ex=1040;
  const protocol=on(b,'barrier',24);
  // Before the barrier: short host launch over long device work. Afterwards the
  // same start/stop markers measure through completion, across both rails.
  const i0=mix(699,gateL+35,protocol), i1=mix(870,ex,protocol);
  g.data([i0,hostY-12,Math.max(1,(i1-i0)*enqueue),24],P.cyan,.35+.65*cpu);
  g.data([mix(776,gateL+55,protocol),deviceY-19,
    mix(626,gateR-gateL-88,protocol)*(.24+.76*on(b,'stream',110)),38],P.orange,.50+.50*enqueue);
  const wx=i1+14;
  g.line([wx,hostY,gateR-20,hostY],P.lightCyan,3,protocol,false,true,true);
  mono(g,'wait',1258,hostY-43,23,P.lightCyan,protocol);
  g.dot(mix(923,1402,finish),deviceY,6,P.white,(1-protocol)*finish);
  const warm=on(b,'jit',23),alloc=on(b,'alloc');
  g.glass([left,deviceY-35,265,70],P.orange,.20+.80*warm);
  mono(g,'JIT / alloc',575,deviceY,22,P.white,warm);
  mono(g,'num_warmups',565,hostY-47,27,P.orange,alloc);
  const h=149*protocol;
  for (const x of [gateL,gateR]) g.line([x,362-h,x,362+h],P.gold,4,protocol,false,true);
  mono(g,'torch.cuda.synchronize()',1145,158,36,P.gold,protocol);
  const ev=on(b,'events'),rec=on(b,'record');
  for(const [x,n] of [[gateL,'start.record()'],[gateR,'end.record()']] as const){
    g.dot(x,deviceY,9,P.gold,rec);
    mono(g,n,x,555,25,P.white,ev);
  }
  mono(g,'torch.cuda.Event',1148,555,26,P.gold,ev);
  // Trial distribution is rendered on an ordinal axis, separately from the queue.
  const intro=on(b,'warm'),mean=on(b,'mean'),trials=on(b,'trials',39);
  mono(g,'num_trials = 3',218,653,32,P.white,intro,'left');
  const y=681,x0=817,w=189;
  for(let i=0;i<3;i++){
    const u=ramp(b.frame,b.row.cues.mean+i*20,20);
    g.data([x0+(w+31)*i,y-16,w*Math.max(.01,u),32],P.green,.16+.84*u);
  }
  measure(g,x0, x0+3*w+2*31,y+54,P.green,mean);
  mono(g,'mean(times)',x0+(3*w+62)/2,785,31,P.green,trials);
  const cal=on(b,'sleep',20);
  mono(g,'sleep(50 ms)',216,739,27,P.white,cal,'left');
  math(g,'50.05 ms',216,798,40,P.green,cal,'left');
};
