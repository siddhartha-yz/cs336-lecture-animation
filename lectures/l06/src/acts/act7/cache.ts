import {P, clamp, ease, on, span, context, term, formula, code, line, grid, slab, wire, packet, bracket, type Painter, type Stage, type XY} from './ink';

// A on the left and B above C: projecting an output footprint onto its
// row/column axes gives exactly the unique inputs, including all 9 K tiles.
const depth=9, pitch=24, side=depth*pitch, yB=160,yC=437;
type Footprint={m:number;n:number;out:number;aRows:number;bCols:number;showA:number;showB:number;answer:number};
function operands(g:Stage,j:number,s:Footprint,showShape:number,ask:number){
  const xA=229+825*j,xC=xA+302,bInk=j?P.green:P.coral;
  const rows=Math.round(s.m),cols=Math.round(s.n);
  const shape=j?'3 × 3':'1 × 9';
  formula(g,shape,xA+side/2,222,61,P.gold,context(showShape));
  formula(g,j?'Grouped':'Row-major',xA+side/2,294,38,P.white);
  code(g,'B',xC+side+24,yB+side/2,28,P.purple);
  code(g,'A',xA+side/2,yC-39,28,P.lightCyan,1,'center');
  code(g,'C',xC+side+24,yC+side/2,28,P.gold);
  grid(g,[xA,yC,side,side],depth,depth,P.lightCyan,.18);
  grid(g,[xC,yB,side,side],depth,depth,P.purple,.18);
  grid(g,[xC,yC,side,side],depth,depth,P.gold,.18);
  // Fill whole input tiles in launch order, never fractions of a tile.
  for(let r=0;r<rows;r++){
    const count=clamp(s.aRows-r)*depth;
    for(let k=0;k<depth;k++)
      if(count>k)g.data([xA+k*pitch,yC+r*pitch,pitch,pitch],P.lightCyan,ease(count-k));
  }
  for(let c=0;c<cols;c++){
    const count=clamp(s.bCols-c)*depth;
    for(let k=0;k<depth;k++)
      if(count>k)g.data([xC+c*pitch,yB+k*pitch,pitch,pitch],bInk,ease(count-k));
  }
  // Column-first inside one super-group, row-first across the long strip.
  for(let h=0;h<rows*cols;h++){
    const c=j?Math.floor(h/rows):h,r=j?h%rows:0, lit=ease(s.out*9-h);
    if(lit>0)g.data([xC+c*pitch,yC+r*pitch,pitch,pitch],P.gold,lit);
  }
  const aPos=xA+side+23, bPos=yB+side+26;
  for(let m=0;m<rows;m++){
    const y=yC+(m+.5)*pitch;
    line(g,aPos,y,xC-22,y,P.lightCyan,s.showA*.85,1.7,true);
  }
  for(let n=0;n<cols;n++){
    const x=xC+(n+.5)*pitch;
    line(g,x,bPos,x,yC-21,bInk,s.showB*.85,1.7,true);
  }
  const mid=xA+255;
  // Only unfilled counters are visible during contemplation. The two input
  // matrix outlines and all nine lit outputs persist into the answer.
  formula(g,'A + B = ?',mid,727,49,P.white,ask*(1-Math.max(s.showA,s.showB)));
  if(s.showA>0){
    const values=[depth*rows,depth*cols,depth*(rows+cols)];
    const offsets=[-170,0,193];
    formula(g,String(values[0]),mid+offsets[0],727,56,P.lightCyan,s.showA);
    formula(g,'+',mid-91,727,38,P.white,s.showB);
    formula(g,String(values[1]),mid+offsets[1],727,56,bInk,s.showB);
    formula(g,'=',mid+91,727,38,P.white,s.answer);
    formula(g,String(values[2]),mid+offsets[2],727,68,P.gold,s.answer);
  }
  formula(g,'HBM → L2',mid,791,27,P.white,ask*.8*(1-s.answer));
}

