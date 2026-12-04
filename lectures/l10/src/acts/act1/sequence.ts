import {Clock, Stage, P, bead, caliper, glass, ink, on, packet, span, tile,
  until, wire, type Point} from './engraving';

// Both copies use the same pitches, colors and weight pattern. Only the
// availability of the input tokens differs between the two machines.
function transformer(g:Stage,x:number,y:number,a:number,focus:number) {
  glass(g,[x,y,636,114],P.blue,a);
  ink(g,'Transformer',x+37,y+57,38,a,'left');
  for(let r=0;r<4;r++)for(let c=0;c<9;c++){
    const col=(c+2*r)%4<2?P.lightCyan:P.blue;
    tile(g,[x+342+c*29,y+20+r*20,20,12],col,a*(.6+.4*focus));
  }
}

export function missingAxis(g:Stage,b:Clock) {
  const train=on(b,'train'), whole=on(b,'sequence'), parallel=on(b,'parallel'), gpu=on(b,'gpu');
  const inf=on(b,'inference'), weights=on(b,'weights'), prefix=on(b,'prompt'), asked=on(b,'question');
  ink(g,'训练整序列并行 · Parallel Training Sequence',225,120,31,
    train*until(b,'question'),'left');
  ink(g,'推理同权重同形状 · Same Model, Same Shapes',1695,120,30,
    on(b,'shape'),'right');
  const sideX=[225,1023];
  sideX.forEach((x,side)=>{
    const a=side?.49+.51*inf:.64+.36*train, base=x+19;
    ink(g,side?'Inference Generation':'Supervised Training',x,205,39,a,'left');
    for(let c=0;c<8;c++){
      const xx=base+c*81, drop=side?0:12*parallel;
      g.rect([xx,244+drop,60,43],side&&c>=4?P.axis:P.cyan,1.3,a,true);
      if(side===0 || c<4){
        tile(g,[xx,244+drop,60,43],P.cyan,side?prefix:whole);
        const bottom=287+drop;
        g.line([xx+30,bottom+13,xx+30,381],P.cyan,1.8,a*.8,false,true);
        packet(g,[[xx+30,bottom+13],[xx+30,381]],side?on(b,'prompt',32):on(b,'parallel',37),P.gold);
      }
    }
    transformer(g,base,402,a,side?weights:on(b,'model'));
    if(!side){
      for(let c=0;c<8;c++){
        const xx=base+c*81;
        g.line([xx+30,530,xx+30,565],P.blue,2,train,false,true);
        for(let r=0;r<4;r++){
          const box:[number,number,number,number]=[xx,587+r*28,60,20];
          g.rect(box,P.blue,1.2,.60,true);
          tile(g,box,r%2?P.lightCyan:P.cyan,on(b,'matmul')*(.70+.30*gpu));
        }
      }
    }else{
      for(let c=0;c<8;c++){
        const xx=base+c*81;
        if(c<4){
          g.rect([xx,595,60,52],P.cyan,1.5,a,true);
          tile(g,[xx,595,60,52],P.cyan,prefix);
        }else{
          g.rect([xx,595,60,52],P.gold,2.1,.36+.64*inf,true,true);
          ink(g,'?',xx+30,621,32,asked,'center',P.gold);
        }
      }
      const cursor=base+4*81-11;
      g.line([cursor,583,cursor,660],P.gold,3.1,asked,false,true);
      caliper(g,base,base+3*81+60,680,P.cyan,prefix,7);
      // Stop at the gap. The return wire and the sampled token belong to the reveal.
    }
  });
  ink(g,'为何不能并行生成？ · Why Not Parallelize?',960,747,37,
    asked,'center',P.white,'question');
  const underline=span(b,'question','positions');
  caliper(g,1348,1348+307*underline,694,P.gold,on(b,'positions',12),6);
  // story.ts holds this exact pose and puts the single timer at (960, 831).
  // Its 34 px radius has a dedicated empty lane for the full 180 frames.
  bead(g,960,407,4.7,P.white,on(b,'puzzle')*until(b,'train'));
}

