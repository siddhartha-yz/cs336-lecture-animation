import {Clock,Stage,PALETTE as P,makeCam3D,mix,onAt,phaseSwap,type Point,type Shot,type Table} from '../../../studio/core';

type Draw = (g:Stage,b:Clock,row:Shot,table:Table)=>void;
type Fn = (u:number)=>number;
const {cyan:X,green:Y,gold:G,white:W}=P;
const tint=(c:string,s:string)=>'\\textcolor{'+c+'}{'+s+'}';
const x=(s:string)=>tint(X,s),y=(s:string)=>tint(Y,s);
// Keep the density and its graph together, leave operators neutral.
const px=x('p_{X}(x)'),py=y('p_{Y}(y)');
const fx=x('f_{X}(x)'),fy=y('f_{Y}(y)');
const likelihood=(p:string)=>y(p+'_{Y\\mid X}(y\\mid x)');
const posterior=(p:string)=>x(p+'_{X\\mid Y}(x\\mid y)');
const joint=(p:string)=>tint(P.blue,p+'_{X,Y}(x,y)');
const frac=(num:string,den:string)=>'\\dfrac{'+num+'}{'+den+'}';
const product=(p:string)=>(p==='p'?px:fx)+'\\,'+likelihood(p);
const bayes=(p:string)=>posterior(p)+'='+frac(product(p),p==='p'?py:fy);
function math(g:Stage,s:string,u:number,v:number,size:number,a:number,color:string=W,write=1) {
  g.tex(s,u,v,size,'formula',{a,color,write});
}
function say(g:Stage,s:string,u:number,v:number,size:number,a:number,color:string=G) {
  g.text(s,u,v,size,'anchor',{a,color});
}
const beat=(b:Clock)=>(frame:number,duration=55)=>onAt(b,frame,duration);
const swap=(b:Clock,frame:number)=>phaseSwap(onAt(b,frame-16,34));
function samples(n:number,f:(t:number)=>Point):Point[] {
  return Array.from({length:n+1},(_,i)=>f(i/n));
}
// Schematic profiles only. The height and width are in canvas coordinates.
const bell=(u:number,c:number,s:number)=>Math.exp(-.5*((u-c)/s)**2);
const prior:Fn=u=>.86*bell(u,.365,.113)+.53*bell(u,.657,.097);

const conditional:Fn=u=>bell(u,.61,.105);
function profile(g:Stage,cx:number,v:number,w:number,h:number,f:Fn,color:string,a:number,t=1,fill=.19){
  if(a<=0)return;
  const l=cx-w/2;
  const pts=samples(112,u=>[l+w*u*t,v-h*f(u*t)]);
  g.line([l-18,v,l+w+26,v],P.gloss,2.5,a,true);
  g.line([l,v+13,l,v-h*1.08],P.gloss,2.5,a,true);
  for(let j=1;j<=8;j++){
    const u=l+j*w/8,k=v-j*h/8;
    g.line([u,v-7,u,v+7],P.gloss,1.9,a);
    g.line([l-6,k,l+6,k],P.gloss,1.9,a);
  }
  g.poly([[l,v],...pts,[l+w*t,v]],{fill:color,a,fillAlpha:fill});
  g.path(pts,color,4.5,a,true);
}
function masses(g:Stage,cx:number,v:number,w:number,h:number,f:Fn,c:string,a:number,n=9){
  const dx=w/n;
  g.line([cx-w/2-10,v,cx+w/2+26,v],P.gloss,3,a,true);
  for(let j=0;j<n;j++){
    const u=(j+.5)/n,z=h*f(u);
    const x=cx+w*(u-.5);
    g.line([x,v,x,v-z],c,4.5,a);
    g.dot(x,v-z,7.3,c,a,true);
  }
}
function gauge(g:Stage,cx:number,v:number,r:number,reading:number,a:number){
  const dial=(u:number,s:number):Point=>[cx+r*s*Math.sin(u),v-r*s*Math.cos(u)];
  g.path(samples(72,t=>dial((t-.5)*2.38,1)),W,5,a);
  for(let j=-10;j<=10;j++)g.path([dial(j*.11,1),dial(j*.11,j%5?.925:.81)],j%5?P.gloss:W,j%5?3:5,a);
  g.path([dial(reading,-.11),dial(reading,.92)],G,7,a);
  g.dot(cx,v,14,G,a,true);
}
function flow(g:Stage,lo:number,hi:number,v:number,a:number,c:string=W){
  g.line([lo,v,mix(lo,hi,a),v],c,5,a,true);
}


