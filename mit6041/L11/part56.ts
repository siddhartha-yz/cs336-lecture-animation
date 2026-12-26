import {Stage,Clock,PALETTE as P,onAt,mix,clamp,ease,phaseSwap,type Point,
 PAPER_INK,makeCam3D,drawSurface3D,drawCurve3D,type Vec3} from '../../studio/core';
const {cyan:x,green:y,gold:w,white:c,coral:r,gloss:l}=P;
const R=String.raw;
const col=(s:string,h:string)=>R`\textcolor{${h}}{${s}}`;
const X=col('X',x),Y=col('Y',y),W=col('W',w);
const sx=col(R`\sigma_X`,x),sy=col(R`\sigma_Y`,y);
const ux=col(R`\mu_X`,x),uy=col(R`\mu_Y`,y);
const fx=col('f_X(x)',x),fy=col('f_Y(y)',y),fw=col('f_W(w)',w);
const nX=R`\mathcal{N}(${ux},${sx}^2)`,nY=R`\mathcal{N}(${uy},${sy}^2)`;
const cv=(a=X,b=Y)=>R`\operatorname{cov}(${a},${b})`;
const va=(s:string)=>R`\operatorname{var}(${s})`;
const E=(s:string)=>R`\mathrm{E}\!\left[${s}\right]`;
const dx=col('x-',x)+ux,dy=col('y-',y)+uy;
const qx=R`\frac{(${dx})^2}{2${sx}^2}`,qy=R`\frac{(${dy})^2}{2${sy}^2}`;
const fxy='f_{X,Y}(x,y)';
const den=R`\frac{1}{2\pi ${sx}${sy}}`;
const expo=R`${den}\exp\!\left[-${qx}-${qy}\right]`;
const gSum=R`\int_{-\infty}^{\infty}${fx}\,${col('f_Y(w-x)',y)}\,dx`;
const ind=R`${X}\perp ${Y}`;
const rho=col(R`\rho`,w),centX=R`(${X}-${E(X)})`,centY=R`(${Y}-${E(Y)})`;
type Side='left'|'right'|'center';
const eq=(g:Stage,s:string,u:number,v:number,size:number,a=1,t=1,color:string=c,align:Side='center')=>
 g.tex(s,u,v,size,'formula',{a:a*clamp(t*6),write:t,color,align});
const title=(g:Stage,s:string,u:number,v:number,a=1,size=52,color:string=w,align:Side='center')=>
 g.text(s,u,v,size,'anchor',{color,a,align});
