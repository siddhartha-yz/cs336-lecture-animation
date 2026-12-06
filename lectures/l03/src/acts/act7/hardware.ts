import {Stage, Clock, P, clamp, mix, ease, on, between, txt, anchor, arcLine, mesh, bracket, line, type XY} from './ink';

function meter(g:Stage,x:number,c:string,level:number,opacity:number) {
  const y=419,r=153,lo=Math.PI*.84,hi=Math.PI*2.16;
  arcLine(g,x,y,r,lo,hi,P.axis,2,opacity);
  for(let i=0;i<=36;i++){
    const theta=mix(lo,hi,i/36), major=i%6===0;
    const radial=(rad:number):XY=>[x+rad*Math.cos(theta),y+rad*Math.sin(theta)];
    const p=radial(r+7),q=radial(r+(major?26:15));
    g.line([...p,...q],i/36<=level?c:P.axis,major?3:1.5,opacity,false,true);
  }
  if(level>.002)arcLine(g,x,y,r-9,lo,mix(lo,hi,level),c,7,opacity);
  const angle=mix(lo,hi,level);
  line(g,x-11*Math.cos(angle),y-11*Math.sin(angle),x+125*Math.cos(angle),y+125*Math.sin(angle),c,4,opacity);
  g.dot(x,y,9,P.white,opacity,true);g.dot(x,y,4,c,opacity,true);
  for(let i=0;i<20;i++){
    const bx=x-150+15*i, by=553;
    g.rect([bx,by,12,24],c,1,.30*opacity);
    g.data([bx,by,12,24],c,opacity*clamp(20*level-i));
  }
}
export function bills(g:Stage,b:Clock) {
  const chapter=1-on(b,'chapterOut',24), unroll=1-chapter;
  const calc=on(b,'compute',42), mem=on(b,'traffic',48), ratio=on(b,'ratio',45);
  const deploy=between(b,'deploy','two');
  const l=.16+.27*deploy+.47*calc-.13*on(b,'balance',72);
  const r=.12+.21*deploy+.52*mem-.10*on(b,'balance',72);
  meter(g,554,P.gold,l, .18+.82*unroll);
  meter(g,1366,P.lightCyan,r, .18+.82*unroll);
  if(chapter>0){
    txt(g,'CS336   /   VII',960,255,26,P.gold,chapter);
    txt(g,'推理内存墙',960,366,82,P.white,chapter);
    txt(g,'The Inference Memory Wall',960,465,52,P.lightCyan,chapter);
  }
  anchor(g,'计算','Compute FLOPs',554,166,42,unroll,'center',P.gold);
  anchor(g,'搬运','HBM Traffic',1366,166,42,unroll,'center',P.lightCyan);
  g.tex('a \\times b + c',554,495,38,'formula',{color:P.white,a:unroll,align:'center'});
  txt(g,'HBM  ⇄  SM',1366,495,37,P.white,unroll);
  // The tilted beam lives below both meters. Its endpoint loads move with the beam.
  const dy=(r-l)*68;const y=691;
  line(g,554,y-dy,1366,y+dy,P.white,4,unroll);
  for(const [x,ey,color] of [[554,y-dy,P.gold],[1366,y+dy,P.lightCyan]] as const){
    line(g,x,ey-52,x,ey,color,2,unroll);
    g.path([[x-50,ey-50],[x,ey-34],[x+50,ey-50]],color,3,unroll,true);
    g.dot(x,ey,6,color,unroll,true);
  }
  g.path([[933,y+37],[960,y],[987,y+37],[933,y+37]],P.white,2,unroll,true);
  anchor(g,'访存计算比','Bytes / FLOP',960,795,37,unroll*(.18+.82*ratio));
}