function heading(g:Stage,k:number){
  term(g,'共享缓存','Chip-wide L2',225,90,37);
  formula(g,'K = 9 tiles',1605,90,35,P.white,k,'right');
}
export const orderQuestion:Painter=(g,b)=>{
  const k=on(b,'depth',10),r=on(b,'row',48),gr=on(b,'group',48),ask=on(b,'ask',18);
  // First follow one request to the chip-wide cache. Only then unfold
  // the puzzle; neither input footprint nor its count has been given away.
  const puzzle=on(b,'puzzle',55),overview=1-puzzle;
  heading(g,k);
  if(overview>0){
    const base=g.items.length;
    slab(g,255,442,282,107,'HBM',P.lightCyan,1,39);
    slab(g,734,411,317,169,'L2',P.gold,1,66);
    const trunk:XY[]=[[561,496],[708,496]];
    line(g,...trunk[0],...trunk[1],P.lightCyan,1,2.6,true);
    packet(g,trunk,on(b,'order',66),P.lightCyan,1,21);
    for(let sm=0;sm<3;sm++){
      const yy=255+sm*215;
      slab(g,1413,yy-44,235,88,'SM '+sm,P.green,1,32);
      const path:XY[]=[[1073,496],[1152,496],[1264,yy],[1388,yy]];
      wire(g,path,P.gold,context(on(b,'order')),2);
      packet(g,path,on(b,'cache',54,sm*9),P.gold,1,15);
    }
    for(let i=base;i<g.items.length;i++)g.items[i].a*=overview;
  }
  const from=g.items.length;
  for(let j=0;j<2;j++)operands(g,j,{m:j?3:1,n:j?3:9,out:j?gr:r,aRows:0,bCols:0,showA:0,showB:0,answer:0},j?gr:r,ask);
  const measure=on(b,'k',17)*(1-on(b,'row',28));
  for(let j=0;j<2;j++){
    const x=229+j*825;
    bracket(g,x,x+side,yC+side+31,10,P.lightCyan,measure);
    formula(g,'K',x+side/2,yC+side+71,27,P.lightCyan,measure);
    const kPos=span(b,'depth','c')*8*pitch;
    g.rect([x+kPos,yC,pitch,side],P.lightCyan,2,measure,true);
    g.rect([x+302,yB+kPos,side,pitch],P.purple,2,measure,true);
  }
  const issue=on(b,'nine',20)*(1-on(b,'group',35));
  code(g,'C',815,784,27,P.gold,issue);
  grid(g,[859,769,247,31],9,1,P.gold,issue);
  for(let i=from;i<g.items.length;i++)g.items[i].a*=puzzle;
  // story.ts adds the only countdown at (960,836) on the post-speech clock.
};

export const orderReveal:Painter=(g,b)=>{
  heading(g,1);
  const r=on(b,'nine',12),bc=on(b,'eightyOne',10),gA=on(b,'a27',12),gB=on(b,'b27',12);
  operands(g,0,{m:1,n:9,out:1,aRows:span(b,'row','nine'),bCols:9*span(b,'cols','eightyOne'),
    showA:r,showB:bc,answer:on(b,'ninety',9)},1,1);
  operands(g,1,{m:3,n:3,out:1,aRows:3*span(b,'threeRows','a27'),bCols:3*span(b,'threeCols','b27'),
    showA:gA,showB:gB,answer:on(b,'fiftyFour',9)},1,1);
  // Normalize to the same 90-tile ledger: only the saved 36 tiles recede.
  const group=on(b,'swizzle',28),saving=on(b,'forty',9);
  code(g,'GROUP_SIZE_M = 3',231,819,29,P.green,group);
  const x=890,y=805,w=340,rTotal=9*(1+9),gTotal=9*(3+3);
  if(group>0){
    g.rect([x,y,w,23],P.white,1.5,group,true);
    g.data([x,y,w*gTotal/rTotal,23],P.green,group);
    g.data([x+w*gTotal/rTotal,y,w*(rTotal-gTotal)/rTotal,23],P.coral,group*(1-.82*saving));
  }
  formula(g,'−'+Math.round(100*(1-gTotal/rTotal))+'% HBM reads',1450,817,41,P.gold,saving);
};