const pts=(n:number,fn:(u:number)=>Point)=>Array.from({length:n+1},(_,j)=>fn(j/n));
function underline(g:Stage,u:number,v:number,d:number,t:number,color:string=w,a=1){
 if(t>0)g.line([u,v,u+d*t,v],color,4,a);
}
function profile(g:Stage,u:number,v:number,radius:number,height:number,s:number,color:string,a:number,t=1){
 if(a<=0)return;
 g.line([u-radius-12,v,u+radius+19,v],l,2.6,a,true);
 const line=pts(96,p=>[u+radius*(2*t*p-1),v-height*Math.exp(-.5*Math.pow((2*t*p-1)/s,2))]);
 if(t>0){
 g.poly([[line[0][0],v],...line,[line[line.length-1][0],v]],{fill:color,fillAlpha:.2,a});
 g.path(line,color,5,a);
 }
}
function ellipse(g:Stage,u:number,v:number,s:number,h:number,t:number,a:number,color:string=w,theta=0,st=4.4){
 if(t<=0||a<=0)return;
 const co=Math.cos(theta),si=Math.sin(theta);
 g.path(pts(128,p=>{
   const U=s*Math.cos(p*t*Math.PI*2),V=h*Math.sin(p*t*Math.PI*2);
   return [u+co*U-si*V,v-si*U-co*V];
 }),color,st,a)
}
function axes(g:Stage,u:number,v:number,a=1,s=340,h=300){
 g.line([u-s,v,u+s,v],l,2.5,a,true);
 g.line([u,v+h,u,v-h],l,2.5,a,true);
 eq(g,'x',u+s+34,v,49,a,1,x);eq(g,'y',u-28,v-h-10,49,a,1,y);
}
function normPair(g:Stage,a:number,U:number,V:number){
 profile(g,488,308,261,185,.27,x,a,U);
 profile(g,1432,308,261,151,.33,y,a,V);
 eq(g,R`${X}\sim ${nX}`,488,393,60,a,U);
 eq(g,R`${Y}\sim ${nY}`,1432,393,60,a,V);
}
const tau=(b:Clock)=>(t:number,d=1)=>onAt(b,Math.round(t*60),Math.round(d*60));
function product(g:Stage,b:Clock){
 const at=tau(b),old=1-at(2011.87,.94),fresh=at(2012.26,1.28);
 g.paper([136,76,1648,745],old);
 title(g,'Convolution',250,183,old,57,PAPER_INK.carbon,'left');
 g.booktabsRule(242,1678,245,PAPER_INK.faintRule,{a:old});
 eq(g,R`p_W(w)=\sum_x p_X(x)\,p_Y(w-x)`,960,390,75,old,1,PAPER_INK.carbon);
 eq(g,R`f_W(w)=\int_{-\infty}^{\infty}f_X(x)\,f_Y(w-x)\,dx`,960,650,75,old,1,PAPER_INK.carbon);
 normPair(g,fresh,at(2012.65,2.22),at(2014.9,2.35));
 eq(g,ind,960,217,55,at(2025.65,.7),at(2025.65,1.6));
 eq(g,fxy,623,529,67,1,at(2030.97,1.42),c,'right');
 eq(g,R`= ${fx}\,${fy}`,651,529,67,1,at(2038.98,2.16),c,'left');
 const [two,one]=phaseSwap(at(2052.65,1.2));
 eq(g,R`=${den}`,651,727,67,two,at(2042.2,1.94),c,'left');
 eq(g,R`e^{-${qx}}\,e^{-${qy}}`,1002,690,67,two,at(2044.12,2.62),c,'left');
 eq(g,R`=${expo}`,651,727,59,one,at(2053.2,2.5),c,'left');
}
function level(g:Stage,b:Clock){
 const at=tau(b);
 eq(g,R`${fxy}=${expo}`,960,153,66);
 title(g,'Contours',960,336,at(2067.72,.85));
 eq(g,R`${fxy}=\mathrm{constant}`,960,476,66,1,at(2070.67,2.84));
 underline(g,845,266,774,at(2082.53,1.22),w,1-at(2093.5,.8));
 eq(g,R`${qx}+${qy}`,912,681,72,1,at(2085.37,2.79),c,'right');
 eq(g,R`=\mathrm{constant}`,941,681,72,1,at(2088.19,2.13),c,'left');
}
function ellipses(g:Stage,b:Clock){
 const at=tau(b);
 const down=at(2121,2.28);
 const u=mix(960,468,down),v=520;
 eq(g,R`${qx}+${qy}=\mathrm{constant}`,960,137,60,1-at(2120.1,.7));
 axes(g,u,v,at(2098.37,1.62),325,263);
 g.dot(u,v,9.5,w,at(2101.57,.6));
 eq(g,R`(${ux},${uy})`,u,v+52,45,1,at(2102.64,2.82));
 ellipse(g,u,v,163,163,at(2113.87,2.15),1,w);
 ellipse(g,u,v,222,222,at(2117.02,2.19),1,w);
 eq(g,R`${sx}=${sy}`,u,128,63,1,at(2121.43,1.47));
 const flip=at(2185.77,2.59),nu=mix(288,129,flip),nv=mix(129,254,flip);
 axes(g,1402,v,at(2123.23,.66),324,269);
 ellipse(g,1402,v,nu*.57,nv*.57,at(2124.04,1.81),1,w);
 ellipse(g,1402,v,nu,nv,at(2126.37,2.62),1,w);
 const hole=1-at(2170.22,1.1);
 g.line([1402,v,1402+nu*at(2146.46,2.4),v],x,7,at(2146.46,.6)*hole);
 g.line([1402,v,1402,v-nv*at(2149.32,1.4)],y,7,at(2149.32,.6)*hole);
 g.dot(1402+nu,v,11,x,at(2156.39,.5)*hole);
 g.dot(1402,v-nv,11,y,at(2161.95,.48)*hole);
 const [wide,tall]=phaseSwap(at(2184.32,1.5));
 eq(g,R`${sx}>${sy}`,1402,128,63,wide,at(2173.86,2.82));
 eq(g,R`${sx}<${sy}`,1402,128,63,tall,at(2186.24,2.33));
}
export function paint(g:Stage,b:Clock,id:string){
 const map:Record<string,(g:Stage,b:Clock)=>void>={
  a5_01_product:product,a5_02_level:level,a5_03_axes:ellipses,
  a5_04_bell:bell,a5_05_tilt:tilt,a5_06_convolve:convolve,a5_07_normal:normal,
  a6_01_scatter:scatter,a6_02_center:centered,a6_03_sign:sign,a6_04_shortcut:shortcut,
  a6_05_sum:sum,a6_06_expand:expand,a6_07_independent:independent,
  a6_08_units:units,a6_09_rho:bounds,a6_10_line:line,
 };
 map[id](g,b);
}

