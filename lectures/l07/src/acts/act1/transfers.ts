import {Stage,Clock,P,mix,on,between,cycle,ends,at,label,pair,box,trace,stream,packet,type Pt,type Ink} from './ink';

function memory(g:Stage,x:number,y:number,ink:Ink,id:number,a:number){
  g.glass([x,y-3,205,97],ink,a);
  for(let j=0;j<4;j++)g.data([x+19+j*12,y+22,7,47],ink,a*.94);
  label(g,'GPU '+id,x+131,y+28,28,P.white,a);
  label(g,'HBM',x+131,y+66,21,P.white,a);
}
export function rdma(g:Stage,b:Clock){
  const kern=on(b,'kernel'),q=on(b,'buffer'),direct=on(b,'rdma'),send=on(b,'hardware');
  const hot=.38+.62*on(b,'tcp'),mute=1-direct*.53;
  pair(g,'内核套接字拷贝','Traditional TCP/IP',176,79,48);
  memory(g,178,348,P.blue,0,hot);memory(g,1498,348,P.blue,1,hot);
  // Up to host memory and back down to the NIC. The payload itself changes
  // location; a protocol header is only attached after the CPU has seen it.
  const inPath:Pt[]=[[383,392],[497,392],[497,279],[660,279]];
  const outPath:Pt[]=[[1091,279],[1186,279],[1186,392],[1251,392]];
  const wire:Pt[]=[[1367,392],[1498,392]];
  g.path(inPath,P.coral,3,hot*mute);g.path(outPath,P.coral,3,hot*mute);
  g.path(wire,P.coral,2.4,hot*mute);
  label(g,'PCIe',545,348,24,P.lightCyan,on(b,'pci')*mute,'left');
  g.glass([660,212,431,122],P.coral,.46+.54*kern);
  label(g,'OS kernel  /  socket buffer',875,249,27,P.white,.62+.38*kern);
  for(let j=0;j<7;j++){
    const x=706+j*50;
    g.rect([x,285,30,21],P.coral,1.5,.58);
    const fill=on(b,'buffer',24,j*8)*(1-on(b,'nic',37,(6-j)*7));
    g.data([x,285,30,21],P.coral,fill*.86*mute);
  }
  box(g,[1251,358,116,68],P.blue,'NIC',26,hot);
  packet(g,inPath,between(b,'copy','kernel'),P.gold,on(b,'copy')*(1-q));
  const framed=on(b,'header');
  // A header is attached to the right edge of the payload at the CPU.
  // Keep the packet together as it leaves the NIC.
  function segment(route:Pt[],u:number,a:number){
    if(a<=0)return;
    const [x,y]=at(route,u).tip;
    g.data([x-15,y-8,21,16],P.gold,a);g.data([x+6,y-8,9,16],P.coral,a);
  }
  segment(outPath,between(b,'header','nic'),framed*(1-on(b,'nic')));
  const flight=cycle(b.frame-b.row.cues.nic,148);
  segment(wire,flight,on(b,'nic')*mute*ends(flight));
  label(g,'TCP header',1190,234,24,P.coral,framed*mute,'left');

  const low=.22+.78*direct;
  pair(g,'远程直接内存访问','RDMA',178,524,37,.40+.60*on(b,'direct'),'left',P.green);
  memory(g,178,637,P.green,0,low);memory(g,1498,637,P.green,1,low);
  const route:Pt[]=[[383,683],[1498,683]];
  g.path(route,P.green,3,low);
  trace(g,route,between(b,'hardware','remote'),P.green,5,send);
  for(const x of [557,1330]){
    g.glass([x-32,661,64,44],P.green,low);
    label(g,'NIC',x,633,22,P.green,low);
    label(g,'Host CPU',x,574,25,P.white,.16);
  }
  label(g,'Direct GPU-to-GPU',946,632,31,P.white,direct*(1-on(b,'fabric',18)));
  label(g,'InfiniBand / NVLink',946,632,31,P.white,on(b,'fabric',20,19));
  const data=on(b,'read');
  stream(g,route,b.frame-b.row.cues.read,146,P.gold,data,0,9);
  stream(g,[...route].reverse(),b.frame-b.row.cues.write,171,P.lightCyan,on(b,'write'),.37,6);
  for(let k=0;k<4;k++){
    const fill=on(b,'remote',20,k*7);
    g.data([1498+19+k*12,659,7,47],P.gold,fill*.94);
  }
  // A latency ruler compares paths for one payload; no fabricated µs values.
  label(g,'延迟 · Latency',179,812,27,P.white,on(b,'latency'),'left');
  label(g,'TCP',463,791,24,P.coral,on(b,'latency'),'right');
  label(g,'RDMA',463,836,24,P.green,direct,'right');
  const barsX=493;
  g.line([barsX,791,barsX+870,791],P.axis,1.5,.8);
  g.line([barsX,836,barsX+870,836],P.axis,1.5,.8);
  g.data([barsX,784,21+835*on(b,'latency',105),14],P.coral,.82*hot);
  if(direct>0)g.data([barsX,829,283*direct,14],P.green,direct);
}

