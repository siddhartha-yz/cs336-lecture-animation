import {Stage,Clock,PALETTE as P,onAt,mix,clamp,ease,type Point} from '../../studio/core';

const {white:W,gloss:L,cyan:X,green:M,coral:C,gold:Y,blue:B,purple:V}=P;
const R=String.raw;
const col=(s:string,c:string)=>R`\textcolor{${c}}{${s}}`;
const f=col("f",Y),fh=col(R`\hat f`,M),mn=col("M_n",M),xi=col("X_i",X),sig=col(R`\sigma_X^2`,X);
const mu=col(R`\mu`,Y),sn=col('S_n',X),zn=col('Z_n',M),z=col('Z',Y);
const sum=col(R`X_1+\cdots +X_n`,X),ep=col('0.01',Y),risk=col('0.05',C);
const ev=(s:string)=>R`\mathrm E[${s}]`,variance=(s:string)=>R`\operatorname{var}\!\left(${s}\right)`;
const q=R`\mathrm P\left(|${mn}-${f}|\ge ${ep}\right)`,bound=R`\frac{1}{4n(${ep})^2}`,spec=R`${q}\le${risk}`;
const time=(b:Clock)=>(s:number,d=1)=>onAt(b,Math.round(s*60),Math.round(d*60));
type At=ReturnType<typeof time>;
function tex(g:Stage,s:string,x:number,y:number,h=64,t=1,a=1,c:string=W,align:'center'|'left'|'right'='center'){
 g.tex(s,x,y,h,'formula',{a:a*clamp(t*6),write:t,color:c,align});
}
function label(g:Stage,s:string,x:number,y:number,a=1,h=50,c:string=Y){
 g.text(s,x,y,h,'anchor',{a,color:c});
}
function line(g:Stage,x:number,y:number,x2:number,y2:number,t:number,c:string=L,st=4,a=1){
 g.line([x,y,mix(x,x2,t),mix(y,y2,t)],c,st,a*clamp(t*6));
}
function point(g:Stage,at:At,s:number,e:number,x:number,X:number,y:number,c:string=Y){
 line(g,x,y,X,y,at(s,.56),c,5,1-at(e,.42));
}
function fill(g:Stage,x:number,y:number,w:number,h:number,c:string,a:number){
 g.poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],{fill:c,a,main:false});
}
function crowd(g:Stage,x:number,y:number,h:number,c:string,a:number){
 if(a<=0)return;
 g.dot(x,y-.27*h,.195*h,c,a);
 const p:Point[]=[];
 for(let k=0;k<=18;k++)p.push([x-.38*h*Math.cos(k*Math.PI/18),y+h*(.37-.39*Math.sin(k*Math.PI/18))]);
 g.poly(p,{fill:c,a,main:false});
}
function can(g:Stage,x:number,y:number,c:string,s:string,a:number){
 if(a<=0)return;
 const rim=(v:number,rx:number,ry:number,k:string)=>{
  const pts:Point[]=[];
  for(let i=0;i<48;i++)pts.push([x+rx*Math.cos(i*Math.PI/24),v+ry*Math.sin(i*Math.PI/24)]);
  g.poly(pts,{a,fill:k});
 };
 rim(y+88,58,9,L);
 g.poly([[x-59,y-92],[x+59,y-92],[x+68,y-76],[x+68,y+69],[x+56,y+88],[x-56,y+88],[x-68,y+69],[x-68,y-76]],{fill:c,a});
 fill(g,x+45,y-76,23,145,P.bg,a*.15);
 fill(g,x-54,y-76,8,145,W,a*.23);
 rim(y-92,61,10,W);rim(y-92,57,8,L);rim(y-92,19,5,P.axis);
 label(g,s,x,y+1,a,43,W);
}
function poll(g:Stage,at:At){
 label(g,"The pollster’s problem",960,94,1,67);
 const enter=at(1848.7,1.2),replace=at(1884.7,1.3);
 label(g,'Population',484,201,enter,51,W);
 for(let i=0;i<100;i++){
  const u=i%10,v=Math.floor(i/10),x=200+63*u,y=284+54*v;
  const a=at(1849+.022*i,.7);
  crowd(g,x,y,48,L,a*.83);
  if(v<2)crowd(g,x,y,48,C,a*at(1879+.018*i,.65)*(1-replace));
 }
 const show=1-replace;
 can(g,1160,328,C,"Coke",at(1865.7,.66)*show);
 can(g,1515,328,X,"Pepsi",at(1866.57,.66)*show);
 tex(g,f,1050,610,74,at(1869,.64),show);
 tex(g,R`=\frac{\text{20 million}}{\text{100 million}}`,1300,610,64,at(1879.2,1.52),show);
 tex(g,R`=0.2`,1640,610,67,at(1881.95,.93),show,Y);
 tex(g,f,483,821,62,at(1885.5,.61));
 tex(g,R`\text{number}`,692,819,44,at(1941.14,1.9),1,Y);
 const brief=at(1890.6,1.1);
 label(g,'Random sample',1375,201,brief,51,W);
 const people=[[3,2],[6,8],[9,5],[4,4],[7,1]];
 people.forEach(([u,v],i)=>{
  const a=at(1891.46+.25*i,2.48);
  crowd(g,mix(200+63*u,1134+119*i,a),mix(284+54*v,304,a),mix(48,82,a),X,at(1891.34+.25*i,.5));
 });
 tex(g,R`${xi}=\begin{cases}1,&\text{yes}\\0,&\text{no}\end{cases}`,1380,476,59,at(1902.75,2.24));
 tex(g,R`${mn}=\frac{${sum}}{n}`,1310,664,62,at(1909.48,2.21));
 point(g,at,1913.39,1916.4,1299,1521,667,X);
 tex(g,"=",1641,664,63,at(1927.25,.78));
 tex(g,fh,1734,656,79,at(1928.18,1.38));
 tex(g,R`\text{random variable}`,1503,811,47,at(1937.1,2.08),1,M);
 point(g,at,1947.78,1951.26,1664,1747,716,M);
}
function accuracy(g:Stage,at:At){
 tex(g,R`${fh}=${mn}=\frac{${sum}}{n}`,960,144,68);
 const band=at(1990.9,2.9),left=563,right=1357;
 g.line([157,465,1763,465],L,3,at(1955.15,1.18),true);
 const t=at(1956.24,.7);
 line(g,960,435,960,494,t,Y,5);
 tex(g,f,960,547,68,at(1956.75,.76));
 tex(g,R`=0.4`,1083,547,57,at(1996.8,.68));
 point(g,at,1962.89,1972.76,906,1019,607);
 point(g,at,1982.93,1987.1,650,736,226,M);
 tex(g,R`|${mn}-${f}|`,792,324,69,at(1984.79,1.35));
 tex(g,R`\ge ${ep}`,1122,324,69,at(1987.16,.86));
 point(g,at,1987.28,1990.48,1108,1200,378);
 fill(g,960-(right-left)/2*band,432,(right-left)*band,66,Y,band*.4);
 for(const x of [left,right]){
  line(g,x,427,x,505,at(1993.13,.64),Y,4);
  tex(g,x===left?"0.39":"0.41",x,549,54,at(x===left?2000.51:2001.49,.69));
 }
 const out=at(2013.98,2.36);
 for(const [x,k] of [[left,-1],[right,1]]){
   fill(g,x,432,k*378*out,66,C,.6*out);
   g.dot(x,465,9,C,out);
 }

 tex(g,R`\mathrm P\bigl(`,544,324,66,at(1984.4,.54));
 tex(g,R`\bigr)`,1305,324,66,at(1987.94,.55));
 tex(g,R`\le${risk}`,1478,324,66,at(2059.69,1.14));
 point(g,at,2033.86,2037.85,left,right,407);
 point(g,at,2041.03,2046.8,189,left,407,C);
 point(g,at,2041.03,2046.8,right,1731,407,C);
 point(g,at,2053.4,2057.03,664,1235,394);
 line(g,1105,377,1226,377,at(2057.44,.69),Y,5);
 line(g,1444,377,1569,377,at(2060.22,.69),C,5);
 g.bezier([1108,377],[498,387],[264,379],[264,680],Y,{a:at(2062.19,.54),t:at(2062.19,1.52),st:3});
 tex(g,R`\text{accuracy}`,354,744,57,at(2064,2.6),1,Y);
 g.bezier([1558,377],[1684,391],[1762,379],[1762,669],C,{a:at(2070,.54),t:at(2070,1.86),st:3});
 tex(g,R`\text{confidence}`,1552,744,57,at(2077.25,2.79),1,C);
 tex(g,R`1-`,1313,744,57,at(2075.6,.99),1,C);
 point(g,at,2083.5,2086.3,1264,1366,791,C);
 label(g,'Sample size',886,744,at(2091.81,.92),49,M);
 tex(g,'n',1084,744,62,at(2090.91,.62),1,M);
}
function proof(g:Stage,at:At){
 label(g,"Chebyshev’s inequality",960,91,1,62);
 const go=at(2149.53,1.18),back=at(2207.62,1.47);
 tex(g,q,536,301,61);
 tex(g,R`\le`,948,301,63,at(2112.73,.76));
 tex(g,R`\sigma^2_{M_n}`,1118,245,58,at(2114.76,1.39),1,M);
 line(g,1009,302,1239,302,at(2116.57,.73),W);
 tex(g,R`(${ep})^2`,1120,357,55,at(2119.04,1.46));
 tex(g,R`=\frac{${sig}}{n(${ep})^2}`,1427,301,61,at(2125.84,2.53));
 label(g,"Goal",1732,198,at(2132.32,.6)*(1-go),45,W);
 tex(g,R`\le${risk}`,1722,301,60,at(2134.26,2.21),1-go);
 point(g,at,2116.94,2119.74,676,791,352);
 point(g,at,2121.93,2125.64,1036,1194,288,M);
 point(g,at,2129.24,2137.29,1353,1581,406,X);
 point(g,at,2141.87,2148.8,1408,1508,297,X);
 tex(g,sig,233,595,73,at(2149.4,1.62),1-back);
 tex(g,R`=${f}(1-${f})`,498,595,73,at(2151.35,2.75),1-back);
 point(g,at,2159.88,2167.07,401,682,658);
 const a=1-back;
 line(g,1000,771,1000,463,at(2177.38,.83),L,3,a);
 line(g,950,748,1678,748,at(2178.21,.82),L,3,a);
 line(g,1678,748,1779,748,at(2181.38,.46),L,3,a);
 const pts:Point[]=[],arc=at(2179.8,.74);
 for(let i=0;i<=90;i++){
  const v=i*arc/90;
  pts.push([1000+660*v,748-831*v*(1-v)]);
 }
 g.path(pts,X,6,clamp(arc*7)*a);
 tex(g,f,1799,785,49,at(2181.97,.62),a);
 tex(g,R`${f}(1-${f})`,1256,459,50,at(2183,2.54),a);
 for(const [x,j,s] of [[1000,0,2187.54],[1660,1,2188.72]]){
  g.dot(x,748,10,X,a*at(s,.48));tex(g,''+j,x,807,50,at(s,.56),a);
 }
 const mid=at(2191.71,1.19);
 line(g,1330,749,1330,540,mid,Y,4,a);
 g.dot(1330,540,10,Y,mid*a);
 tex(g,R`\tfrac12`,1330,808,52,at(2193.2,.57),a,Y);
 tex(g,R`\le\tfrac14`,802,595,67,at(2197.39,1.26),a,Y);
 point(g,at,2203.19,2207,804,868,665);
}
function boundBoard(g:Stage,at:At){
 label(g,"Chebyshev’s inequality",960,91,1,62);
 tex(g,q,490,294,61);
 tex(g,R`\le\frac{${sig}}{n(${ep})^2}`,1070,294,61);
 tex(g,R`\le${bound}`,1418,294,61);
 point(g,at,2212.13,2220.2,194,790,397);
 point(g,at,2225.57,2243.25,1318,1575,395);
 label(g,"Goal",1713,194,at(2227.72,.7),45,W);
 tex(g,R`\le`,1640,294,62,at(2227.86,.82));
 tex(g,risk,1765,294,61,at(2228.84,2.22));
 point(g,at,2239.82,2244.63,194,790,397,C);
 tex(g,R`n\ge\frac{1}{4(${ep})^2(${risk})}`,746,564,66,at(2249.51,2.65));
 tex(g,R`=50{,}000`,1237,564,68,at(2259.88,1.09),1,M);
 tex(g,spec,960,780,61,at(2271.63,2.73));
 point(g,at,2262.66,2269.88,1121,1353,636,M);
}
function sizes(g:Stage,at:At){
 tex(g,R`n=50{,}000`,960,126,70,1,1,M);
 tex(g,spec,960,267,61);
 const less=at(2290.4,1.02);
 label(g,'Chebyshev',331,471,1,56,M);
 label(g,'Polls',331,670,less,56,X);
 const bars=[[50000,471,1,M],[1200,670,at(2295.32,.94),X],[1000,786,at(2307.93,.88),X]] as const;
 for(const [n,y,a,c] of bars){
   const width=n*.0201;
   fill(g,560,y-25,width*a,50,c,a*.85);
   tex(g,n.toLocaleString('en-US').replace(',','{,}'),560+width+133,y,55,1,a,c);
 }
 point(g,at,2311.35,2316.86,1598,1798,521,M);
}
function cost(g:Stage,at:At){
 label(g,"Chebyshev’s inequality",960,91,1,62);
 tex(g,R`${q}\le${bound}\le${risk}`,960,259,63);
 tex(g,R`n\ge\frac{1}{4(${ep})^2(${risk})}=50{,}000`,960,503,61);
 point(g,at,2326.51,2334.19,813,937,568);
 tex(g,R`0.01\longrightarrow 0.03`,960,727,64,at(2334.56,2.12),1-at(2357.63,.62),Y);
 point(g,at,2339.54,2347.16,817,995,587);
 point(g,at,2350.59,2354.3,1027,1144,577,C);
 tex(g,R`n\ge\left\lceil\frac{1}{4(${col('0.03',Y)})^2(${risk})}\right\rceil`,794,727,61,at(2358.4,2.11));
 tex(g,R`\varepsilon=${col("0.03",Y)}:`,301,727,56,at(2358.4,1.15));
 tex(g,R`=5{,}556`,1231,727,63,at(2362.99,1.19),1,M);
 point(g,at,2369.88,2377.34,880,976,323,C);
 point(g,at,2379.81,2383.87,287,870,366,M);
 point(g,at,2383.95,2386.92,1022,1239,366);
 point(g,at,2393.78,2397.2,1122,1342,794,M);
}
export function paint(g:Stage,b:Clock,id:string){
 const at=time(b),n=Number(id.slice(3,5));
 if(id.startsWith('a5'))return (n<=2?poll:n<=4?accuracy:n<=6?proof:n===7?boundBoard:n===8?sizes:cost)(g,at);
 if(n<=4)return scaleIntro(g,at);
 if(n===5)return compare(g,at);
 return (n<=7?drift:n<=9?limit:invert)(g,at);
}

