import {Stage,Clock,P,mix,clamp,on,between,ramp,label,pair,die,bracket,trace,stream,packet,type Pt} from './ink';

// Sixteen islands of 8 × 8 separate GPU dies. Each miniature has its own
// footprint; the red data path runs in the alleys between these islands.
function island(g:Stage,x:number,y:number,a:number,front:boolean){
  if(a<=0)return;
  g.rect([x,y,280,89],front?P.cyan:P.blue,1.6,a,true);
  for(let r=0;r<8;r++){
    const yy=y+7+r*10;
    for(let c=0;c<8;c++){
      const xx=x+13+c*33;
      g.data([xx,yy,22,5.5],front?P.lightCyan:P.blue,a*(front?.82:.46));
    }
  }
}
export function thesis(g:Stage,b:Clock){
  const z=on(b,'zoom',134),dense=on(b,'thousand',83);
  const x=mix(270,210,z),y=mix(250,251,z),w=mix(1370,137,z),h=mix(449,44.9,z);
  const X=(u:number)=>x+w*u,Y=(v:number)=>y+h*v;
  const remain=1-dense;
  // Die 0 retains its place through both changes of scale.
  if(remain>0){
    g.glass([x,y,w,h],P.cyan,remain*.90);g.rect([x,y,w,h],P.cyan,2,remain,true);
    const logic=on(b,'sm'),mem=on(b,'hbm'),inspect=on(b,'die');
    for(let r=0;r<4;r++)for(let c=0;c<5;c++){
      const live=on(b,'kernel',36,(r+c)*4);
      g.data([X(.085+c*.052),Y(.26+r*.125),w*.036,h*.086],P.gold,remain*(.35+.10*inspect+.32*logic+.23*live));
    }
    for(let k=0;k<6;k++){
      const xx=X(.660+k*.043);
      g.data([xx,Y(.26),w*.028,h*.49],P.blue,remain*(.50+.48*mem));
    }
    const la=1-ramp(b.frame,b.row.cues.zoom-33,18);
    label(g,'Tensor Cores',X(.207),Y(.145),34,P.white,la);
    label(g,'Local HBM',X(.78),Y(.145),34,P.white,la);
    const reg=on(b,'registers')*remain,cache=on(b,'sram')*remain;
    for(let k=0;k<12;k++)
      g.data([X(.085+k*.0213),Y(.765),w*.014,h*.022],P.gold,reg*.87);
    label(g,'Registers',X(.210),Y(.887),24,P.white,reg*la);
    g.glass([X(.371),Y(.704),w*.183,h*.165],P.green,cache);
    label(g,'L1 / SRAM',X(.462),Y(.787),25,P.white,cache*la);
    const path:Pt[]=[[X(.625),Y(.50)],[X(.37),Y(.50)]];
    g.line([X(.37),Y(.50),X(.625),Y(.50)],P.lightCyan,2.4,remain,true);
    g.line([X(.625),Y(.50),X(.37),Y(.50)],P.lightCyan,2.4,remain,true);
    stream(g,path,b.frame,115,P.gold,la,0,7);
  }
  // First four neighbours, then a 4 × 4 footprint. On "thousand",
  // every footprint resolves into a population of 64.
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
    const i=row*4+col,xx=210+col*376,yy=251+row*134;
    const arrive=i===0?1:on(b,i<4?'four':'sixtyFour',38,(col+row)*3);
    if(i)die(g,xx+mix(34,0,arrive),yy,137,44.9,arrive*(1-dense)*(.72+.21*(i===15?1:0)));
    const quad=on(b,'sixtyFour',26,(col+row)*2)*(1-dense);
    for(let j=1;j<4;j++)die(g,xx+(j%2)*144,yy+(j<2?0:48),137,41,quad*.78);
    island(g,xx,yy,dense*arrive,i===0||i===15);
  }
  pair(g,'算力远离数据','Compute far from data',210,97,55);
  const dim=on(b,'distance',24);
  label(g,'单卡 · One GPU',1650,137,32,P.lightCyan,(1-on(b,'four')),'right');
  label(g,'单卡至千卡 · 1 to 1,000+ GPUs',1650,137,32,P.lightCyan,on(b,'thousand'),'right');
  const srcX=210+3*376+255,srcY=251+3*134+69;
  const route:Pt[]=[[srcX,srcY],[srcX,630],[906,630],[906,362],[181,362],[181,261],[234,261]];
  const remote=on(b,'thesis',62),pin=on(b,'compute');
  g.path(route,P.coral,2.2,remote*.55);
  const ahead=between(b,'thesis','compute');
  trace(g,route,ahead,P.coral,3.4,remote);
  packet(g,route,ahead,P.coral,remote*(1-pin),7);
  stream(g,route,b.frame-b.row.cues.compute,225,P.coral,pin,0,7);
  g.dot(234,261,7,P.gold,pin);g.dot(srcX,srcY,7,P.blue,on(b,'remote'));
  label(g,'GPU 0  /  Tensor cores',210,214,25,P.gold,on(b,'local'),'left');
  label(g,'Remote HBM',1618,780,26,P.lightCyan,on(b,'data'),'right');
  const scale=1-on(b,'thesis',40);
  label(g,'4',625,815,36,P.white,on(b,'four')*scale);
  g.line([669,815,749,815],P.axis,2,on(b,'sixtyFour')*scale,true);
  label(g,'64',804,815,36,P.white,on(b,'sixtyFour')*scale);
  g.line([855,815,935,815],P.axis,2,dense*scale,true);
  label(g,'1,024 = 16 × 64',1110,815,36,P.lightCyan,dense*scale);
  label(g,'传输瓶颈 · Transfer bottleneck',947,835,31,P.coral,dim*(1-on(b,'avoid',17)));
  label(g,'消除传输瓶颈 · Avoid transfer bottlenecks',947,835,31,P.gold,on(b,'avoid',20,18));
}

