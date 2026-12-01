import {Clock, Stage, P, clamp, ease, glass, grid, head, label, leaving, mix, phase, source, span, trace, type Point} from './marks';

const lanes=[298,446,594], left=497, right=1430;
const inks=[P.cyan,P.green,P.magenta];
function banks(g:Stage,a:number,far:number,ratio=0,flat=0){
  // One package on the lab bench; the far end repeats physical rack shelves.
  const x=224,y=350,w=245,h=191;
  glass(g,[x,y,w,h],P.lightCyan,a);
  grid(g,x+48,y+42,4,3,149,108,P.blue,a*.85*(1-Math.max(ratio,flat)));
  if(ratio>0){
    g.data([x+48,y+42,149,108*.56],P.cyan,a*ratio*.88);
    g.data([x+48,y+42+108*.56,149,108*.44],P.orange,a*ratio*.88);
  }
  if(flat>0){
    g.line([x+38,y+134,x+204,y+134],P.axis,2,a*flat,false,true,true);
    trace(g,[[x+43,y+131],[x+80,y+130],[x+115,y+132],[x+155,y+129],[x+197,y+127]],1,P.green,3,a*flat,5);
  }
  for(let i=0;i<12;i++){
    const t=x+14+19.7*i;
    g.line([t,y-13,t,y-1],P.lightCyan,2,a);g.line([t,y+h+1,t,y+h+13],P.lightCyan,2,a);
  }
  g.path([[x-7,589],[x+116,589],[x+116,567]],P.lightCyan,2,a,true);
  g.path([[x+116,589],[x+250,589],[x+250,561]],P.lightCyan,2,a,true);
  for(let i=0;i<8;i++){
    const yy=195+51*i;
    glass(g,[1455,yy,220,41],P.gold,a*far);
    for(let j=0;j<6;j++)g.line([1473+25*j,yy+10,1473+25*j,yy+31],P.gold,2,a*far);
    g.dot(1649,yy+21,4,P.gold,a*far);
  }
  label(g,'< 1B',346,664,49,P.lightCyan,a,'center','number');
  label(g,'课堂 · Academic',346,713,29,P.white,a,'center');
  label(g,'100B+',1565,664,49,P.gold,a*far,'center','number');
  label(g,'前沿 · Frontier',1565,713,29,P.white,a*far,'center');
}
function gulf(g:Stage,a:number,depth:number){
  for(let j=0;j<5;j++){
    const x=mix(left,right,j/4);
    g.line([x,719,x,730],P.axis,2,a);
    label(g,['1×','10×','100×','1,000×','10,000×'][j],x,762,24,P.white,a*(.27+.73*depth),'center','number');
  }
  g.line([left,723,right,723],P.axis,1.5,a,true,true);
  label(g,'相对算力 · Relative compute',960,790,24,P.white,a*(.26+.74*depth),'center');
}
function suspended(g:Stage,a:number,reach:number){
  lanes.forEach((y,i)=>{
    const e=left+mix(126,520-i*72,reach);
    g.line([left,y,e,y],P.lightCyan,2.8,a,false,true,true);
    g.line([right-178+i*26,y,right,y],P.gold,2,a*.75,false,true,true);
    g.dot(e,y,5,P.lightCyan,a,true);
    g.dot(left,y,5,P.lightCyan,a,true);
  });
}
export function question(g:Stage,b:Clock){
  const a=.48+.52*b.intro(.42),show=span(b,'question','why');
  head(g,'跨尺度迁移 · Scale transfer',a);
  const ratios=phase(b,'ratios',26),few=phase(b,'few',26),why=phase(b,'why',32);
  banks(g,a,.35+.65*span(b,'campus','chasm'),ratios*(1-few),few*(1-why));
  suspended(g,a,.42+.58*show);gulf(g,a,span(b,'why','chasm'));
  const ask=phase(b,'why',34);
  label(g,'?',1155,448,98,P.gold,a*ask,'center','question');
  const start=b.row.cues.ringStart;
  if(b.frame>=start){
    // Use the five seconds already containing the final question. Keep the
    // signed audio continuous and never append a second clock or silent hold.
    g.countdown(b.frame,{kind:'prediction',start,frames:b.row.frames-start},847);
  }
}
export function knowledge(g:Stage,b:Clock){
  const tiers=phase(b,'tiers',36),m=phase(b,'mechanics',48),n=phase(b,'mindset',50);
  const transfer=phase(b,'transfer',58),all=phase(b,'all',19),third=phase(b,'intuition',42),fork=phase(b,'fork',52);
  head(g,'跨尺度迁移 · Scale transfer');
  banks(g,1-.76*third,1); gulf(g,(1-.82*tiers)*(1-fork),1);
  suspended(g,1-.82*tiers,1);
  label(g,'?',1155,448,98,P.gold,1-tiers,'center','question');
  const names=['底层机制 · Mechanics','工程思维 · Mindset','经验直觉 · Intuitions'];
  const p=[m,n,third];
  for(let i=0;i<3;i++){
    const y=lanes[i],a=p[i],c=inks[i],k=i<2?1-.80*third:1;
    label(g,names[i],left+24,y-49,35,c,a*k);
    const stop=i===2?1055:mix(1104,right,transfer);
    trace(g,[[left,y],[stop,y]],a,c,4,a*k,6);
    if(i<2) label(g,'100%',right-17,y-44,39,c,all*k,'right','number');
  }
  if(m>0){
    const k=phase(b,'tensor')*(1-.8*third);grid(g,833,279,8,2,164,38,P.cyan,k*.90);
    g.line([914,273,914,322],P.white,2,phase(b,'parallel')*k);
  }
  if(n>0){
    const k=phase(b,'profile')*(1-.8*third);
    const pts:Point[]=[[834,446],[858,446],[862,437],[874,454],[881,428],[887,451],[896,446],[913,446],[920,443],[929,416],[938,457],[946,439],[952,446],[997,446]];
    trace(g,pts,phase(b,'throughput',52),P.green,3,k,4);
  }
  if(third>0){
    g.line([1055,553,1055,673],P.magenta,1.5,third,false,true,true);
    label(g,'10B',1055,703,30,P.magenta,third,'center','number');
    const branches:Point[][]=[[[1055,594],[1112,594],[1160,557],[1220,549],[1283,533]],[[1055,594],[1128,594],[1181,623],[1257,624],[1339,648]]];
    branches.forEach((pts,i)=>trace(g,pts,fork,inks[2],3,third,5+i));
  }
}