// The rounded positive hump drawn at 2441 s. No measurements or simulated runs.
// Choose units mu = 1; trace a smooth sketch with Gamma(4, rate 4). Its sum
// has shape 4n. All three changes of scale preserve the area, not the height.
const factLog=[0];
for(let i=1;i<=1024;i++)factLog.push(factLog[i-1]+Math.log(i));
function std(v:number,n:number,cdf=false){
 const k=4*n,r=Math.sqrt(k),w=k+r*v;
 if(w<=0)return 0;
 if(!cdf)return Math.exp((k-1)*Math.log(w)-w-factLog[k-1])*r;
 let p=Math.exp(-w),q=p;
 for(let i=1;i<k;i++)q+=p*=w/i;
 return clamp(1-q);
}
function stdMorph(v:number,n:number,cdf=false){
 const lo=Math.floor(n);
 return mix(std(v,lo,cdf),std(v,lo+1,cdf),n-lo);
}
function curve(g:Stage,pts:Point[],y:number,c:string,t=1,a=1,solid=.39,st=5){
 if(t<=0||a<=0)return;
 const k=t*(pts.length-1),last=Math.floor(k),part=pts.slice(0,last+1);
 if(last<pts.length-1){
  const [x0,y0]=pts[last],[x1,y1]=pts[last+1];
  part.push([mix(x0,x1,k-last),mix(y0,y1,k-last)]);
 }
 const opacity=a*clamp(t*8);
 if(solid>0)g.poly([[part[0][0],y],...part,[part[part.length-1][0],y]],{a:solid*opacity,fill:c,main:false});
 g.path(part,c,st,opacity);
}
function density(g:Stage,x:number,y:number,sx:number,sy:number,n:number,c:string,t=1,a=1,min=100,max=1810){
 if(a<=0||t<=0)return;
 const pts:Point[]=[];
 const lo=Math.max(-2*Math.sqrt(n),-4.15,(min-x)/sx),hi=Math.min(5.28,(max-x)/sx);
 for(let i=0;i<=180;i++){
  const v=mix(lo,hi,i/180);
  pts.push([x+sx*v,y-sy*stdMorph(v,n)]);
 }
 curve(g,pts,y,c,t,a);
}
function tick(g:Stage,x:number,y:number,c:string,t:number,s:string,write=t,h=49){
 line(g,x,y-12,x,y+15,t,c,4);
 tex(g,s,x,y+61,h,write,1,c);
}
function scaleIntro(g:Stage,at:At){
 label(g,'Different scalings',960,90,1,64);
 tex(g,R`${sn}=${sum}`,619,198,63,at(2425.44,2.3));
 tex(g,R`${col("X_i",X)}\ \mathrm{i.i.d.}`,1325,198,57,at(2427.88,1.36));
 const n=4+at(2484.26,2.67)+at(2490.75,2.8);
 const x=172,y=445,b=775,d=173,m=x+d,s=x+n*d;
 line(g,x,y,936,y,at(2435.45,1.58),L,3);
 line(g,936,y,1808,y,at(2458.3,1.57),L,3);
 tex(g,'0',x,y+55,48,at(2437.47,.8));
 density(g,m,y,d/2,177,1,X,at(2440.38,1.89));
 tex(g,R`f_X`,m,287,54,at(2442.74,1.56),1,X);
 tick(g,m,y,Y,at(2456.36,.53),mu,at(2456.91,.87));
 tick(g,s,y,Y,at(2459.47,.48),R`n${mu}`,at(2460.1,1.64));
 tex(g,R`${variance(sn)}=n\sigma^2`,1540,291,51,at(2467.22,2.3));
 density(g,s,y,d*Math.sqrt(n)/2,177/Math.sqrt(n),n,X,at(2472.41,4.47));
 tex(g,R`f_{X_1+\cdots+X_n}`,s,344,52,at(2478.23,2.77),1,X);
 point(g,at,2490.95,2494.85,1397,1684,334);
 line(g,x,b,1808,b,at(2500.16,3.64),L,3);
 const shrink=at(2542.56,4.1),lim=at(2552.14,4.63),N=n+3*shrink;
 density(g,m,b,d/2/Math.sqrt(N),177*Math.sqrt(N),N,M,at(2517.1,2.93),1-lim);
 line(g,m,b,m,548,lim,M,6);
 g.dot(m,b,8,M,lim);
 tick(g,m,b,Y,at(2531.74,.61),mu,at(2532.37,.6));
 tex(g,R`${mn}=\frac{${sn}}{n}`,1354,642,61,at(2510.26,1.59));
 tex(g,R`f_{(X_1+\cdots+X_n}`,731,631,62,at(2525.07,2.79),1,M);
 tex(g,R`)/n`,915,647,45,at(2529.27,1.8),1,M);
 point(g,at,2533.16,2537.58,1405,1462,731,M);
 point(g,at,2563.3,2565,465,788,253,X);
 point(g,at,2565.39,2567.29,1231,1479,731,M);
 point(g,at,2568,2572.15,967,1434,474,X);
 point(g,at,2573.34,2578.2,289,401,845,M);
}
function compare(g:Stage,at:At){
 const x=617,d=135,k=at(2623.9,7.38),n=1+k*4+at(2632.84,4.6);
 const spread=[Math.sqrt(n),1/Math.sqrt(n),1],colors=[X,M,V],means=[n,1,Math.sqrt(n)];
 const subs=[sn,R`${mn}=\frac{${sn}}n`,R`\frac{${sn}}{\sqrt n}`];
 const times=[1,1,at(2589.96,1.43)];
 for(let i=0;i<3;i++){
   const y=201+191*i,a=times[i],c=colors[i];
   tex(g,subs[i],193,y-55,61,a,1,c);
   tex(g,[R`n\sigma^2`,R`\sigma^2/n`,R`\sigma^2`][i],465,y-55,57,i===2?at(2619.27,1):1,1,c);
   line(g,x,y,1817,y,a,L,3);
   const m=x+means[i]*d,w=d*.5*spread[i];
   density(g,m,y,w,157/spread[i],n,c,1,a);
   line(g,m,y-8,m,y+13,a,Y,4);
   const r=at(2628.37,1.21);
   line(g,m-w,y+24,m+w,y+24,r,c,4);
   for(const v of [m-w,m+w])line(g,v,y+13,v,y+34,r,c,4);
 }
 label(g,'Variance',457,59,1,44,L);
 tex(g,variance(R`\frac{${sn}}{\sqrt n}`),384,755,65,at(2601.66,2.76));
 tex(g,'=',604,755,65,at(2604.98,.63));
 tex(g,variance(sn),815,694,57,at(2605.9,2.43));
 line(g,666,754,971,754,at(2608.39,.79),W);
 tex(g,'n',818,812,57,at(2609.3,.86));
 tex(g,R`=\frac{n\sigma^2}{n}`,1144,755,66,at(2614.02,2.78));
 tex(g,R`=\sigma^2`,1465,755,71,at(2617.16,1.76),1,V);
}
const numerator=R`${sn}-n${ev(col('X',X))}`,denom=R`\sqrt n\,\sigma`;
const rule=R`${zn}=\frac{${sn}-${ev(sn)}}{\sigma_{S_n}}=\frac{${numerator}}{${denom}}`;
function drift(g:Stage,at:At){
 const old=1-at(2724.96,.87),upper=1-at(2724.04,.7);
 tex(g,R`${sn}=${sum}`,960,110,66,1,upper);
 tex(g,R`\frac{${sn}}{\sqrt{n}}`,336,310,72,at(2665.64,1.79),upper,V);
 tex(g,R`${variance(sn)}=n\sigma^2`,887,309,61,at(2669.16,2.09),upper);
 tex(g,R`\sigma_{S_n}=${denom}`,1511,308,68,at(2675.28,2.42),upper);
 point(g,at,2678.29,2683.12,1487,1654,379);
 const n=1+at(2694.48,4.5)*3+at(2708.37,6.95)*5,center=at(2719.58,2.5);
 const m=670+Math.sqrt(n)*221*(1-center),y=779;
 line(g,196,y,1764,y,at(2688.16,1.63),L,3,old);
 line(g,670,y-14,670,y+14,at(2689.36,.71),Y,4,old);
 tex(g,'0',670,y+61,49,at(2689.36,.71),old,Y);
 density(g,m,y,110.5,460,n,V,1,at(2691.65,1.53)*old);
 line(g,m-110.5,y+29,m+110.5,y+29,1,V,4,at(2693.31,.78)*old);
 line(g,m,y-123,m,y+8,at(2693.31,.75),Y,4,old);
 tex(g,R`${ev(sn)}=n${mu}`,501,483,57,at(2701.3,2.16),old);
 tex(g,R`\mathrm E\!\left[\frac{${sn}}{\sqrt n}\right]=\sqrt n\,${mu}`,1238,483,57,at(2707.43,2.4),old*(1-at(2719.24,.65)));
 tex(g,R`\mathrm E\!\left[\frac{${sn}-n${mu}}{\sqrt n}\right]=0`,1238,483,56,at(2720.09,2.27),old);
 tex(g,rule,960,183,67,1,at(2724.86,.94));
 label(g,'Standardization',960,363,at(2733.25,.84),51);
 point(g,at,2735.09,2737.34,1126,1431,163,Y);
 point(g,at,2737.55,2740,1198,1372,303,V);
 tex(g,R`${ev(zn)}=0`,674,483,64,at(2741.44,1.01));
 tex(g,R`${variance(zn)}=1`,1226,483,64,at(2743.04,1.13));
 const a=at(2749.75,1.08);
 line(g,162,720,1767,720,a,L,3);
 tick(g,669,720,Y,a,ev(sn),at(2752.5,1.15),55);
 tick(g,1511,720,X,at(2755.6,.6),sn,at(2755.81,.63),55);
 line(g,669,670,1511,670,at(2757.78,1.38),M,5);
 line(g,669,654,669,686,at(2757.54,.39),M,4);
 line(g,1511,654,1511,686,at(2759.16,.39),M,4);
 tex(g,numerator,1090,615,55,at(2759.45,2.15));
 const sd=at(2763.86,1.23);
 line(g,669,720,445,720,sd,V,7);
 line(g,445,708,445,732,sd,V);
 tex(g,R`\sigma_{S_n}`,536,659,52,at(2764.44,1.25),1,V);
 point(g,at,2766.48,2770.68,666,1513,694,M);
 point(g,at,2775.98,2780.59,482,575,272,M);
}
const Pn=R`\mathrm P(${zn}\le c)`,Pz=R`\mathrm P(${z}\le c)`,clt=R`${Pn}\longrightarrow${Pz}`;
function gauss(v:number){return Math.exp(-v*v/2)/Math.sqrt(2*Math.PI);}
function phi(v:number){
 // Abramowitz and Stegun 7.1.26, as used in L19's former act 6.
 const x=Math.abs(v)/Math.SQRT2,t=1/(1+.3275911*x);
 const Q=((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x)/2;
 return v<0?Q:1-Q;
}
function limit(g:Stage,at:At){
 const next=at(2811.31,.93),zoom=at(2836.97,.84);
 tex(g,rule,960,164,65,1,1-next);
 label(g,'The central limit theorem',960,99,at(2812.52,1.28),62);
 tex(g,R`${zn}=\frac{${numerator}}{${denom}}`,960,249,55,1,at(2814.32,1.35)*(1-zoom));
 const base=1-zoom;
 tex(g,R`${ev(zn)}=0,\qquad${variance(zn)}=1`,498,378,54,1,base,M);
 tex(g,R`${z}\sim\mathcal N(0,1)`,1418,378,62,at(2784.94,1.86),base,Y);
 const axis=base*at(2787.18,1.4);
 for(const x of [502,1421]){
  line(g,x-398,651,x+398,651,1,L,3,axis);
  line(g,x,641,x,666,1,L,3,axis);
 }
 const bell:Point[]=[];
 for(let i=0;i<=180;i++)bell.push([1421+(i-90)*4.4,651-441*gauss((i-90)/19)]);
 curve(g,bell,651,Y,at(2788.33,2.45),base);
 tex(g,R`\frac{1}{\sqrt{2\pi}}e^{-z^2/2}`,1421,775,55,at(2792.14,2.15),1-at(2812.05,.7),Y);
 point(g,at,2797.78,2801.65,159,836,430,M);
 point(g,at,2801.83,2804.91,1191,1645,430,Y);
 density(g,502,651,83.6,441,1+at(2818.13,3.28)*5,M,at(2806.04,2.83),base,108,896);
 const y=mix(775,238,at(2837.95,1.59));
 tex(g,Pn,612,y,61,at(2824.62,2.27));
 tex(g,R`\forall c`,233,y,53,at(2842.2,1.26),1,L);
 tex(g,R`\longrightarrow`,960,y,61,at(2830.75,1.12));
 tex(g,Pz,1308,y,61,at(2832.39,2.31));
 point(g,at,2827.99,2830.35,454,787,831,M);
 point(g,at,2834.87,2837.15,1142,1478,831,Y);
 const u=at(2839.61,1.03),cy=744,cx=935,sx=181,sy=337,n=1+at(2862.99,4.88)*17;
 line(g,226,cy,1688,cy,u,L,3);
 line(g,226,cy+9,226,357,u,L,3);
 line(g,226,cy-sy,1688,cy-sy,u,L,2,.53);
 tex(g,'1',159,cy-sy,46,1,u);
 const A:Point[]=[],D:Point[]=[];
 for(let i=0;i<=170;i++){
   const v=(i-85)/22.8,x=cx+v*sx;
   A.push([x,cy-sy*stdMorph(v,n,true)]);
   D.push([x,cy-sy*phi(v)]);
 }
 curve(g,D,cy,Y,at(2848.03,2.39),1,0,6);
 curve(g,A,cy,M,at(2842.95,3.08),1,0,5);
 const v=-1.3+at(2846.74,3.26)*1.6,h=cx+v*sx;
 const key=at(2846.41,.86);
 line(g,h,cy,h,cy-sy*stdMorph(v,n,true),key,L,3);
 tex(g,'c',h,808,57,1,key);
 g.dot(h,cy-sy*phi(v),10,Y,at(2850.29,.62));
 g.dot(h,cy-sy*stdMorph(v,n,true),8,M,key);
 tex(g,R`F_{Z_n}(c)`,544,456,51,at(2844.17,1.19),1,M);
 tex(g,R`\Phi(c)`,1440,593,56,at(2849.68,1.32),1,Y);
 point(g,at,2853.66,2862.37,454,787,299,M);
 point(g,at,2863.13,2867.58,1142,1478,299,Y);
}
function invert(g:Stage,at:At){
 label(g,'The central limit theorem',960,91,1,62);
 tex(g,clt,960,225,66);
 tex(g,R`\forall c`,343,225,53,1,1,L);
 tex(g,R`${Pn}\approx\Phi(c)`,960,710,66,at(2881.51,1.85),1-at(2894.89,.7),Y);
 tex(g,rule,960,439,67,1,at(2872.93,1.22)*(1-at(2943.82,.86)));
 point(g,at,2873.48,2877.55,471,839,283,M);
 point(g,at,2878.5,2883.43,1084,1443,283,Y);
 point(g,at,2886.5,2889.34,1079,1202,777,Y);
 point(g,at,2890.46,2893.97,719,991,777,M);
 point(g,at,2895.57,2897.97,460,541,516,M);
 point(g,at,2899.09,2904.91,1113,1215,405,X);
 const y=mix(712,409,at(2944.87,1.41));
 tex(g,sn,531,y,74,at(2900.68,1.01));
 tex(g,'=',679,y,68,at(2901.93,.58));
 tex(g,R`\sigma`,804,y,69,at(2902.67,.82),1-at(2908.82,.97));
 tex(g,R`\cdots`,969,y,64,1,at(2903.63,.55)*(1-at(2908.82,.97)),L);
 point(g,at,2906.01,2908.31,1191,1381,548,Y);
 tex(g,denom,854,y,71,at(2911.02,1.85));
 tex(g,zn,1013,y,72,at(2913.5,1.66));
 tex(g,R`+\,n`,1154,y,69,at(2915.63,1.62));
 tex(g,ev(col('X',X)),1370,y,69,at(2917.51,2.34));
 point(g,at,2924.75,2927.99,485,826,284,M);
 point(g,at,2928.62,2931.16,467,597,782,X);
 point(g,at,2931.39,2934.04,748,1481,782,M);
 const show=1-at(2985.28,.77);
 tex(g,R`${zn}\ \overset{\mathrm{approx.}}{\sim}\ \mathcal N(0,1)`,498,610,54,at(2949.34,2.31),show);
 tex(g,R`${sn}\ \overset{\mathrm{approx.}}{\sim}\ \mathcal N(n${mu},n\sigma^2)`,1410,610,54,at(2961.84,2.15),show);
 point(g,at,2964.3,2971.89,738,1477,483);
 const q=at(2986.38,.9)*(1-at(2997.85,1.12));
 for(const x of [489,1412]){
  const sum=x>500,a=(sum?at(2963.32,.94):at(2952.64,.94))*show,w=sum?89:47,h=sum?163:305;
  line(g,x-372,825,x+372,825,1,L,3,a);
  const dots:Point[]=[];
  for(let i=-80;i<=80;i++)dots.push([x+i*w/20,825-h*gauss(i/20)]);
  curve(g,dots,825,sum?X:M,1,a);
 }
 const n=2+at(2991.84,4.18)*9;
 line(g,148,802,1787,802,1,L,3,q);
 density(g,148+102*n,802,51*Math.sqrt(n),635*Math.sqrt(2/n),n,X,1,q,148,1787);
 point(g,at,2999.94,3002.8,485,1418,292,Y);
 tex(g,R`${sn}\ \overset{\mathrm{approx.}}{\sim}\ \mathcal N(n${mu},n\sigma^2)`,960,679,65,1,at(3004.99,1.66));
}
