import {P,type Scene,type Pt,beat,phase,mix,txt,term,line,path,solid,signal,incoming,outgoing} from './ink';

const L=174,D=403,W=355,Y=363,H=314;
const port=(i:number)=>L+i*D+W/2;
function bridge(a:number,d:number,crest:number):Pt[]{
  return Array.from({length:45},(_,j)=>{
    const t=j/44;
    return [mix(port(a),port(d),t),Y-14-crest*Math.sin(t*Math.PI)];
  });
}
export const replication:Scene=(g,b)=>{
  const q=beat(b,'question',40),ans=beat(b,'answer',64),copy=beat(b,'copy',78);
  const local=beat(b,'local',33),overlap=beat(b,'overlap',36);
  term(g,'专家并行','Expert parallelism',L,117,43,P.white);
  txt(g,'Dispatch',1722,121,34,P.lightCyan,.45+.55*q,'right','anchor');
  // The network lives entirely above the chip packages. Shared computation is below it.
  for(const [a,d,h] of [[0,2,146],[1,3,102],[2,3,62]]){
    const rail=bridge(a,d,h),t=phase(b,'shard',153,(a*.34)%1);
    path(g,rail,P.cyan,2.1,.30+.60*q);
    signal(g,rail,t,P.gold,(.23+.77*q)*(.66+.34*overlap),7);
  }
  for(let i=0;i<4;i++){
    const x=L+i*D,c=port(i);
    g.glass([x,Y,W,H],P.cyan,1);
    // Contact pads are ports, not an enclosing panel around a label.
    for(let j=0;j<6;j++)solid(g,x+47+j*49,Y+H+5,16,9,P.blue,.88);
    txt(g,'GPU '+i,x+25,Y+43,35,P.white,1,'left','anchor');
    txt(g,String(16*i+1).padStart(2,'0')+'–'+String(16*i+16),x+W-24,Y+43,24,P.lightCyan,1,'right','number');
    for(let k=0;k<16;k++){
      const ex=x+29+(k%8)*38,ey=Y+91+Math.floor(k/8)*37;
      solid(g,ex,ey,28,26,k===(i*5+2)%16?P.gold:P.blue,.88);
    }
    const sy=Y+219,sx=x+31;
    const cpy=i===0?beat(b,'answer',35):beat(b,'copy',45,i*10);
    g.rect([sx,sy,44,45],P.green,2,.36*(1-cpy),true,true);
    solid(g,sx,sy,44,45,P.green,cpy);
    // Copies have exactly the same three weight channels on all four devices.
    for(let k=0;k<3;k++)line(g,sx+9,sy+10+k*11,sx+20+k*5,sy+10+k*11,P.white,1.7,cpy);
    const lane:Pt[]=[[x+W-35,sy+23],[sx+63,sy+23]];
    path(g,lane,P.green,2,cpy);
    signal(g,lane,phase(b,'local',103,i*.23),P.green,cpy*local,7);
    g.dot(c,Y-13,4.8,P.cyan,.7,true);
  }
  term(g,'每卡本地复制','Replicated per GPU',L,775,36,P.green,incoming(copy));
  term(g,'共享支路','0 cross-GPU transfers',1731,775,32,P.green,beat(b,'wire',28)*outgoing(overlap),'right');
  term(g,'计算通信重叠','Compute / comm overlap',1731,775,33,P.white,incoming(overlap),'right');
  // All-rank fan-out becomes a local green branch, while routed dispatch above keeps moving.
  txt(g,'Shared expert',L,775,32,P.green,ans*outgoing(copy),'left','anchor');
};