// One coordinate system, from a rack of discrete masses to a joint density.
// Rods in each column and the continuous mesh sample the same schematic shape.
type Projection=(u:number,v:number,z:number)=>Point;
const sx=1.68,sy=1.33;
// Y and X|Y are Gaussian. The mesh is a viewport, not a truncation of the support.
// All heights below use this same joint (up to a fixed drawing scale).
const syDev=.63, noise=.56, slope=.6;
const surfaceZ=(u:number,v:number)=>1.59*bell(u,slope*v,noise)*bell(v,0,syDev);
const marginalX:Fn=t=>bell(sx*(2*t-1),0,Math.hypot(noise,slope*syDev));
const jointViewpoint=()=>view(-.35,.52);

function view(yaw:number,pitch:number,cy=524,zoom=1,cx=564):Projection{
  const cam=makeCam3D({cx,cy,dist:14,scale:3100*zoom,yaw,pitch});
  return (u,v,z)=>{
    const {x,y}=cam.project([u,v,z]);
    return [x,y];
  };
}
function axes(g:Stage,p:Projection,a:number,depth=1){
  if(a<=0)return;
  const y0=-sy*depth;
  for(let j=-4;j<=4;j++){
    const u=sx*j/4,v=sy*j/4;
    g.path([p(u,-sy,0),p(u,sy,0)],P.gloss,1.25,a*depth*.42);
    g.path([p(-sx,v,0),p(sx,v,0)],P.gloss,1.25,a*depth*.42);
    g.path([p(u,y0,-.023),p(u,y0,.023)],P.gloss,2,a*.84);
    g.path([p(-sx,v,-.023),p(-sx,v,.023)],P.gloss,2,a*depth*.84);
  }
  g.path([p(-sx,y0,0),p(sx+.1,y0,0)],P.gloss,2.8,a);
  g.path([p(-sx,-sy,0),p(-sx,sy+.1,0)],P.gloss,2.8,a*depth);
  const [xx,xy]=p(sx+.18,y0,0),[yx,yy]=p(-sx,sy+.1,0);
  math(g,'x',xx-10,xy+35,42,a,X);
  math(g,'y',yx,yy-35,42,a*depth,Y);
}
// A blue/teal two-direction wire net. Depth comes from perspective and
// occlusion, not glints or a radial highlight. Remove only the foreground.
function mesh(g:Stage,p:Projection,a:number,height:number,y0:number,open:number){
  if(a<=0)return;
  const low=mix(-sy,y0,open),n=19;
  const row=(v:number)=>samples(36,t=>{
    const u=sx*(2*t-1);return p(u,v,surfaceZ(u,v)*height);
  });
  let far=row(sy);
  for(let j=1;j<=n;j++){
    const v=mix(sy,low,j/n),near=row(v);
    g.poly([...far,...near.slice().reverse()],{fill:P.green,fill2:P.cyan,a,fillAlpha:.62});
    g.path(far,X,1.95,a*.78);
    far=near;
  }
  g.path(far,X,2.7,a);
  for(let j=0;j<=22;j++){
    const u=sx*(j/11-1);
    const column=samples(40,t=>{
      const v=mix(low,sy,t);
      return p(u,v,surfaceZ(u,v)*height);
    });
    g.path(column,Y,1.65,a*.78);
  }
}
const rods=Array.from({length:7},(_,j)=>{
  const u=.42*(j-3);
  const h=Array.from({length:5},(_,k)=>surfaceZ(u,.49*(k-2)));
  return {u,h};
});
// Complete the chosen column before moving its copy to the marginal axis.
function marginalMass(g:Stage,p:Projection,appear:number,carry:number,rest:number,alpha=1){
  const base=704,cx=1430;
  g.line([1110,base,1765,base],P.gloss,2.7,appear*alpha,true);
  rods.forEach(({h},j)=>{
    const sum=h.reduce((s,v)=>s+v,0);
    const x=cx+(j-3)*89,top=base-68*sum;
    if(j!==3){
      g.line([x,base,x,top],X,4.5,rest*alpha);
      g.dot(x,top,7.3,X,rest*alpha);
      return;
    }
    const foot=p(0,-sy,0),tip=p(0,-sy,sum*.48);
    // Lift the copy over the x tick without changing its height.
    const lift=104*Math.sin(Math.PI*carry);
    const tx=mix(tip[0],x,carry),ty=mix(tip[1],top,carry)-lift;
    const a=alpha*Math.min(1,carry*8);
    g.line([mix(foot[0],x,carry),mix(foot[1],base,carry)-lift,tx,ty],G,6,a);
    g.dot(tx,ty,9,G,a);
    math(g,'x',cx,762,44,alpha*carry,G);
  });
}
// The x-interval of the gold strip is also the width of this small footprint.
const stripLo=.34, stripHi=.42;
function footprint(g:Stage,p:Projection,a:number){
  if(a<=0)return;
  const l=sx*(2*stripLo-1),r=sx*(2*stripHi-1);
  const corners=[[l,-.89],[r,-.89],[r,-.57],[l,-.57]];
  const floor=corners.map(([u,v])=>p(u,v,0));
  const roof=corners.map(([u,v])=>p(u,v,surfaceZ(u,v)));
  g.poly(floor,{fill:G,fillAlpha:.84,line:G,st:3.5,a});
  for(let i=0;i<4;i++)g.path([floor[i],roof[i]],G,2.6,a*.93);
  g.poly(roof,{fill:G,fillAlpha:.47,line:G,st:3.2,a});
}
function pmf(g:Stage,p:Projection,alpha:number,expand:number,select:number,focus:number,stack:number,rise=1){
  if(alpha<=0)return;
  rods.forEach(({u,h},j)=>{
    let z=0;
    const chosen=j===3;
    const open=expand*(1-(chosen?stack:0));
    for(let k=4;k>=0;k--){
      const v=.49*(k-2),y0=mix(-sy*expand,v,open);
      const m=h[k]*rise;
      const base=z*(1-open);
      const top=base+m*.48;
      z+=m*.48;
      const lo=p(u,y0,base),hi=p(u,y0,top);
      const a=alpha*(chosen?1:1-.36*select);
      const pick=chosen?Math.max(select,k===2?focus:0):0;
      g.path([lo,hi],X,5.2,a);
      g.dot(...hi,7.6,X,a*(k===0?1:open),true);
      if(chosen){
        g.path([lo,hi],G,6.3,a*pick);
        g.dot(...hi,9.2,G,a*pick,true);
      }
    }
  });
}
// The sampled plane and its moving copy have identical vertices at take-off.
// Once front-facing, each ordinate scales by the same conditional normalizer.
function slice(g:Stage,p:Projection,y0:number,a:number,travel:number,normalize:number,heightScale=156){
  if(a<=0)return;
  const start=p(-sx,y0,0),end=p(sx,y0,0);
  const curve=(u:number)=>surfaceZ(sx*(2*u-1),y0);
  const trace=samples(112,u=>p(sx*(2*u-1),y0,curve(u)));
  const planeHeight=1.67*bell(y0,0,.63);
  const corners:Point[]=[start,end,p(sx,y0,planeHeight),p(-sx,y0,planeHeight)];
  g.poly(corners,{fill:G,fillAlpha:.015,a});
  g.path([...corners,start],G,1.8,a*.72,false,true);
  g.poly([start,...trace,end],{fill:G,a,fillAlpha:.10});
  g.path([start,end],G,3,a);g.path(trace,G,6.5,a);
  if(travel<=0)return;
  const dx=709,dy=782,left=1092;
  const move=(u:number,z:number):Point=>{
    const [x,y]=p(sx*(2*u-1),y0,z);
    return [mix(x,left+u*dx,travel),mix(y,dy-z*heightScale,travel)-42*Math.sin(Math.PI*travel)];
  };
  const lifted=samples(112,u=>move(u,curve(u)));
  const raw0=move(0,0),raw1=move(1,0);
  const copyAlpha=a*Math.min(1,travel*5);
  g.path([raw0,raw1],P.gloss,2.6,copyAlpha);
  g.path(lifted,G,4,copyAlpha*(1-normalize));
  g.poly([raw0,...lifted,raw1],{fill:G,a:copyAlpha*(1-normalize),fillAlpha:.18});
  g.path(lifted,G,3.8,normalize*a,true,true);
  // Data range spans 2*sx units. The display uses the same y scale for
  // the normalized joint and conditional densities.
  const gain=syDev*Math.sqrt(2*Math.PI)/bell(y0,0,syDev);
  const adjusted=samples(112,u=>[left+dx*u,dy-heightScale*curve(u)*mix(1,gain,normalize)]);
  const alpha=normalize*a;
  g.poly([[left,dy],...adjusted,[left+dx,dy]],{fill:X,fillAlpha:.23,a:alpha});
  g.path(adjusted,X,5.7,alpha);
  math(g,'x',1834,dy+3,43,a*travel,X);
}


