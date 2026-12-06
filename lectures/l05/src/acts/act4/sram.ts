import {P, type Painter, type Stage, type Pt, LANES, STRIP, between, clamp, ease, grid,
  ink, label, line, mix, ramp, sub, term, ticks, wire} from './ink';

const tileX=322, cacheX=1130, tileY=255, side=432, word=side/LANES;
export const corner: Painter = (g,b) => {
  const transpose=ramp(b,'transpose',46),stage=ramp(b,'stage',60);
  const copy=between(b,'load','turn')*32, stored=Math.floor(copy), phase=copy-stored;
  const turn=ramp(b,'turn',56), column=ramp(b,'column',106);
  term(g,b,'片上转弯 · Turning the corner',219,103,45);
  const old=1-stage,depart=clamp(1-2*stage),arrive=clamp(2*stage-1);
  const leftTitle=stage>.5?'HBM':'A', rightTitle=stage>.5?'共享内存 · Shared SRAM':transpose>.5?'Bᵀ':'B';
  const swapA=1-4*stage*(1-stage),swapB=stage>0?swapA:1-4*transpose*(1-transpose);
  label(g,leftTitle,tileX+side/2,185,38,P.lightCyan,swapA);
  label(g,rightTitle,cacheX+side/2,185,38,stage>.5?P.purple:P.gold,swapB);
  grid(g,tileX,tileY,side,side,32,32,P.blue,.9);
  grid(g,cacheX,tileY,side,side,32,32,stage>.5?P.purple:P.gold,.9);
  // The SAME logical vector B[:, j] becomes a physical row if B is stored transposed.
  ink(g,[tileX,tileY+9*word,side,word],P.lightCyan,(.36+.64*ramp(b,'left'))*old);
  ink(g,[cacheX+13*word,tileY,word,side],P.gold,(.36+.64*ramp(b,'right'))*(1-transpose)*old);
  ink(g,[cacheX,tileY+13*word,side,word],P.gold,transpose*old);
  label(g,'A[i, :]',tileX+side/2,756,36,P.lightCyan,depart,'center','formula');
  label(g,'B[:, j]',cacheX+side/2,756,36,P.gold,clamp(1-2*transpose)*depart,'center','formula');
  g.tex('B^\\top[j, :]',cacheX+side/2,756,33,'formula',{color:P.gold,a:clamp(2*transpose-1)*depart});
  // Each iteration is one aligned 128-byte row, never a 1024-word DRAM column.
  if(stage>0){
    const h=stored*word;
    ink(g,[tileX,tileY,side,h],P.blue,.17*stage);
    ink(g,[cacheX,tileY,side,h],P.purple,.38*stage);
    const r=Math.min(31,stored),cy=tileY+(r+.5)*word;
    if(stored<32){
      ink(g,[tileX,tileY+r*word,side,word],P.lightCyan,stage);
      line(g,tileX+side+22,cy,cacheX-22,cy,P.blue,2,stage,true);
      const block=94,px=mix(tileX+side+24, cacheX-24-block,phase);
      for(let i=0;i<32;i++) ink(g,[px+i*block/32,cy-6,block/32-1,12],P.lightCyan,stage);
    }
    // The trace turns *inside* SRAM. The following shot opens the bank layout.
    const c=13,cx=cacheX+(c+.5)*word;
    ink(g,[cacheX,tileY,c*word*turn,word],P.gold,turn);
    ink(g,[cx-word/2,tileY,word,side*column],P.gold,turn);
    if(column>0&&column<1)g.dot(cx,tileY+side*column,6,P.white);
    label(g,'32 × 32  ·  FP32',tileX+side/2,756,36,P.white,arrive,'center','formula');
    label(g,stored+' / 32 rows',940,815,27,P.lightCyan,stage*(1-turn),'center','number');
    label(g,'128 B / row',cacheX+side/2,756,34,P.purple,arrive*(1-turn),'center','number');
    label(g,'tile[:, j]',cacheX+side/2,756,36,P.gold,column,'center','formula');
  }
};