const tiltAngle=.91;
const ringLevels=[1.75,1.2,.69];
const ringColor=[w,P.orange,P.magenta];
function mountain(g:Stage,alpha:number,u:number,pitch:number,angle:number,wide:number,high:number,traces:number[],cut=0){
 if(alpha<=0)return;
 const cam=makeCam3D({cx:u,cy:574,scale:2450,dist:20,pitch,yaw:-.68});
 const ca=Math.cos(angle),sa=Math.sin(angle),amp=3.48/(wide*high);
 const z=(a:number,b:number)=>amp*Math.exp(-.5*(Math.pow((a*ca+b*sa)/wide,2)+Math.pow((b*ca-a*sa)/high,2)));
 const map=(a:number,b:number,z:number):Point=>{const p=cam.project([a,b,z]);return [p.x,p.y]};
 const grid=3.15;
 for(let j=-3;j<=3;j++){
  g.path([map(j,-grid,0),map(j,grid,0)],P.axis,1,.53*alpha);
  g.path([map(-grid,j,0),map(grid,j,0)],P.axis,1,.53*alpha)
 }
 drawSurface3D(g,cam,z,[-3,3],[-3,3],{nu:28,nv:28,color:P.blue,color2:y,wireColor:P.lightCyan,wireSt:.85,a:.91*alpha,shadeStrength:.6});
 if(cut>0)drawCurve3D(g,cam,Array.from({length:111},(_,j)=>{const t=-3+6*j/110;return [t,0,z(t,0)] as Vec3}),x,{st:6,a:cut*alpha});
 traces.forEach((t,k)=>{
  if(t<=0)return;
  const rad=ringLevels[k],h=amp*Math.exp(-.5*rad*rad);
  const line=Array.from({length:109},(_,j)=>{
   const th=2*Math.PI*j*t/108,dx=rad*wide*Math.cos(th),dy=rad*high*Math.sin(th);
   return [dx*ca-dy*sa,dx*sa+dy*ca,h] as Vec3;
  });
  drawCurve3D(g,cam,line,ringColor[k],{a:alpha,st:4.7});
 });
}
function bell(g:Stage,b:Clock){
 const at=tau(b),shrink=at(2211.53,2.54),rise=at(2195.42,3.86);
 const [single,flat]=phaseSwap(at(2231.87,1.08));
 const traces=[at(2235.32,3.8),at(2248.86,2),at(2251.07,2.95)];
 const center=mix(960,636,shrink);
 mountain(g,1,center,mix(.23,.45,rise),0,1,1,traces,at(2214.2,.93)*(1-at(2220.45,1.77)));
 eq(g,R`${sx}=${sy}`,center,103,60,1,at(2204.33,1.99));
 profile(g,1476,557,277,235,.28,x,single*shrink,at(2214.36,2.83));
 eq(g,fx,1476,652,60,single,at(2215.48,1.31));
 axes(g,1453,457,flat,333,281);
 for(let k=0;k<3;k++)ellipse(g,1453,457,ringLevels[k]*132,ringLevels[k]*132,traces[k],flat,ringColor[k]);
 eq(g,R`${fxy}=\mathrm{constant}`,1453,107,48,flat,at(2258.62,1.62));
 g.dot(1453,457,9,c,at(2266.24,.67));
 const [mu,num]=phaseSwap(at(2275.77,1.17));
 eq(g,R`(${ux},${uy})`,1453,797,53,mu,at(2267.23,2.2));
 eq(g,'(0,0)',1453,797,53,num,at(2276.31,1.18));
}
function tilt(g:Stage,b:Clock){
 const at=tau(b),horizontal=at(2298.05,1.51),vertical=at(2300.2,1.46);
 const squeeze=at(2305.92,3.19),twist=at(2310.94,1.57);
 const width=1+.28*horizontal-.47*vertical-.11*squeeze;
 const height=1-.19*horizontal+.47*vertical+.15*squeeze;
 const theta=-twist*(Math.PI/2-tiltAngle);
 const traces=[1,1,1];
 mountain(g,1,636,.45,theta,width,height,traces);
 axes(g,1453,457,1,333,281);
 const [prior,ink]=phaseSwap(at(2316.71,1.05));
 const penned=[at(2321.6,3.37),at(2319.47,2.13),at(2317.36,2.13)];
 for(let k=0;k<3;k++){
  const R=ringLevels[k]*111;
  ellipse(g,1453,457,R*width,R*height,1,prior,ringColor[k],theta);
  ellipse(g,1453,457,R*width,R*height,penned[k],ink,ringColor[k],theta);
 }
 const line=at(2336.78,2.65),dist=width*height*line;
 g.line([1453-122*dist,457+157*dist,1453+122*dist,457-157*dist],c,3,at(2336.6,.74),false,true,true);
 title(g,'Dependent',1453,109,at(2342.1,.81));
}
function convolve(g:Stage,b:Clock){
 const at=tau(b);
 const before=1-at(2358.42,1.67),ready=at(2358.31,.79);
 axes(g,960,436,before);
 for(let k=0;k<3;k++)ellipse(g,960,436,ringLevels[k]*158,ringLevels[k]*78,1,before,ringColor[k],tiltAngle);
 title(g,'Dependent',960,819,before);
 eq(g,R`${X}\sim \mathcal{N}(0,${sx}^2)`,455,110,60,ready,at(2358.65,1.65));
 eq(g,R`${Y}\sim \mathcal{N}(0,${sy}^2)`,1455,110,60,ready,at(2360.42,1.58));
 eq(g,ind,960,110,60,1,at(2362,1.53));
 eq(g,R`${W}=${X}+${Y}`,960,235,62,1,at(2374.44,1.36));
 eq(g,fw,468,390,63,1,at(2379.12,.96),c,'right');
 eq(g,R`=${gSum}`,490,390,64,1,at(2380.31,2.82),c,'left');
 eq(g,R`=${den}`,490,602,59,1,at(2385.42,2.41),c,'left');
 eq(g,R`\int_{-\infty}^{\infty}e^{-\frac{x^2}{2${sx}^2}}`,791,602,59,1,at(2387.92,2.51),c,'left');
 eq(g,R`e^{-\frac{(w-x)^2}{2${sy}^2}}\,dx`,1084,561,59,1,at(2390.35,2.65),c,'left');
 eq(g,R`=c\,e^{-\gamma w^2}`,490,786,68,1,at(2409.64,2.84),c,'left');
 title(g,'Normal',1203,786,at(2415.56,.77));
}
function normal(g:Stage,b:Clock){
 const at=tau(b);
 eq(g,R`${W}=${X}+${Y}`,934,108,64);
 eq(g,ind,1464,108,51);
 const [zero,any]=phaseSwap(at(2440.93,.9));
 eq(g,E(W),687,259,62,1,at(2427.75,1.88),c,'right');
 eq(g,R`=${E(X)}`,703,259,62,1,at(2429.58,2.29),c,'left');
 eq(g,R`{}+${E(Y)}`,927,259,62,1,at(2431.84,2.4),c,'left');
 eq(g,'=0',1218,259,62,zero,at(2439.48,1.16));
 eq(g,va(W),713,417,64,1,at(2445.81,1.81),c,'right');
 eq(g,R`=${sx}^2+${sy}^2`,735,417,64,1,at(2447.62,2.21),c,'left');
 const [theorem,plot]=phaseSwap(at(2475.86,1.23));
 eq(g,R`${W}\sim\mathcal{N}\!\left(${ux}+${uy},${sx}^2+${sy}^2\right)`,960,661,72,theorem,at(2460.64,2.82));
 const f=at(2477.76,1.32),h=at(2479.06,1.36),j=at(2481.36,2.78);
 profile(g,312,751,202,175,.21,x,plot,f);
 profile(g,932,751,202,147,.25,y,plot,h);
 profile(g,1572,751,220,123,.326,w,plot,j);
 eq(g,R`\ast`,631,689,66,plot,at(2478.95,.59));
 eq(g,'=',1247,689,66,plot,at(2480.82,.59));
}