export function walls(g:Stage,b:Clock){
  const cap=on(b,'capacity'),base=on(b,'b200'),mark=on(b,'h100'),press=on(b,'trillion',52);
  const fail=on(b,'oom'),par=on(b,'parallel',87),cost=on(b,'exchange',55);
  pair(g,'容量墙','Memory capacity',191,105,49);
  pair(g,'吞吐时间墙','Wall-clock time',1007,105,49,.30+.70*on(b,'fork'));
  // Reuse the opening 4 × 4 arrangement: eight dies settle on each side.
  // Their blue banks face the capacity limit; their gold cores face time.
  const fork=on(b,'fork',70),lift=on(b,'fork',44,50),away=on(b,'capacity',69);
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){
    const endX=(r<2?296:1120)+c*105;
    const xx=mix(690+c*93,endX,fork),yy=mix(209+r*50,202+(r%2)*46,lift);
    die(g,xx,yy,mix(75,70,fork),mix(32,27,fork),(1-away)*(.55+.38*on(b,'cluster')));
  }
  // HBM is an open vessel. The 1T state physically cannot pass its rim.
  const L=287,R=747,top=462,baseY=737,markY=baseY-(baseY-top)*80/192;
  g.glass([L,top,R-L,baseY-top],P.blue,.77+.23*cap);
  g.path([[L,top],[L,baseY],[R,baseY],[R,top]],P.cyan,4,1,true);
  g.line([L-24,top,R+24,top],P.cyan,2,.9,false,false,true);
  g.line([L,markY,R,markY],P.lightCyan,2,mark*.84,false,false,true);
  label(g,'192 GB',L+32,top+52,47,P.white,on(b,'gb192'),'left');
  label(g,'B200',R-30,top+52,32,P.white,base,'right');
  label(g,'80 GB',L+32,markY+43,38,P.white,on(b,'gb80'),'left');
  label(g,'H100',R-30,markY+43,29,P.white,mark,'right');
  // The entire state travels as one block. Internal segment boundaries,
  // not relative block areas, identify the four residents of HBM.
  const by=mix(240,346,press);
  const states=['Weights','Gradients','Optimizer','Activations'];
  const alphas=[press,on(b,'gradients'),on(b,'optimizer'),on(b,'activations')];
  g.data([220,by,600,88],P.orange,press*.93);
  for(let i=0;i<4;i++){
    const xx=220+i*150;
    if(i)g.line([xx,by+73,xx,by+87],P.white,1.6,alphas[i]);
    label(g,states[i],xx+73,by-33,23,P.white,alphas[i]);
  }
  label(g,'1T',519,by+36,50,P.white,press);
  g.line([205,448,833,448],P.coral,3,fail);
  label(g,'OOM',517,795,43,P.coral,fail);
  // A fixed amount of work: the eight pieces first tile one long serial
  // lane, then occupy eight ranks in parallel. The gold tail is extra time.
  const x0=1075,y0=340,dx=68,dy=37;
  const time=on(b,'time'),allocated=on(b,'fork',25,88);
  for(let i=0;i<8;i++){
    // The work units have eight possible destinations before the split.
    g.rect([x0,y0+i*dy,dx,23],P.green,1.4,(.30+.24*time)*(1-par)*allocated,true);
    const xx=mix(x0+i*(dx+3),x0,par),yy=mix(y0,y0+i*dy,par);
    g.data([xx,yy,dx,23],P.green,(.46+.50*time)*allocated);
    g.line([x0+dx+6,yy+11,x0+dx+6+cost*91,yy+11],P.gold,9,par*cost);
  }
  label(g,'1 GPU',x0,308,29,P.white,allocated*(1-par),'left');
  label(g,'8 GPUs',x0,276,29,P.green,par,'left');
  const ry=703;
  g.line([x0,ry,1714,ry],P.axis,2,1,true,true);
  label(g,'t',1714,ry+36,29);
  bracket(g,x0,x0+8*(dx+3)-3,ry-40,P.gloss,.7);
  label(g,'Serial',1605,ry-79,27,P.gloss,.85);
  g.line([x0+dx+6+cost*91,ry-15,x0+dx+6+cost*91,ry+12],P.gold,3,par);
  label(g,'通信 · Bandwidth cost',1252,794,31,P.gold,on(b,'bandwidth'));
}

