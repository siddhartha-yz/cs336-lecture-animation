import {Clock, Stage, P, anchor, before, ease, glass, ink, mix, on, pin, solid, span, trace, travel, type Color} from './ink';
import {axes, point, type Graph} from './curves';
import {bytes, C, capacity, ceiling, GB, lastBatch, millis, rate, W} from './model';

// The HBM strip and both sets of axes stay in register from the baseline through the answer.
const latencyPlot:Graph={left:285,right:858,top:371,bottom:586,maxB:72,maxY:28};
const ratePlot:Graph={left:1092,right:1665,top:371,bottom:586,maxB:72,maxY:3200};
const latency64=millis(64), rate64=rate(64);

function traffic(g:Stage, batch:number, weight:number, cache:number, result:number) {
  const x=228,y=188,w=1012,h=33,cut=w*W/capacity;
  g.rect([x,y,w,h],P.blue,1.6,1,true);
  solid(g,[x,y,cut,h],P.green,weight);
  solid(g,[x+cut,y,w*batch*C/capacity,h],P.cyan,cache);
  span(g,x,x+cut,170,P.green,1);
  for(let j=0;j<=8;j++){
    const xx=x+w*j/8;
    g.line([xx,y+h+2,xx,y+h+(j%2?8:13)],P.axis,1.4);
  }
  g.line([x+w,y-15,x+w,y+h+16],P.coral,2,1,false,true);
  ink(g,'0',x,268,21);
  ink(g,'80 GB',x+w,268,23);
  ink(g,'HBM / step',1691,126,28,1,P.white,'right');
  ink(g,(bytes(Math.round(batch))/GB).toFixed(2)+' GB',1691,205,46,result,P.white,'right');
}

function twinAxes(g:Stage) {
  axes(g,latencyPlot,[1,32,64],[0,8,16,24]);
  axes(g,ratePlot,[1,32,64],[0,1000,2000,3000]);
  ink(g,'Per-User Latency  (ms)',228,319,29,1,P.white,'left');
  ink(g,'Server Throughput  (tok/s)',1031,319,29,1,P.white,'left');
  ink(g,'B',882,latencyPlot.bottom+40,24);
  ink(g,'B',1691,ratePlot.bottom+40,24);
}
function locus(g:Stage, p:Graph, at:(n:number)=>number, upto:number, color:Color, a=1) {
  const xy=(n:number)=>point(p,n,at(n));
  trace(g,xy,1,upto,color,a,false,4);
  pin(g,...xy(1),p===latencyPlot?P.green:P.cyan,a,6.8);
  pin(g,...xy(upto),color,a*ease((upto-1)/4),7.8);
}
function shutter(g:Stage, p:Graph, open:number, opacity:number) {
  if(open>=1)return;
  const [x]=point(p,64,0), y=p.top+4, h=p.bottom-y-5, w=116, side=(1-open)*w/2;
  // Fabric above and below the reading window splits into two independently sliding leaves.
  const a=opacity*(1-open), flap=(h-99)/2;
  for(const left of [x-w/2,x+w/2-side]){
    glass(g,[left,y,side,flap],P.gold,a);
    glass(g,[left,y+h-flap,side,flap],P.gold,a);
  }
  g.rect([x-w/2-6,y-6,w+12,h+12],P.gold,1.5,a,true,true);
}

export function oneRequest(g:Stage, b:Clock) {
  const one=on(b,'one'), weights=on(b,'weight'), cache=on(b,'cache'), total=on(b,'total');
  traffic(g,1,weights,cache,total);
  ink(g,'B = 1',228,119,44,one*before(b,'total')+on(b,'speed'),P.white,'left');
  anchor(g,'单请求仅占 27 GB','B=1: 26.87 GB Total',228,119,32,total*before(b,'speed'));
  ink(g,'26.03 + 0.84 = 26.87 GB',740,267,27,total);
  twinAxes(g);
  const lat=on(b,'eight'), speed=on(b,'speed');
  const hint=on(b,'curves');
  for(const [p,fn] of [[latencyPlot,millis],[ratePlot,rate]] as const)
    trace(g,n=>point(p,n,fn(n)),1,64,P.blue,.6*hint,true,2.2);
  locus(g,latencyPlot,millis,1,P.green,one);
  locus(g,ratePlot,rate,1,P.cyan,one);
  ink(g,millis(1).toFixed(2)+' ms',855,319,34,lat,P.green,'right');
  ink(g,rate(1).toFixed(1)+' tok/s',1691,319,33,speed,P.lightCyan,'right');
  anchor(g,'步时 8 ms 飞快流淌','~8.02 ms / token',228,680,27,lat);
  anchor(g,'单人速度等于总吞吐','124.7 tok/s Baseline',1028,680,27,speed);
  const equal=on(b,'equal');
  g.path([[287,725],[287,751],[568,751]],P.green,2,equal,true);
  ink(g,'User speed   1 / t',731,751,31,equal);
  ink(g,'=',962,751,54,equal);
  ink(g,'B / t   Server throughput',1244,751,31,equal);
  g.path([[1453,751],[1663,751],[1663,725]],P.cyan,2,equal,true);
}

