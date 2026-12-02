import {P, type Painter, type Pt, LANES, BURST, STRIP, between, bracket, bus,
  clamp, grid, ink, label, line, mix, ramp, retire, strip, sub, term, ticks, wire} from './ink';

export const dram: Painter = (g,b) => {
  const end=retire(b,22), a=ramp(b,'array',50);
  term(g,b,'电容阵列 · DRAM',230,103,49,P.white,end);
  label(g,'1 bit / cell',1664,112,31,P.lightCyan,end,'right','number');
  const charge=ramp(b,'wordline',152), sense=ramp(b,'amps',85), fired=ramp(b,'fire',16);
  const xs=Array.from({length:12},(_,i)=>366+i*108);
  const ys=[218,324,430];
  for(const [j,y] of ys.entries()){
    const focus=j===0?charge:0;
    line(g,285,y,1633,y,P.blue,1.7,end*(.42+.4*a)*(j===0?1:1-.58*charge));
    if(j===0) line(g,285,y,mix(285,1633,charge),y,P.orange,3.5,end*charge);
    label(g,'WL'+sub(j),256,y,26,j===0?P.orange:P.lightCyan,end,'right');
    for(const [i,x] of xs.entries()){
      const live=focus*clamp((charge*13-i)),col=live>.45?P.orange:P.lightCyan;
      const opacity=end*(.36+.56*a)*(j===0?1:1-.66*charge);
      // One access transistor between the bitline and the two capacitor plates.
      wire(g,[[x,y+28],[x+16,y+28],[x+16,y+24],[x+38,y+24],[x+38,y+28],[x+57,y+28],[x+57,y+43]],col,opacity);
      line(g,x+27,y,x+27,y+13,col,1.6,opacity);
      line(g,x+15,y+16,x+39,y+16,col,2.5,opacity);
      line(g,x+46,y+45,x+68,y+45,col,2.7,opacity);
      line(g,x+46,y+53,x+68,y+53,col,2.7,opacity);
      line(g,x+57,y+55,x+57,y+65,col,1.8,opacity);
      g.dot(x,y+28,3,col,opacity);
    }
  }
  for(const x of xs){
    line(g,x,192,x,521,P.cyan,2,end*(.4+.5*a));
    const tri:Pt[]=[[x-13,528],[x+13,528],[x,550],[x-13,528]];
    wire(g,tri,fired>.5?P.green:P.lightCyan,end*(.5+.5*sense),2.6);
    line(g,x,552,x,570,P.green,2.5,end*(.2+.8*fired));
  }
  label(g,'读出放大器',308,505,26,P.lightCyan,end,'right');
  label(g,'Sense amps',308,558,26,P.lightCyan,end,'right');
  const read=ramp(b,'read',24);
  wire(g,[[366,570],[366,578],[1554,578],[1554,570]],P.green,end*fired,2.5);
  line(g,960,578,960,602,P.green,2.5,end*fired,true);
  bus(g,read);
  bracket(g,STRIP.x,STRIP.x+LANES*STRIP.pitch,708,13,P.green,ramp(b,'bytes'));
  label(g,'32 × FP32  =  128 B',960,775,47,P.white,ramp(b,'bytes'),'center','formula');
};

