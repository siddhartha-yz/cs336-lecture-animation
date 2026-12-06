import {Stage,Clock,P,mix,on,ramp,label,pair,die,box,trace,stream,type Pt,type Ink} from './ink';

export function workstation(g:Stage,b:Clock){
  const bus=on(b,'bus'),external=on(b,'outside'),nic=on(b,'ethernet');
  pair(g,'共享总线树','Shared PCIe bus',182,90,49);
  g.rect([180,205,845,421],P.blue,2,1,true);
  g.rect([1348,205,376,421],P.blue,2,.35+.65*external,true);
  label(g,'Workstation',211,244,29,P.lightCyan,1,'left');
  label(g,'Peer',1380,244,29,P.lightCyan,.60+.40*external,'left');
  box(g,[281,284,174,67],P.green,'CPU',30,.52+.48*on(b,'cpu'));
  box(g,[671,284,235,67],P.blue,'Host RAM',29,.48+.52*on(b,'dram'));
  g.line([455,318,671,318],P.axis,2,1);
  const spine:Pt[]=[[368,351],[368,410],[866,410]];
  g.path(spine,P.axis,3,1);
  for(const [i,x] of [362,605,866].entries()){
    g.line([x,410,x,491],P.axis,2.4,1);
    g.dot(x,410,5,P.lightCyan,.45+.55*bus);
    if(i<2){
      die(g,x-79,491,158,70,.55+.45*on(b,'gpus'));
      label(g,'GPU '+i,x,590,24);
      stream(g,[[x,481],[x,410],[368,410],[368,365]],b.frame,149,P.gold,bus,i*.43);
    }
  }
  label(g,'PCIe ×16',581,369,25,P.lightCyan,bus);
  box(g,[802,491,129,70],P.blue,'NIC',29);
  box(g,[1394,491,117,70],P.blue,'NIC',29,.38+.62*external);
  die(g,1503,287,160,73,.38+.62*external);
  label(g,'GPU',1583,397,27,P.white,.55+.45*external);
  g.path([[1452,491],[1452,324],[1503,324]],P.axis,2,.68);
  // The outbound wire exits at a physical port. Its name and rate sit off
  // the wire; queued payloads stack behind it instead of crossing its text.
  const wire:Pt[]=[[931,526],[1394,526]];
  g.path(wire,P.coral,2.2,.37+.63*nic);
  label(g,'Ethernet',1184,478,28,P.coral,.32+.68*nic);
  stream(g,wire,b.frame-b.row.cues.ethernet,360,P.coral,external,0,6);
  for(let j=0;j<6;j++){
    const q=on(b,'mb200',45,13*j);
    g.data([mix(705,784-j*14,q),518,10,16],P.coral,q);
  }
  const io=on(b,'io')*(1-external);
  g.path([[703,410],[703,460],[763,460]],P.axis,1.8,io);g.dot(763,460,5,P.white,io);
  // Keep the directions separate: do not turn the course's Gen7 figure
  // into a bidirectional vendor claim, or compare MB/s as if they were GB/s.
  const meters:[number,string,string,Ink,number,number][]=[
    [232,'PCIe 7 ×16 · 课堂值','242 GB/s',P.cyan,on(b,'gen7'),on(b,'gb242')],
    [668,'Gen 5 ×16 · One way','64 GB/s',P.lightCyan,on(b,'gen5'),on(b,'gb64')],
    [1246,'家用以太网 · Home Ethernet','~200 MB/s',P.coral,nic,on(b,'mb200')],
  ];
  for(const [x,k,v,color,name,a] of meters){
    label(g,k,x,705,27,color,.35+.65*name,'left');
    label(g,v,x,776,54,P.white,a,'left');
  }
}

