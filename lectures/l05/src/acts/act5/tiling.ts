import {type Painter, type Stage, type XY, P, ease, mix, cue, on, span, label, wire, packet, bracket} from './ink';

const A=754,T=269,S=368,D=S/4,R=A+S,slotX=1443,slotY=375;
const sourceTile:XY=[A+3*D,T+D];
function matrix(g:Stage,row:number,scan:number,release:number,tileMarks:number,operand:number,exposure=1){
  const d=S/8;
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){
    const picked=j>=2&&j<4&&i>=6;
    const v=.73+.27*((i*7+j*3+i*j)%11)/10;
    const alpha=v*(picked?1-release:1)*exposure;
    g.data([A+i*d+1,T+j*d+1,d-2,d-2],operand>.5?P.blue:P.orange,alpha);
    if(j===row&&scan>0)g.data([A+i*d+1,T+j*d+1,d-2,d-2],P.gold,scan);
  }
  if(scan>0)g.rect([A-5,T+row*d-3,S+10,d+6],P.gold,3,scan,true);
  if(tileMarks>0){
    for(let i=0;i<=4;i++){
      const u=ease((tileMarks-i*.062)/.74);
      if(u>0){
        wire(g,[[A+D*i,T],[A+D*i,T+u*S]],P.gold,3*u>1?1:3*u,3.3);
        wire(g,[[A,T+D*i],[A+u*S,T+D*i]],P.gold,3*u>1?1:3*u,3.3);
      }
    }
  }
}
function socket(g:Stage,a=1){
  label(g,'片上 · A100 SM',1519,237,31,P.purple,a);
  g.glass([1388,322,305,230],P.purple,a);
  for(let i=0;i<8;i++){
    const x=1415+i*35;
    wire(g,[[x,310],[x,299]],P.purple,a,3);
    wire(g,[[x,564],[x,575]],P.purple,a,3);
  }
  // The opening is only one tile wide. Its two lips stay put while data moves.
  wire(g,[[slotX-9,slotY-9],[slotX+D+9,slotY-9],[slotX+D+9,slotY+D+9],[slotX-9,slotY+D+9]],P.purple,a,3.2);
  for(let k=0;k<4;k++)g.data([1586,355+k*44,70,26],P.purple,.8*a);
  label(g,'192 KB',1539,640,57,P.white,a);
  label(g,'L1 / Shared SRAM',1539,704,30,P.purple,a);
}
function spill(g:Stage,a:number){
  wire(g,[[R+27,420],[1303,420]],P.orange,a,3,true);
  wire(g,[[1332,370],[1332,468]],P.gold,a,4);
  wire(g,[[1344,370],[1344,468]],P.gold,a,2);
  wire(g,[[1256,450],[1256,688]],P.coral,a,3,true);
  g.glass([1184,712,145,68],P.blue,a);
  label(g,'HBM',1256,746,32,P.white,a);
}
function attentionTitle(g:Stage,a:number){
  label(g,'自注意力 · Self-attention',747,121,46,P.white,a,'left');
  g.tex('Q K^\\top \\to \\text{row softmax} \\to P V',748,199,30,'formula',{color:P.lightCyan,a,align:'left'});
}
function localChain(g:Stage,t:number,a=1,frame=0){
  label(g,'逐元素 · Pointwise',181,121,44,P.white,a,'left');
  const y=401,c=mix(402,383,t);
  label(g,'x',193,y,40,P.white,a);
  wire(g,[[228,y],[263,y]],P.green,a,2.5,true);
  g.glass([285,355,mix(97,228,t),92],P.green,a);
  g.glass([452,355,109,92],P.green,a*(1-t));
  wire(g,[[397,y],[431,y]],P.green,a*(1-t),2.5,true);
  label(g,'sin',334,y,32,P.white,a*(1-t));
  label(g,'(·)²',507,y,32,P.white,a*(1-t));
  label(g,'sin²(x)',c+15,y,40,P.white,a*t);
  label(g,'1 kernel',398,516,37,P.green,a*t);
  const u=(frame%107)/107,ink=P.green;
  if(u<.45)packet(g,[[229,y],[261,y]],u/.45,ink,a,8);
  else if(t<1)packet(g,[[399,y],[428,y]],(u-.45)/.55,ink,a*(1-t),8);
}
export const wall:Painter=(g,b)=>{
  const f=b.frame,dense=on(b,'dense',40),sr=on(b,'row',25);
  const fallback=on(b,'fallback',37),ij=Math.floor(f/66)%8;
  attentionTitle(g,.45+.55*dense);localChain(g,on(b,'pointwise',45),1,f);
  matrix(g,ij,sr*(1-on(b,'scores',26)),0,0,0,.18+.82*dense);
  bracket(g,A,R,677,P.orange);
  label(g,'N × N',A+S/2,741,53,P.orange);
  socket(g,.36+.64*on(b,'capacity',22));
  spill(g,fallback);
  if(fallback>0){
    const u=span(b,'fallback','hbm');
    if(u>0&&u<1)packet(g,[[R+27,420],[1256,420],[1256,689]],u,P.orange,1,21);
  }
};
function waveTrace(g:Stage,a:number,progress:number){
  const x=194,y=690,w=382,h=172;
  label(g,'SM 占用率 · Wave fill',x,466,31,P.lightCyan,a,'left');
  wire(g,[[x,y-h],[x,y],[x+w+8,y]],P.axis,a,2.2,true);
  // Occupied SM slots / available wave slots on the 108-SM A100. This is
  // occupancy, not invented measured TFLOP/s from the opening plot.
  const n=324,pts:XY[]=[];
  for(let blocks=1;blocks<=Math.max(2,Math.floor(n*progress));blocks++){
    const occupancy=blocks/(108*Math.ceil(blocks/108));
    pts.push([x+w*blocks/n,y-h*occupancy]);
  }
  g.path(pts,P.lightCyan,3,a,true);
  label(g,'Blocks',x+w,y+47,27,P.white,a,'right');
}
export const tiling:Painter=(g,b)=>{
  const f=b.frame,shift=on(b,'technique',56),grid=on(b,'tile',47);
  const replace=on(b,'matmul',45),lod=on(b,'sram',50),waves=on(b,'waves',42);
  attentionTitle(g,1-shift);localChain(g,1,1-shift);
  label(g,'分块矩阵乘 · Tiled matmul',183,121,49,P.white,shift,'left');
  label(g,'A  ·  HBM',A,193,43,P.lightCyan,replace,'left');
  label(g,'T × T',R,193,39,P.gold,grid,'right');
  // A score matrix hands its footprint to the matmul operand A. The algorithm
  // changes here; tiling alone is not a row-local implementation of softmax.
  matrix(g,0,0,lod,grid,replace);
  socket(g);
  spill(g,1-shift);
  // A corner gauge tests the on-chip footprint before the cutting grid opens.
  const probe=shift*(1-grid),v=span(b,'technique','tile');
  const gx=mix(A,sourceTile[0],ease(v)),gy=mix(T,sourceTile[1],ease(v));
  g.rect([gx,gy,D,D],P.gold,3,probe,true,true);
  const u=ease(span(b,'sram','reuse'));
  const tx=mix(sourceTile[0],slotX,u),ty=mix(sourceTile[1],slotY,u)-48*Math.sin(Math.PI*u);
  if(grid>0){
    g.rect([sourceTile[0]+2,sourceTile[1]+2,D-4,D-4],P.gold,2.2,lod,true,true);
    for(let j=0;j<2;j++)for(let i=0;i<2;i++)
      g.data([tx+i*D/2+2,ty+j*D/2+2,D/2-4,D/2-4],P.gold,grid);
    g.rect([tx,ty,D,D],P.gold,3.3,grid,true);
  }
  const flow=on(b,'reads',42);
  wire(g,[[R+30,427],[1361,427]],P.gold,flow,3,true);
  bracket(g,A,R,677,P.orange,1-shift);
  label(g,'N × N',A+S/2,741,53,P.orange,1-shift);
  bracket(g,A,R,677,P.blue,replace);
  label(g,'HBM reads / element',A,727,30,P.white,flow,'left');
  g.tex('N \\to N / T',A,790,42,'formula',{color:P.gold,a:flow,align:'left'});
  g.tex('C_{ij} \\mathrel{+}= A_{ik}\\, B_{kj}',184,230,40,'formula',{color:P.white,a:replace,align:'left',write:replace});
  // A row of A meets a column of B at a single output cell.
  for(let k=0;k<3;k++){
    const x=194+k*146;
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      const hot=k===0?j===1:k===1?i===2:j===1&&i===2;
      g.data([x+i*21,320+j*21,18,18],k===0?P.blue:k===1?P.purple:P.green,replace*(hot?1:.18));
    }
    if(k<2)label(g,k===0?'×':'=',x+114,360,25,P.white,replace);
  }
  waveTrace(g,waves,Math.min(1,Math.max(0,(f-cue(b,'waves'))/151)));
};
