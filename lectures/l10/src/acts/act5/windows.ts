import {Clock, Stage, P, anchor, bead, before, bracket, clamp, ease, ink, mix, on, pulse,
  source, span, tile, type Color, type Point} from './geometry';

export function movingWindow(g:Stage,b:Clock) {
  const x=256,y=223,d=36,n=12,w=4;
  const intro=on(b,'slide',48), revisit=on(b,'full',30)*before(b,'fixed'), fixed=on(b,'fixed',48);
  const focus=3*span(b,'mistral','full')+8*span(b,'token','passes'), stop=on(b,'stop',32);
  const band=mix(1,.19,intro)*(1-fixed)+.65*revisit;
  for(let row=0;row<n;row++)for(let col=0;col<=row;col++){
    const within=row-col<w, xx=x+col*d, yy=y+row*d;
    tile(g,[xx+2,yy+2,d-5,d-5],within?P.cyan:P.blue,within?1:clamp(band));
    if(within){
      const lit=ease(1-Math.abs(row-focus));
      g.line([xx+7,yy+d-9,xx+d-9,yy+d-9],P.white,2.4,lit);
    }
  }
  g.line([x-12,y-8,x-12,y+n*d+5],P.axis,1.7,1,true,true);
  g.line([x-7,y+n*d+13,x+n*d+12,y+n*d+13],P.axis,1.7,1,true,true);
  ink(g,'q',x-48,y+23,27);
  ink(g,'k',x+n*d+48,y+n*d+13,27);
  const left=x+(focus-w+1)*d, rowY=y+(focus+1)*d;
  bracket(g,left,left+w*d,rowY+5,-7,P.gold,on(b,'recent',20));
  ink(g,'S × S',389,733,33,on(b,'sequence')*before(b,'fixed'),P.lightCyan);
  ink(g,'min(S, w)',389,733,33,stop,P.lightCyan);
  // Four resident positions continue to occupy the same four physical slots.
  const width=on(b,'width');
  for(let j=0;j<w;j++)tile(g,[525+37*j,719,29,26],P.cyan,width);
  ink(g,'w',710,731,25,width,P.lightCyan);
  const names=[['Sparse Transformer','sparse'],['Longformer','longformer'],['Mistral 7B','mistral']] as const;
  for(const [i,[s,cue]] of names.entries())
    ink(g,s,250+i*235,176,23,on(b,cue)*before(b,'token'),P.white,'left');
  anchor(g,'局部滑动窗口斜带 · Sliding Window Width w',224,108,32,
    intro*before(b,'stack'),'left');
  anchor(g,'缓存与总长彻底脱钩 · Cache O(w), Fixed vs S',223,803,28,stop,'left');

  const stack=on(b,'stack',44), hop=span(b,'hop','end');
  const px=(col:number)=>1003+71*col, py=(layer:number)=>650-117*layer;
  for(let layer=0;layer<=3;layer++){
    const yy=py(layer);
    ink(g,layer?'L'+String(layer):'Input',941,yy,25,layer?mix(.72,1,on(b,'layers')):1,P.white,'right');
    g.line([px(0)-25,yy,px(9)+27,yy],P.axis,1.4,1,false,true);
    for(let col=0;col<10;col++){
      const touched=col<=layer*(w-1);
      g.rect([px(col)-20,yy-14,40,28],P.axis,1.4,1,true);
      if(touched)tile(g,[px(col)-20,yy-14,40,28],layer?P.cyan:P.gold,
        layer?mix(.20,.84,stack):1);
    }
  }
  // A layer can fetch offsets 0..w-1. Trace the outermost route across three layers.
  for(let layer=0;layer<3;layer++){
    const from=layer*(w-1),to=(layer+1)*(w-1);
    for(let dst=from;dst<=to;dst++){
      const p:Point[]=[[px(from),py(layer)-17],[px(dst),py(layer+1)+17]];
      g.path(p,dst===to?P.gold:P.lightCyan,dst===to?2.8:1.45,stack*(dst===to?1:.53),true);
    }
    const phase=clamp(hop*3-layer);
    pulse(g,[[px(from),py(layer)-17],[px(to),py(layer+1)+17]],phase,P.gold,1,8);
    bead(g,px(to),py(layer+1),6.3,P.gold,phase);
  }
  bracket(g,px(0)-20,px(9)+20,706,-12,P.gold,on(b,'distance',30));
  ink(g,'L (w − 1)',1321,755,37,on(b,'distance'),P.gold);
  ink(g,'Receptive field',1333,208,34);
  anchor(g,'多层接力扩感受野 · L Layers Reach L(w−1)',1680,116,30,on(b,'distance'),'right');
  source(g,'Sparse Transformer · Longformer · Mistral 7B',on(b,'sparse'));
}

