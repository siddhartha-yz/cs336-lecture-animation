import {type Draw, P, heading, ink, line, cells, mix, on, packet, drawPath, type XY} from './kit';

export const asymmetry:Draw=(g,b)=>{
  heading(g,'合置解码的批尺寸冲突','Attention–FFN disaggregation   /   §3.3.3',b.intro());
  const co=on(b,'co'),eq=on(b,'eq',70);
  const opening=b.intro()*(1-eq);
  ink(g,'Attention',500,342,52,co*(1-eq),P.lightCyan);
  ink(g,'MoE',1420,342,52,co*(1-eq),P.purple);
  line(g,355,437,1565,437,P.axis,opening);
  const opp=on(b,'opp',80);
  for(const [x,color] of [[480,P.lightCyan],[1440,P.purple]] as const)
    g.dot(mix(960,x,opp),437,12,color,on(b,'batch')*(1-eq),true);
  ink(g,'共享批尺寸',960,525,34,on(b,'batch')*(1-eq));
  ink(g,'通用集群  /  高并发解码',960,264,32,opening,P.gloss);
  ink(g,'AFD',960,660,44,on(b,'afd')*(1-eq),P.gold);

  const x=258,y=737,w=790,h=414;
  const X=(n:number)=>x+w*n/4, Y=(n:number)=>y-h*n/(1+n);
  ink(g,'FFN 算术强度',452,256,31,eq,P.lightCyan);
  g.glass([x,y-h,w/4,h],P.blue,on(b,'below'));
  line(g,x,y,x+w+36,y,P.axis,eq); line(g,x,y,x,y-h-17,P.axis,eq);
  line(g,x,y-h,x+w,y-h,P.axis,on(b,'max'),2,true);
  const curve:XY[]=Array.from({length:97},(_,i)=>[X(i/24),Y(i/24)]);
  drawPath(g,curve,on(b,'intensity',125),P.lightCyan,5);
  const half=on(b,'half',45);
  drawPath(g,[[x,Y(1)],[X(1),Y(1)],[X(1),y]],half,P.gold,2,1,true);
  g.dot(X(1),Y(1),8,P.gold,half,true);
  const load=mix(.10,.84,on(b,'larger',80));
  g.dot(X(load),Y(load),7,P.white,on(b,'below'),true);
  ink(g,'n½',X(1),781,28,half,P.gold);
  ink(g,'Tokens per expert',832,781,28,eq,P.gloss);
  ink(g,'Eq 19   ·   SwiGLU FP4',1420,265,34,on(b,'fp4'),P.purple);
  ink(g,'h = 7,168',1285,354,31,on(b,'h'));
  ink(g,'f = 5,120',1555,354,31,on(b,'f'));
  ink(g,'c = β₄ h + 2 β₄ f + 2h',1420,427,30,on(b,'intensity'),P.gloss);
  ink(g,'I_FFN(nₑ) =',1219,549,33,on(b,'intensity'));
  ink(g,'6 h f nₑ',1495,501,37,on(b,'intensity'));
  line(g,1338,549,1652,549,P.white,on(b,'intensity'));
  ink(g,'3 β₄ h f + c nₑ',1495,603,34,on(b,'intensity'));
  ink(g,'= Iₘₐₓ · nₑ / (nₑ + n½)',1420,685,34,on(b,'max'),P.gold);
  ink(g,'权重受限  ·  FFN 可扩大批次',570,848,28,on(b,'larger'),P.lightCyan);
  ink(g,'注意力偏好小微批',1420,818,31,on(b,'small'),P.purple);
};

export const aggregate:Draw=(g,b)=>{
  heading(g,'把小微批聚成专家批次','Colocation → Attention–FFN disaggregation',b.intro());
  const co=on(b,'co'),afd=on(b,'afd');
  g.glass([219,247,505,467],P.blue,co);
  ink(g,'合置部署',471,311,39,co);
  ink(g,'K = 4',352,388,30,on(b,'k'),P.lightCyan);
  ink(g,'E = 384',582,388,30,on(b,'e'),P.lightCyan);
  ink(g,'nₑᶜᵒ = s K D B_co / E',471,477,34,on(b,'mean'));
  ink(g,'B 增大  →  延迟超限',471,581,28,on(b,'slo'),P.coral);
  ink(g,'D 增大  →  通信扇出',471,656,28,on(b,'fan'),P.orange);
  ink(g,'Attention pool',965,261,32,afd,P.lightCyan);
  ink(g,'FFN groups',1510,261,32,afd,P.purple);
  const ranks=on(b,'rank'),group=on(b,'group'),ep=on(b,'ep');
  for(let i=0;i<4;i++){
    const y=335+i*69;
    cells(g,862,y,5,32,29,9,P.blue,ranks);
    const path:XY[]=[[1070,y+14],[1150,y+14],[1245,381+138*(i>>1)],[1308,381+138*(i>>1)]];
    drawPath(g,path,group,P.lightCyan,2);
    packet(g,path,((b.frame-b.row.cues.group)/118+i*.22)%1,P.gold,group,6);
  }
  for(let j=0;j<2;j++){
    const y=348+j*138;
    g.rect([1320,y-3,359,75],P.purple,2,group,true);
    cells(g,1344,y+16,8,32,12,8,P.purple,ep);
    cells(g,1344,y+38,8,32,12,8,P.purple,ep);
  }
  ink(g,'R_A  ·  小批注意力卡',965,637,26,ranks);
  ink(g,'EP16   ·   R_F = 16g',1500,637,28,ep,P.purple);
  ink(g,'Eq 20     nₑᴬᶠᴰ = s K b (R_A / g) / E',1245,730,34,on(b,'eq'));
  ink(g,'≈ b R_A / (12g)',1255,811,39,on(b,'ratio'),P.gold);
  ink(g,'稳态节拍',324,788,27,on(b,'steady'),P.green);
  ink(g,'max(T_A, T_F, T_C)',576,788,29,on(b,'max'));
};

export const epQuestion:Draw=(g,b)=>{
  heading(g,'为什么止于 EP16？','FFN 每层权重读取时间   /   Weight-read latency',b.intro());
  const base=690, centers=[478,960,1442],heights=[368,184,92];
  const fix=on(b,'fix'), dou=on(b,'double',85), half=on(b,'halve',60), wide=on(b,'ep32',44);
  // The axis stays well above the shared countdown. No timer is painted here.
  line(g,219,base+2,1701,base+2,P.axis,b.intro());
  [on(b,'rule'),on(b,'ep16'),wide].forEach((a,i)=>{
    const h=heights[i],t=[dou,half,wide][i];
    const x=centers[i],y=base-h;
    g.rect([x-134,y,268,h],i===2?P.gold:P.axis,2,a,true,i===2);
    if(i!==2) g.data([x-133,base-(h-1)*t,266,(h-1)*t],[P.purple,P.blue][i],.88*t);
    ink(g,['EP8','EP16','EP32'][i],x,744,35,a,i===2?P.gold:P.white);
  });
  line(g,218,239,1700,239,P.axis,fix);
  ink(g,'2×',478,278,40,on(b,'read'),P.purple);
  ink(g,'1×',960,455,40,half,P.lightCyan);
  ink(g,'?',1442,526,62,on(b,'why'),P.gold);
  ink(g,'FFN 时间再减半，解码也会更快吗？',960,288,32,on(b,'again',20),P.gold);
};
