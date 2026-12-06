import {P, Stage, type Scene, type Pt, beat, through, until, ease, clamp, mix, EIGHT,
  label, term, line, seg, solid, flow, bracket, arc} from './ink';

const centers=[440,960,1480],inks=[P.cyan,P.green,P.purple],tau=2*Math.PI;
const domains=['DSA','MoE','H-Net'];
const tokenX=(i:number)=>290+i*59;
function tokenIndex(g:Stage,bf:number,a:number){
  const y=400;
  // A sparse index addresses positions in the *original* KV row.
  for(let j=0;j<6;j++){
    const x=tokenX(j),v=j===1||j===4;
    g.glass([x-24,y-25,48,50],P.cyan,a*(v?1:.21));
    label(g,''+(j+1),x,y,25,P.white,a*(v?1:.65));
    if(v){
      const wire:Pt[]=[[440,551],[440,505],[x,505],[x,447]];
      line(g,wire,P.cyan,2.8,a);flow(g,wire,bf,94,P.cyan,a,1);
    }
  }
  g.tex('K_t, V_t',440,321,32,'formula',{color:P.cyan,a});
}
function sparseFFN(g:Stage,bf:number,a:number){
  const fan:Pt=[960,551];
  for(const j of EIGHT){
    const x=805+j*44,v=j===2||j===5,col=P.green;
    const ht=53+(j%3)*13;
    solid(g,x-15,422-ht,30,ht,col,a*(v?1:.18));
    const w:Pt[]=[fan,[x,460],[x,439]];
    line(g,w,col,v?3:1,a*(v?1:.18));
    if(v)flow(g,w,bf,102,col,a,1,5);
  }
  g.tex('\\operatorname{FFN}_i(u)',960,306,33,'formula',{color:P.green,a});
}
function bytes(g:Stage,bf:number,a:number){
  const hex=['64','61','74','61','20','41'],x0=1322,dx=61;
  for(let j=0;j<6;j++){
    const x=x0+j*dx;
    label(g,hex[j],x,yByte,28,P.white,a,'center','sample');
    // b_t indicates a boundary; dynamic chunks need not contain a fixed number of bytes.
    solid(g,x-21,432,42,8,P.purple,a);
  }
  for(const [j,k] of [[0,3],[4,5]]){
    const l=x0+j*dx-24,r=x0+k*dx+24;
    line(g,[[l,456],[l,477],[r,477],[r,456]],P.purple,3,a);
    const mid=(l+r)/2,w:Pt[]=[[1480,551],[1480,521],[mid,521],[mid,496]];
    line(g,w,P.purple,2,a);flow(g,w,bf,98,P.purple,a,1,4);
  }
  g.tex('b_t \\in \\{0, 1\\}',1480,308,32,'formula',{color:P.purple,a});
}
const yByte=399;
function branches(g:Stage,bf:number,weights:number[],a:number,letters=1){
  for(let j=0;j<3;j++){
    const x=centers[j],col=inks[j],on=a*(.19+.81*weights[j]);
    label(g,domains[j],x,178,57,col,a*letters);
    const details=['Sparse Token Indexing','Sparse FFN Routing','Dynamic Byte Chunking'];
    label(g,details[j],x,234,28,P.white,a*letters*weights[j]);
    [tokenIndex,sparseFFN,bytes][j](g,bf,on);
    const link:Pt[]=[[960,698],[960,647],[x,647],[x,570]];
    line(g,link,col,2.6,on);flow(g,link,bf,120,col,on,2,5);
  }
}
function heart(g:Stage,bf:number,a:number){
  const x=960,y=706,r=20;
  line(g,[[x,y-r],[x+r,y],[x,y+r],[x-r,y],[x,y-r]],P.gold,3,a);
  g.dot(x,y,5+2*Math.sin(bf/28),P.gold,a,true);
}
export const primitive:Scene=(g,b)=>{
  const steps=[beat(b,'dsa',45),beat(b,'moe',45),beat(b,'hnet',45)];
  const focus=.58*(1-steps[0]);
  branches(g,b.frame,steps.map(w=>Math.max(w,focus)),1);
  heart(g,b.frame,1);
  // Anatomy of the common switch before its three uses light up: select two, multiply,
  // then feed back the count. The three pulses share a clock, not the same data.
  const detail=1-steps[0];
  if(detail>0){
    const levels=[.38,.72,.32,.51,.82,.49,.35,.57];
    for(const i of EIGHT){
      const x=715+i*16,y=718,h=levels[i]*58;
      solid(g,x,y-h,10,h,i===1||i===4?P.gold:P.cyan,detail*(i===1||i===4?1:.35));
    }
    seg(g,[859,702],[908,702],P.gold,2.6,detail,true);
    g.tex('\\times g_i',1091,703,42,'formula',{color:P.cyan,a:beat(b,'gate')*detail});
    g.tex('f_i',1201,703,33,'formula',{color:P.green,a:beat(b,'balance')*detail});
  }
  // Name the common pattern, then show three different objects being selected.
  term(g,'离散选通','Sparse Gating',960,804,40,P.white,until(b,'topk'));
  label(g,'Top-K',960,805,49,P.gold,beat(b,'topk',28)*until(b,'balance'));
  label(g,'Top-K + Balancing',960,806,47,P.gold,beat(b,'balance',28));
};

