import {Clock, Stage, P, anchor, bead, before, bracket, clamp, glass, ink, mix, on,
  pulse, source, span, tile, type Color, type Point} from './geometry';

function cacheColumn(g: Stage, b: Clock) {
  const x = 224, top = 231, base = 685, w = 91;
  const cache = on(b, 'cache', 36), batch = span(b, 'dwarfing', 'batch');
  // Same Llama 2 13B example as Act 4. Weights stay put as the batch fills KV.
  const hW = (base-top)*26.0309/80;
  const hKV = (base-top)*(.8388608*mix(1,64,batch))/80;
  g.rect([x, top, w, base-top], P.white, 1.8, 1, true);
  tile(g, [x+5, base-hW+3, w-10, hW-8], P.blue);
  tile(g, [x+5, base-hW-hKV+4, w-10, hKV-8], P.gold, mix(.68,1,cache));
  for (let j=1; j<8; j++) {
    const y=base-hW-hKV*j/8;
    g.line([x+6,y,x+w-6,y], P.bg, 2, .8);
  }
  for (let j=0; j<=8; j++) {
    const y=mix(base,top,j/8);
    g.line([x-4-(j%2===0?10:4),y,x-4,y],P.axis,1.5);
  }
  ink(g,'HBM',x+w/2,184,33);
  ink(g,'KV',x-29,base-hW-hKV/2,25,1,P.gold,'right');
  ink(g,'W',x-29,base-hW/2,25,1,P.lightCyan,'right');
  ink(g,'80 GB',x+w/2,735,27);
}

function decodeTraffic(g:Stage,b:Clock) {
  const a=before(b,'grouped',38);
  if(a<=0)return;
  const batch=mix(1,64,span(b,'dwarfing','batch')), weights=26.0308992, kv=batch*.8388608;
  ink(g,'H100  /  Decode step',1379,183,36,a);
  // The adjacent HBM column and these two read lengths use the same byte scale.
  for(const [i,name,gb,col] of [[0,'W',weights,P.blue],[1,'B × C',kv,P.gold]] as const){
    const x=1138,y=303+i*113,w=500;
    ink(g,name,x,y-39,29,a,P.white,'left');
    ink(g,gb.toFixed(1)+' GB',x+w,y-39,28,a,col,'right');
    g.rect([x,y,w,34],P.axis,1.4,a,true);
    tile(g,[x,y,w*gb/80,34],col,a);
  }
  const x=1138,y=531,w=500,mark=span(b,'bandwidth','massive');
  g.line([x,y,x+w,y],P.lightCyan,2.2,a,false,true);
  for(let j=0;j<=20;j++){
    const xx=x+j*w/20;
    g.line([xx,y,xx,y+(j%5===0?13:6)],P.white,1.3,a);
  }
  const limit=x+w*(weights+kv)/80;
  bead(g,limit,y,6.5,P.gold,on(b,'bottleneck')*a);
  pulse(g,[[x,y],[limit,y]],mark,P.gold,a);
  ink(g,'0',x,580,22,a);
  ink(g,'80 GB',x+w,580,24,a);
  ink(g,'FLOPs / byte',1389,665,35,a*on(b,'intensity')*before(b,'inference'),P.lightCyan);
  ink(g,'M = W + B · C',1389,665,36,a*on(b,'inference'));
  pulse(g,[[x,607],[limit,607]],span(b,'inference','faster'),P.lightCyan,a);
}