export function crossbar(g:Stage,b:Clock){
  const lanes=on(b,'lanes',34),switchOn=on(b,'switch',25);
  pair(g,'绕开处理器直连','GPU to GPU via NVSwitch',171,83,50);
  // A single source leaf: an architectural redraw and an actual 2 × 2
  // excerpt from Stanford's nvidia-smi topo -m output. No other paper in Act 1.
  const sheet:[number,number,number,number]=[164,202,907,559];
  g.paper(sheet);
  label(g,'NVLink  /  NVSwitch',199,249,35,P.bg,1,'left');
  label(g,'8 GPUs',1031,248,30,P.bg,on(b,'eight'),'right');
  const chipY=298,ports=Array.from({length:8},(_,i)=>246+i*105);
  for(let i=0;i<ports.length;i++){
    const x=ports[i],a=.48+.52*on(b,'eight',25,i*2);
    g.rect([x-40,chipY,80,62],P.bg,1.8,a,true);
    label(g,String(i),x,chipY+31,24,P.bg,a);
    // 18 separate point-to-crossbar wires per GPU; the selected pair stays
    // dark enough to read on the source page when the other ports fan in.
    for(let j=0;j<18;j++){
      const dx=(j-8.5)*3.42;
      const a2=(.28+.72*(i===1||i===6?1:lanes))*(.20+.80*on(b,'link',32));
      g.line([x+dx,360,x+dx*.74,467],P.cyan,1.15,a2);
    }
  }
  g.data([205,467,817,80],P.gold,.87);
  for(let k=0;k<8;k++)g.line([220,478+k*8,1007,478+k*8],P.bg,1,.22+.24*switchOn);
  for(const x of ports){
    g.line([x,472,x,542],P.bg,1.5,.38+.44*switchOn);
    for(let k=0;k<8;k++)g.dot(x,478+k*8,2,P.bg,.36*switchOn);
  }
  const chosen:Pt[]=[[ports[1],360],[ports[1],494],[ports[6],494],[ports[6],360]];
  trace(g,chosen,on(b,'bypass',107),P.coral,3.5);
  stream(g,chosen,b.frame,196,P.coral,on(b,'peer'),0,6);
  label(g,'NVSwitch',612,577,31,P.bg);
  const ghost=1-.76*on(b,'bypass');
  g.path([[206,329],[186,329],[186,640],[204,640]],P.axis,2,1-on(b,'rewire',84),false,true);
  g.rect([204,611,121,58],P.axis,2,ghost,true);
  label(g,'CPU',264,640,25,P.bg,ghost);
  label(g,'nvidia-smi topo -m',365,635,20,P.bg,on(b,'nv18'),'left','mono');
  label(g,'GPU0  GPU1',755,626,20,P.bg,on(b,'nv18'),'left','mono');
  label(g,'GPU0    X  NV18',695,665,20,P.bg,on(b,'nv18'),'left','mono');
  g.text('NVIDIA H100 & Blackwell NVLink Architecture',1031,725,20,'source',
    {color:P.bg,align:'right',font:'serif'});

  const map=1-on(b,'h100',22),chart=on(b,'h100',29,20);
  if(map>0){
    label(g,'互达矩阵 · Peer reachability',1150,246,32,P.white,map,'left');
    const any=on(b,'peer'),choose=on(b,'switch');
    for(let i=0;i<8;i++){
      const x=1252+i*56,y=367+i*44;
      label(g,String(i),x+12,314,24,P.gloss,map);
      label(g,String(i),1193,y+9,24,P.gloss,map);
      for(let j=0;j<8;j++){
        const yj=367+j*44,selected=(i===1&&j===6)||(i===6&&j===1);
        if(i===j)g.line([x+4,yj+9,x+20,yj+9],P.axis,2,map);
        else g.data([x,yj,24,18],selected?P.coral:P.cyan,map*(selected?.40+.57*choose:.26+.58*any));
      }
    }
    label(g,'GPU 1  ↔  GPU 6',1452,752,31,P.coral,map*choose);
  }
  const x0=1150,W=557,x1=x0+W;
  function comparison(y:number,name:string,armed:number,link:number,hbm:number,lVal:number,mVal:number,v:string,m:string){
    label(g,name,x0,y,36,P.white,(.36+.64*armed)*chart,'left');
    const bars: [number,number,string][]=[[link,lVal,v],[hbm,mVal,m]];
    for(const [i,[active,val,text]] of bars.entries()){
      const yy=y+61+93*i;
      label(g,i?'Local HBM':'NVLink',x0,yy,25,i?P.green:P.cyan,(.36+.64*armed)*chart,'left');
      label(g,text,x1,yy,34,P.white,active*chart,'right');
      g.line([x0,yy+47,x1,yy+47],P.axis,1.5,.64*chart,false,true);
      if(active>0)g.data([x0,yy+39,W*val/8*active,16],i?P.green:P.cyan,active*chart*.94);
    }
  }
  comparison(252,'H100  /  NVLink 4',on(b,'h100'),on(b,'gb900'),on(b,'tb39'),.9,3.9,'900 GB/s','3.9 TB/s');
  comparison(509,'B200  /  NVLink 5',on(b,'b200'),on(b,'tb18'),on(b,'tb8'),1.8,8,'1.8 TB/s','8.0 TB/s');
  label(g,'8.0 / 1.8 ≈ 4.4×',1431,786,41,P.gold,on(b,'tb8',25));
}

