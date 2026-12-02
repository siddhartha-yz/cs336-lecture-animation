import {Stage, Clock, P, clamp, ease, mix, on, between, swapOut, swapIn, txt, anchor, fraction, mesh, bracket, line, dimFrom, tail, type XY} from './ink';

const indices=['₁','₂','₃','₄','₅','₆','₇','₈','₉'];
const start=325, stride=98, cw=85;
function cacheBank(g:Stage,x:number,y:number,w:number,h:number,count:number,active:number,a:number){
  const n=9,pitch=w/n;
  for(let j=0;j<n;j++){
    const box:[number,number,number,number]=[x+j*pitch,y,pitch-4,h];
    const filled=clamp(count-j);
    g.rect(box,P.blue,1.4,a*.36);
    g.rect([box[0],y+h+9,box[2],h],P.lightCyan,1.4,a*.36);
    if(filled<=0) continue;
    const ink=a*filled, hot=clamp(1-Math.abs(j-active));
    g.data(box,P.blue,ink);
    g.data([box[0],y+h+9,box[2],h],P.lightCyan,ink);
    if(hot>0) g.rect([box[0]-2,y-4,box[2]+4,2*h+17],P.gold,3,ink*hot);
  }
}
export function decode(g:Stage,b:Clock){
  const q=on(b,'query',35), store=on(b,'store',38);
  // Emissions are sequential. Each new output becomes the input to the following step.
  const active=2+on(b,'one',22)+on(b,'next',22)+on(b,'again',30)+on(b,'reuse',30)
    +on(b,'cache',34)+on(b,'newest',38);
  const headX=start+active*stride+cw/2;
  anchor(g,'逐词生成','Autoregressive decode',224,119,44,1,'left');
  txt(g,'xₜ → xₜ₊₁',1630,119,42,P.gold,1,'right','formula');
  const tokenY=271;
  for(let j=0;j<9;j++){
    const x=start+j*stride, u=clamp(active-j+1), now=clamp(1-Math.abs(j-active));
    g.rect([x,tokenY,cw,66],P.axis,1.5,.68);
    g.glass([x,tokenY,cw,66],P.blue,u*(1-now)*.68);
    g.glass([x,tokenY,cw,66],P.gold,u*now);
    txt(g,'x'+indices[j],x+cw/2,tokenY+32,31,P.white,u,'center','formula');
    if(j<8)g.line([x+cw+1,tokenY+33,x+stride-2,tokenY+33],P.gold,2,.18+.82*clamp(active-j),true);
  }
  // At the last visible step the feedback path still lands on an actual pending slot.
  const pending=clamp(active-7);
  g.rect([start+9*stride,tokenY,cw,66],P.gold,1.6,pending,true,true);
  txt(g,'…',start+9*stride+cw/2,tokenY+31,28,P.gold,pending);
  const arc:XY[]=[[headX,tokenY-5],[headX,218],[headX+stride,218],[headX+stride,tokenY-7]];
  g.path(arc,P.gold,2.6,1,true);
  line(g,headX+stride,247,headX+stride,tokenY-7,P.gold,2.4,1,true);
  txt(g,'1 token',headX+stride/2,185,24,P.gold);
  // Only the newest query is live. The old K,V columns stay at fixed addresses.
  const bankY=511, count=mix(3,active+1,store);
  const queryAlpha=.24+.76*store;
  line(g,headX,351,headX,408,P.gold,2,queryAlpha,true);
  txt(g,'qₜ',headX,443,39,P.gold,queryAlpha,'center','formula');
  line(g,headX,470,headX,497,P.gold,2,queryAlpha,true);
  txt(g,'K',268,bankY+28,45,P.blue);
  txt(g,'V',268,bankY+94,45,P.lightCyan);
  const scan=between(b,'newest','query')*Math.max(1,count-1);
  // Clear the token rail but keep the actual cached columns for the next camera position.
  dimFrom(g,0,tail(b));
  cacheBank(g,start,bankY,9*stride-8,55,count,scan,.42+.58*store);
  const afterBank=g.items.length;
  bracket(g,start,677,9*stride-12,P.lightCyan);
  anchor(g,'历史键值','KV cache',start+4.5*stride,739,39,.40+.60*store);
  const px=1430,py=326,sz=24;
  txt(g,'Attention',1514,239,36,P.white);
  for(let r=0;r<8;r++){
    g.data([px,py+r*sz,(r+1)*sz-2,sz-3],P.blue,.20);
  }
  const lastR=py+8*sz;
  g.rect([px,lastR,9*sz-2,sz-3],P.gold,1.6,.4+.6*store);
  if(q>0)g.data([px,lastR,(9*sz-2)*q,sz-3],P.gold,q);
  const reuse=on(b,'reuse',28), newest=on(b,'newest',26);
  const saving=swapIn(reuse)*swapOut(newest), queryLabel=swapOut(reuse)+swapIn(newest);
  anchor(g,'免去重算','QK pairs',1514,612,28,saving);
  txt(g,'O(N³) → O(N²)',1514,693,38,P.lightCyan,saving,'center','formula');
  txt(g,'qₜ Kᵀ',1514,612,46,P.gold,(.35+.65*q)*queryLabel,'center','formula');
  txt(g,'softmax(qₜ Kᵀ/√k) V',1514,702,30,P.white,q,'center','formula');
  dimFrom(g,afterBank,tail(b));
}
const ledgerX=264, ledgerY=374, pitchX=42,pitchY=26, rows=12;
function stepCount(b:Clock){return 2+10*between(b,'step','square');}
function tally(g:Stage,b:Clock){
  // Read progress is shared by the two physical banks and the accumulated ledger.
  const steps=stepCount(b), reread=on(b,'read',65), weights=on(b,'weights',40);
  for(let i=0;i<rows;i++){
    const y=ledgerY+i*pitchY, progress=clamp(steps-i), r=(i+1)*pitchX-3;
    g.rect([ledgerX,y,r,20],P.axis,1,.34);
    g.rect([ledgerX+548,y,190,20],P.axis,1,.34);
    if(progress>.005){
      g.data([ledgerX,y,r*progress,20],P.blue,1-.82*reread);
      g.data([ledgerX,y,r*progress,20],P.coral,reread);
      g.data([ledgerX+548,y,190*progress,20],P.coral,.25+.75*weights);
    }
  }
  const endY=ledgerY+clamp((steps-1)/11)*11*pitchY+10;
  line(g,223,ledgerY,223,ledgerY+rows*pitchY,P.axis,2,1,true);
  g.dot(223,endY,6,P.gold,1,true);
  txt(g,'t',218,ledgerY-35,26,P.white);
  bracket(g,ledgerX,714,rows*pitchX-3,P.coral);
  bracket(g,ledgerX+548,714,190,P.coral);
  txt(g,'BN²d',ledgerX+252,765,42,P.coral,reread,'center','formula');
  txt(g,'Nd²',ledgerX+643,765,42,P.coral,weights,'center','formula');
}
export function traffic(g:Stage,b:Clock){
  anchor(g,'逐步重读','Decode traffic',224,119,44,1,'left');
  const handoff=ease((b.frame-18)/66);
  const intro=ease((b.frame-26)/45);
  const steps=stepCount(b), count=Math.ceil(steps), phase=steps%1;
  dimFrom(g,0,intro);
  // Carry the preceding cache into the top of the ledger. Only then wind the N-step tally back.
  const old=1-ease((b.frame-68)/24);
  cacheBank(g,mix(start,ledgerX,handoff),mix(511,193,handoff),mix(9*stride-8,rows*pitchX,handoff),
    mix(55,22,handoff),9,8,old);
  const fresh=g.items.length;
  const active=clamp(phase*10)*clamp((1-phase)*10);
  const bankW=rows*pitchX;
  // Re-reading W costs a whole matrix on EVERY step; the moving KV frontier grows with t.
  for(let j=0;j<rows;j++){
    const a=clamp(steps-j);
    g.rect([ledgerX+j*pitchX,193,pitchX-3,52],P.axis,1.1,.36);
    if(a>0){
      g.data([ledgerX+j*pitchX,193,pitchX-3,23],P.blue,a);
      g.data([ledgerX+j*pitchX,222,pitchX-3,23],P.lightCyan,a);
    }
  }
  dimFrom(g,fresh,1-old);
  const remainder=g.items.length;
  mesh(g,[ledgerX+548,184,190,78],6,3,P.gold,.86);
  const scanX=ledgerX+mix(0,bankW*count/rows-9,phase);
  g.data([scanX,189,9,60],P.coral,active*on(b,'read'));
  g.data([ledgerX+548+177*phase,180,13,86],P.coral,active*on(b,'weights'));
  txt(g,'K, V',ledgerX+252,301,28,P.lightCyan);
  txt(g,'W',ledgerX+643,301,32,P.gold);
  tally(g,b);
  const ops=on(b,'ops'),wt=on(b,'repeat'),kv=on(b,'square'),div=on(b,'divide'),ratio=on(b,'ratio');
  const cx=1421;
  txt(g,'Bytes / FLOP',cx,197,36,P.lightCyan);
  txt(g,'BN²d',cx-105,327,50,P.coral,kv,'center','formula');
  txt(g,'+',cx,327,45,P.white,kv,'center','formula');
  txt(g,'Nd²',cx+98,327,50,P.coral,wt,'center','formula');
  line(g,cx-249,389,cx+249,389,P.white,2.5,.18+.82*div);
  txt(g,'BNd²',cx,458,53,P.gold,.2+.8*ops,'center','formula');
  // The weight term is amortized over B; only the history term grows with N.
  dimFrom(g,remainder,intro);
  dimFrom(g,0,tail(b));
  fraction(g,'N','d',cx-110,652,83,60,P.coral,ratio);
  txt(g,'+',cx,653,45,P.white,ratio);
  fraction(g,'1','B',cx+111,652,83,60,P.gold,on(b,'batch',16));
  const afterRatio=g.items.length;
  const stall=on(b,'bound',58);
  g.path([[1179,786],[1228,747],[1318,747]],P.green,2.5,.72,true);
  const px=mix(1299,1191,stall),py=mix(786,747,clamp((px-1179)/49));
  g.dot(px,py,6,P.coral,1,true);
  txt(g,'Memory-bound',1350,771,31,P.coral,stall,'left');
  dimFrom(g,afterRatio,intro*tail(b));
}

