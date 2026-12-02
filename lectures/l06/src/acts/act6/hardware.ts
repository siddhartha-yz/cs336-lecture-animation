import {type Painter, type Point, P, cue, mix, label, term, code, span, arrow, travel, check} from './ink';

const deltas=[16,8,4,2,1] as const;
const laneX=(lane:number)=>331+lane*27+Math.floor(lane/4)*9;

export const butterfly: Painter = (g,b) => {
  term(g,'束内归约','Warp reduction',167,101,38,P.white);
  code(g,'shfl.sync.bfly.b32',1280,102,31,P.lightCyan,cue(b,'bfly'));
  const warp=cue(b,'warp',42), top=257, dy=86;
  const times=['shfl','exchange','direct','across','hops'] as const;
  const labels=['0–3','4–7','8–11','12–15','16–19','20–23','24–27','28–31'];
  for(let group=0;group<8;group++){
    const x=laneX(group*4)-9, w=99;
    g.rect([x,top-18,w,36],P.blue,1.5,.38+.62*warp,true);
    label(g,labels[group],x+w/2,201,23,P.white,.42+.58*warp,'center');
  }
  label(g,'lane',256,201,25,P.white,.8,'right');
  for(let h=0;h<6;h++){
    for(let j=0;j<32;j++)g.dot(laneX(j),top+dy*h,h===0?4.5:3.0,
      j===0?P.gold:P.lightCyan,h===0?.88:.27,true);
  }
  for(let s=0;s<5;s++){
    const d=deltas[s], yt=top+s*dy, yb=yt+dy, t=cue(b,times[s],38);
    const selected=t*(s===4?1:1-cue(b,times[s+1],25));
    label(g,'xor '+d,254,yt+dy/2,28,P.lightCyan,.25+.75*t,'right');
    // Show all 32 registers in eight quartets; draw a representative subset
    // of partner wires, always j <-> j XOR d (never wrap an 8-lane sketch).
    for(let j=0;j<32;j++){
      if(j&d || (d>=4?j%4!==0:j%4!==0 && j%4!==1))continue;
      const k=j^d, x=laneX(j), X=laneX(k);
      const strong=j===0, a=(strong?.22:.13)+t*(strong?.64:.20);
      const col=strong?P.gold:P.lightCyan;
      for(const [from,to] of [[x,X],[X,x]]){
        const pts:Point[]=[[from,yt+8],[to,yb-8]];
        g.path(pts,col,strong?2.7:1.4,a,true);
        if(strong)travel(g,pts,t,col,1,6);
      }
    }
    g.dot(laneX(0),yb,5.5,P.gold,selected,true);
  }
  label(g,'peer = v[j ⊕ Δ]',331,780,39,P.lightCyan,cue(b,'bfly'));
  label(g,'log₂(32) = 5',874,780,40,P.gold,cue(b,'hops'));

  const gather=cue(b,'gather',70), shared=cue(b,'shared',30);
  const handoff:Point[]=[[laneX(0),top+dy*5+13],[laneX(0),721],[1281,721],[1281,625],[1313,625]];
  g.path(handoff,P.gold,1.8,.7*gather,true);
  travel(g,handoff,cue(b,'gather',88),P.gold);
  term(g,'跨束','Inter-warp',1334,202,27,P.gold,.42+.58*gather);
  code(g,'Shared Memory',1517,307,26,P.gold,.35+.65*shared,'center');
  const srcX=(j:number)=>1366+j*98, dstX=(j:number)=>1454+j*43;
  for(let j=0;j<4;j++){
    const x=srcX(j), X=dstX(j), yy=598;
    g.glass([x-33,yy,66,55],P.blue,.35+.65*gather);
    label(g,'w'+['₀','₁','₂','₃'][j],x,yy+28,27,P.white,.4+.6*gather,'center');
    g.rect([X-17,352,34,33],P.gold,2,.31+.69*gather,true);
    const pts:Point[]=[[x,yy-17],[x,539],[X,430],[X,401]];
    g.path(pts,P.gold,2,.18+.64*gather,true);
    travel(g,pts,cue(b,'gather',143,j*6),P.gold,1,6);
    g.data([X-12,357,24,23],P.gold,shared);
  }
  code(g,'axis=0',1518,735,35,P.green,cue(b,'axis'),'center');
};

