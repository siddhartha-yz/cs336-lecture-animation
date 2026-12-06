import {type Scene, type Stage, P, ranks, ease, mix, on, span, depart, arrive,
  math, term, heading, wire, packet} from './matrices';

export const criticalPath: Scene = (g,b) => {
  heading(g,b,'串行关键路径','Critical path');
  const x=393,right=1697,width=right-x;
  const layers=on(b,'layers',36), forward=span(b,'attention','both'), backward=span(b,'both','count');
  const ddp=on(b,'ddp',45), tp=on(b,'tp',60);
  math(g,'80 × 2 × 2 = 320',1659,112,40,P.gold,on(b,'count',18),'right');
  const stepWidth=width/8;
  math(g,'DDP',274,267,42,P.lightCyan);
  for(let i=0;i<8;i++) {
    const left=x+stepWidth*i;
    g.glass([left,220,stepWidth-9,53],P.green,.40+.6*ddp);
    g.tex('\\nabla W',left+(stepWidth-9)/2,247,25,'formula',{color:P.white,a:.52+.48*ddp});
    if(i<7) {
      const start=left+stepWidth+4;
      g.data([start,290,(stepWidth-16)*.82,18],P.lightCyan,.2+.68*ddp);
    }
  }
  math(g,'gradient sync',275,317,24,P.lightCyan);
  packet(g,x+stepWidth+5,318,right-40,318,span(b,'overlap','tp'),P.lightCyan);

  // Two synchronization events in each of the 80 layers of *each* traversal.
  // Unfilled rails remain visible before the corresponding gates light up.
  const pitch=width/80;
  [forward,backward].forEach((sweep,pass)=>{
    const y=436+91*pass, rail=pass===0?P.lightCyan:P.purple;
    math(g,pass===0?'TP  fwd':'TP  bwd',281,y+15,32,rail);
    g.rect([x,y,width,31],rail,1.5,.6,true);
    for(let layer=0;layer<80;layer++){
      const xx=x+pitch*layer;
      const order=pass===0?layer:79-layer;
      const lit=ease(80*sweep-order);
      for(let sub=0;sub<2;sub++){
        const position=xx+pitch*(sub?.73:.25);
        g.line([position,y+3,position,y+28],P.orange,3.2,.12+.88*lit);
      }
    }
  });
  math(g,'1',x,600,26,P.white,layers);
  math(g,'40',x+width/2,600,26,P.white,layers);
  math(g,'80',right,600,26,P.white,layers);
  term(g,'层','Layer',281,599,25,layers);
  // A single pair of gates under magnification. The next matmul waits for the
  // receive edge. The short DDP band above sits beneath a running matmul.
  const y=725;
  const parts=[
    {x:393,w:272,c:P.green,label:'Attention'},
    {x:665,w:228,c:P.orange,label:'All-Reduce'},
    {x:893,w:280,c:P.green,label:'MLP'},
    {x:1173,w:228,c:P.orange,label:'All-Reduce'},
    {x:1401,w:296,c:P.gold,label:'Tensor Cores'}
  ];
  math(g,'TP',273,y,39,P.gold);
  const wait=on(b,'wait',55);
  parts.forEach((part,i)=>{
    const a=i===4?mix(.51,.22,wait):.34+.66*tp;
    g.glass([part.x,y-33,part.w,66],part.c,a);
    math(g,part.label,part.x+part.w/2,y,30,P.white,i===4?.83:a);
  });
  const local=span(b,'tp','wait'),waiting=span(b,'wait','cores');
  const front=mix(x,1173,local)+mix(0,213,waiting);
  g.path([[front-7,y+63],[front,y+50],[front+7,y+63]],P.gold,2.5,tp,true);
  g.line([1401,y+48,1697,y+48],P.gold,2,wait,false,true,true);
  math(g,'waiting for activations',1551,827,26,P.gold,on(b,'cores'));
};