export function whichClock(g:Stage, b:Clock) {
  const crank=on(b,'crank'), batch=mix(1,64,travel(b,'crank','sixtyFour')), fast=on(b,'fast');
  traffic(g,batch,1,1,1);
  const from=228+1012*bytes(1)/capacity, to=228+1012*bytes(64)/capacity;
  const measure=travel(b,'twentySeven','eighty');
  span(g,from,mix(from,to,measure),170,P.cyan,on(b,'traffic')*measure);
  anchor(g,'并发批量推至 64','Crank Batch B: 1 → 64',228,119,32,crank);
  g.line([353,269,597,269],P.blue,2,crank,false,true);
  for(const xx of [353,597])g.line([xx,262,xx,276],P.white,1.3,crank);
  pin(g,mix(353,597,(batch-1)/63),269,P.cyan,crank,7);
  ink(g,'B = '+Math.round(batch),718,269,30,crank,P.white);
  twinAxes(g);
  locus(g,latencyPlot,millis,1,P.green);
  locus(g,ratePlot,rate,1,P.cyan);
  for(const [p,cue] of [[latencyPlot,'latency'],[ratePlot,'throughput']] as const){
    const [x]=point(p,64,0);
    shutter(g,p,0,1);
    ink(g,'?',x,(p.bottom+p.top)/2,54,1,P.white);
    // The guide from the batch selector touches only the bottom of the graph.
    const [cursor]=point(p,batch,0);
    g.path([[cursor-7,p.bottom-10],[cursor,p.bottom-1],[cursor+7,p.bottom-10]],P.gold,2.4,1,true);
    ink(g,'?',p.right-8,319,35,on(b,cue),P.gold,'right');
  }
  anchor(g,'快字背后的隐藏张力','Hidden Tension in "Fast"',960,697,31,fast*before(b,'question'),'center');
  anchor(g,'两只钟谁升谁降？','How Do Both Clocks Move?',960,697,34,on(b,'question'),'center');
  // Keep the first half of the signed question above the ring when the last half moves to subtitles.
  const lead=b.row.captions.at(-2)![2], lastStart=b.row.captions.at(-1)![0];
  const held=ease((b.frame-lastStart)/18);
  g.text(lead,960,756,26,'question',{font:'serif',a:held,rise:held});
}

function busPlan(g:Stage, b:Clock) {
  const bus=on(b,'bus'), boarded=travel(b,'passenger','board'), carried=on(b,'moves');
  if(bus<=0)return;
  const y=745;
  anchor(g,'公交车运力经典隐喻','The Bus Tradeoff',226,y,27,bus);
  // One occupied car seat beside a bus floor plan: sixteen rows of two seats on either side of the aisle.
  g.path([[791,y-14],[806,y-26],[877,y-26],[895,y-11],[895,y+18],
    [881,y+24],[807,y+24],[791,y+12],[791,y-14]],P.lightCyan,2.2,bus,true);
  solid(g,[829,y-9,19,18],P.cyan,bus);
  g.line([907,y,948,y],P.white,2,bus,true,true);
  const left=980,w=682,top=708,height=75;
  g.rect([left,top,w,height],P.green,2.2,bus,true);
  g.line([left+70,top+12,left+70,top+height-12],P.green,2,bus);
  ink(g,'64',left+36,y,25,bus);
  for(const wx of [left+104,left+w-106])for(const wy of [top-5,top+height])
    solid(g,[wx,wy,47,5],P.blue,bus);
  for(let r=0;r<4;r++)for(let col=0;col<16;col++){
    const x=left+92+col*35.5, yy=top+6+r*14+(r>=2?9:0);
    const fill=ease((boarded-col*.032)/.52);
    g.rect([x,yy,24,11],P.green,1,bus,true);
    solid(g,[x,yy,24,11],P.green,bus*fill);
  }
  g.line([left+92,y+1,left+w-19,y+1],P.green,1.3,bus*carried,true);
}

export function riders(g:Stage, b:Clock) {
  const doors=on(b,'opposite',34), ask=before(b,'opposite',21);
  traffic(g,64,1,1,1);
  ink(g,'B = 64',228,119,43,doors,P.white,'left');
  ink(g,'W + 64C',718,269,29,on(b,'memory'));
  twinAxes(g);
  for(const p of [latencyPlot,ratePlot]){
    const [x]=point(p,64,0);
    shutter(g,p,doors,1);
    ink(g,'?',x,(p.bottom+p.top)/2,54,ask);
  }
  const left=travel(b,'latency','twentyFour'), right=travel(b,'throughput','rate');
  locus(g,latencyPlot,millis,mix(1,64,left),P.coral);
  locus(g,ratePlot,rate,mix(1,64,right),P.green);
  ink(g,latency64.toFixed(1)+' ms',858,319,35,on(b,'twentyFour'),P.coral,'right');
  ink(g,Math.round(rate64).toLocaleString('en-US')+' tok/s',1691,319,34,on(b,'rate'),P.green,'right');
  const slower=on(b,'slower'), faster=on(b,'fold');
  g.line([648,492,648,547],P.coral,3,slower,true,true);
  ink(g,'≈ '+(latency64/millis(1)).toFixed(1)+'×',617,504,30,slower,P.coral,'right');
  ink(g,'Worse Latency',617,551,23,slower,P.white,'right');
  g.line([1453,530,1453,477],P.green,3,faster,true,true);
  ink(g,'≈ '+(rate64/rate(1)).toFixed(1)+'×',1479,517,29,faster,P.green,'left');
  ink(g,'Better Throughput',1479,556,23,faster,P.white,'left');
  anchor(g,'单人延迟慢近 3 倍','Latency: 8 → 23.8 ms',228,670,27,slower*before(b,'bus'));
  anchor(g,'整机吞吐猛涨 21 倍','Throughput: 125 → 2689',1028,670,26,on(b,'rate'));
  busPlan(g,b);
}

