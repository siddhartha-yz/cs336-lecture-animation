import {P,L,R,Stage,type Scene,at,bracket,clamp,ease,code,line,packet,phase,solid,term,text,tile} from './ink';

// A column of A and a row of B are modulated, then their slice is added
// into the framebuffer. This is the operation in Larsen & McAllister (2001),
// section 3, not a modern shader listing retrofitted onto the 2001 hardware.
const rowsA=[[1,0,1,1],[1,1,0,0],[0,1,1,0],[0,0,1,1]];
const rowsB=[[1,1,0,1],[0,1,0,0],[1,0,1,0],[0,0,0,1]];
function pixels(g:Stage,x:number,y:number,values:number[][],color:string,a:number,s=28){
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const v=values[j][i];
    g.rect([x+i*s,y+j*s,s-1,s-1],P.bg,1,.30*a,true);
    if(v)solid(g,[x+i*s,y+j*s,s-1,s-1],color,a);
  }
}
export const history:Scene=(g,b)=>{
  const authors=at(b,'authors'),product=at(b,'product'),blend=at(b,'blend'),
    volta=at(b,'volta'),etched=at(b,'silicon'),tensor=at(b,'tensor');
  g.paper([202,128,1516,661]);
  const lx=264,rx=995;
  text(g,'2001',lx,216,79,P.bg,.65+.35*authors,L);
  text(g,'2017',rx,216,79,P.bg,.25+.75*volta,L);
  term(g,'纹理混合','OpenGL blending',lx+2,300,35,P.bg,.90,L);
  term(g,'张量核','Volta V100',rx+2,300,36,P.bg,.30+.70*volta,L);
  // The two textures are aligned on the same k. Dark bits are data zeros,
  // not an unrelated background texture.
  const k=Math.min(3,Math.max(0,Math.floor((b.frame-b.row.cues.texture)/106)));
  const a=rowsA.map(row=>Array(4).fill(row[k]));
  const bb=rowsB.map(()=>rowsB[k]);
  const c=a.map((row,i)=>row.map((v,j)=>v*bb[i][j]));
  const sum=a.map((row,i)=>row.map((_,j)=>rowsB.slice(0,k+1)
    .reduce((v,bRow,h)=>v+rowsA[i][h]*bRow[j],0)));
  const kLabel='k = '+k;
  pixels(g,264,409,a,P.cyan,.78+.22*product,24);
  pixels(g,433,409,bb,P.orange,.78+.22*product,24);
  pixels(g,602,409,c,P.green,.40+.60*blend,24);
  // The fourth image is the running framebuffer, not just this product.
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const x=819+j*24,y=409+i*24,v=sum[i][j];
    g.rect([x,y,23,23],P.bg,1,.30,true);
    if(v)solid(g,[x,y,23,23],P.blue,(.40+.60*blend)*(.34+.20*v));
  }
  text(g,'×',396,459,37,P.bg,.82);
  text(g,'=',565,459,37,P.bg,.82);
  line(g,725,459,792,459,P.bg,.40+.60*blend,1.7,true);
  code(g,'A[:,k]',312,551,23,P.bg);
  code(g,'B[k,:]',481,551,23,P.bg);
  const stepF=b.frame-b.row.cues.texture;
  const legibility=ease(Math.min(...[106,212,318].map(v=>Math.abs(stepF-v)))/19);
  code(g,kLabel,650,551,23,P.bg,legibility);
  text(g,'Buffer',867,551,27,P.bg);
  text(g,'“We represent matrix elements as colors”',lx,645,31,P.bg,.72+.28*authors,L);
  code(g,'C[i,j] += A[i,k] * B[k,j]',lx+2,713,28,P.bg,blend,L);
  // Dedicated datapath: its input is already a matrix fragment.
  const cx=1295;
  g.rect([1091,372,407,241],P.bg,2,.26+.74*volta,true);
  for(let i=0;i<12;i++){
    const x=1110+i*33;
    line(g,x,354,x,371,P.bg,.24+.70*etched,1.8);
    line(g,x,614,x,631,P.bg,.24+.70*etched,1.8);
  }
  const side=123,tx=cx-side/2,ty=431;
  tile(g,tx,ty,side,4,P.gold,.30+.70*etched);
  for(let i=0;i<4;i++){
    const y=ty+side*(i+.5)/4;
    line(g,1120,y,tx-20,y,P.bg,.20+.80*tensor,1.7,true);
    line(g,tx+side+20,y,1471,y,P.bg,.20+.80*tensor,1.7,true);
  }
  text(g,'D = A × B + C',cx,673,37,P.bg,.30+.70*etched);
  g.text('Larsen & McAllister, 2001 / NVIDIA Volta, 2017',1666,752,20,'source',
    {font:'serif',align:R,color:P.bg});
};