export const columns: Painter = (g,b) => {
  const col=cue(b,'column',49), stride=cue(b,'stride',46), penalty=cue(b,'penalty',38);
  const tile=cue(b,'tile',67), chip=cue(b,'shared',55), reduce=cue(b,'reduce',52);
  const mx=217, my=247, sx=83, sy=53, n=8, m=6, selected=2;
  term(g,'逻辑矩阵','Change the axis',182,124,34,P.white);
  for(let r=0;r<m;r++)for(let c=0;c<n;c++){
    const isRow=r===2, isCol=c===selected;
    const rowA=(1-col)*(isRow?1:.20);
    const colA=col*(isCol?1:.18);
    const area:[number,number,number,number]=[mx+c*sx,my+r*sy,sx-7,sy-7];
    g.data(area,isCol?P.lightCyan:P.blue,mix(rowA+colA,.18,tile));
    if(r<4)g.data(area,isCol?P.lightCyan:P.green,cue(b,'tile',46,r*6+c*1.4));
  }
  label(g,'j',mx+(selected+.45)*sx,199,34,P.gold,col,'center');
  const dest=my+m*sy+10;
  arrow(g,mx-29,my+9,mx-29,dest,P.gold,col);
  travel(g,[[mx-29,my+9],[mx-29,dest]],cue(b,'vertical',62),P.gold);
  code(g,'p = x_ptr + j * col_stride',182,681,30,P.white,cue(b,'block'));
  code(g,'p + row_offsets * x_row_stride',182,752,30,P.lightCyan,stride);
  check(g,826,752,stride);

  const x=1094, y0=233, cellW=74, rowH=70;
  term(g,'缓存行','HBM transactions',1055,125,33,P.white);
  code(g,'8 FP32 / 32 B',x,187,24,P.lightCyan,1);
  for(let r=0;r<4;r++){
    const y=y0+r*rowH;
    g.rect([x-5,y-4,cellW*8+7,50],P.white,1.25,.46,true);
    for(let c=0;c<8;c++){
      const critical=c===selected;
      const a=critical?mix(.38,1,penalty):.18;
      const box:[number,number,number,number]=[x+c*cellW,y,cellW-3,42];
      g.data(box,critical?P.coral:P.blue,a*(1-tile));
      g.data(box,P.green,cue(b,'tile',46,r*6+c*1.4));
      if(critical)g.rect([x+c*cellW+3,y+4,cellW-9,34],P.white,1.4,col*(1-tile));
    }
  }
  const toChip=cue(b,'tile',44);
  arrow(g,x+105,523,x+105,584,P.green,toChip);
  code(g,'BLOCK_M × BLOCK_N',x+148,550,25,P.green,toChip);
  const tx=x+3,ty=620;
  for(let r=0;r<4;r++)for(let c=0;c<8;c++)
    g.data([tx+c*38,ty+r*27,34,24],c===selected?P.lightCyan:P.green,.15+.85*chip);
  term(g,'片上','Shared memory',tx,777,26,P.green,chip);
  span(g,tx+selected*38-2,tx+(selected+1)*38-3,ty+4*27+9,-7,P.gold,reduce);
  for(let c=0;c<8;c++){
    const xx=tx+c*38+17;
    g.line([xx,ty+5,xx,ty+99],P.white,2.2,reduce*.96,true);
  }
  code(g,'max / sum',1457,659,27,P.gold,reduce);
  code(g,'axis=0',1457,712,27,P.white,reduce);
};