// Digitized from the two unobstructed chalk-slide diagrams at 2514.0 s.
// Coordinates below refer to the 4x crop (120,85;250x190), not simulated samples.
const rise:Point[]=[
 [30,450],[51,455],[52,500],[69,380],[89,518],[94,434],[95,422],[114,374],[117,484],
 [121,411],[127,584],[135,362],[136,425],[149,331],[154,500],[157,431],[160,406],[166,372],
 [174,438],[181,348],[182,416],[193,321],[218,288],[220,314],[223,349],[230,320],
 [236,426],[234,312],[244,330],[243,357],[255,305],[264,342],[269,318],[281,419],[285,348],
 [291,307],[299,360],[306,276],[310,310],[315,260],[323,324],[326,279],[337,293],
 [348,330],[361,341],[366,275],[368,244],[377,213],[391,271],[400,260],[431,254]
];
const fall:Point[]=[
 [545,187],[572,196],[579,254],[585,124],[587,157],[591,264],[596,196],[598,166],[599,241],
 [610,275],[613,229],[613,319],[619,363],[624,254],[624,300],[624,388],[628,433],[635,284],
 [638,238],[658,196],[660,258],[660,423],[662,305],[664,517],[667,269],[670,378],[671,449],
 [673,411],[677,368],[680,478],[686,520],[688,394],[694,421],[700,329],[701,378],[704,491],
 [709,355],[710,447],[714,488],[718,290],[721,394],[723,556],[728,534],[729,465],[760,463],
 [766,532],[778,424],[786,492]
];
const scatterPoints=[rise,fall].map((dots,j)=>dots.map(([u,v]):Point=>{
 const a=u-(j?648:205),d=(j?343:387)-v-.096*a;
 return [a*1.38,d*1.29];
}));
function dots(g:Stage,j:number,show:number,u:number,v:number,t=1,select=0,mode=1,sign=0){
 if(show<=0)return;
 const a=show;
 g.line([u-340,v,u+351,v],l,2.6,a,true);
 g.line([u,v+288,u,v-300],l,2.6,a,true);
 eq(g,'y',u+389,v,50,a,1,y);
 eq(g,'x',u-29,v-293,50,a,1,x);
 const points=scatterPoints[j];
 for(let k=0;k<points.length;k++){
  const [a1,b]=points[k],visible=clamp((t*1.22-k/points.length)*4.54)*a;
  const pos=a1*b>0,focus=mode===1?b>0:mode===2?b<0:mode===3?pos:!pos;
  const lit=visible*(1-(focus?0:.78)*select);
  const red=pos?y:r;
  g.dot(u+a1,v-b,8.5,c,lit*(1-sign));
  g.dot(u+a1,v-b,8.5,red,lit*sign);
 }
}
function scatter(g:Stage,b:Clock){
 const at=tau(b),old=1-at(2501.8,1.04),joint=at(2502.15,.97);
 axes(g,960,454,old,314,300);
 for(let k=0;k<3;k++)ellipse(g,960,454,ringLevels[k]*158,ringLevels[k]*78,1,old,ringColor[k],tiltAngle);
 const split=at(2538.22,2.62),u=mix(960,477,split);
 const one=at(2522.34,1.3)*(1-at(2537.1,.85)),two=at(2543.64,1.12)*(1-at(2549.28,.68)),three=at(2550.56,1)*(1-at(2557.51,.78));
 dots(g,0,joint,u,478,at(2503.4,1.75),one);
 dots(g,1,at(2540.59,.71),1415,478,at(2540.76,1.63),two+three,two>0?1:2);
 const path=at(2559.89,2.36);g.line([u-244,478+164,u-244+488*path,478+164-328*path],w,3.5,at(2559.89,.7),false,true,true);
 const inv=at(2566,1.83);g.line([1291,264,1291+248*inv,264+428*inv],w,3.5,at(2566,.65),false,true,true);
}
function centered(g:Stage,b:Clock){
 const at=tau(b),v=464;
 const hold=1-at(2575.22,1.11);
 dots(g,0,hold,477,478);dots(g,1,hold,1415,478);
 g.line([233,642,721,314],w,3.5,hold,false,true,true);
 g.line([1291,264,1539,692],w,3.5,hold,false,true,true);
 title(g,'Covariance',960,101,at(2576.08,.64));
 eq(g,cv(),554,303,76,1,at(2576.73,1.52),c,'right');
 eq(g,R`=${E(centX+centY)}`,571,303,76,1,at(2578.86,2.78),c,'left');
 const [ask,zero]=phaseSwap(at(2607.64,1.2));
 eq(g,R`${X}-${E(X)}>0`,489,594,71,ask,at(2584.31,1.86));
 eq(g,R`${Y}-${E(Y)}>0`,1413,594,71,ask,at(2590.41,1.97));
 const left=at(2599.96,2.2);
 g.bezier([789,594],[860,513],[1040,513],[1121,594],w,{a:ask*at(2599.96,.61),t:left,st:4});
 eq(g,R`${E(X)}=${E(Y)}=0`,960,v+53,62,zero,at(2610.34,2.31));
 eq(g,R`${cv()}=${E(X+Y)}`,960,718,74,zero,at(2615.61,2.53));
}
function sign(g:Stage,b:Clock){
 const at=tau(b),A=477,B=1415,V=498;
 const pos=at(2621.16,1.4)*(1-at(2624.32,.74));
 const neg=at(2625.32,1.21)*(1-at(2628.36,.7));
 const few=at(2649.82,1.18)*(1-at(2654.04,.8));
 const minus=at(2668.23,1.27)*(1-at(2676.33,.69));
 const plus=at(2677.08,.68)*(1-at(2680.21,.68));
 const test=at(2629.44,1.5);
 dots(g,0,1,A,V,1,pos+neg+few,pos>0?1:neg>0?2:4,test);
 dots(g,1,1,B,V,1,minus+plus,minus>0?4:3,at(2672.35,1.96));
 const [head,sides]=phaseSwap(at(2634.62,1.6));
 eq(g,R`${cv()}=${E(X+Y)}`,960,108,65,head);
 eq(g,cv(),A-70,108,63,sides,at(2639.97,2.54));
 eq(g,'>0',A+154,108,63,sides,at(2642.22,1.81),y);
 eq(g,cv(),B-70,108,63,sides,at(2683.78,2.54));
 eq(g,'<0',B+154,108,63,sides,at(2686.44,1.81),r);
 underline(g,A-176,172,352,at(2690.25,.97),y);
 underline(g,B-176,172,352,at(2700.34,.94),r);
}
function shortcut(g:Stage,b:Clock){
 const at=tau(b);
 eq(g,R`${cv()}=${E(centX+centY)}`,960,115,68);
 eq(g,cv(X,X),612,310,64,1,at(2718.27,2.68),c,'right');
 eq(g,'=',654,310,64,1,at(2721.3,1.88));
 eq(g,E(centX+'^2'),711,310,64,1,at(2727.08,2.84),c,'left');
 eq(g,R`=${va(X)}`,1165,310,64,1,at(2735.11,2.84),c,'left');
 eq(g,va(X),612,535,64,1,at(2741.75,.82),c,'right');
 eq(g,R`=${E(X+'^2')}-${E(X)}^2`,628,535,64,1,at(2742.64,1.91),c,'left');
 eq(g,cv(),612,729,64,1,at(2745.26,1.54),c,'right');
 eq(g,R`=${E(X+Y)}-${E(X)}${E(Y)}`,628,729,64,1,at(2748.54,2.82),c,'left');
}