function memoryTraffic(g:Stage,b:Clock){
  const fused=phase(b,'fusion',55),lift=1-leaving(b,'contrast',24),sys=phase(b,'systems',35);
  const y=mix(415,205,lift),a=.28+.72*sys;
  label(g,'显存流量 · Memory traffic',236,y-102,35,P.white,a);
  const x0=240,x1=588,x2=982;
  for(const [x,t] of [[x0,'HBM'],[x1,'f(x)'],[x2,'g(f(x))']] as const){
    glass(g,[x,y-38,190,76],x===x0?P.green:P.lightCyan,a);
    label(g,t,x+95,y,34,P.white,a,'center','formula');
  }
  g.line([x0+191,y,x1-10,y],P.green,3,a,true,true);
  g.line([x1+190,y,x2-10,y],P.lightCyan,3,a,true,true);
  const back:Point[]=[[x1+95,y+40],[x1+95,y+108],[x0+95,y+108],[x0+95,y+42]];
  trace(g,back,1,P.magenta,2.6,a*(1-fused),5);
  label(g,'intermediate → HBM',x1+121,y+110,27,P.magenta,a*(1-fused));
  label(g,'t ≥ bytes / bandwidth',1250,y,39,P.green,a);
  if(fused>0){
    const r=phase(b,'traffic');
    g.path([[x1-10,y+50],[x1-10,y+65],[x2+201,y+65],[x2+201,y+50]],P.green,2,a*fused,true);
    label(g,'融合核 · Fused kernel',x1+295,y+96,25,P.green,a*fused*leaving(b,'contrast')*r,'center');
  }
}
export function paper(g:Stage,b:Clock){
  const face=phase(b,'contrast',55),gate=phase(b,'gate',30),variety=phase(b,'variants',30);
  const words=phase(b,'quote',25),ending=phase(b,'success',27),divine=phase(b,'divine',23);
  memoryTraffic(g,b);
  if(face<1){
    const a=leaving(b,'contrast');
    label(g,'经验直觉 · Intuitions',241,628,38,P.magenta,a);
    trace(g,[[675,620],[930,620],[1030,580],[1200,567],[1310,533]],1,P.magenta,3,a,5);
    trace(g,[[930,620],[1060,620],[1130,673],[1270,696],[1385,710]],1,P.magenta,3,a,5);
    label(g,'实验试错 · Trial and error',1411,770,29,P.magenta,a*phase(b,'trial'),'center');
  }
  if(face<=0)return;
  const y=342+(1-face)*32;
  g.paper([214,y,1492,448],face);
  label(g,'GLU Variants Improve Transformer',266,y+62,48,P.bg,face,'left','sample');
  label(g,'Noam Shazeer',269,y+116,26,P.bg,face,'left','source');
  g.line([268,y+152,1653,y+152],P.axis,1,face);
  g.line([895,y+185,895,y+383],P.axis,1,face);
  if(words<1){
    const k=face*leaving(b,'quote');
    const xx=951, yy=y+247;
    label(g,'xW',xx,yy-27,34,P.bg,k,'left','formula');
    label(g,'xV',xx,yy+76,34,P.bg,k,'left','formula');
    g.line([xx+67,yy-27,xx+130,yy-27],P.bg,2,k,true);
    label(g,'Swish₁',xx+149,yy-27,32,P.bg,k,'left','formula');
    g.path([[xx+265,yy-27],[xx+302,yy-27],[xx+354,yy+22]],P.bg,2,k,true);
    g.path([[xx+70,yy+76],[xx+297,yy+76],[xx+354,yy+30]],P.bg,2,k,true);
    label(g,'⊗',xx+374,yy+26,48,P.bg,k,'left','formula');
    g.line([xx+433,yy+25,xx+563,yy+25],P.bg,2,k,true);
  }
  label(g,'SwiGLU 门控 · SwiGLU gating',270,y+206,30,P.bg,face*gate);
  label(g,'SwiGLU(x, W, V)',270,y+273,43,P.bg,face*gate,'left','formula');
  label(g,'= Swish₁(xW) ⊗ xV',270,y+330,43,P.bg,face*gate,'left','formula');
  label(g,'GLU  /  ReGLU  /  GEGLU  /  SwiGLU',271,y+389,24,P.bg,face*variety*leaving(b,'divine'));
  label(g,'神明仁慈 · Divine benevolence',271,y+389,24,P.bg,face*divine);
  // Verbatim fragments from the last paragraph of §5. The voice compresses
  // the first sentence; the ellipsis makes the cut visible on the paper.
  label(g,'“We offer no explanation …',941,y+202,35,P.bg,face*words,'left','sample');
  label(g,'we attribute their success,',941,y+252,35,P.bg,face*ending,'left','sample');
  label(g,'as all else, to',941,y+302,35,P.bg,face*ending,'left','sample');
  if(divine>0){
    g.data([938,y+326,342,51],P.gold,divine);
    label(g,'divine benevolence.”',948,y+354,35,P.bg,face*divine,'left','sample');
  }
  source(g,'Shazeer, 2020',1652,y+413,face,P.bg);
}