const bankX=(i:number)=>STRIP.x+(i+.5)*STRIP.pitch;
export const banks: Painter = (g,b) => {
  const lanes=ramp(b,'lanes',34),partition=ramp(b,'partition',64),mod=ramp(b,'interleave',28);
  const parallel=ramp(b,'parallel',54),different=ramp(b,'distinct',20);
  const cast=ramp(b,'broadcast',27),deliver=ramp(b,'deliver',48);
  term(g,b,'存储体 · Shared memory banks',219,102,47);
  g.tex('\\operatorname{bank}(w) = w \\bmod 32',1670,112,30,'formula',{color:P.purple,a:ramp(b,'mod'),align:'right',write:ramp(b,'mod')});
  const tx=STRIP.x, pitch=STRIP.pitch, top=401, bot=661;
  const w=Math.min(63,Math.floor(between(b,'interleave','parallel')*64));
  const mapOn=mod*(1-parallel), aRow=parallel*(1-cast);
  for(let i=0;i<32;i++){
    const x=bankX(i),l=x-pitch/2+3,ww=pitch-6;
    // Four physical words in the same bank have indices i, 32+i, 64+i, 96+i.
    const dim=mix(1,.2,cast*(i===0?0:1));
    g.glass([l,top,ww,bot-top],P.blue,(.38+.62*partition)*dim);
    for(let k=1;k<4;k++) line(g,l+2,top+k*65,l+ww-2,top+k*65,P.lightCyan,1.3,.52*dim);
    if(mapOn>0&&i===w%32)ink(g,[l+2,top+Math.floor(w/32)*65+3,ww-4,59],P.gold,mapOn);
    ink(g,[l+2,top+3,ww-4,59],P.green,aRow);
    if(i===0)ink(g,[l+2,top+3,ww-4,59],P.gold,cast);
    g.dot(x,233,8,cast>.5?P.gold:P.lightCyan,.35+.65*lanes,true);
    if(ticks.some(k=>k===i)) {
      label(g,'T'+sub(i),x,187,26,P.white,.3+.7*lanes);
      label(g,String(i),x,710,29,P.white,dim);
    }
    line(g,x,top-22,x,259,P.green,2.2,aRow,true);
    if(parallel>0&&parallel<1)g.dot(x,mix(top-23,260,parallel),4,P.white);
    // Broadcast: one electrical read, then a fan-out bus serving every lane.
    line(g,x,309,x,258,P.gold,2,cast, true);
    if(deliver>0&&deliver<1)g.dot(x,mix(309,258,deliver),4.2,P.white);
  }
  line(g,bankX(0),top-22,bankX(0),309,P.gold,3,cast);
  line(g,bankX(0),309,bankX(31),309,P.gold,3,cast);
  const before=(1-cast);
  label(g,'4 B / word',tx,807,31,P.lightCyan,ramp(b,'word'),'left','number');
  label(g,'Bank',tx-38,710,26,P.lightCyan,1,'right');
  label(g,'w = '+w+'   →   Bank '+(w%32),960,800,34,P.gold,mapOn,'center','formula');
  label(g,'32 banks',960,800,39,P.green,different*clamp(1-2*cast),'center','number');
  label(g,'同址广播 · Broadcast',960,800,37,P.gold,clamp(2*cast-1),'center');
  label(g,'1 cycle',1664,807,43,P.green,Math.max(different*before,ramp(b,'one')),'right','number');
};

