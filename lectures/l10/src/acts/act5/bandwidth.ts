import {Clock, Stage, P, anchor, bead, before, bracket, glass, ink, mix, on, source,
  span, tile, type Color, type Point} from './geometry';

// Act 4's decimal-byte ledger. Recompute M, t and R before rounding the display.
// At K=8 the K/V projections also remove weights. W is loaded once per step.
const bandwidth=3.35e12, capacity=80e9;
const full={w:26030899200,c:838860800}, grouped={w:22675456000,c:167772160};
const total=(w:number,c:number,b:number)=>w+b*c;
const ms=(bytes:number)=>1000*bytes/bandwidth;
const rate=(bytes:number,b:number)=>b*bandwidth/bytes;
const integer=(n:number)=>Math.round(n).toLocaleString('en-US');

function tank(g:Stage, weights:number, cacheBytes:number, freeLight:number) {
  const x=293,y=236,w=138,h=438,base=y+h, k=h/capacity;
  const seam=base-weights*k, surface=seam-cacheBytes*k;
  g.rect([x,y,w,h],P.white,2,1,true);
  tile(g,[x+5,seam+2,w-10,base-seam-7],P.blue);
  tile(g,[x+5,surface+2,w-10,seam-surface-4],P.green);
  for(let i=1;i<8;i++){
    const yy=mix(surface,seam,i/8);
    g.line([x+6,yy,x+w-6,yy],P.bg,1.8,.88);
  }
  for(let j=0;j<=16;j++){
    const yy=base-j*h/16;
    g.line([x-(j%4===0?17:9),yy,x-2,yy],P.white,1.6);
    if(j%4===0)ink(g,String(j*5),x-37,yy,22,1,P.white,'right');
  }
  // Hatching belongs only to unoccupied addresses, and stops at the live surface.
  const freeHeight=surface-y-8;
  for(let i=1;i<=9;i++){
    const yy=y+4+freeHeight*i/10,dy=Math.min(12,Math.max(0,freeHeight/12));
    g.line([x+13,yy+dy,x+w-13,yy-dy],P.green,1.25,freeLight*.74);
  }
  ink(g,'HBM  (GB)',x+w/2,183,29);
  ink(g,(total(weights,cacheBytes,1)/1e9).toFixed(1)+' GB',x+w/2,740,43,1,P.green);
  for(const [i,name,col] of [[0,'W',P.blue],[1,'B × C',P.green]] as const){
    const xx=496+i*151;
    tile(g,[xx,657,17,17],col);
    ink(g,name,xx+39,666,24,1,P.white,'left');
  }
}

function dial(g:Stage,cx:number,value:number,max:number,previous:number,title:string,unit:string,
    color:Color,precision:number,light:number) {
  const cy=423,r=141;
  const at=(v:number,radius:number):Point=>{
    const angle=(150+240*v/max)*Math.PI/180;
    return [cx+radius*Math.cos(angle),cy+radius*Math.sin(angle)];
  };
  const arc=Array.from({length:81},(_,i)=>at(max*i/80,r));
  g.path(arc,P.white,2,1,true);
  for(let j=0;j<=30;j++){
    const v=j*max/30, major=j%5===0;
    g.line([...at(v,r-(major?17:8)),...at(v,r)],P.white,major?2:1.3,major?1:.78);
  }
  const swept=Array.from({length:49},(_,i)=>at(value*i/48,r-23));
  g.path(swept,color,3.8,.87,true);
  const needle=at(value,r-30);
  g.line([cx,cy,...needle],color,4.4,1,false,true);
  bead(g,cx,cy,8,color);
  // An outside witness mark preserves the old reading as the new needle turns.
  g.line([...at(previous,r+6),...at(previous,r+18)],color,3.3,light);
  ink(g,'0',cx-100,535,21);
  ink(g,max===30?'30':'15k',cx+100,535,21);
  ink(g,title,cx,222,34);
  const n=precision<0?integer(value):value.toFixed(precision);
  ink(g,n,cx,614,55,1,color);
  ink(g,unit,cx,678,28);
}