function module8(g:Stage,x:number,y:number,w:number,h:number,nic:number,a:number){
  if(a<=0)return;
  g.rect([x,y,w,h],P.blue,2,a,true);
  const xx=(u:number)=>x+w*u,yy=(v:number)=>y+h*v;
  g.glass([xx(.07),yy(.11),w*.86,h*.115],P.gold,a);
  for(let i=0;i<8;i++){
    const u=.115+i*.11;
    g.line([xx(u),yy(.225),xx(u),yy(.355)],P.cyan,2,a);
    g.data([xx(u-.037),yy(.355),w*.074,h*.19],P.cyan,a*.87);
    for(let t=0;t<3;t++)g.line([xx(u-.020+t*.020),yy(.402),xx(u-.020+t*.020),yy(.496)],P.white,1.2,a*.65);
    g.line([xx(u),yy(.545),xx(u),yy(.72)],P.axis,1.8,a*nic);
    g.data([xx(u-.028),yy(.72),w*.056,h*.085],P.lightCyan,nic*a*.92);
    g.line([xx(u),yy(.805),xx(u),yy(.89)],P.purple,1.4,a*nic);
  }
  // This short fan-out represents the eight NIC fibres leaving the chassis.
  g.line([xx(.115),yy(.89),xx(.983),yy(.89)],P.purple,2.5,nic*a);
}
export function pods(g:Stage,b:Clock){
  const z=on(b,'zoom',108),nic=on(b,'nic'),fabric=on(b,'ib'),outside=on(b,'outside');
  const l=178,t=539,w=232,h=166,pitch=281;
  const x=mix(279,l,z),y=mix(257,t,z),ww=mix(1305,w,z),hh=mix(442,h,z);
  pair(g,'交换机端口极限','Switch radix limit',174,84,47);
  module8(g,x,y,ww,hh,nic,1);
  const detail=1-ramp(b.frame,b.row.cues.zoom-33,20);
  label(g,'NVSwitch',929,222,34,P.gold,detail);
  label(g,'100,000 GPUs?',927,760,46,P.white,on(b,'thought')*(1-on(b,'limit',45)));
  // Below the connector, the same pulse train weakens with copper run
  // length. Do not introduce a fictitious metre or attenuation calibration.
  const pins=on(b,'radix')*detail,loss=on(b,'copper')*detail;
  if(pins>0){
    const padY=605;
    for(let k=0;k<16;k++)g.data([366+k*11,padY-16,5,32],P.gold,pins*.92);
    g.line([565,padY,619,padY],P.gold,2,pins);
    g.line([622,padY,1453,padY],P.axis,1.6,loss);
    const wave:Pt[]=Array.from({length:261},(_,i)=>{
      const u=i/260;
      return [622+u*831,padY-31*Math.exp(-2.2*u)*Math.sin(u*14*Math.PI-b.frame*.028)];
    });
    trace(g,wave,on(b,'copper',96),P.orange,3,loss);
    label(g,'Pin pitch',453,658,24,P.gold,pins);
    label(g,'Copper signal',1187,659,26,P.orange,loss);
  }
  const leafY=407,spineY=265;
  const spines=[515,938],leaves=[440,1002];
  const nodeEnd=(i:number):Pt=>[l+pitch*i+.983*w,t+.89*h];
  for(let i=0;i<4;i++){
    const appear=i===0?1:on(b,'zoom',72,26+i*12);
    if(i)module8(g,l+pitch*i,t,w,h,nic,appear);
    label(g,'Node '+(i+1),l+pitch*i+w/2,753,27,P.white,z*appear);
    const [ex,ey]=nodeEnd(i),leaf=leaves[i<2?0:1],turn=ex+19;
    const cable:Pt[]=[[ex,ey],[turn,ey],[turn,474+(i%2)*18],[leaf,474+(i%2)*18],[leaf,leafY+32]];
    g.path(cable,P.purple,3.2,on(b,'optical')*.89);
    stream(g,cable,b.frame,184,P.lightCyan,fabric,i*.22,5);
  }
  const switches=on(b,'leaves');
  for(const [j,leaf] of leaves.entries()){
    for(const [k,spine] of spines.entries()){
      const q:Pt[]=[[leaf+(k?45:-45),leafY-32],[spine+(j?45:-45),spineY+32]];
      g.path(q,P.purple,3,switches*.86);
      stream(g,q,b.frame,135,P.purple,switches,.25*(j+k),5);
    }
    box(g,[leaf-78,leafY-32,156,64],P.purple,'Leaf',23,switches);
  }
  for(const spine of spines)box(g,[spine-92,spineY-32,184,64],P.purple,'Spine',23,switches);
  label(g,'PCIe / NIC',1204,825,25,P.lightCyan,nic);
  label(g,'InfiniBand pod',178,825,34,P.purple,on(b,'pod'),'left');
  // The outer hop leaves a spine, not a GPU's NVLink switch.
  const remote:Pt[]=[[1030,spineY],[1408,spineY],[1408,471],[1519,471]];
  g.path(remote,P.orange,1.5,outside*.47);
  trace(g,remote,on(b,'ethernet',72),P.orange,1.8);
  stream(g,remote,b.frame,285,P.orange,on(b,'ethernet'));
  g.rect([1519,411,230,122],P.orange,2,outside,true);
  label(g,'Pod B',1634,472,34,P.white,outside);
  label(g,'跨域 · Ethernet',1606,580,28,P.orange,on(b,'ethernet'));
  label(g,'规模 ↑   带宽 ↓',1634,643,26,P.white,on(b,'slower')*outside);
}