export const coalesced: Painter = (g,b) => {
  const {x,y,pitch,h}=STRIP;
  const warp=ramp(b,'warp',35), targets=ramp(b,'targets',42), issue=ramp(b,'issue',83);
  const aligned=ramp(b,'aligned',28), fused=ramp(b,'fuse',30), done=ramp(b,'efficiency',24);
  term(g,b,'合并访存 · Coalescing',x,104,48);
  label(g,'Warp',x,218,31,P.lightCyan,.25+.75*warp,'left');
  label(g,'32 lanes',x+32*pitch,218,32,P.cyan,warp,'right','number');
  for(let i=0;i<LANES;i++){
    const cx=x+(i+.5)*pitch;
    g.dot(cx,323,9,P.cyan,.22+.78*warp,true);
    const wireA=.17*warp+.83*issue;
    line(g,cx,345,cx,mix(345,y-23,issue),P.cyan,2,wireA,issue>.95);
    if(issue>0&&issue<1)g.dot(cx,mix(345,y-23,issue),4.8,P.white,1,true);
    if(ticks.some(t=>t===i)) label(g,'T'+sub(i),cx,276,27,P.white,.20+.80*warp);
  }
  // The word ribbon is identical to the outgoing DRAM readout. Temporarily
  // release its green fill, then let one controller strobe latch ALL 32 words.
  const release=ramp(b,'bytes',45),glow=1-release+.18*release+.82*fused;
  bus(g,glow);
  bracket(g,x-14*aligned,x+32*pitch+14*aligned,708,13,P.green,1);
  label(g,'32 × FP32  =  128 B',960,775,47,P.white,1-warp,'center','formula');
  if(targets>0) {
    const marks=[0,8,16,24,31];
    for(const i of marks) label(g,'['+i+']',x+(i+.5)*pitch,y+h+68,25,P.white,targets);
  }
  label(g,'1 burst',x,819,39,P.green,ramp(b,'single'),'left','number');
  label(g,'128 B / 128 B',960,819,39,P.white,fused,'center','formula');
  label(g,'100%',x+32*pitch,819,51,P.gold,done,'right','number');
};

// A magnified 32 × 32 corner of the logical 1024 × 1024 array. The lanes
// never move across a join: each continues to refer to A[lane, 0].
const tile={x:304,y:254,w:432,h:416};
const rowBox=(fold:number)=>({y:mix(tile.y,321,fold),h:mix(tile.h,277,fold)});
const ly=(i:number,fold=0)=>{const {y,h}=rowBox(fold);return y+(i+.5)*h/LANES;};
function columnTile(g:Parameters<Painter>[0], lane:number, column:number, row:number, details:number, fold=0) {
  const {x,w}=tile,{y,h}=rowBox(fold),cell=w/LANES;
  for(let i=0;i<LANES;i+=4) ink(g,[x,y+i*h/32,w,4*h/32],i%8?P.cyan:P.blue,details*.17);
  grid(g,x,y,w,h,32,32,P.blue,.89*details);
  ink(g,[x,y,w*row,h/32],P.green,.88*row*(1-column));
  ink(g,[x,y,cell,h*column],P.gold,column);
  for(let i=0;i<LANES;i++){
    const yy=ly(i,fold),on=clamp(32*lane-i);
    g.dot(x-42,yy,4.1,P.gold,on,true);
    if(i===0||i===15||i===31)label(g,'T'+sub(i),x-74,yy,26,P.gold,on,'right');
  }
}
export const columnQuestion: Painter = (g,b) => {
  const row=ramp(b,'contiguous',96),warp=ramp(b,'warp',66),col=ramp(b,'vertical',83),q=ramp(b,'question',18);
  term(g,b,'行优先 · Row-major',231,104,47);
  label(g,'1024 × 1024   /   FP32',520,188,34,P.white,.34+.66*ramp(b,'matrix'),'center','formula');
  columnTile(g,warp,col,row,1);
  label(g,'A[0:32, 0:32]',520,733,31,P.lightCyan,1,'center','formula');
  label(g,'平坦显存 · Flat HBM',970,244,39,P.white,1,'left');
  const start=977,pitch=21.5,w=pitch*LANES,yy=363;
  strip(g,start,yy,pitch,59,P.blue,i=>.18+.72*clamp(row*32-i));
  bracket(g,start,start+w,457,15,P.blue,.8);
  label(g,'A[0, 0:32]',start+w/2,303,29,P.lightCyan,row,'center','formula');
  label(g,BURST+' B',start+w/2,502,33,P.lightCyan,1,'center','number');
  label(g,'突发次数 · Bursts',970,639,34,P.white,q,'left');
  label(g,'?',1533,635,77,P.gold,q,'center','question');
  label(g,'Waste',970,716,29,P.white,ramp(b,'waste'),'left');
  label(g,'? %',1533,712,38,P.gold,ramp(b,'waste'),'center','question');
  // The shared story owns the countdown at (960, 836). The whole device rests during the hold.
};