const Xi=col('X_i',x),Xj=col('X_j',x);
const steps=col('X_1',x)+R` + \cdots + `+col('X_n',x);
const pairs=R`\sum_{(i,j):\,i\ne j}`;
const sumV=R`\sum_{i=1}^n `+va(Xi);
const sumC=pairs+' '+cv(Xi,Xj);
function sum(g:Stage,b:Clock){
 const at=tau(b),a=1-at(2811.94,2.57),p=1-at(2806.63,1.2);
 eq(g,R`${cv()}=${E(X+Y)}-${E(X)}${E(Y)}`,960,129,65,1-at(2766.14,2.62));
 eq(g,ind,960,133,59,p,at(2769.31,2.2));
 eq(g,R`${va(X+'+'+Y)}=${va(X)}+${va(Y)}`,960,290,69,p,at(2772.42,2.82));
 eq(g,R`\operatorname{var}\!\left(\sum_{i=1}^n ${Xi}\right)`,657,564,60,a,at(2762.65,2.84),c,'right');
 eq(g,R`=${sumV}`,674,564,60,a,at(2778.06,2.39),c,'left');
 eq(g,R`{}+ ${sumC}`,1061,586,60,a,at(2780.63,2.82),c,'left');
 const err=at(2787.66,.29)*(1-at(2792.94,.65));
 eq(g,'2',1233,763,64,err);
 const t=at(2788.21,.76);
 g.line([1205,798,1205+59*t,798-76*t],r,5,err);
}
function expand(g:Stage,b:Clock){
 const at=tau(b),U=668,sz=58;
 sum(g,b);
 eq(g,R`${E(Xi)}=0`,960,113,60,1,at(2807.72,1.85));
 underline(g,810,168,300,at(2845.6,1.24),w,1-at(2851.04,.72));
 eq(g,va(steps),U-13,262,sz,1,at(2815.56,2.45),c,'right');
 const line=(s:string,v:number,T:number,d:number,u=U)=>eq(g,s,u,v,sz,1,at(T,d),c,'left');
 line(R`=\mathrm E\big[ `,262,2818.24,1.91);
 line(R`(${steps})^2\big]`,262,2820.15,2.76,813);
 line(R`=\mathrm E\!\Bigg[`,421,2826.49,2.18);
 line(R`\sum_i ${Xi}^{2}`,443,2828.88,2.83,802);
 // On the actual blackboard the lecturer writes through the entire pause.
 line(R`{}+`,421,2832.71,1.27,998);
 line(R`\sum`,421,2834.27,2.51,1120);
 eq(g,R`(i,j):\,i\ne j`,1164,495,41,1,at(2836.91,2.72));
 line(R`${Xi}${Xj}\Bigg]`,421,2839.94,2.84,1283);
 line(R`=\sum_i `,605,2851.15,2.19);
 line(E(Xi+'^2'),575,2853.38,2.37,835);
 line(R`{}+`,583,2858.21,1.51,1038);
 line(pairs,612,2859.86,2.77,1123);
 line(E(Xi+Xj),582,2863.31,2.78,1312);
 line(R`=\sum_i ${va(Xi)}`,782,2866.69,2.48);
 line(R`{}+${sumC}`,789,2869.32,2.82,1034);
}
function independent(g:Stage,b:Clock){
 const at=tau(b);
 eq(g,ind,960,106,65,1,at(2879.55,1.58));
 eq(g,cv(),551,260,68,1,1,c,'right');
 eq(g,R`=${E(centX+centY)}`,568,260,68,1,1,c,'left');
 eq(g,R`=${E(X+'-'+E(X))}`,568,438,68,1,at(2885.63,2.1),c,'left');
 eq(g,E(Y+'-'+E(Y)),1020,438,68,1,at(2887.86,2.17),c,'left');
 underline(g,643,510,354,at(2891.05,.9));
 underline(g,1022,510,343,at(2896.46,.86));
 eq(g,'0',818,569,54,1,at(2894.75,.77),w);
 eq(g,'0',1195,569,54,1,at(2897.67,.75),w);
 eq(g,R`${cv()}=0`,901,738,68,1,at(2899.94,2.49),c,'right');
 eq(g,R`\not\Rightarrow\quad ${ind}`,947,738,68,1,at(2906.77,2.69),c,'left');
}