function nodeFabric(g: Stage, x:number, y:number, w:number, h:number, a:number) {
  g.glass([x,y,w,h],P.blue,.78*a);
  const margin=22, gap=8, chipW=(w-2*margin-3*gap)/4,cy=y+h/2;
  const chipH=(h-48)/2;
  for(let j=0;j<4;j++){
    const xx=x+margin+j*(chipW+gap), port=xx+chipW/2;
    g.data([xx,y+13,chipW,chipH],P.lightCyan,.86*a);
    g.data([xx,y+h-13-chipH,chipW,chipH],P.lightCyan,.86*a);
    g.line([port,y+13+chipH,port,y+h-13-chipH],P.lightCyan,2,a);
  }
  g.line([x+margin+chipW/2,cy,x+w-margin-chipW/2,cy],P.lightCyan,3,a);
}

// A single outline encloses all 72 devices in the alternate NVLink domain.
function rackFabric(g: Stage, a: number) {
  const x=264,y=261,w=332,h=175;
  g.glass([x,y,w,h],P.blue,.78*a);
  for(let row=0;row<9;row++){
    for(let col=0;col<8;col++){
      g.data([x+21+37*col,y+15+16.5*row,30,12],P.lightCyan,.86*a);
    }
  }
}

export const nvlinkDomain: Scene = (g,b) => {
  heading(g,b,'节点内互联','NVLink domain');
  const x=844,right=1714,top=342,bottom=664;
  const network=on(b,'domain',50), cross=on(b,'cross',100);
  const compute=130, localSync=14, remoteSync=mix(localSync,140,cross);
  math(g,'H100   900 GB/s',x,232,37,P.lightCyan,on(b,'hopper',20),'left');
  math(g,'B200   1.8 TB/s',right,232,37,P.lightCyan,on(b,'blackwell',20),'right');
  const rack=on(b,'rack',62);
  nodeFabric(g,278,270,304,146,1-rack);
  rackFabric(g,rack);
  math(g,'8 GPU · NVSwitch',430,215,30,P.white,on(b,'eight')*depart(rack));
  math(g,'72 GPU · NVL72',430,215,30,P.white,arrive(rack));
  math(g,'NVLink',430,478,32,P.lightCyan,network);
  nodeFabric(g,187,603,183,101,.36+.64*cross);
  nodeFabric(g,536,603,183,101,.36+.64*cross);
  wire(g,389,654,516,654,P.coral,.35+.65*cross);
  packet(g,389,654,516,654,span(b,'cable','stall'),P.coral,1,8);
  math(g,'InfiniBand / Ethernet',450,760,31,P.white,.38+.62*cross);
  math(g,'< 1 ms',right,440,36,P.lightCyan,on(b,'latency'),'right');
  // Same horizontal time scale and same per-layer compute time on both links.
  // Only the wait grows. Truncate the last interval at the common right edge.
  [localSync,remoteSync].forEach((sync,i)=>{
    const y=i===0?top:bottom, color=i===0?P.lightCyan:P.coral;
    const a=i===0?.48+.52*network:.32+.68*cross;
    for(let k=0;k<7;k++){
      const start=x+(compute+sync)*k, w=Math.max(0,Math.min(compute,right-start));
      if(w>0)g.glass([start,y-33,w,66],P.green,a);
      const gapX=start+compute, gapW=Math.max(0,Math.min(sync,right-gapX));
      if(gapW>0)g.data([gapX,y-33,gapW,66],color,.86*a);
    }
    wire(g,x,y+57,right,y+57,P.axis,a);
  });
  const scan=span(b,'flow','latency');
  packet(g,x+compute,top-48,x+compute+localSync,top-48,scan,P.lightCyan,1,7);
  math(g,'matmul',x,814,31,P.green,1,'left');
  math(g,'activation sync',right,814,31,P.coral,on(b,'cable'),'right');
  const delay=span(b,'cable','stall');
  packet(g,x+compute,bottom-48,x+compute+remoteSync,bottom-48,delay,P.coral,1,7);
};

