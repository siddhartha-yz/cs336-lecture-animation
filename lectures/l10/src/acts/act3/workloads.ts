import {P, at, between, clamp, ease, exchange, grid, hBracket, math, mix,
  packet, term, vBracket, wire, type Painter, type Point} from './ink';

export const workloadAxes: Painter = (g,b) => {
  const attention = at(b,'attention'), ffn = at(b,'feedforward'), compare = at(b,'occasions',60);
  const af = .18+.82*(1-ffn*(1-compare)), ff = .18+.82*(1-attention*(1-ffn));
  const [historyName,queryName] = exchange(at(b,'another',38));
  term(g,'历史','History',240,114,historyName);
  term(g,'查询','Query positions',240,114,queryName);

  // Two devices share an input position: fan it through W or dot it against a column of K.
  const split: Point = [385,312], join: Point = [695,312];
  grid(g,[245,275,106,78],3,3,P.cyan,()=>.86*ff);
  g.line([354,312,...split],P.cyan,2,ff);
  for (const [i,y] of [252,372].entries()) {
    const c = i ? P.purple : P.cyan;
    const path: Point[] = [split,[430,y],[468,y]];
    wire(g,path,c,ff);
    grid(g,[477,y-28,107,58],2,4,c,()=>.86*ff);
    wire(g,[[590,y],[633,y],join],c,ff);
    packet(g,path,between(b,'feedforward','occasions'),P.gold,ff);
  }
  g.dot(...join,6,P.gold,ff,true);
  wire(g,[join,[764,312]],P.green,ff);
  math(g,'MLP',240,196,34,P.white,ff,'left');

  math(g,'Q Kᵀ',240,471,34,P.white,af,'left');
  const scan = between(b,'length','positions');
  for (let k=0; k<7; k++) {
    const x=314+59*k, focus=1-clamp(Math.abs(k-scan*6));
    g.data([x,528,41,38],P.cyan,af*(.18+.69*focus));
    g.line([x+20,575,x+20,624],P.lightCyan,1.5,af*(.18+.82*focus),false,true);
    g.data([x,635,41,38],P.gold,af*(.18+.69*focus));
  }
  g.dot(334+354*scan,601,7,P.gold,af,true);

  const ox=983, base=692, dx=76, dy=58;
  g.line([ox,base,1660,base],P.axis,2,1,true,true);
  g.line([ox,base,ox,162],P.axis,2,1,true,true);
  for (let j=1;j<=8;j++) {
    g.line([ox+j*dx,base,ox+j*dx,base+8],P.axis,1.3);
    g.line([ox-8,base-j*dy,ox,base-j*dy],P.axis,1.3);
  }
  math(g,'S',1681,728,38,P.lightCyan);
  math(g,'T',949,169,38,P.gold);
  g.line([ox,base,ox+8*dx,base-8*dy],P.lightCyan,2.3,.8,false,true);
  g.line([ox,base-dy,ox+8.3*dx,base-dy],P.purple,2.2,.8,false,true,true);
  math(g,'T = S',1627,192,32,P.lightCyan);
  math(g,'T = 1',1622,588,32,P.purple);

  const s=3.1+3.5*between(b,'history','another');
  const t=mix(mix(1,3.6,between(b,'another','separate')),s,at(b,'equal',44));
  const top=base-dy*mix(t,1,at(b,'one',48)), x=ox+s*dx;
  g.line([x,base,x,top],P.lightCyan,1.6,.62,false,true,true);
  g.line([ox,top,x,top],P.gold,1.5,.62,false,true,true);
  g.data([x-14,top-14,28,28],P.cyan,.88);
  g.dot(x,top,5.5,P.gold,1,true);
  // The cache continues under the horizontal length ruler, including during single-token decode.
  for (let j=0;j<8;j++) {
    const fill=.18+.69*clamp(s-j);
    g.data([ox+j*dx,base+37,dx-7,23],P.cyan,fill);
  }
};