function headBank(g: Stage, first: number, fold: number, light: number, query: number,
    keys: number, values: number, read: number) {
  const pitch=68, top=295, ky=488, vy=546;
  bracket(g,first-28,first+7*pitch+28,249,13,P.lightCyan,light);
  for (let i=0; i<8; i++) {
    const x=first+i*pitch, group=i-i%4, shared=first+(group+1.5)*pitch;
    const port=mix(x,shared,fold), owner=i%4===0;
    const a=light*(owner?1:1-fold), w=mix(50,70,fold);
    tile(g,[x-25,top,50,49],P.cyan,light);
    for (let j=0; j<3; j++)
      g.line([x-11+11*j,top+11,x-11+11*j,top+36-(i+j)%3*5],P.bg,2.2,light);
    const route: Point[]=[[x,top+50],[x,378],[port,444],[port,ky-5]];
    g.path(route,P.lightCyan,2.1,light,true);
    pulse(g,route,read,P.gold,light);
    for (const [row, hi] of [[ky,keys],[vy,values]]) {
      tile(g,[port-w/2,row,w,37],P.gold,a);
      for (let j=0; j<4; j++) {
        const xx=port+(j-1.5)*w/5;
        g.line([xx,row+9,xx,row+28-(group+j+(row===vy?1:0))%3*4],P.bg,2,a);
      }
      g.rect([port-w/2-3,row-3,w+6,43],P.white,1.6,a*hi,true);
    }
    g.line([port,ky+38,port,vy-1],P.gold,2,a);
    g.line([x-23,top-9,x+23,top-9],P.cyan,3,light*query);
  }
}

export function manyQueries(g: Stage,b: Clock) {
  cacheColumn(g,b);
  const grouped=on(b,'grouped',40), keep=on(b,'keep'), fold=span(b,'keys','fewer');
  const key=on(b,'keys')*before(b,'values'), value=on(b,'values')*before(b,'fewer');
  const read=span(b,'shrink','speed');
  headBank(g,448,0,1,0,0,0,read);
  decodeTraffic(g,b);
  headBank(g,1140,fold,grouped,keep,key,value,span(b,'query','keys'));
  ink(g,'MHA',684,181,47);
  ink(g,'GQA',1378,181,47,on(b,'gqa'),P.lightCyan);
  for (const [tag,y,color] of [['Q',319,P.lightCyan],['K',506,P.gold],['V',565,P.gold]] as const)
    ink(g,tag,392,y,27,1,color,'right');
  const beam=span(b,'keys','fewer');
  const sweepX=mix(1103,1654,beam);
  g.line([sweepX,454,sweepX,600],P.gold,3.1,Math.sin(Math.PI*beam),false,true);
  bracket(g,422,950,628,-13,P.gold);
  ink(g,'8 × (K, V)',685,683,36);
  bracket(g,1114,1646,628,-13,P.gold,grouped);
  const rate=on(b,'fewer',27);
  ink(g,'N / K',1380,687,41,grouped*before(b,'fewer'),P.gold);
  ink(g,'N / K = 8 / 2 = 4',1380,687,41,rate,P.gold);
  for(const port of [1242,1514])
    g.line([port-36,595,port+36,595],P.gold,2.7,on(b,'groups',9));
  // The rate pair is the hand-off from Act 4. Both yield their space to head counts.
  ink(g,'t = M / β',544,758,30,on(b,'latency')*before(b,'grouped'),P.lightCyan);
  ink(g,'R = B / t',859,758,30,on(b,'throughput')*before(b,'grouped'),P.gold);
  ink(g,'Accuracy?',1380,758,30,on(b,'accuracy')*before(b,'grouped'));
  anchor(g,'显存瓶颈直指缓存 · KV Cache Dominates HBM',219,110,33,
    on(b,'bandwidth')*before(b,'keys'),'left');
  anchor(g,'保留全部查询头 · Keep All N Query Heads',1380,106,30,keep);
  anchor(g,'共享少数键值分组 · Share K KV Groups (GQA)',1378,774,29,on(b,'fewer',22));
}

// Ainslie et al., Figure 6. Times read from the published vector vertices
// against its 1 s and 2 s ticks. The paper uses a log2 horizontal axis.
const timings: [number,number][]=[[1,.489],[4,.476],[8,.514],[16,.594],[32,.800],[64,2.531]];
const groupX=(k:number)=>342+1290*Math.log2(k)/6;
const timeY=(seconds:number)=>714-122*seconds;

