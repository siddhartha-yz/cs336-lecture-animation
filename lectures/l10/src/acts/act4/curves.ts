import {Clock, Stage, P, anchor, before, glass, ink, mix, on, pin, solid, span, trace, travel, type XY} from './ink';
import {beta, bytes, C, ceiling, GB, millis, rate, W} from './model';

export type Graph = {left:number; right:number; top:number; bottom:number; maxB:number; maxY:number};
export function point(p:Graph, batch:number, value:number):XY {
  return [mix(p.left,p.right,batch/p.maxB),mix(p.bottom,p.top,value/p.maxY)];
}
export function axes(g:Stage, p:Graph, batches:readonly number[], values:readonly number[],
    a=1, formatY=(v:number)=>String(v)) {
  const {left,right,top,bottom}=p;
  g.line([left,bottom,right+12,bottom],P.axis,1.9,a,true,true);
  g.line([left,bottom,left,top-11],P.axis,1.9,a,true,true);
  for(const b of batches){
    const [x]=point(p,b,0);
    g.line([x,bottom,x,bottom+7],P.white,1.3,a);
    ink(g,String(b),x,bottom+40,22,a);
  }
  for(const v of values){
    const [,y]=point(p,0,v);
    g.line([left-7,y,left,y],P.white,1.3,a);
    ink(g,formatY(v),left-32,y,22,a,P.white,'right');
  }
}

export function stepTime(g:Stage, b:Clock) {
  const divide=on(b,'divide'), time=on(b,'latency',37), memory=before(b,'latency',30);
  const graph:Graph={left:302,right:879,top:283,bottom:665,maxB:64,maxY:24};
  // Keep the actual path stationary while the unit changes GB → ms: 1 ms = β·.001 bytes.
  const at=(n:number)=>point(graph,n,millis(n));
  anchor(g,'字节除以 3.35 TB/s','t(B) = M(B) / β',225,149,30,divide);
  ink(g,'M  (GB)',graph.left,236,31,memory,P.white,'left');
  ink(g,'t  (ms / token)',graph.left,236,31,time,P.white,'left');
  axes(g,graph,[0,16,32,48,64],[]);
  for(const ms of [0,8,16,24]){
    const [,y]=point(graph,0,ms);
    g.line([294,y,302,y],P.white,1.3);
    ink(g,(ms*beta/1000/GB).toFixed(ms===0?0:1),269,y,22,memory,P.white,'right');
    ink(g,String(ms),269,y,22,time,P.white,'right');
  }
  const batch=1+15*travel(b,'linear','equation')+16*travel(b,'private','longer');
  const [x,y]=at(batch);
  g.line([...at(0),...at(64)],P.blue,2.1,1,false,true);
  g.line([...at(0),x,y],P.gold,4,time,false,true);
  g.line([x,y+10,x,graph.bottom],P.lightCyan,1.6,time,false,true,true);
  pin(g,x,y,P.gold,divide);
  ink(g,'Batch B',916,705,24,1,P.white,'left');
  anchor(g,'延迟随批量线性变差','Latency Rises Linearly',229,771,28,on(b,'linear')*before(b,'token'));
  const right=1693;
  glass(g,[1006,550,687,103],P.gold);
  g.tex('\\beta = 3.35\\,\\text{TB/s}',1350,602,36,'formula',{a:on(b,'bandwidth'),color:P.white});
  g.tex('t(B) = \\frac{W + B \\cdot C}{\\beta}',1350,722,30,'formula',{a:on(b,'equation'),color:P.white,write:on(b,'equation',42)});
  anchor(g,'每步每人仅得一词','1 Token / User / Step',1006,150,29,on(b,'token'));
  // Every lane emits on the same step boundary. Only the distance between boundaries changes.
  const start=1193, gap=millis(batch)*14.5, receive=on(b,'token');
  for(const [i,name] of ['User 1','User 2','User B'].entries()){
    const yy=230+69*i, active=i===0?1:Math.min(1,Math.max(0,batch-i));
    ink(g,name,1156,yy,27,active,P.white,'right');
    g.line([start-17,yy,right,yy],P.axis,1.5,active,false,true);
    for(let j=0;j<3;j++){
      const xx=start+gap*j;
      g.rect([xx-8,yy-11,16,22],P.cyan,1.2,active,true);
      solid(g,[xx-8,yy-11,16,22],P.cyan,receive*active);
    }
  }
  span(g,start,start+gap,416,P.gold,receive);
  ink(g,'Δt = '+millis(Math.round(batch)).toFixed(2)+' ms',1350,475,31,receive,P.gold);
}