function slider(g:Stage,x:number,y:number,w:number,t:number,label:string,color:string){
  txt(g,label,x-24,y,30,P.white,1,'right','formula');
  line(g,x,y,x+w,y,P.axis,2.2);
  for(let j=0;j<=8;j++)line(g,x+w*j/8,y-5,x+w*j/8,y+5,P.axis,1.2);
  line(g,x,y,x+w*t,y,color,4);
  g.dot(x+w*t,y,10,color,1,true);g.dot(x+w*t,y,3,P.white,1);
}
export function wall(g:Stage,b:Clock){
  const batch=between(b,'batch','shrink'), length=between(b,'length','wall'),cancel=on(b,'cancel',28);
  anchor(g,'访存计算比','Bytes / FLOP',224,119,44,1,'left');
  const bottom=573, left=360, right=717;
  line(g,254,bottom,952,bottom,P.white,2,1,true);
  const leftH=113+247*length,rightH=178/(1+7*batch);
  const users=on(b,'batch',32)*(1-on(b,'length',40));
  anchor(g,'每请求缓存','KV / request',left+96,235,25,users,'center',P.lightCyan);
  for(let j=0;j<4;j++){
    const a=users*clamp(1+3*batch-j);
    if(a>0)mesh(g,[left,273+j*20,188,15],8,1,P.lightCyan,a);
  }
  // The cache wall does NOT respond to B. Its independent N control raises all its columns.
  for(let j=0;j<8;j++)g.data([left+j*24,bottom-leftH,22,leftH],P.coral);
  g.data([right,bottom-rightH,145,rightH],P.gold,1-.80*batch);
  txt(g,'N / d',left+94,bottom+42,36,P.coral,1,'center','formula');
  txt(g,'1 / B',right+72,bottom+42,36,P.gold,1-.80*batch,'center','formula');
  slider(g,320,715,230,.10+.86*length,'N',P.coral);
  slider(g,686,715,230,.10+.86*batch,'B',P.gold);
  txt(g,'128k',547,763,27,P.coral,on(b,'wall'),'center','number');
  const cx=1417;
  txt(g,'KV reads / FLOPs',cx,220,32,P.lightCyan);
  txt(g,'B',cx-98,318,51,P.gold);txt(g,'N²d',cx+34,318,53,P.white,1,'center','formula');
  line(g,cx-170,375,cx+170,375,P.white,2);
  txt(g,'B',cx-98,432,51,P.gold);txt(g,'Nd²',cx+34,432,53,P.white,1,'center','formula');
  for(const y of [318,432]){
    line(g,cx-120,y+25,mix(cx-120,cx-75,cancel),mix(y+25,y-25,cancel),P.gold,3,cancel);
  }
  const lift=ease((b.frame-18)/67);
  dimFrom(g,0,ease((b.frame-10)/45));
  const fy=mix(652,611,lift);
  fraction(g,'N','d',1311,fy,83,60,P.coral);
  txt(g,'+',1421,fy,45,P.white,1-.80*batch);
  fraction(g,'1','B',1532,fy,83,60,P.gold,1-.80*batch);
  anchor(g,'怎样少读键值','Fewer KV reads?',cx,755,32,on(b,'ask'),'center',P.gold);
  // The shared story owns the timer at (960,836), strictly after this shot's speech clock.
}