const tierInks=[P.gold,P.green,P.cyan,P.purple] as const;
export function hierarchy(g:Stage,b:Clock){
  const x=622,widths=[202,412,628,864],ys=[193,350,507,664],h=116;
  const opens=['one','two','three','four'];
  const words=['L1 / Shared SRAM','Local HBM','NVLink + NVSwitch','InfiniBand / Ethernet'];
  const scopes=['On chip','On device','Intra-node','Inter-node'];
  pair(g,'广义存储金字塔','Generalized memory hierarchy',181,77,46);
  // First assemble the silhouette. Its arms become four different pieces of
  // hardware as they are named, rather than four identical title strips.
  let active=0;
  for(let i=1;i<4;i++)active+=on(b,opens[i],46);
  for(let i=0;i<4;i++){
    const build=.22+.78*on(b,'tiers',45,i*8),focus=1-clamp(Math.abs(i-active));
    const ink=tierInks[i],w=widths[i],y=ys[i];
    const a=mix((.24+.76*focus)*build,1,on(b,'shard',50));
    const px=x-w/2;
    g.rect([px,y,w,h],ink,1.8,.23+.50*on(b,i<2?'chip':'cluster'),true);
    g.data([px,y,w,h],ink,.86*a);
    // Dark substrate is reserved for the gap between tiers. The interiors
    // contain only the geometry of banks, dies or directly linked nodes.
    if(i<2){
      const n=i?8:4;
      for(let j=1;j<n;j++){
        const xx=px+j*w/n;
        g.line([xx,y+20,xx,y+h-20],P.white,1.5,.48*a);
      }
    }else{
      const n=i===2?8:4,lineA=on(b,i===2?'switch':'ethernet')*a;
      for(let j=0;j<n;j++){
        const xx=px+(j+.5)*w/n;
        g.rect([xx-15,y+25,30,19],P.white,1.6,lineA);
        g.line([xx,y+44,xx,y+82],P.white,1.6,lineA);
      }
      g.line([px+.5*w/n,y+82,px+w-.5*w/n,y+82],P.white,i===2?4:2,lineA);
    }
    const named=on(b,['l1','hbm','nvlink','ib'][i]);
    g.line([px+w+18,y+h/2,1122,y+h/2],ink,2,.36+.64*focus,false,true);
    g.dot(1122,y+h/2,5,ink,.6+.4*focus);
    label(g,words[i],1154,y+43,39,P.white,.37+.63*named,'left');
    label(g,scopes[i],1155,y+97,26,ink,.42+.58*named,'left');
  }
  label(g,'Fusion & tiling',1410,ys[0]+97,26,P.gold,on(b,'fusion')*(1-on(b,'two')),'left');
  // Fast/slow is a comparison, not a change in HBM hardware.
  const fast=on(b,'fast'),off=on(b,'off');
  label(g,'慢 · Slow on chip',1410,ys[1]+97,27,P.orange,on(b,'slow')*(1-on(b,'fast',16)),'left');
  label(g,'本地快存 · Fast here',1410,ys[1]+97,27,P.green,on(b,'fast',20,17),'left');
  const probe=ys[0]+h/2+(ys[1]-ys[0])*active;
  g.line([135,ys[0]+h/2,135,ys[3]+h/2],P.axis,2,.86*on(b,'distance'),true,true);
  g.dot(135,probe,9,P.white,.9);
  label(g,'复制与分片 · Replication & sharding',958,839,31,P.purple,on(b,'shard'));
  g.line([x-38,ys[1]+h+18,x+38,ys[1]+h+18],P.green,3,fast*(1-off));
}