const spaced=(n:number)=>n.toLocaleString('en-US');
export const scattered: Painter = (g,b) => {
  const answer=ramp(b,'fire',8),open=ramp(b,'separate',62),waste=ramp(b,'waste',60);
  const step=ramp(b,'stride',70), fan=ramp(b,'scatter',100), paid=ramp(b,'moved',26);
  const used=ramp(b,'useful',22), penalty=ramp(b,'penalty',26);
  const rename=ramp(b,'stride',40);
  label(g,'行优先 · Row-major',231,104,47,P.white,clamp(1-2*rename),'left');
  term(g,b,'跨行读取 · Strided load',231,104,47,P.white,clamp(2*rename-1));
  // Retain the first column and the lane positions; retire the rest of the matrix.
  columnTile(g,1,1,0,1-open,open);
  label(g,'A[0:32, 0]',349,188,33,P.gold,open,'center','formula');
  const start=874,w=352,right=start+w,y0=215,pitch=15.9,rh=11.4;
  label(g,'128 B / burst',start+w/2,157,30,P.white,open,'center','number');
  const focus=clamp(between(b,'stride','scatter')*2);
  for(let i=0;i<LANES;i++){
    const colY=ly(i,open),cy=y0+(i+.5)*pitch,theRow=clamp(32*open-i);
    const rayA=theRow*mix(.68,1,fan);
    // Unfold the actual selected column into the 32 disjoint burst windows.
    if (theRow>0) {
      const path:Pt[]=[[tile.x+tile.w/LANES+22,colY],[start-21,cy]];
      wire(g,path,P.coral,rayA,1.8);
      if(fan>0&&fan<1)g.dot(mix(path[0][0],path[1][0],fan),mix(colY,cy,fan),2.8,P.white,rayA);
    }
    const unused=mix(.8,.19,waste);
    ink(g,[start,cy-rh/2,w,rh],P.coral,unused*theRow);
    g.rect([start,cy-rh/2,w,rh],P.coral,1,.53*theRow,true);
    g.data([start,cy-rh/2,w/LANES,rh],P.white,theRow);
    if(i%2===0&&waste>0&&waste<1){
      // Unused words fall away; the white FP32 word stays in the window.
      const k=clamp((waste-.12*(i%6)/6)/.84);
      ink(g,[right+9+57*k,cy+10*k,5*(1-k),3],P.coral,Math.sin(k*Math.PI));
    }
    if(step>0&&(i===0||i===1))g.dot(tile.x+tile.w/LANES+22,colY,3.1,P.gold,step*(i===0?1:focus));
  }
  // One continuous ruled comb exposes the 32 four-byte positions in every transfer.
  for(let j=1;j<LANES;j++) line(g,start+j*w/LANES,y0+2,start+j*w/LANES,y0+32*pitch-2,P.bg,1,open);
  const braces=step;
  label(g,'Δaddr = 1,024 × 4 B',523,735,28,P.lightCyan,braces,'center','formula');
  label(g,'= 4,096 B',523,791,33,P.gold,braces,'center','formula');
  label(g,'32 bursts',1385,211,48,P.coral,answer,'left','number');
  label(g,'4 B used / burst',1332,344,31,P.white,waste,'left','number');
  label(g,'96.9% wasted',1332,405,35,P.coral,waste,'left','number');
  label(g,'128 B used',1332,516,39,P.white,used,'left','number');
  label(g,spaced(LANES*BURST)+' B moved',1332,582,38,P.lightCyan,paid,'left','number');
  label(g,'32×',1332,704,76,P.gold,penalty,'left','number');
  label(g,'traffic',1514,716,32,P.gold,penalty,'left');
  bracket(g,start,right,754,14,P.coral,open);
  label(g,'4 B + 124 B',start+w/2,807,30,P.white,waste,'center','formula');
};