function roofline(g:Stage,x:number,y:number,w:number,h:number,load:number,a:number){
  const knee:XY=[x+w*.56,y-h*.77], base:XY=[x+20,y-12];
  line(g,x,y,x+w+22,y,P.axis,2,a,true);
  line(g,x,y,x,y-h-12,P.axis,2,a,true);
  g.path([base,knee,[x+w,knee[1]]],P.green,3.5,a,true);
  const px=mix(base[0]+23,x+w*.9,load),py=mix(base[1],knee[1],clamp((px-base[0])/(knee[0]-base[0])));
  g.line([px,py+10,px,y],P.green,1.5,.7*a,false,false,true);
  g.dot(px,py,8,P.green,a,true);
  txt(g,'FLOP/s',x-13,y-h-25,22,P.white,a);
  txt(g,'FLOP / byte',x+w,y+30,24,P.white,a,'right');
}
export function prefill(g:Stage,b:Clock){
  const batch=on(b,'batch',48), parallel=on(b,'parallel',50), ops=on(b,'ops',26);
  const mem=on(b,'mem'), heads=on(b,'heads'), weights=on(b,'weights'), div=on(b,'divide',38);
  anchor(g,'并行预填充','Prompt prefill',222,114,46,1,'left');
  const x=243,y=237,w=255,h=167, gap=9;
  // Separate batches, not an isometric cube. Each row is a token; all rows share W.
  for(let k=1;k>=0;k--){
    const yy=y+(h+gap)*k, a=k===0?1:(.18+.82*batch);
    mesh(g,[x,yy,w,h],7,4,P.lightCyan,a);
    for(let j=0;j<4;j++){
      const sy=yy+(j+.5)*h/4,ey=360+(j-1.5)*18+k*28;
      const path:XY[]=[[x+w+10,sy],[542,sy],[607,ey],[633,ey]];
      g.path(path,P.lightCyan,1.7,a*(.3+.7*parallel),true);
      const t=clamp((b.frame-b.row.cues.parallel-(j%2)*3)/42);
      if(t>0&&t<1)g.dot(mix(x+w+10,630,t),mix(sy,ey,ease(t)),5,P.white,a);
    }
  }
  mesh(g,[642,318,155,155],5,5,P.gold,1);
  txt(g,'W [d, d]',719,277,32,P.gold);
  anchor(g,'共用权重','Shared W',719,516,25,parallel,'center',P.gold);
  line(g,810,396,859,396,P.white,2,.4+.6*parallel,true);
  mesh(g,[878,332,112,128],4,4,P.green,.18+.82*parallel);
  txt(g,'Tensor core',932,505,25,P.green);
  bracket(g,x,606,w,P.lightCyan);
  txt(g,'X [B, N, d]',x+w/2,650,34,P.lightCyan,1,'center','formula');
  // Shazeer (2019), §2.3.1. BN² is per head, not the entire logits tensor.
  txt(g,'FLOPs',1118,198,27,P.gold,1,'left');
  g.tex('O(B N d^2)',1118,265,56,'formula',{color:P.white,a:.22+.78*ops,align:'left'});
  txt(g,'HBM',1118,380,27,P.lightCyan,.28+.72*mem,'left');
  g.tex('O(B N d + H \\cdot B N^2 + d^2)',1118,441,40,'formula',{color:P.white,a:mem,align:'left'});
  g.tex('B N^2 / \\text{head}',1118,510,29,'formula',{color:P.lightCyan,a:heads*(1-div),align:'left'});
  g.tex('k = d/H,\\quad N \\le d',1395,510,29,'formula',{color:P.white,a:div,align:'left'});
  line(g,1118,565,1678,565,P.axis,1.5,.3+.7*weights);
  txt(g,'Bytes / FLOP',1118,635,28,P.lightCyan,div,'left');
  g.tex('O\\!\\left(\\frac{1}{k} + \\frac{1}{BN}\\right)',1118,722,46,'formula',{color:P.white,a:div,align:'left'});
  roofline(g,635,776,333,149,on(b,'saturated',55),.50+.5*ops);
}