export const depthNext: Scene = (g,b) => {
  heading(g,b,'单节点容量','Node capacity');
  const grow=span(b,'model','overflow'),split=span(b,'slice','layers'),turn=span(b,'turn','depth');
  const towerX=425,towerW=331,base=757, pitch=6.25, groupPitch=20*pitch;
  const nodes=on(b,'nodes',110), depth=on(b,'depth',50);
  math(g,'400B – 1T',towerX+towerW/2,178,42,P.lightCyan,on(b,'trillion'));
  // Layer 1 is at the bottom. All 80 layers keep their ordinal as the four
  // contiguous groups separate and acquire their destination-node colours.
  for(let group=0;group<4;group++){
    const offset=group*11*split;
    for(let i=0;i<20;i++){
      const layer=group*20+i;
      const y=base-(layer+1)*pitch-offset;
      const show=ease((mix(34,80,grow)-layer)*.85);
      const box:[number,number,number,number]=[towerX,y,towerW,pitch-2];
      g.glass(box,P.blue,.85*show*(1-depth));
      g.glass(box,ranks[group],.84*show*depth);
    }
    const m=3-group;
    const nodeX=1341,nodeY=230+m*144;
    const a=group===0?1:.22+.78*nodes;
    nodeFabric(g,nodeX,nodeY,267,94,a);
    math(g,'N'+group,nodeX+306,nodeY+47,31,P.white,a,'left');
    const sourceY=base-(group+.5)*groupPitch-offset;
    const targetY=nodeY+47;
    const connect=on(b,'slice',94,m*10);
    wire(g,towerX+towerW+22,sourceY,nodeX-25,targetY,ranks[group],connect*.75);
    packet(g,towerX+towerW+22,sourceY,nodeX-25,targetY,span(b,'layers','next'),ranks[group],1,7);
    if(group>0)g.line([nodeX+133,nodeY+105,nodeX+133,nodeY+133],P.coral,3,nodes,false,true);
  }
  math(g,'8 GPU / node',1475,176,31,P.lightCyan,on(b,'eight'));
  const roof=on(b,'overflow',30)*(1-depth);
  g.path([[towerX-40,412],[towerX-40,388],[towerX+towerW+39,388],[towerX+towerW+39,412]],
    P.coral,2.8,roof,true,true);
  math(g,'1 node',towerX-66,388,30,P.coral,roof,'right');
  const cable=on(b,'link')*(1-depth);
  math(g,'InfiniBand',1062,355,30,P.coral,cable);
  g.line([806,489,1296,489],P.coral,2.6,cable,false,true,true);
  math(g,'Global batch B = const.',1062,659,30,P.lightCyan,on(b,'batch')*(1-depth));
  // Two halves leave a gap at the slow inter-node link; rotate the same blade
  // onto the depth axis, then extend its three horizontal cuts between layers.
  const bladeX=1033,bladeY=489,theta=turn*Math.PI/2;
  const dx=Math.sin(theta),dy=Math.cos(theta),gap=on(b,'choke',34)*26;
  const bladeAlpha=(.3+.7*on(b,'link'))*(1-split);
  for(const side of [-1,1])g.line([bladeX+side*gap*dx,bladeY+side*gap*dy,
    bladeX+side*94*dx,bladeY+side*94*dy],P.orange,4,bladeAlpha);
  for(let j=1;j<=3;j++){
    const y=base-j*groupPitch-(j-.5)*11*split;
    g.line([towerX-24,y,towerX-24+(towerW+48)*split,y],P.purple,3,split);
    math(g,String(j*20),towerX-54,y,27,P.purple,split,'right');
  }
  term(g,'按深度切分','Pipeline parallelism',960,832,42,on(b,'next',32));
};
