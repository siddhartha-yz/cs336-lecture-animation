import {type Painter,at,bracket,during,ease,mix,P,source,term,timeAxis,txt} from './ink';

// DeepSeek-V3 Technical Report, §3.2.1, Fig. 4: the two tracks share time, NOT a dependency order.
// Segment edges transcribed from the paired-chunk diagram (arbitrary time units).
const compute=[
  [0,94,'MLP','B',P.purple],[94,145,'MLP','W',P.gold],[145,244,'MLP','F',P.cyan],
  [249,413,'Attention','B',P.purple],[413,471,'Attn','W',P.gold],[471,553,'Attn','F',P.cyan],
] as const;
const network=[
  [0,105,'Dispatch F',P.cyan],[105,244,'Dispatch B',P.purple],[249,393,'Combine F',P.cyan],
  [393,425,'PP',P.lightCyan],[425,553,'Combine B',P.purple],
] as const;

export const dualpipe:Painter=(g,b)=>{
  const x0=319,dx=82.3,end=x0+16*dx,Y=249,split=at(b,'split',54),cover=during(b,'comm','cover');
  term(g,'双向流水线','DualPipe',254,111,40);
  txt(g,'DeepSeek-V3   /   PP = 16',1655,112,32,P.lightCyan,1,'right');
  const launch=during(b,'focus','B')*1.12+during(b,'B','cover')*.54+during(b,'cover','case')*.47;
  for(let r=0;r<16;r++){
    const x=x0+dx*r;
    const hot=.4+.6*ease(launch*16-Math.min(r,15-r));
    g.glass([x+2,Y,dx-4,63],r<8?P.cyan:P.purple,hot);
    txt(g,String(r),x+dx/2,Y+31.5,26,P.white,hot);
  }
  txt(g,'PP rank',x0,180,26,P.white,1,'left');
  for(const [j,c] of [P.cyan,P.purple].entries()){
    const yy=j?341:220,from=j?end:x0,to=j?x0:end;
    g.line([from,yy,to,yy],c,2,.86,true,true);
    for(let i=0;i<6;i++){
      const u=launch-i*.19;
      if(u<=0||u>=1)continue;
      const X=mix(from+ (j?-12:12),to+ (j?12:-12),u),a=ease(u/.03)*ease((1-u)/.03);
      g.data([X-15,yy-6,30,12],c,a);
    }
  }
  const cx=x0+8*dx;
  bracket(g,cx-dx+2,cx+dx-2,376,P.lightCyan,.86,-10);
  g.line([cx,376,cx,426],P.lightCyan,1.6,.7,true,true);
  const L=495,W=1141,xx=(t:number)=>L+t/559*W;
  const top=464,h=92,comY=603+31*(1-cover);
  term(g,'计算','Compute',L-32,top+h/2,26,1,'right');
  term(g,'通信','Comm.',L-32,comY+31,26,1,'right');
  for(const [lo,hi,k,op,c] of compute){
    const a=.26+.74*split;
    g.glass([xx(lo)+1,top,xx(hi)-xx(lo)-2,h],c,a);
    txt(g,k,(xx(lo)+xx(hi))/2,top+26,24,P.white,a);
    txt(g,op,(xx(lo)+xx(hi))/2,top+65,29,c,a);
  }
  for(const [lo,hi,k,c] of network){
    const a=.23+.77*at(b,'comm',44);
    g.glass([xx(lo)+1,comY,xx(hi)-xx(lo)-2,62],c,a);
    txt(g,k,(xx(lo)+xx(hi))/2,comY+31,23,P.white,a);
  }
  for(const [lo,hi] of [[244,249],[553,559]]){
    g.data([xx(lo),top,xx(hi)-xx(lo),h],P.coral,.85*cover);
    g.data([xx(lo),comY,xx(hi)-xx(lo),62],P.coral,.85*cover);
  }
  const scan=during(b,'cover','case'),sight=ease(scan/.08)*ease((1-scan)/.08);
  const endX=L+scan*W;
  for(const [y,c] of [[top+h+13,P.cyan],[comY+75,P.purple]] as const){
    g.line([L,y,endX,y],c,2.3,sight);
    g.dot(endX,y,5,c,sight);
  }
  timeAxis(g,L,L+W,731);
  source(g,'DeepSeek-AI, 2024',676,819,at(b,'comm',30));
  term(g,'第七幕','Act VII',1653,812,30,at(b,'case',48),'right',P.gold);
};