export const promptRows: Painter = (g,b) => {
  const moreS=at(b,'long',78), moreB=at(b,'batch',103);
  const decode=between(b,'generation','input'), one=at(b,'one',54);
  const [promptName,batchName]=exchange(at(b,'batch',35));
  term(g,'提示位置','Prompt positions',245,113,promptName);
  term(g,'并发请求','Requests',245,113,batchName);
  const x=315,y=274,dx=76,dy=94, cols=8, rows=4;
  const s=3+5*moreS, count=1+3*moreB;
  hBracket(g,x,x+s*dx-8,225,P.lightCyan);
  math(g,'S',x+s*dx/2,180,34,P.lightCyan);
  vBracket(g,263,y,y+(count-1)*dy+52,P.purple);
  math(g,'B',224,y+((count-1)*dy+52)/2,36,P.purple);

  const top=224, pitch=13, stackX=1100, stackW=139;
  for(let r=0;r<rows;r++) for(let c=0;c<cols;c++) {
    const present=clamp(count-r)*clamp(s-c);
    const active=c===cols-1?1:1-decode;
    const cx=x+c*dx, cy=y+r*dy;
    g.rect([cx,cy,dx-8,52],P.axis,1,.52,true);
    g.data([cx,cy,dx-8,52],P.cyan,present*(.18+.69*active));
    if(c===cols-1) g.rect([cx-3,cy-3,dx-2,58],P.gold,2.4,present*decode,true);
    // Flatten the actual positions in row-major order. Compaction removes all but the newest
    // row of each request; historical cells remain where they were on the left.
    const index=r*cols+c, packedY=top+pitch*mix(index,r,decode);
    g.data([stackX,packedY,stackW,9],c===cols-1?P.gold:P.cyan,.87*present*active);
  }
  const stackH=mix((count-1)*cols+s,count,decode)*pitch;
  vBracket(g,stackX-24,top-3,top+stackH,P.cyan);
  math(g,'X',stackX+stackW/2,177,42);
  const pre=1-at(b,'generation',30), gen=one;
  math(g,'BT = BS',stackX+65,711,44,P.lightCyan,pre);
  math(g,'BT = B',stackX+65,711,44,P.gold,gen);
  const W: [number,number,number,number]=[1453,334,195,232];
  grid(g,W,6,5,P.purple,(r,c)=>.54+.33*(1-Math.abs(r/5-c/4)),5);
  math(g,'W',1550,278,52,P.purple);
  const path: Point[]=[[1257,top+stackH/2],[1317,top+stackH/2],[1385,450],[1432,450]];
  wire(g,path,P.lightCyan,.85);
  packet(g,path,between(b,'weights','long'),P.gold);
  packet(g,path,between(b,'independent','busy'),P.gold);
  packet(g,path,between(b,'input','request'),P.gold);
  g.line([x,692,x+cols*dx-8,692],P.axis,1.5,.7,false,true);
  math(g,'T = S',x+cols*dx/2,741,40,P.lightCyan,pre);
  math(g,'T = 1',x+cols*dx/2,741,40,P.gold,gen);
};

const liveIntervals: [number,number][] = [[460,1020],[605,1465],[787,1320],[965,1170]];
const indices = ['₁','₂','₃','₄'];

export const requestBatch: Painter = (g,b) => {
  const live=at(b,'live',65), chosen=between(b,'choose','once'), docs=at(b,'docs',64);
  const [queueLabel,liveLabel]=exchange(live);
  term(g,'离线队列','Batch queue',245,112,queueLabel);
  term(g,'在线请求','Live requests',245,112,liveLabel);
  const off=mix(1,.18,live);

  // In the offline job all document rows can slide into the same batch boundary.
  const entrance=690, end=1262;
  for(let r=0;r<4;r++) {
    const y=237+40*r, start=mix(464+56*r,entrance,chosen);
    const alpha=off*(r<2?.86:mix(.18,.86,docs));
    math(g,'x'+indices[r],365,y,26,P.white,alpha,'right');
    g.line([start,y,end,y],P.cyan,2.3,alpha,false,true);
    for(let c=0;c<5;c++) g.data([start+29*c,y-8,23,16],P.cyan,alpha);
    g.dot(end,y,5,P.gold,alpha,true);
  }
  const batchStart=mix(464,entrance,chosen);
  vBracket(g,batchStart-24,222,294+76*docs,P.gold,off*chosen);
  math(g,'B',batchStart-72,298,36,P.gold,off*chosen);
  g.line([404,409,1500,409],P.axis,1.5,1,true,true);
  math(g,'t',1547,412,34);
  const cursor=420+473*between(b,'live','time')+105*at(b,'rise',29)+229*between(b,'fall','running');
  const take=at(b,'together',44), bundle=at(b,'first',95);
  g.line([cursor,454,cursor,735],P.gold,2.2,live,false,true);
  const active: number[]=[];
  for(let r=0;r<4;r++) {
    const [start,stop]=liveIntervals[r], y=485+73*r;
    const rec=clamp((cursor-start)/26)*clamp((stop-cursor)/26);
    const alpha=.18+.69*rec*live;
    if(start<=cursor && cursor<stop) active.push(r);
    math(g,'x'+indices[r],365,y,28,P.white,mix(.18,1,live),'right');
    g.line([start,y,stop,y],P.purple,3,mix(.18,.86,live),false,true);
    g.data([start-4,y-10,8,20],P.purple,mix(.18,.85,live));
    g.line([stop,y-10,stop,y+10],P.purple,2,mix(.18,.86,live));
    g.dot(cursor,y,7,P.gold,live*rec,true);
    const target: Point[]=[[stop+11,y],[1510,y],[1556,488+r*60]];
    wire(g,target,P.purple,bundle*.35*rec);
    g.data([1566,477+r*60,71,22],P.purple,alpha*take);
  }
  math(g,'Q',1603,417,38,P.gold,bundle);
  math(g,'B(t) = '+active.length,1494,783,38,P.gold,live);
  g.path([[398,469],[398,714],[411,714]],P.axis,1.5,.8,true);
};