export function knownText(g:Stage,b:Clock) {
  const tr=on(b,'training'), known=on(b,'known'), disk=on(b,'disk'), mask=on(b,'mask');
  ink(g,'训练输入全部就位 · All Inputs Already Known',224,109,33,
    (.60+.40*tr)*until(b,'sequential'),'left');
  const gridX=238,gridY=182,cell=27;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const box:[number,number,number,number]=[gridX+c*cell,gridY+r*cell,21,21];
    if(c<=r)tile(g,box,c===r?P.lightCyan:P.cyan,.58+.42*mask);
    else g.rect(box,P.axis,1.1,.43+.30*mask,true);
  }
  ink(g,'Causal mask',gridX,431,25,mask,'left');
  const x0=811, pitch=111;
  for(let c=0;c<8;c++){
    const x=x0+c*pitch;
    const top:[number,number,number,number]=[x,185,76,48];
    const bottom:[number,number,number,number]=[x,344,76,48];
    g.rect(top,P.cyan,1.5,.76,true);
    tile(g,top,P.cyan,known*(.68+.32*disk));
    g.line([x+38,246,x+38,320],P.blue,1.85,.4+.6*on(b,'together'),false,true);
    packet(g,[[x+38,248],[x+38,320]],span(b,'forward','parallel'),P.gold);
    g.rect(bottom,P.green,1.5,.62,true);
    tile(g,bottom,P.green,on(b,'parallel',13));
  }
  ink(g,'On disk',538,209,30,.65+.35*disk,'left');
  ink(g,'Forward pass',538,368,30,.65+.35*on(b,'forward'),'left');
  caliper(g,x0,x0+7*pitch+76,426,P.green,on(b,'parallel'),7);

  const gen=on(b,'generation'), ar=on(b,'autoregressive'), sample=on(b,'sample',14);
  const received=on(b,'input',14), enabled=on(b,'next',14);
  ink(g,'自回归逐词串行依赖 · Autoregressive Dependency',225,488,33,gen,'left');
  const boxes=[
    {x:225,w:129,name:'xₜ₋₁',col:P.cyan,a:ar},
    {x:416,w:261,name:'Forward (t)',col:P.blue,a:ar},
    {x:755,w:156,name:'xₜ',col:P.gold,a:sample},
    {x:1003,w:156,name:'xₜ',col:P.gold,a:received},
    {x:1234,w:244,name:'Forward (t + 1)',col:P.blue,a:enabled},
    {x:1544,w:149,name:'xₜ₊₁',col:P.green,a:on(b,'resample')},
  ] as const;
  for(const s of boxes){
    g.rect([s.x,581,s.w,82],s.col,1.4,.36,true,true);
    glass(g,[s.x,581,s.w,82],s.col,s.a);
    ink(g,s.name,s.x+s.w/2,622,s.name.startsWith('x')?35:28,s.a);
  }
  ink(g,'Sample',833,539,25,sample);
  ink(g,'Next input',1081,539,25,received);
  for(const [x,X,c,a] of [[367,398,P.cyan,ar],[691,738,P.gold,sample],
    [1172,1217,P.gold,enabled],[1490,1527,P.green,on(b,'resample')]] as const){
    g.line([x,622,X,622],c,2.5,a,true,true);
  }
  // x[t] must arrive at the second input socket before its forward pass can light up.
  const back:Point[]=[[833,676],[833,696],[847,710],[1067,710],[1081,696],[1081,678]];
  wire(g,back,P.gold,ar,2.8,true);
  packet(g,back,span(b,'sample','input'),P.gold,1,8);
  ink(g,'input[t + 1] = sample[t]',960,755,31,on(b,'needed'),'center',P.gold,'formula');
  ink(g,'算力难以吃满根源 · Root of Low Utilization',225,816,31,on(b,'sequential'),'left');
  ink(g,'Sequential dependency',1693,816,28,on(b,'sequential'),'right');
}