const stdX=R`\frac{${X}-${E(X)}}{${sx}}`,stdY=R`\frac{${Y}-${E(Y)}}{${sy}}`;
const ratio=R`\frac{${cv()}}{${sx}${sy}}`;
function units(g:Stage,b:Clock){
 const at=tau(b),[a,beta]=phaseSwap(at(2955.31,1.07));
 const unitX=R`[${X}]`,unitY=R`[${Y}]`;
 const row=(left:string,right:string,v:number,t:number,d:number)=>{
  eq(g,left,816,v,71,a,left===cv()?1:at(t,d),c,'right');
  eq(g,R`\quad\longrightarrow\quad ${right}`,843,v,71,a,at(t+d,1.52),c,'left');
 };
 row(cv(),unitX+unitY,150,2915.82,2.78);
 row(va(X),unitX+'^2',348,2922,1.76);
 row(R`${sx}=\sqrt{${va(X)}}`,unitX,553,2926.97,2.61);
 title(g,'Dimensionless',960,761,at(2947.13,.96)*(1-at(2958.74,.69)));
 eq(g,R`${cv()}=${E(centX+centY)}`,960,119,62,beta,at(2956.41,2.78));
 // Write the two standardized variables before enclosing them in the expectation.
 eq(g,stdX,849,344,69,1,at(2962.42,2.78));
 eq(g,stdY,1244,344,69,1,at(2964.43,2.82));
 eq(g,R`\mathrm E\!\Bigg[`,578,344,69,1,at(2967.75,.9));
 eq(g,R`\Bigg]`,1464,344,69,1,at(2968.71,.76));
 eq(g,cv(),960,564,69,1,at(2970.89,2.78));
 eq(g,'=',445,627,69,1,at(2979.18,.77));
 g.line([790,627,790+340*at(2978.99,1.12),627],c,4,at(2978.99,.75));
 eq(g,sx+sy,960,687,69,1,at(2979.71,2.72));
 eq(g,R`${rho}=`,475,344,69,1,at(2984.96,1.6),c,'right');
 title(g,'Correlation coefficient',960,788,at(2984.62,1.27));
}
function bounds(g:Stage,b:Clock){
 const at=tau(b);
 eq(g,R`${rho}=${ratio}`,960,148,69);
 const bar=at(2997.49,3.92);
 g.line([280,418,280+1360*bar,418],l,4,at(2997.49,.54));
 for(let j=0;j<3;j++){
  const u=280+680*j;
  const a=at([2999,3014.26,3000.77][j],.96);
  g.line([u,399,u,437],l,4,a);
  eq(g,['-1','0','+1'][j],u,495,60,a);
 }
 eq(g,R`-1\le ${rho}\le +1`,960,690,72,1-at(3008.73,1),at(2999.08,2.82));
 const [zero,extreme]=phaseSwap(at(3026.45,1.34));
 eq(g,ind,508,693,68,zero,at(3010.74,1.89));
 eq(g,R`\Rightarrow\quad ${cv()}=0`,951,693,68,zero,at(3012.72,2.57));
 eq(g,R`\quad\Rightarrow\quad ${rho}=0`,1448,693,68,zero,at(3015.46,2.64));
 g.dot(960,418,14,w,zero*at(3016.71,.65));
 const end=at(3042.16,2.76);
 for(let j=0;j<2;j++){
  const z=at(j?3031.11:3029.72,1.24);
  const side=j?-1:1;
  const u=960+680*side;
  g.line([u,418,u-108*side*z*(1-end),418],w,8,z*extreme);
  g.dot(u,418,14,w,end);
 }
 eq(g,R`|${rho}|=1`,960,691,74,1,at(3043.05,2.44));
}
function line(g:Stage,b:Clock){
 const at=tau(b),u=1389,v=484;
 eq(g,R`|${rho}|=1`,530,188,77);
 const [both,exact]=phaseSwap(at(3064.82,1.65));
 eq(g,R`${Y}\longrightarrow ${X}`,530,413,74,both,at(3057.62,2.47));
 eq(g,R`${X}\longrightarrow ${Y}`,530,597,74,both,at(3060.85,2.03));
 eq(g,R`${centX}=c${centY}`,530,411,62,exact,at(3068.11,2.79));
 const ax=at(3073.15,1.36),ay=at(3074.16,1.48);
 g.line([u-343,v,u-343+710*ax,v],l,3,ax,true);
 g.line([u,v+300,u,v+300-610*ay],l,3,ay,true);
 eq(g,'y',u+401,v,50,ax,1,y);
 eq(g,'x',u-29,v-309,50,ay,1,x);
 const draw=at(3075.93,1.81),cloud=at(3096.27,2.06);
 const slope=.74;
 g.line([u-320,v+320*slope,u-320+640*draw,v+(320-640*draw)*slope],w,4,draw*(1-.67*cloud));
 const offsets=[-32,11,-16,39,29,-25,-46,28,-23,8,-17,57,-18,-28,24];
 offsets.forEach((off,k)=>{
  const shift=-283+40*k;
  const a=at(3078.52+k*.384,.47);
  g.dot(u+shift,v-slope*shift+off*cloud,9,c,a);
 });
 const [one,near]=phaseSwap(at(3095.09,1.8));
 eq(g,R`${rho}=1`,u,102,70,one,at(3091.58,1.59));
 eq(g,R`${rho}\approx 1`,u,102,70,near,at(3096.1,1.29));
}