export function endpoints(g: Stage,b: Clock) {
  const mha=on(b,'multihead',45), mqa=on(b,'single',45), eight=on(b,'eight',24);
  const a=on(b,'spectrum'), sweet=on(b,'sweet'), curve=on(b,'paper',52);
  const selector=.5+.5*mha-mqa+.5*span(b,'raise','eight');
  const x=mix(groupX(1),groupX(64),selector);
  g.line([groupX(1),226,groupX(64),226],P.lightCyan,2.3,mix(.55,1,on(b,'extremes')),false,true);
  for (const [k,name,color,hi] of [
    [1,'K = 1   MQA',P.coral,mqa],[8,'K = 8   GQA',P.green,eight],[64,'K = N   MHA',P.purple,mha],
  ] as const) {
    const xx=groupX(k), box:[number,number,number,number]=[xx-108,149,216,60];
    glass(g,box,color,mix(.28,1,hi));
    ink(g,name,xx,179,28,hi);
    if(k===8)ink(g,'1 < K < N',xx,179,28,a*before(b,'eight'));
    g.line([xx,211,xx,225],color,2);
  }
  g.path([[x-9,244],[x,230],[x+9,244],[x-9,244]],P.gold,3,1,true);
  const L=282,R=1680,base=714;
  g.line([L,base,R,base],P.white,1.8,1,true,true);
  g.line([L,base,L,353],P.white,1.8,1,true,true);
  ink(g,'Time per sample (s)',L,303,34,1,P.white,'left');
  ink(g,'T5-XXL    2048 in  /  512 out',R,307,24,curve,P.lightCyan,'right');
  for (const s of [0,1,2]) {
    const yy=timeY(s);
    g.line([L-7,yy,L,yy],P.white,1.4);
    if (s) g.line([L+1,yy,R-16,yy],P.axis,1,.62,false,false,true);
    ink(g,String(s),L-28,yy,22,1,P.white,'right');
  }
  for (const [k] of timings) {
    const xx=groupX(k);
    g.line([xx,base,xx,base+8],P.white,1.5);
    ink(g,String(k),xx,752,24);
  }
  ink(g,'K',R+40,750,27);
  const points:Point[]=timings.map(([k,s])=>[groupX(k),timeY(s)]);
  g.path(points,P.lightCyan,3.6,mix(.28,1,curve),true);
  for (const [i,[xx,yy]] of points.entries())
    bead(g,xx,yy,7,i===0?P.coral:i===5?P.purple:P.lightCyan,mix(.41,1,curve));
  const endGuide=(k:number,s:number,col:Color,opacity:number)=>{
    g.line([groupX(1),timeY(s),groupX(64),timeY(s)],col,1.8,opacity,false,false,true);
    bead(g,groupX(k),timeY(s),10,col,opacity);
  };
  endGuide(64,2.531,P.purple,on(b,'reduction')*before(b,'sweet')*.84);
  endGuide(1,.489,P.coral,on(b,'slash')*before(b,'eight')*.86);
  const mid=groupX(8);
  g.rect([mid-35,374,70,base-374],P.gold,2.1,eight,true);
  bead(g,mid,timeY(.514),9,P.green,eight);
  // The probe walks the measured polyline, including the small dip at K=4.
  const u=clamp(selector)*6;
  let idx=0;
  while (idx<timings.length-2 && Math.log2(timings[idx+1][0])<u) idx++;
  const [k0,s0]=timings[idx], [k1,s1]=timings[idx+1];
  const fraction=(u-Math.log2(k0))/(Math.log2(k1)-Math.log2(k0));
  bead(g,x,timeY(mix(s0,s1,fraction)),8,P.gold,a);
  ink(g,'Quality cost',344,511,30,on(b,'hurt')*before(b,'sweet'),P.coral,'left');
  ink(g,'Shazeer',344,561,25,on(b,'mqa')*before(b,'paper'),P.white,'left');
  g.line([mid-34,366,mid+34,366],P.gold,2.6,on(b,'quality',14));
  anchor(g,'从单头到全多头谱系 · MQA (K=1) → GQA → MHA',960,94,32,a*before(b,'eight'));
  anchor(g,'8 组仍紧贴极致速度 · K=8 Stays Near MQA Speed',267,808,28,eight,'left');
  anchor(g,'速度与精度黄金甜点 · Speed-Quality Sweet Spot',1664,808,28,
    sweet*on(b,'fast'),'right');
  source(g,'Ainslie et al., 2023 · GQA',on(b,'paper'));
}