export function rack(g:Stage,b:Clock){
  const trays=on(b,'trays'),grace=on(b,'grace'),gpu=on(b,'gpus'),sw=on(b,'switch'),full=on(b,'full');
  const net=on(b,'roce'),remote=on(b,'network');
  pair(g,'整机柜互联','Blackwell NVL72',181,77,48);
  g.rect([181,180,658,629],P.gold,2.2,1,true);
  label(g,'Grace',268,214,23,P.gold,.43+.57*grace);
  label(g,'GPU',519,215,25,P.cyan,.50+.50*gpu);
  label(g,'NVSwitch',743,215,22,P.lightCyan,.45+.55*sw);
  // Count as Percy does at 00:28:05: nine groups of eight. These are
  // lecture groups, not a bill of materials for DGX GB200 compute trays.
  for(let j=0;j<9;j++){
    const y=248+52*j,a=.20+.76*on(b,'trays',53,8*j);
    const active=1-.72*on(b,'eight')*(1-full)*(j?1:0);
    g.rect([208,y,502,38],P.blue,1.6,a,true);
    for(let k=0;k<2;k++)g.data([225+k*44,y+9,33,20],P.gold,a*(.48+.52*grace));
    for(let k=0;k<8;k++)g.data([333+k*46,y+8,31,22],P.cyan,a*(.48+.52*gpu)*active);
    g.line([710,y+19,767,y+19],P.cyan,2.2,sw*a);
    g.dot(767,y+19,3.8,P.lightCyan,sw*a);
  }
  g.glass([765,246,18,461],P.cyan,.27+.73*sw);
  g.line([774,257,774,691],P.lightCyan,3,sw);
  label(g,'课堂分组 · 9 × 8',227,761,30,P.white,trays,'left');
  const link:Pt[]=[[671,702],[671,759],[703,759]];
  g.path(link,P.green,2,net);
  box(g,[703,728,100,62],P.green,'NIC',23,net);
  const hi=on(b,'domain');
  label(g,'NVLink domain',988,237,42,P.lightCyan,.44+.56*hi,'left');
  // Eight-card node → one common 72-GPU domain; never cross two digit strings.
  label(g,'8',988,354,124,P.white,on(b,'eight',18)*(1-on(b,'full',14,-14)),'left');
  label(g,'72',988,354,124,P.gold,on(b,'full',20),'left');
  label(g,'GPUs',1190,378,49,P.white,hi,'left');
  // Each column is the reach of eight GPUs. A single eight-card group
  // lights first; all nine become reachable through the same backplane.
  for(let c=0;c<9;c++)for(let r=0;r<8;r++){
    const a=.21+.77*(c===0?on(b,'rack'):full);
    g.data([1360+36*c,279+15*r,25,9],P.cyan,a);
  }
  label(g,'单一交换域 · One fabric',989,453,32,P.lightCyan,sw,'left');
  const U:Pt[]=[[803,759],[927,759],[927,627],[1179,627]];
  const V:Pt[]=[[1403,627],[1515,627]];
  const carrier=.25*on(b,'rdma')+.75*net;
  g.path(U,P.green,3,carrier);g.path(V,P.green,3,carrier);
  box(g,[1179,586,224,82],P.green,'Ethernet switch',25,net);
  memory(g,1515,582,P.green,1,net);
  label(g,'RoCE v2',989,550,35,P.green,on(b,'roce'),'left');
  label(g,'Host CPU',1300,530,24,P.white,on(b,'bypass')*.16);
  label(g,'Rack B',1618,531,28,P.lightCyan,net);
  stream(g,U,b.frame-b.row.cues.roce,172,P.lightCyan,net);
  stream(g,V,b.frame-b.row.cues.network,102,P.lightCyan,remote);
  label(g,'RDMA over Converged Ethernet',1306,721,29,P.white,on(b,'ethernet'));
  label(g,'Meta  /  Llama',1677,791,24,P.green,on(b,'meta'),'right');
}