// Each small die below is a bank of devices; a packet travels on a separate optical lane.
const rackW=284,rackXs=[280,637,994,1351];
function rack(g:Stage,x:number,y:number,vis:number,loaded:number){
  g.glass([x,y,rackW,117],P.lightCyan,.64*vis);
  for(let j=0;j<12;j++){
    const col=j%6,row=Math.floor(j/6),xx=x+21+col*42,yy=y+18+row*44;
    const use=.24+.76*((j%3===0||j===7)?loaded:0);
    g.rect([xx,yy,31,28],P.cyan,1.5,vis,true);
    solid(g,xx+5,yy+5,21,17,P.cyan,vis*use);
  }
}
function lattice(g:Stage,bf:number,land:number,cy:number,a:number){
  // Wide residual stages settle in six rows; only a few expert columns carry the bright path.
  const x0=mix(331,505,land),x1=mix(1589,1415,land),dx=(x1-x0)/15,gap=mix(80,30,land);
  const y=(j:number)=>cy+(j-2.5)*gap,w=mix(26,19,land),h=mix(16,11,land);
  const active=[[2,10],[3,9],[2,10],[4,9],[3,11],[4,10]];
  for(let k=0;k<5;k++)for(let j=0;j<16;j++){
    for(const d of [-1,1]){
      const l=j+d;if(l<0||l>=16)continue;
      seg(g,[x0+j*dx,y(k)+h/2],[x0+l*dx,y(k+1)-h/2],P.lightCyan,1.6,a*.32);
    }
  }
  for(let k=0;k<5;k++)for(let i=0;i<2;i++){
    const p:Pt[]=[[x0+active[k][i]*dx,y(k)+h/2],[x0+active[k+1][i]*dx,y(k+1)-h/2]];
    line(g,p,P.gold,3,a);if(i===0)flow(g,p,bf+24*k,115,P.gold,a,1,4);
  }
  for(let k=0;k<6;k++)for(let j=0;j<16;j++){
    const on=active[k].includes(j);
    solid(g,x0+j*dx-w/2,y(k)-h/2,w,h,on?P.gold:P.lightCyan,a*(on?1:.63));
  }
}
export const bridge:Scene=(g,b)=>{
  const fold=through(b,'open','model'),land=through(b,'land','gpus'),rackIn=beat(b,'land',83);
  // Three endpoints from the previous pose fold into the three layers of one model.
  if(fold<1){
    const a=1-fold;
    branches(g,b.frame,[1,1,1],a*a,1-ease(fold*2.5));heart(g,b.frame,a*a);
    for(let j=0;j<3;j++){
      const x=mix(centers[j],730+j*230,fold),y=mix(551,364+(j-1)*44,fold);
      g.dot(x,y,7,inks[j],a,true);
      seg(g,[x,y],[mix(960,x,fold),mix(697,364,fold)],inks[j],2,a*.8);
    }
  }
  const cy=mix(470,449,land),on=ease(fold*1.55);
  lattice(g,b.frame,land,cy,on);
  const number=beat(b,'model',27),last=beat(b,'v3',25);
  label(g,'671B',955,184,96,P.gold,number);
  label(g,'DeepSeek-V3',957,82,38,P.white,last);
  const rackY=646,links=beat(b,'links',34),queue=beat(b,'queues',32),prec=beat(b,'precision',32);
  // The apparatus is assembled in place; several devices still wait for the congested link.
  for(let j=0;j<4;j++){
    rack(g,rackXs[j],rackY,rackIn,land);
    const x=rackXs[j]+rackW/2, tap=592+j*245,yy=553+j*12;
    const wire:Pt[]=[[tap,cy+2.5*mix(80,30,land)+15],[tap,yy],[x,yy],[x,rackY-13]];
    line(g,wire,P.lightCyan,2,land*.78);flow(g,wire,b.frame,112,links>.5?P.gold:P.cyan,land*(.25+.75*links),2,4.5);
  }
  if(links>0){
    for(let i=0;i<3;i++){
      const l=rackXs[i]+rackW+8,r=rackXs[i+1]-8;
      seg(g,[l,700],[r,700],P.green,2.4,links);
      flow(g,[[l,700],[r,700]],b.frame,57,P.green,links,1,4.5);
    }
  }
  if(queue>0){
    const x=312,y=603;
    for(let i=0;i<6;i++)solid(g,x+i*23,y,16,15,i<4?P.gold:P.coral,queue*(i<4?1:.62+.38*Math.sin(b.frame/18)));
    bracket(g,x-6,y-7,92,29,P.orange,queue);
  }
  if(prec>0){
    const x=1573,y=511;
    for(let j=0;j<7;j++){
      const t=j*tau/7,r=11+2*Math.sin(b.frame/12+j);
      seg(g,[x+r*Math.cos(t),y+r*Math.sin(t)],[x+22*Math.cos(t),y+22*Math.sin(t)],P.coral,2.5,prec);
    }
    label(g,'FP16',1549,347,32,P.coral,prec);
    g.tex('\\exp(12) \\to \\infty',1552,403,35,'formula',{color:P.white,a:prec});
  }
  term(g,'专家并行','Expert Parallelism',960,828,35,P.lightCyan,rackIn*until(b,'links'));
  term(g,'跨卡通信','All-to-All',960,828,35,P.green,links*until(b,'queues'));
  term(g,'队列溢出','Queue Overflow',960,828,35,P.coral,queue*until(b,'precision'));
  term(g,'数值溢出','Numerical Overflow',960,828,35,P.coral,prec*until(b,'tuning'));
  term(g,'微调','Fine-Tuning',960,828,35,P.white,beat(b,'tuning')*until(b,'finale'));
  term(g,'系统合流','Systems Synthesis',960,828,38,P.gold,beat(b,'finale'));
};