// Unroll COLUMN-ZERO addresses into lane order (upper rail), then apply modulo
// 32 to route each one to the lower rail. The extra cell changes the stride,
// not the number of active lanes or the number of physical banks.
function routingPanel(g:Stage, left:number, span:number, stride:32|33,
  a:number, column:number, howMany:number, routing:number, cycles:number, padding:number, ordinal:number) {
  if(a<=0)return;
  const padded=stride===33,c=padded?P.green:P.coral, dx=span/32;
  const xx=(i:number)=>left+(i+.5)*dx;
  const tileLeft=left+14,ty=189,tw=144,th=144;
  grid(g,tileLeft,ty,tw,th,32,32,P.purple,.68*a);
  ink(g,[tileLeft,ty,tw/32,th],P.gold,a*column);
  if(padded){
    // White, EMPTY cells: no additional FP32 input is introduced.
    const padW=tw/32;
    g.rect([tileLeft+tw,ty,padW,th],P.white,1.4,a*padding,true);
    for(let i=1;i<32;i++)line(g,tileLeft+tw,ty+i*th/32,tileLeft+tw+padW,ty+i*th/32,P.white,1,a*padding);
  }
  const sx=left+220;
  label(g,'32 × '+stride,sx,213,44,P.white,a,'left','number');
  label(g,padded?'+1 padding':'FP32',sx,276,30,padded?P.green:P.lightCyan,a,'left');
  const examples=a*clamp(howMany-1);
  label(g,padded?'0, 33, 66, …':'0, 32, 64, …',left+span,226,30,P.white,examples,'right','formula');
  label(g,padded?'33r mod 32 = r':'32r mod 32 = 0',left+span,288,29,c,examples,'right','formula');
  const wordRail=442, bankRail=660;
  label(g,'w = '+stride+'r',left,366,30,P.white,a,'left','formula');
  label(g,'r = 0 … 31',left+span,366,27,P.lightCyan,a,'right','formula');
  for(let i=0;i<32;i++){
    const x=xx(i),bn=(i*stride)%32,bx=xx(bn), level=clamp(howMany-i);
    const live=level*routing;
    g.dot(x,wordRail,5.1,P.gold,a*(.22+.78*level),true);
    g.rect([x-dx*.38,bankRail,dx*.76,37],P.blue,1.3,a*.78,true);
    if((padded||i===0)&&routing>0){
      ink(g,[x-dx*.38,bankRail,dx*.76,37],c,a*routing*(padded?level:1)*.88);
    }
    if(live>0){
      const points:Pt[]=[[x,wordRail+13],[x,wordRail+35],[bx,bankRail-23]];
      wire(g,points,c,a*live*(padded?.9:.68),padded?2.5:1.8);
      // One red request advances per SRAM round. Padded requests arrive together.
      const hot=padded?padding:(ordinal===i?1:0);
      if(hot>0&&cycles>0)g.dot(bx,bankRail-21,4.5,padded?P.white:P.gold,a*hot*cycles);
    }
  }
  for(const j of [0,1,31]){
    // At narrow scale word 0 and word 32 are too close to label on one line.
    if(j!==1)label(g,String(j*stride),xx(j),409,22,P.white,a*column,'center','number');
  }
  label(g,'Bank 0',left,735,26,padded?P.green:P.coral,a,'left','number');
  label(g,'Bank 31',left+span,735,26,P.lightCyan,a,'right','number');
  label(g,padded?'1 cycle':'32 cycles',left+span/2,804,49,c,a*cycles,'center','number');
}
export const padding: Painter = (g,b) => {
  term(g,b,'存储体冲突 · Bank conflicts',218,98,47);
  const col=ramp(b,'column',35),z=ramp(b,'zero',22),one=ramp(b,'one',22);
  const hit=ramp(b,'collide',80), split=ease(between(b,'fix','pad'));
  const on=ramp(b,'pad',35), shift=ramp(b,'shift',94);
  const count=z+one+30*hit, mapped=ramp(b,'zero',26);
  const left=mix(360,202,split),span=mix(1200,680,split);
  const cyc=ramp(b,'cycles',18),current=Math.min(31,Math.floor(32*between(b,'queue','fix')));
  routingPanel(g,left,span,32,1,col,count,mapped,cyc,0,current);
  routingPanel(g,1038,680,33,on,1,32*shift,shift,ramp(b,'free',12),on,0);
  // In each physical cycle only one of the waiting words leaves bank 0.
  const q=ramp(b,'queue',23)*(1-split);
  if(q>0){
    const x=left+span/2-160;
    for(let i=0;i<32;i++){
      const box:[number,number,number,number]=[x+i*10,713,7,10];
      if(i<current)g.rect(box,P.coral,1,q*.6,true);
      else ink(g,box,i===current?P.gold:P.coral,q);
    }
  }
};