export function throughput(g:Stage, b:Clock) {
  const numerator=on(b,'tokens'), ratio=on(b,'ratio'), rearrange=on(b,'bandwidth');
  anchor(g,'整机吞吐 B 除步时','Throughput R = B / t',227,151,33,on(b,'throughput')*before(b,'asymptote'));
  // One output per lane feeds the numerator. The numerator B is also the divisor of W.
  glass(g,[228,216,595,101],P.blue);
  g.tex('R = \\frac{B}{t}',625,267,38,'formula',{a:ratio,color:P.white});
  const x=462,y=462;
  g.tex('R = \\frac{\\textcolor{'+P.gold+'}{\\beta}}{W / B + C}',565,y,38,'formula',{a:rearrange*on(b,'denominator'),color:P.white,write:on(b,'denominator',42)});
  g.tex('R =',289,y,42,'formula',{a:ratio*(1-rearrange*on(b,'denominator')),color:P.white});
  g.tex('\\beta',618,y-46,42,'formula',{a:rearrange*(1-on(b,'denominator')),color:P.gold});
  g.line([x,y,774,y],P.white,2.4,rearrange*(1-on(b,'denominator')),false,true);
  for(let i=0;i<4;i++){
    const yy=236+i*20, arrival=travel(b,'tokens','simultaneous');
    g.line([249,yy,358,yy],P.blue,1.6,1,false,true);
    g.rect([365,yy-6,18,12],P.cyan,1.1,1,true);
    solid(g,[mix(251,365,arrival),yy-6,18,12],P.cyan,numerator);
  }
  g.path([[398,230],[408,230],[408,305],[398,305]],P.cyan,1.7,numerator,true);
  ink(g,'B',443,267,31,numerator);
  const batch=mix(1,48,travel(b,'grows','amortize'))+208*travel(b,'amortize','asymptote');
  const weightWidth=510*(W/batch)/(W+C), privateWidth=510*C/(W+C);
  const track=264, barY=646;
  ink(g,'W / B',track,598,30,1,P.green,'left');
  ink(g,(W/Math.round(batch)/GB).toFixed(3)+' GB',track+126,598,28,on(b,'grows'),P.white,'left');
  ink(g,'C = '+(C/GB).toFixed(3)+' GB',769,598,28,on(b,'denominator'),P.lightCyan,'right');
  // C has fixed position AND fixed length. The green term recedes from its far end.
  const seam=track+510-privateWidth;
  g.rect([track,barY,510,33],P.blue,1.4,1,true);
  solid(g,[seam-weightWidth,barY,weightWidth,33],P.green);
  solid(g,[seam,barY,privateWidth,33],P.cyan);
  ink(g,'B = '+Math.round(batch),track,719,30,on(b,'grows'),P.white,'left');
  anchor(g,'权重开销随 B 摊薄','W/B Amortizes Away',226,774,28,on(b,'amortize'));
  const p:Graph={left:984,right:1680,top:278,bottom:665,maxB:256,maxY:4200};
  ink(g,'R(B)   (tok/s)',984,196,38,1,P.white,'left');
  axes(g,p,[0,64,128,192,256],[0,1000,2000,3000]);
  const at=(n:number)=>point(p,n,rate(n));
  trace(g,at,0,256,P.blue,.64);
  trace(g,at,0,batch,P.cyan,on(b,'ratio'),false,4.5);
  pin(g,...at(batch),P.lightCyan,ratio);
  const limit=on(b,'asymptote'), [,cy]=point(p,0,ceiling);
  g.line([p.left,cy,p.right,cy],P.gold,2.5,limit,false,true,true);
  ink(g,'β / C',p.right,cy-42,30,limit*before(b,'roughly'),P.gold,'right');
  ink(g,'Batch B',p.right,740,25,1,P.white,'right');
  anchor(g,'渐近天花板近 4,000','Asymptote β/C ≈ 3994',p.right,cy-46,28,on(b,'roughly'),'right');
  g.line([p.right-17,cy-8,p.right-17,cy+8],P.gold,2.3,on(b,'thousand'),false,true);
}