const SCENES:Record<string,Draw>={
  a1_01_agenda(g,b){
    const at=beat(b), [one,two]=swap(b,1148),start=at(34),density=at(215,161),infer=at(464,94);
    const func=at(1542,78),out=at(1703,154),shift=at(998,140);
    const left=mix(960,484,infer),w=mix(1090,604,infer);
    say(g,'Continuous random variables',960,133,68,at(215)*(1-at(464,32)));
    say(g,'Inference',960,133,72,infer*one);
    say(g,'Derived distributions',960,133,72,two);
    math(g,'\\text{Lecture 10}',960,328,83,at(34,18)*(1-at(215)),W,at(34,103));
    profile(g,left,662,w,342,prior,X,start,density);
    math(g,'X',left,752,68,density,X);
    math(g,fx,left,275,59,at(1352,15),W,at(1352,69));
    // First read from an observation back to X. Then use the same X as input.
    gauge(g,1436,612,268,-.5+.92*at(613,168),infer*(1-shift));
    math(g,'Y',1436,752,68,infer*(1-shift),Y);
    flow(g,1110,825,510,at(464,117)*(1-shift),G);
    math(g,'g',960,432,65,func,G);
    flow(g,817,1101,510,func);
    math(g,'Y=g(X)',1436,752,64,at(1542,18),Y,at(1542,88));
    profile(g,1436,662,604,351,conditional,Y,out,out);
    math(g,'?',1436,275,66,at(1776),Y);
    g.line([1294,817,1294+284*at(1878,86),817],G,5,at(1878));
  },
  a1_02_joint(g,b){
    const at=beat(b),disc=at(282),multi=at(635,150);
    const [before]=swap(b,2293),[opening,model]=swap(b,282);
    const [single,jointView]=swap(b,800),[def,mult]=swap(b,1576);
    const [intro,rule]=swap(b,1265);
    say(g,'The big picture',960,302,76,opening);
    g.line([629,396,629+662*at(112,101),396],X,3.5,opening);
    say(g,'Discrete random variables',1418,164,53,model*intro);
    say(g,'Conditional probability',1418,164,51,rule*def);
    say(g,'Multiplication rule',1418,164,56,mult*before);
    const cam=view(-.35*multi,.52*multi,mix(705,524,multi));
    axes(g,cam,disc,multi);
    const group=at(1864,75)*(1-at(2063))+at(2396,54);
    const focus=at(941,78)*(1-at(1864))+at(2063,76);
    pmf(g,cam,disc,multi,group,focus,at(2556,96),at(282,127));
    math(g,px,1418,407,82,at(481,21)*single,W,at(481,77));
    math(g,joint('p'),1418,324,75,jointView*before,W,at(800,99));
    math(g,'=',1418,449,68,rule*before);
    math(g,px,1235,540,60,rule*before,W,at(1265,64));
    math(g,'\\cdot',1354,540,64,rule*before);
    math(g,likelihood('p'),1566,540,60,at(941,22)*before,W,at(941,117));
    g.line([1150,609,1321,609],X,4,at(1864)*(1-at(2063)));
    g.line([1386,609,1744,609],Y,4,at(2063)*before);
    math(g,px+'=',1239,178,61,at(2353,18),W,at(2353,95));
    math(g,'\\sum_y '+joint('p'),1548,178,64,at(2485,18),W,at(2485,66));
    marginalMass(g,cam,at(2353,46),at(2664,90),at(2777,50));
  },
  a1_03_density(g,b){
    const at=beat(b);
    const [formula,units]=swap(b,979),[one,two]=swap(b,1380),[area,cutting]=swap(b,1752);
    const cam=jointViewpoint(), sweep=at(158,121);
    axes(g,cam,1);
    pmf(g,cam,1-sweep,1,1-sweep,0,1-sweep);
    const cut=at(2153,80),y0=.43-.65*at(2497,115);
    mesh(g,cam,sweep,1,y0,cut);
    footprint(g,cam,at(1514,46)*area);
    slice(g,cam,y0,cut,at(2946,111),at(3269,97));

    // Add the continuous counterpart below each discrete identity, never over it.
    const detail=at(31,46);
    marginalMass(g,cam,1,1,1,1-detail);
    math(g,joint('p')+'='+product('p'),1441,556,54,at(86,46)*formula);
    math(g,joint('f')+'='+product('f'),1441,716,54,at(386,16)*formula,W,at(386,83));
    const lineY=178;
    math(g,px+'=',1239,lineY,61,formula);
    math(g,'\\sum_y '+joint('p'),1548,lineY,64,formula);
    math(g,fx+'=\\int '+joint('f')+'\\,dy',1441,352,58,at(538,16)*formula,W,at(538,78));

    // The left-hand surface never disappears. On the right its actual marginal
    // is plotted in peak-relative units; no unrelated example replaces it.
    const marginal=units*one,band=at(1238,40);
    math(g,fx,1472,174,74,marginal,W,at(979,53));
    profile(g,1472,748,646,338,marginalX,X,marginal,at(1058,86));
    profileBand(g,1472,748,646,338,marginalX,stripLo,stripHi,G,band*marginal);
    say(g,'Probability per unit length',1472,303,46,at(1201,28)*one);
    math(g,joint('f'),1440,302,77,two*area,W,at(1380,64));
    say(g,'Probability per unit area',1440,467,48,at(1466,36)*area);
    say(g,'Conditional density',1446,107,56,cutting,X);
    math(g,posterior('f'),1250,276,59,cutting,W,at(1752,81));
    math(g,'='+frac(tint(G,'f_{X,Y}(x,y)'),fy),1624,276,59,at(2356,18),W,at(2356,97));
    say(g,'Fixed y',346,95,46,at(2663,38),G);
    g.line([1581,384,1751,384],Y,4,at(3214,33)*(1-at(3406,43)));
  },

  a1_04_why(g,b){
    const at=beat(b),[before,after]=swap(b,817);
    masses(g,421,616,516,273,prior,X,at(0),8);
    profile(g,1499,616,516,273,prior,Y,at(0));
    math(g,'\\mathbb E[X]',960,313,64,at(146,18)*before,W,at(146,59));
    math(g,'\\mathrm{var}(X)',960,455,60,at(233,18)*before,W,at(233,63));
    math(g,'F_X(x)',960,597,64,at(312,18)*before,W,at(312,62));
    say(g,'Discrete',421,702,51,at(618),X);
    say(g,'Continuous',1499,702,51,at(677),Y);
    say(g,'Why is probability useful?',960,141,63,after,G);
  },
  a1_05_measurement(g,b){
    const at=beat(b),[begin,types]=swap(b,1384),[kinds,setup]=swap(b,1824);
    const [a,c]=swap(b,1483),[sep,combo]=swap(b,1590),[disc,continuous]=swap(b,2366);
    const obs=at(2947,80),signal=at(2616,110);
    profile(g,409,608,516,296,prior,X,begin*at(0));
    math(g,'X',409,722,69,begin,X);
    gauge(g,1480,595,265,-.53+.94*at(228,146),begin*at(0));
    flow(g,1144,772,461,at(463,124)*begin,G);
    math(g,'?',409,214,76,begin*at(576),G);
    say(g,"Bayes’ rule",960,145,66,begin*at(842));
    masses(g,409,608,516,296,prior,X,types*a);
    profile(g,409,608,516,296,prior,X,c*kinds*sep);
    masses(g,409,608,516,296,prior,X,combo*kinds);
    masses(g,1480,608,516,296,conditional,Y,types*a);
    profile(g,1480,608,516,296,conditional,Y,c*kinds);
    math(g,'X',409,722,69,types,X);
    math(g,'Y',1480,722,69,types*kinds,Y);
    g.line([732,465,1141,465],G,4,types*kinds,true);
    say(g,'Unknown',409,165,50,setup);
    masses(g,409,608,516,296,prior,X,at(2016,108)*disc);
    profile(g,409,608,516,296,prior,X,continuous);
    math(g,px,409,806,52,at(2282,16)*disc,W,at(2282,46));
    math(g,fx,409,806,52,at(2465,16),W,at(2465,64));
    flow(g,724,829,491,signal);
    gauge(g,1050,564,202,-.25+.48*at(2746,109),signal);
    say(g,'Measuring device',1050,200,45,at(2746));
    flow(g,1272,1420,491,at(2899,74));
    math(g,'Y',1604,492,107,obs,Y);
    say(g,'Observable',1604,165,50,obs);
    g.line([1553,585,1655,585],G,6,at(3439));
    math(g,'?',1050,721,84,at(3619),G);
  },
  a1_06_model(g,b){
    const at=beat(b),[disc,cont]=swap(b,942),fix=at(564,86),got=at(1643,96);
    const [forward,back]=swap(b,1752);
    gauge(g,907,568,211,-.32+.48*at(766,97)+.29*got,1);
    say(g,'Measuring device',907,218,43,at(120));
    math(g,'X',314,484,96,1,X);
    math(g,'=x',459,484,65,fix,X);
    flow(g,554,683,484,forward);
    flow(g,1132,1245,484,forward);
    masses(g,1522,631,484,278,conditional,Y,disc,9);
    profile(g,1522,631,484,278,conditional,Y,cont);
    math(g,likelihood('p'),1522,201,63,disc*at(246,18),W,at(246,101));
    math(g,likelihood('f'),1522,201,63,at(1066,18),W,at(1066,105));
    g.line([1335,276,1709,276],Y,5,at(1333)*(1-got));
    const u=1522+.17*484;
    g.line([u,644,u,644-332*got],G,5,got);
    math(g,'y',u,705,58,got,G);
    g.bezier([1470,676],[1200,767],[671,771],[369,607],G,{a:back,st:5,t:at(1752,111),arrow:true});
    math(g,'?',314,273,86,at(1889),G);
  },
  a1_07_posterior(g,b){
    const at=beat(b),[curves,conditionalForms]=swap(b,1534);
    const old=at(263,148),now=at(877,148);
    math(g,'X',470,182,90,curves,X);
    profile(g,470,653,687,332,prior,X,curves*old,old);
    g.line([259,319,677,690],P.coral,7,curves*at(612)*(1-now));
    gauge(g,960,544,121,.37,curves*now);
    profile(g,1450,653,687,332,conditional,G,curves*now,now);
    math(g,fx,470,761,60,curves*at(263,24),W,at(263,78));
    math(g,posterior('f'),1450,761,60,curves*at(1325,20),W,at(1325,114));
    say(g,'Given the measurement',1450,182,47,curves*at(1325));
    const reverse=at(1807,162);
    math(g,'X',mix(492,1428,reverse),429-149*Math.sin(Math.PI*reverse),115,conditionalForms,X);
    math(g,'Y',mix(1428,492,reverse),429+149*Math.sin(Math.PI*reverse),115,conditionalForms,Y);
    flow(g,646,1274,429,conditionalForms*(1-at(1807,46)));
    flow(g,646,1274,429,at(1930,73),G);
    math(g,likelihood('f'),960,141,70,conditionalForms,W,at(1534,106));
    math(g,posterior('f'),960,765,70,at(1716,18),W,at(1716,106));
  },
  a1_08_radar(g,b){
    const at=beat(b),[algebra]=swap(b,2116);
    const [binary,general]=swap(b,3665),[discrete,question]=swap(b,3918);
    // Trace both factorizations at the same left edge, then put the
    // posterior below them, leaving p_Y and its new denominator in view.
    const step=(latex:string,v:number,f:number,n:number)=>{
      math(g,'=',846,v,68,algebra*at(f,21));
      g.tex(latex,894,v,68,'formula',{align:'left',a:algebra*at(f,17),write:at(f,n)});
    };
    g.tex(px,894,121,68,'formula',{align:'left',a:algebra});
    g.tex(likelihood('p'),1091,121,68,'formula',{align:'left',a:algebra*at(410,18),write:at(410,116)});
    step(joint('p'),254,634,98);
    step(py,387,1092,84);
    g.tex(posterior('p'),1091,387,68,'formula',{align:'left',a:algebra*at(1238,18),write:at(1238,105)});
    g.line([901,441,901+176*at(1531,61),441],G,4,algebra*at(1531,23));
    say(g,"Bayes’ rule",443,257,64,at(1796)*algebra);
    const gather=at(2116,155);
    math(g,bayes('p'),960,mix(638,193,gather),73,discrete*at(1620,17),W,at(1620,122));
    g.line([1079,761,1079+197*at(1796,45),761],G,4,algebra*at(1796,22));
    const present=at(2491,86),echo=at(2830,102);
    math(g,'X',429,406,80,at(2309)*binary,X);
    math(g,'Y',1491,406,80,at(2658)*binary,Y);
    const plane:Point[]=[[-168,0],[-161,-29],[-125,-29],[-89,-10],[-37,-14],[-103,-117],[-71,-117],[36,-17],[127,-12],[158,0],[127,12],[36,17],[-71,117],[-103,117],[-37,14],[-89,10],[-125,29],[-161,29]];
    g.poly(plane.map(([u,v])=>[u+mix(285,429,present),v+595]),{fill:X,fillAlpha:.17,line:X,st:3,a:present*binary*(1-.78*at(2602)+.78*at(3106)-.78*at(3263))});
    say(g,'Present',429,779,44,at(2539,32)*binary*(1-at(2580,19))+at(3106)*binary*(1-at(3244,30)),X);
    say(g,'Absent',429,779,44,at(2602)*binary*(1-at(3072,30))+at(3277)*binary,P.coral);
    const sweep=-2.3+2.7*echo;
    for(const r of [53,103,153])g.path(samples(96,t=>[1491+r*Math.cos(t*2*Math.PI),623+r*Math.sin(t*2*Math.PI)]),Y,3,echo*binary);
    g.poly([[1491,623],...samples(36,t=>[1491+152*Math.sin(sweep-.68*t),623-152*Math.cos(sweep-.68*t)])],{fill:Y,a:echo*binary,fillAlpha:.16});
    g.line([1491,623,1491+152*Math.sin(sweep),623-152*Math.cos(sweep)],Y,5,echo*binary);
    g.path([[853,622],[914,622],[929,597],[944,636],[965,536],[981,681],[1003,622],[1064,622]],G,6,at(2857)*binary*(1-at(2951)));
    g.line([853,622,1064,622],G,4,at(2951)*(1-at(3048)));
    g.bezier([1292,579],[1112,449],[807,449],[628,579],G,{a:at(3048)*binary,t:at(3048,159),arrow:true,st:5});
    math(g,'p_{X\\mid Y}',960,664,63,at(3319)*binary,G);
    masses(g,493,687,612,294,prior,X,general*discrete);
    masses(g,1427,687,612,294,conditional,Y,general*discrete);
    say(g,'The continuous case?',960,173,74,question,G);
    profile(g,493,687,612,294,prior,X,question);
    profile(g,1427,687,612,294,conditional,Y,question);
  },
  a1_09_current(g,b){
    const at=beat(b),[wire,plot]=swap(b,1816);
    const current=at(422,71),instrument=at(575,73),noise=at(785,131);
    math(g,'X',410,252,84,at(58)*wire,X);
    g.line([143,518,681,518],X,5,at(127)*(1-current),true);
    const resistor:Point[]=[[143,518],[259,518],...samples(10,t=>[275+270*t,518+47*Math.cos(10*Math.PI*t)]),[561,518],[681,518]];
    g.path(resistor,X,6,current*wire);
    flow(g,166,286,410,current*wire,X);
    say(g,'Current',410,698,46,current*wire);
    gauge(g,968,619,240,-.4+.73*instrument+noise*(1-at(958,38))*(.17*Math.sin((b.frame-785)/23)+.09*Math.sin((b.frame-785)/11)),instrument*wire);
    profile(g,1518,619,476,242,u=>bell(u,.5,.145),Y,wire*at(958),at(958,109));
    say(g,'Gaussian noise',1518,713,44,wire*at(958));
    math(g,'Y',968,252,84,wire*at(1066),Y);
    g.path(samples(80,t=>[762+415*t,707]),G,4,at(1507)*wire);
    math(g,posterior('f'),960,173,79,plot,W,at(1816,99));
    gauge(g,464,636,266,.33,plot);
    math(g,'Y=y',464,754,59,at(2132,18),Y,at(2132,77));
    const draw=at(2314,202);
    profile(g,1284,699,877,341,conditional,X,at(2268),draw);
    math(g,'x',1778,712,56,at(2432),X);
  },
  a1_10_continuous(g,b){
    const at=beat(b),[bay,mixed]=swap(b,3338);
    const draw=at(251,146),fix=at(1286,83),lift=at(1556,115);
    const y0=.32,cam=jointViewpoint();
    axes(g,cam,bay);
    pmf(g,cam,1-draw,1,0,0,0);
    mesh(g,cam,draw*bay,1,y0,fix);
    slice(g,cam,y0,fix*bay,at(1435,112),lift,113);
    // Read p and f together; leave the marginal in the denominator in
    // place even while its integral is written above the original surface.
    math(g,joint('p')+'='+product('p'),1441,90,54,bay);
    math(g,joint('f')+'=',1238,209,54,at(416,21)*bay,W,at(416,75));
    math(g,fx,1463,209,54,at(535,19)*bay,W,at(535,79));
    math(g,likelihood('f'),1676,209,54,at(642,18)*bay,W,at(642,88));
    math(g,bayes('f'),1445,361,55,at(799,18)*bay,W,at(799,123));
    math(g,'Y=y',161,86,55,at(1376,18)*bay,Y,at(1376,60));
    g.line([1078,422,1317,422],X,4,at(1711,40)*(1-at(1864,48)));
    g.line([1529,451,1692,451],G,4,at(1936,56)*bay);
    math(g,fy+'=',401,84,54,at(1936,18)*bay,W,at(1936,55));
    math(g,'?',547,84,57,at(2004,28)*(1-at(2560,45)),G);
    math(g,'\\int '+product('f')+'\\,dx',734,84,52,at(2617,18)*bay,W,at(2617,132));
    math(g,'X',483,262,88,mixed,X);
    math(g,'Y',1437,262,88,mixed,Y);
    masses(g,483,711,634,307,prior,X,at(3575));
    profile(g,1437,711,634,307,conditional,Y,at(3679,46));
  }
};

function profileBand(g:Stage,cx:number,v:number,w:number,h:number,f:Fn,lo:number,hi:number,color:string,a:number){
  const l=cx-w/2;
  const pts=samples(84,t=>{const u=mix(lo,hi,t);return [l+u*w,v-h*f(u)];});
  g.poly([[l+w*lo,v],...pts,[l+w*hi,v]],{fill:color,a,fillAlpha:.58});
}

export function paintAct(g:Stage,b:Clock,row:Shot,table:Table){
  const painter=SCENES[row.id];
  if(!painter)throw new Error('Unknown shot '+row.id);
  painter(g,b,row,table);
}