export function capacityWall(g:Stage, b:Clock) {
  const batch=mix(64,256,travel(b,'crank','batch')), demand=on(b,'demand',38);
  const baseline=bytes(64), used=mix(baseline,bytes(batch),demand);
  const x=274,w=206,y0=696,k=1.83/GB, limit=y0-capacity*k, top=y0-used*k;
  const split=y0-W*k;
  ink(g,'HBM  (GB)',230,147,35,1,P.white,'left');
  g.rect([x,limit,w,y0-limit],P.blue,2,1,true);
  solid(g,[x,split,w,y0-split],P.green);
  solid(g,[x,Math.max(top,limit),w,split-Math.max(top,limit)],P.cyan);
  if(top<limit)solid(g,[x,top,w,limit-top],P.coral);
  for(let v=0;v<=240;v+=40){
    const y=y0-v*GB*k;
    g.line([x-12,y,x-2,y],P.white,1.3);
    ink(g,String(v),x-37,y,22,1,P.white,'right');
  }
  const alarm=on(b,'overflow');
  g.line([x-5,limit,x+w+29,limit],P.coral,2.7,1,false,true);
  ink(g,'80 GB H100',533,limit,31,1,P.white,'left');
  ink(g,'B = '+Math.round(batch),534,274,39,1,P.white,'left');
  g.line([536,322,802,322],P.blue,2,1,false,true);
  pin(g,mix(536,802,(batch-64)/192),322,P.cyan);
  ink(g,(used/GB).toFixed(1)+' GB',534,367,39,demand,P.coral,'left');
  glass(g,[533,408,275,79],P.coral,alarm);
  ink(g,'OOM',671,448,45,alarm);
  anchor(g,'256 批需 241 GB','B=256 Needs 240.8 GB',229,208,27,demand*before(b,'capacity'));
  anchor(g,'撞破 80 GB 显存墙','Hits 80 GB H100 OOM',229,750,27,alarm);
  const p:Graph={left:1005,right:1678,top:278,bottom:618,maxB:272,maxY:4200};
  axes(g,p,[0,64,128,192,256],[0,1000,2000,3000]);
  ink(g,'R(B)   (tok/s)',1005,162,37,1,P.white,'left');
  const xy=(n:number)=>point(p,n,rate(n));
  trace(g,xy,0,lastBatch,P.green);
  const extrapolate=on(b,'formula');
  trace(g,xy,lastBatch,256,P.cyan,extrapolate,true);
  pin(g,...xy(lastBatch),P.green);
  pin(g,...xy(256),P.cyan,on(b,'rate'));
  const [wall]=xy(lastBatch), [,asym]=point(p,0,ceiling);
  g.line([wall,p.bottom,wall,asym+3],P.coral,2.3,on(b,'brakes'),false,true,true);
  g.line([p.left,asym,p.right,asym],P.gold,2,1,false,true,true);
  g.tex('\\frac{\\beta}{C} \\approx 3{,}994\\,\\text{tok/s}',p.right,asym-44,24,'formula',{color:P.gold,align:'right'});
  ink(g,'Extrapolation',1283,423,24,extrapolate,P.white,'left');
  g.tex('t(256) \\approx '+millis(256).toFixed(1)+'\\,\\text{ms}',1283,480,28,'formula',{a:on(b,'latency'),color:P.white,align:'left'});
  g.tex('R(256) \\approx 3{,}562\\,\\text{tok/s}',1283,544,28,'formula',{a:on(b,'rate'),color:P.lightCyan,align:'left'});
  ink(g,'B',p.right+23,658,26,1,P.white,'left');
  // This miniature is detached from the calibrated plot. B200 has no quoted capacity here.
  const bigger=on(b,'b200');
  g.rect([1005,691,153,69],P.lightCyan,1.7,bigger,true,true);
  ink(g,'B200',1082,725,28,bigger);
  g.line([1178,726,1252,726],P.lightCyan,2.3,bigger,true,true);
  const wallX=mix(1181,1259,on(b,'wall',35));
  g.line([wallX,704,wallX,749],P.lightCyan,2,bigger,false,true,true);
  anchor(g,'容量截断渐近吞吐','Memory Caps Asymptote',1280,727,24,on(b,'capacity'));
}
