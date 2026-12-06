import {P, type Painter, text, eq, rule, grid, bracket, tick, on, between, phase, mix, ease, clamp, ridge, round} from './ink';

export const squareMatmul: Painter=(g,b)=>{
  const open=on(b,'open'), matrices=on(b,'squares'), bytes=on(b,'bytes'),
    work=on(b,'cubic'), ai=on(b,'ai',15), slider=on(b,'slide');
  // 3 * (989.5/3.35) ≈ 886.12. The first integer above the unrounded ridge is 887.
  const cross=3*ridge;
  const N=Math.round(mix(96,886,between(b,'slide','cross'))+138*between(b,'cross','finalN'));
  const intensity=N/3, above=smoothCross(N-cross), ink=N>=Math.ceil(cross)?P.green:P.coral;
  const xs=[197,403,609], y=292, sz=139;
  text(g,'搬运 · HBM traffic',198,144,40,P.lightCyan,open);
  text(g,'乘加 · Tensor Cores',1003,144,40,P.gold,open);
  g.tex('N \\times N \\;\\cdot\\; \\text{BF16}',749,188,30,'formula',{color:P.white,a:matrices,align:'right'});
  const arrays=[['X',P.cyan,'read1'],['W',P.purple,'read2'],['Y',P.green,'write']] as const;
  for(let i=0;i<3;i++){
    const [letter,c,cue]=arrays[i], x=xs[i], a=on(b,cue,18);
    eq(g,letter,x+sz/2,239,43,c,open,'center');
    grid(g,[x,y,sz,sz],5,5,c,open*(.19+.70*a));
    g.tex('2N^2',x+sz/2,y+sz+48,31,'formula',{color:P.white,a,align:'center'});
  }
  eq(g,'×',370,360,36,P.white,matrices,'center');eq(g,'=',578,360,36,P.white,matrices,'center');
  bracket(g,xs[0],xs[2]+sz,527,-14,P.lightCyan,bytes);
  g.tex('6N^2\\text{ bytes}',471,588,48,'formula',{color:P.lightCyan,a:bytes,align:'center'});
  const xx=1005, yy=265, box=190;
  // Fix one index k: every entry of Y receives one FMA. Sweep the same plane N times.
  grid(g,[xx,yy,box,box],6,6,P.gold,open*(.18+.45*work));
  const k=phase(b,'cubic',132), strip=Math.floor(k*6), currentCol=phase(b,'cubic',22);
  if(work){
    grid(g,[xx,yy,box,strip*box/6],6,Math.max(1,strip),P.gold,strip?work*.88:0);
    g.data([xx,yy+strip*box/6,box*currentCol,box/6],P.gold,work*.92);
  }
  grid(g,[xx,yy,box,box],6,6,P.green,above*.93);
  g.tex('N^2\\text{ FMA}',1240,298,42,'formula',{color:P.white,a:work,align:'left'});
  g.tex('k = 1 \\dots N',1240,386,37,'formula',{color:P.gold,a:work,align:'left'});
  rule(g,xx,527,1574,527,P.gold,2,work);
  g.tex('2N^3\\text{ FLOPs}',1288,588,48,'formula',{color:P.gold,a:work,align:'center'});
  g.tex('\\text{AI} = \\frac{N}{3}',962,664,42,'formula',{color:P.white,a:ai,align:'center'});
  const x0=250, x1=1639, lineY=759, X=(n:number)=>mix(x0,x1,n/1024);
  rule(g,x0,lineY,x1,lineY,P.axis,3,open);
  for(let j=0;j<=8;j++)tick(g,X(j*128),lineY,13,P.axis,open);
  const r=X(cross), px=X(N);
  tick(g,r,lineY,63,P.gold,slider);
  text(g,'N ≈ 886',r-16,lineY-47,28,P.gold,slider,'right');
  tick(g,px,lineY,33,ink,slider);
  g.dot(px,lineY,10,ink,slider,true);
  eq(g,'N = '+round(N),x0,lineY+58,36,P.white,slider);
  eq(g,'AI = '+intensity.toFixed(1),952,lineY+58,39,ink,slider,'center');
  eq(g,'> 295',1258,lineY+58,36,P.green,on(b,'finalAI'));
  text(g,'Compute-bound',x1,lineY-49,29,P.green,on(b,'bound'),'center');
};
function smoothCross(delta:number){return ease(clamp((delta+.5)/5));}