const oldTotal=total(full.w,full.c,64), midTotal=total(grouped.w,grouped.c,64);
const highTotal=total(grouped.w,grouped.c,256);
function clocks(g:Stage,latency:number,throughput:number,oldMs:number,oldRate:number,
    timeLight:number,rateLight:number,digits:number){
  dial(g,1162,latency,30,oldMs,'Step latency','ms / step',P.green,digits,timeLight);
  dial(g,1528,throughput,15000,oldRate,'Batch throughput','tokens / s',P.gold,-1,rateLight);
}

export function fortyHeads(g:Stage,b:Clock) {
  const heads=on(b,'eight',48), bytes=on(b,'newBytes',48);
  const trim=on(b,'weights',40), memory=on(b,'newTotal',50);
  const time=on(b,'newTime',40), speed=on(b,'newRate',73);
  const C=mix(full.c,grouped.c,bytes), traffic=mix(full.c,grouped.c,memory);
  tank(g,mix(full.w,grouped.w,memory),64*traffic,memory);
  ink(g,'Llama 2 13B',226,105,41,on(b,'llama'),P.white,'left');
  ink(g,'/   H100',494,105,41,on(b,'h100'),P.white,'left');
  const tankEnd=g.items.length;
  ink(g,'GQA',908,180,27,on(b,'gqa'),P.lightCyan);
  ink(g,'B = 64',791,179,35,on(b,'batch'),P.lightCyan,'right');
  ink(g,'KV heads',510,236,30,1,P.white,'left');
  // Countable 5 × 8 lattice. Exactly the first eight slots survive the cut.
  for(let r=0;r<5;r++)for(let c=0;c<8;c++){
    const x=510+36*c,y=288+42*r;
    const a=r===0?1:1-heads;
    g.rect([x,y,27,28],P.axis,1.3,.74,true);
    tile(g,[x,y,27,28],P.gold,1-heads);
    if(!r)tile(g,[x,y,27,28],P.green,heads);
    g.line([x+9,y+7,x+9,y+21],P.bg,1.8,a);
    g.line([x+18,y+7,x+18,y+21],P.bg,1.8,a);
  }
  bracket(g,509,789,505,-11,P.lightCyan,mix(.55,1,on(b,'forty')));
  ink(g,'K = 40',649,550,31,before(b,'eight'));
  ink(g,'K = 8',649,550,31,heads,P.green);
  ink(g,integer(C/1e6)+' MB / seq',649,613,30,on(b,'oldBytes'),P.white);
  ink(g,'26.0 → 22.7 GB',658,735,28,trim*before(b,'newTotal'),P.lightCyan);
  const witness=on(b,'traffic')*before(b,'newTotal');
  g.line([439,238,468,238],P.green,2.4,witness);
  g.line([293,230,431,230],P.gold,2.5,on(b,'oldTotal')*before(b,'newTotal'));
  const chip=on(b,'settled',23);
  glass(g,[1015,101,660,66],P.green,chip);
  ink(g,'Less Memory → Both Clocks Win',1345,134,31,chip);
  const dialsStart=g.items.length;
  clocks(g,mix(ms(oldTotal),ms(midTotal),time),mix(rate(oldTotal,64),rate(midTotal,64),speed),
    ms(oldTotal),rate(oldTotal,64),on(b,'oldTime'),on(b,'oldRate'),time>.999?2:1);
  const dialsEnd=g.items.length;
  for(const [x,cue,end,color] of [[1162,'latency','newTime',P.green],[1528,'throughput','newRate',P.gold]] as const)
    g.line([x-81,653,x+81,653],color,2.2,on(b,cue)*before(b,end));
  ink(g,'23.8 ms    /    ≈ 2.4×',1162,743,27,time,P.green);
  ink(g,'2,689 → 6,417',1528,743,27,speed,P.gold);
  anchor(g,'缓存直砍 1/5 · 40 → 8 KV Heads (5× Cut)',225,815,29,
    on(b,'fivefold')*before(b,'newTotal'),'left');
  anchor(g,'显存骤降一半有余 · 79.7 → 33.4 GB @ B=64',225,815,29,
    on(b,'newTotal'), 'left');
  anchor(g,'延迟吞吐双双起飞 · 9.97 ms & 6,417 tok/s',1676,810,30,
    speed,'right');
  return [[0,tankEnd],[dialsStart,dialsEnd]] as const;
}

