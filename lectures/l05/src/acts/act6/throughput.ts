import {P,clamp,ease,mix,math,term,on,between,type Painter,type Stage,type Pt} from './ink';
import {bands} from './samples';

const inks=[P.blue,P.orange,P.green,P.coral,P.purple];
const X0=283,X1=1637,Y0=683,Y1=180;
export const allBands=[1,1,1,1,1];
const drops=[1280,1792,2560].map(n=>{
  const upper=bands[4].reduce((a,p)=>Math.abs(p[0]-n)<Math.abs(a[0]-n)?p:a);
  const lower=bands[0].find(([nn])=>nn>n)!;
  return {n,upper,lower};
});

// From the exact opening axes to an inset about the critical dimension.
// Clip the DATA in plot coordinates; text is re-set rather than shrunk or stretched.
type PlotState={
  weights:number[]; legend:number; zoom?:number; cliffs?:number; roof?:number; scan?:number;
  scatterA?:number; wideText?:number; localText?:number;
};
export function graph(g:Stage,{zoom=0,weights,cliffs=0,legend,roof=0,scan=0,scatterA=1,
  wideText=1,localText=0}:PlotState){
  const x0=mix(X0,1059,zoom),x1=mix(X1,1667,zoom);
  const y0=mix(Y0,454,zoom),y1=mix(Y1,162,zoom);
  const lo=1580*zoom,hi=mix(4096,2005,zoom),vmax=mix(290,240,zoom);
  const x=(n:number)=>mix(x0,x1,(n-lo)/(hi-lo)),y=(v:number)=>mix(y0,y1,v/vmax);
  g.line([x0,y0,x1+37,y0],P.axis,2.4,1,true,true);
  g.line([x0,y0,x0,y1-16],P.axis,2.4,1,true,true);
  const old=wideText,local=localText;
  function ticks(ns:number[],vs:number[],a:number){
    for(const n of ns){
      const xx=x(n);if(n<lo||n>hi)continue;
      g.line([xx,y0+1,xx,y0+9],P.axis,2,a);
      math(g,''+n,xx,y0+44,25,P.white,a,'center');
    }
    for(const v of vs){
      const yy=y(v);if(v>vmax)continue;
      g.line([x0-9,yy,x0,yy],P.axis,2,a);
      math(g,''+v,x0-32,yy,24,P.white,a,'right');
    }
  }
  ticks([0,1024,2048,3072,4096],[0,50,100,150,200,250],old);
  ticks([1664,1792,1920],[0,100,200],local);
  term(g,'方阵乘法','A100',X0,89,42,old);
  math(g,'TFLOP/s',X0-32,Y1-66,27,P.lightCyan,old,'right');
  math(g,'TFLOP/s',1027,96,27,P.lightCyan,local,'right');
  term(g,'矩阵维度','N',X1+15,786,30,old,'right');
  math(g,'N',x1+12,y0+79,29,P.white,local,'right');

  // Line opacity is deliberately below marker opacity: a sampled observation
  // remains a dot, not a made-up value between consecutive dimensions.
  bands.forEach((series,k)=>{
    const focus=weights[k],col=inks[k];
    const pts:Pt[]=[];
    series.forEach(([n,v],i)=>{
      if(n<lo||n>hi||v>vmax)return;
      const px=x(n),py=y(v);
      pts.push([px,py]);
      // Decimate in source coordinates so panning never flips which points are lit.
      const detail=i%2?clamp((zoom-.5)/.24):1;
      g.dot(px,py,k<2?3.3:4,P.white,detail*scatterA*mix(.69,.21,legend)*(1-focus),true);
      g.dot(px,py,k<2?3.3:4,col,detail*.97*focus,true);
    });
    g.path(pts,col,2,.60*focus,true);
  });
  if(roof>0){
    const xR=x0+350;
    g.line([x0+88,y0-79,xR,y0-270],P.gold,2.6,roof,true);
    g.tex('I \\propto N',x0+188,y0-247,38,'formula',{color:P.gold,a:roof,write:roof});
    g.dot(mix(x0+88,xR,scan),mix(y0-79,y0-270,scan),6.2,P.gold,roof);
  }
  for(const [i,{n,upper,lower}] of drops.entries()){
    if(n<lo||n>hi||!cliffs)continue;
    const a=cliffs*(i===1?1:.42);
    // Connect measured markers at their sampled x positions. The integer
    // 1792/1793 labels refer to tile arithmetic, not extra benchmark values.
    g.line([x(upper[0]),y(upper[1])+14,x(lower[0]),y(lower[1])-14],P.coral,3,a,true);
    g.dot(x(upper[0]),y(upper[1]),6.2,P.coral,a);
    g.dot(x(lower[0]),y(lower[1]),6.2,P.coral,a);
  }
  const leg=legend*old;
  if(leg){
    term(g,'整除因子','Divisor',758,89,27,leg);
    ['Odd','÷2','÷8','÷16','÷32'].forEach((s,k)=>{
      const xx=1056+122*k,a=leg*(.34+.66*weights[k]);
      g.dot(xx,89,6,inks[k],a);
      math(g,s,xx+30,89,30,inks[k],a);
    });
  }
  g.text('Horace He, 2024',X0,788,21,'source',{align:'left',font:'math',color:P.white,a:old});
}
export const strata:Painter=(g,b)=>{
  const group=on(b,'group',35);
  const weights=['odd','two','eight','sixteen','thirtyTwo'].map(k=>.20*group+.80*on(b,k,17));
  graph(g,{weights,legend:group,roof:on(b,'rise',26)*(1-group),scan:between(b,'size','group'),
    scatterA:.6+.4*ease((b.frame-19)/28)});
};