function sparseMask(g:Stage,x:number,y:number,strided:boolean,color:Color,a:number){
  const n=8,pitch=27;
  for(let row=0;row<n;row++)for(let col=0;col<=row;col++){
    const active=strided?(row-col)%2===0:(row-col<3||col===0);
    const box:[number,number,number,number]=[x+col*pitch,y+row*pitch,22,22];
    if(active)tile(g,box,color,a);
    else g.rect(box,P.axis,1.05,.42*a,true);
  }
  g.path([[x-7,y-7],[x-7,y+n*pitch+5],[x+n*pitch,y+n*pitch+5]],P.axis,1.5,1,true);
}

export function hybridLayers(g:Stage,b:Clock){
  const stride=on(b,'stride',30), pinned=on(b,'pinned',28), restrict=on(b,'restrict',33);
  const local=on(b,'interleave',36), full=on(b,'global',36), direct=on(b,'direct',40);
  for(const [i,title,clr,active] of [[0,'Strided / dilated',P.blue,stride],
    [1,'Pinned + window',P.purple,pinned]] as const){
    const x=244,y=197+307*i;
    sparseMask(g,x,y,i===0,clr,mix(.34,1,active));
    ink(g,title,510,y+37,30,mix(.65,1,active),P.white,'left');
    ink(g,'Last query',510,y+116,23,mix(.56,1,active),P.white,'left');
    for(let c=0;c<8;c++){
      const xx=511+c*38, keep=i===0?(7-c)%2===0:(c===0||7-c<3);
      g.rect([xx,y+159,30,28],P.axis,1.3,.85,true);
      if(keep)tile(g,[xx,y+159,30,28],clr,active);
    }
    if(i)bracket(g,511,541,y+202,-7,P.purple,pinned);
    const scan=i?span(b,'window','pinned'):span(b,'stride','gaps');
    const xx=511+296*scan;
    g.line([xx,y+149,xx,y+191],clr,2.4,Math.sin(Math.PI*scan));
  }
  ink(g,'KV per layer',1092,173,35,1,P.white,'left');
  ink(g,'S',1668,177,30,1,P.gold);
  const x0=1096, pitch=40.5, n=15;
  for(let i=0;i<8;i++){
    const y=665-60*i, global=(i+1)%4===0;
    const wide=global?full:0;
    ink(g,'L'+String(i+1),1053,y,25,1,P.white,'right');
    for(let c=0;c<n;c++){
      const box:[number,number,number,number]=[x0+c*pitch,y-16,34,32],near=c>=n-4;
      g.rect(box,P.axis,1.1,mix(.52,.31,local),true);
      if(near)tile(g,box,P.cyan,mix(.66,1,restrict)*(1-wide));
      if(global)tile(g,box,P.gold,wide);
    }
    if(global)g.line([x0,y+21,x0+14*pitch+34,y+21],P.gold,1.5,
      on(b,'occasional')*before(b,'global'));
  }
  // Trace a direct read across an actual full layer (L4) in its inter-layer gutter.
  const y4=665-3*60, x1=x0+(n-1)*pitch+17;
  const path:Point[]=[[x0+17,y4+17],[x0+17,y4+30],[x1,y4+30],[x1,y4+17]];
  g.path(path,P.gold,2.5,direct,true);
  pulse(g,path,span(b,'direct','long'),P.gold,1,6);
  const localLimit=on(b,'hurt')*before(b,'global');
  bracket(g,x0-1,x0+(n-4)*pitch-6,720,-9,P.coral,localLimit*mix(.55,1,on(b,'range')));
  const missed=mix(x0+(n-4)*pitch,x0,span(b,'range','hybrid'));
  g.rect([missed-3,y4-19,40,38],P.coral,2.1,localLimit,true,true);
  ink(g,'w',x0+(n-2)*pitch,735,26,1,P.lightCyan);
  bracket(g,x0+(n-4)*pitch,x1+18,701,-8,P.lightCyan);
  anchor(g,'空洞与全局锚点变体 · Strided & Global Anchors',220,111,30,
    on(b,'sparse')*before(b,'hybrid'),'left');
  anchor(g,'纯局部损伤长程精度 · Local Only Hurts Accuracy',1685,810,29,
    on(b,'hurt')*before(b,'global'),'right');
  anchor(g,'局全交错混合主干 · Interleaved Local + Global',1685,105,31,on(b,'hybrid'),'right');
  ink(g,'min(S, w)',1090,777,25,on(b,'footprint'),P.lightCyan,'left');
  ink(g,'S',1454,776,25,on(b,'footprint'),P.gold,'left');
  tile(g,[1045,768,20,18],P.cyan,on(b,'footprint'));
  tile(g,[1408,768,20,18],P.gold,on(b,'footprint'));
}