export function recoveredBytes(g:Stage,b:Clock) {
  const free=on(b,'free',40), oom=on(b,'oom',20)*before(b,'groups');
  const batch=span(b,'groups','used'), used=on(b,'used',48);
  const speed=on(b,'rate',55), latency=on(b,'time',39);
  const bytes=mix(midTotal,highTotal,used), evidence=on(b,'deepseek',32);
  ink(g,'Llama 2 13B',226,105,41,1,P.white,'left');
  ink(g,'/   H100',494,105,41,1,P.white,'left');
  tank(g,grouped.w,bytes-grouped.w,mix(.72,1,free));
  clocks(g,mix(ms(midTotal),ms(highTotal),latency),mix(rate(midTotal,64),rate(highTotal,256),speed),
    ms(midTotal),rate(midTotal,64),on(b,'latency'),on(b,'throughput'),latency>.999?1:2);
  ink(g,'K = 8',791,179,35,1,P.lightCyan,'right');
  const left=505,right=824;
  ink(g,'Batch size',left,246,30,mix(.72,1,on(b,'batch')),P.white,'left');
  g.line([left,345,right,345],P.lightCyan,2.2,1,false,true);
  for(let i=0;i<=12;i++){
    const xx=mix(left,right,i/12);
    g.line([xx,345,xx,345+(i%4===0?12:6)],P.white,1.4);
  }
  ink(g,'64',left,397,24);
  ink(g,'256',right,397,24);
  const lever=mix(left,right,batch);
  tile(g,[lever-7,324,14,23],P.green);
  ink(g,'B = '+integer(mix(64,256,batch)),lever,295,26);
  ink(g,'HBM headroom',left,488,27,on(b,'capacity')*before(b,'accuracy'),P.white,'left');
  ink(g,((capacity-bytes)/1e9).toFixed(1)+' GB free',left,549,36,free*before(b,'accuracy'),P.green,'left');
  ink(g,'Lower latency    /    Higher throughput',1340,134,31,
    on(b,'together')*before(b,'recall'));
  const oldBatch=on(b,'oldBatch')*before(b,'oom');
  glass(g,[995,101,690,66],P.coral,oldBatch+oom);
  ink(g,'MHA   /   B = 256',1340,134,30,oldBatch);
  ink(g,'MHA   /   B = 256   /   240.8 GB  >  80 GB',1340,134,29,oom);
  const fit=on(b,'fits')*on(b,'used');
  glass(g,[995,101,690,66],P.green,fit);
  ink(g,'GQA   /   B = 256   /   65.6 GB  <  80 GB',1340,134,29,fit);
  ink(g,'MHA at B = 64:  23.8 ms',1162,739,25,latency);
  // The same 7B dense MMLU comparison used in the V2 appendix.
  glass(g,[492,466,389,148],P.coral,on(b,'accuracy'));
  ink(g,'Accuracy  /  MMLU',520,505,26,on(b,'salt')*before(b,'deepseek'),P.white,'left');
  ink(g,'7B dense  /  MMLU',520,505,26,evidence,P.white,'left');
  ink(g,'MHA 45.2    GQA 41.2',520,566,26,evidence,P.white,'left');
  g.line([712,592,842,592],P.coral,2.4,on(b,'hurt'));
  anchor(g,'腾出显存解锁 256 批 · B=256 Now Fits (65.6 GB)',226,810,28,
    used*before(b,'accuracy'),'left');
  anchor(g,'吞吐冲破 13,000 词元 · 13,068 tok/s @ 19.6 ms',1685,810,29,
    speed*latency,'right');
  anchor(g,'谨慎审视精度评测 · Salt on Accuracy Evals',226,810,30,on(b,'accuracy'),'left');
  source(g,'DeepSeek-V2, 2024',evidence);
}