const K=1024, lengths=[2*K,8*K,64*K,128*K];
export const capacity: Painter = (g,b) => {
  const eight=cue(b,'eight',39), large=cue(b,'large',55), huge=cue(b,'huge',66);
  const stage=eight+large+huge, stops=[cue(b,'small',14),eight,large,huge];
  const N=Math.round(lengths[0]+stops.slice(1).reduce((a,t,i)=>a+(lengths[i+1]-lengths[i])*t,0));
  const size=N*4/K, x=236, w=1432, pos=(v:number)=>x+w*v/512;
  const y=375, h=70, fit=cue(b,'fit',65), hw=cue(b,'sram',45);
  const alarm=cue(b,'cliff',23), tile=cue(b,'tile',52);
  term(g,'单行容量','FP32 footprint',181,108,37,P.white);
  code(g,'BLOCK_SIZE = next_power_of_2(N)',181,177,30,P.lightCyan,cue(b,'width'));
  const displayNumber=(n:number)=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');
  label(g,'N = '+displayNumber(N),1737,110,48,P.white,cue(b,'small'),'right');
  label(g,'4 B × N',1737,180,34,P.white,.55+.45*cue(b,'bytes'),'right');
  // A100 allocatable shared and H100 combined L1/shared are different budgets.
  // This is a row-footprint comparison, not a measured launch-error threshold.
  const low=pos(164), high=pos(256);
  span(g,low,high,295,13,P.gold,hw);
  label(g,'164 KiB',low-20,256,30,P.gold,hw,'right');
  label(g,'256 KiB',high+20,256,30,P.gold,hw);
  label(g,'A100 · shared',low-20,299,23,P.white,hw,'right');
  label(g,'H100 · L1 + shared',high+20,299,23,P.white,hw);
  for(const limit of [low,high]){
    g.line([limit,317,limit,y-16],P.gold,2.6,hw,false,true,true);
    g.line([limit,y+h+10,limit,488],P.gold,2.6,hw,false,true,true);
  }
  g.rect([x,y,w,h],P.white,1.4,.4,true);
  const bar=w*size/512;
  g.data([x,y,bar,h],P.orange,1);
  if(tile>0){
    g.data([x,y,bar/4,h],P.green,tile);
    for(let i=1;i<4;i++)g.line([x+i*bar/4,y,x+i*bar/4,y+h],P.bg,7,tile);
  }
  g.line([x,500,x+w+29,500],P.white,1.7,.8,true,true);
  [0,128,256,384,512].forEach((v)=>{
    g.line([pos(v),500,pos(v),510],P.white,1.5,.8);
    label(g,String(v),pos(v),544,25,P.white,.92,'center');
  });
  label(g,'KiB',x+w+56,544,25,P.white,1);
  const atRest=stops.slice(1).every(t=>t===0||t===1);
  label(g,(atRest?String(size):'≈ '+size.toFixed(0))+' KiB',x,248,47,P.orange,fit);
  code(g,'Out of resources',1702,610,34,P.coral,alarm*(1-tile),'right');
  const xEnd=pos(128);
  g.data([x,590,xEnd-x,32],P.green,tile);
  label(g,'128 KiB',xEnd+24,605,30,P.green,tile);
  term(g,'分块','Tiling',1702,612,38,P.green,tile,'right');
  const rail0=x, rail1=x+w, step=(rail1-rail0)/3;
  label(g,'N',x-48,720,34,P.lightCyan);
  g.line([rail0,720,rail1,720],P.lightCyan,2,.85,false,true);
  lengths.forEach((v,i)=>{
    const at=rail0+step*i, sel=1-Math.min(1,Math.abs(i-stage));
    g.line([at,710,at,730],P.lightCyan,2.3,.85);
    label(g,displayNumber(v),at,779,32,sel>.5?P.gold:P.white,.70+.30*sel,'center');
    label(g,String(v*4/K)+' KiB',at,834,25,P.lightCyan,stops[i],'center');
  });
  const knob=rail0+step*stage;
  g.dot(knob,720,12,P.gold,.95,true);
};