export const engines:Scene=(g,b)=>{
  const scalar=at(b,'scalar'),fma=at(b,'fma'),general=at(b,'general'),
    ten=at(b,'tensor'),mma=at(b,'mma'),warp=at(b,'warp'),tiles=at(b,'tiles'),
    prod=at(b,'product'),acc=at(b,'accumulate');
  const la=.63+.37*scalar, ra=.33+.67*ten;
  const xs=[336,541,746],xt=[1112,1346,1580];
  term(g,'标量核','Scalar CUDA core',219,128,47,P.lightCyan,la);
  term(g,'张量核','Tensor core',991,128,47,P.gold,ra);
  g.rect([216,214,651,500],P.blue,2,la,true);
  g.rect([988,214,716,500],P.gold,2,ra,true);
  ['a','b','c'].forEach((v,i)=>{
    const x=xs[i];text(g,v,x,270,32,P.white,la);
    solid(g,[x-23,344,46,46],P.cyan,la);
  });
  for(const x of [(xs[0]+xs[1])/2,(xs[1]+xs[2])/2]){
    text(g,x<xs[1]?'×':'+',x,368,37,P.white,la);
  }
  bracket(g,313,769,430,-12,P.lightCyan,la);
  line(g,541,445,541,512,P.lightCyan,la,2.6,true);
  packet(g,541,447,541,504,phase(b.frame-b.row.cues.fma,105),P.gold,fma,6);
  solid(g,[510,555,62,62],P.cyan,la);
  text(g,'a · b + c',541,666,39,P.white,la);
  code(g,'exp   rsqrt   mask',235,792,27,P.lightCyan,general,L);

  const s=90, stride=s/4, ph=phase(b.frame-b.row.cues.tiles,148),
    k=Math.min(3,Math.floor(ph*4));
  [P.lightCyan,P.green,P.purple].forEach((col,i)=>{
    const x=xt[i]-s/2;
    text(g,'ABC'[i],xt[i],270,32,P.white,ra);
    tile(g,x,321,s,4,col,ra);
    if(i<2){
      const y=321+(i===1?k*stride:0);
      g.rect([x+(i===0?k*stride:0),y,i===0?stride:s,i===0?s:stride],
        P.gold,3,tiles,true);
    }
  });
  text(g,'×',1229,366,39,P.white,ra);
  text(g,'+',1463,366,39,P.white,ra);
  // These are the warp's 32 issue lanes, not 32 separate MMA results.
  for(let i=0;i<32;i++){
    const x=1054+i*18.9;
    solid(g,[x,450,15,18],P.gold,ra*(.37+.63*warp));
  }
  g.path([[1346,488],[1346,500],[1120,500]],P.gold,2.1,ra,true);
  line(g,1120,500,1120,529,P.gold,ra,2.1,true);
  const dx=1064,dy=551,sz=113;
  tile(g,dx,dy,sz,4,P.gold,ra*(.45+.55*mma));
  if(prod>0){
    // Products reach distinct D[i,j] on staggered diagonals of the array.
    const p=phase(b.frame-b.row.cues.product,112);
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      const w=clamp(1-Math.abs(8*p-(i+j))/.9);
      g.dot(dx+(i+.5)*sz/4,dy+(j+.5)*sz/4,4.6,P.white,prod*w,true);
    }
  }
  text(g,'D = A × B + C',1229,584,42,P.white,ra,L);
  text(g,'4 × 4 × 4   ·   64 FMA',1232,651,29,P.gold,acc,L);
  term(g,'束级运算','Warp MMA',996,792,32,P.gold,warp);
};
