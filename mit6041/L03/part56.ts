import {Stage,Clock,PALETTE as P,onAt,mix,clamp,type Point} from '../../studio/core';
const {white:W,gloss:L,cyan:X,green:Z,gold:Y,coral:R,bg:K}=P;
const S=String.raw, ink=(s:string,c:string)=>S`\textcolor{${c}}{${s}}`;
const A=ink("A",X),B=ink("B",Y),C=ink("C",Z);
const ai=(i:string|number)=>ink('A_{'+i+'}',X);
const prob=(s:string)=>'P('+s+')',cap=(...v:string[])=>v.join(S`\cap `),given=(s:string,t:string)=>prob(S`${s}\mid ${t}`);
const AB=cap(A,B),CA=cap(C,A),ABC=cap(A,B,C);
const hf=S`\frac{1}{2}`,qt=S`\frac{1}{4}`;
class Board {
 constructor(readonly g:Stage,readonly b:Clock){}
 at=(s:number,d=1)=>onAt(this.b,Math.round(s*60),Math.round(d*60));
 span=(s:number,e:number,d=.65)=>this.at(s,d)*(1-this.at(e,d));
 tex=(s:string,x:number,y:number,h=64,t=1,a=1,c:string=W,align:'center'|'left'|'right'='center')=>
  this.g.tex(s,x,y,h,'formula',{a:clamp(a)*clamp(t*6),write:t,color:c,align});
 txt=(s:string,x:number,y:number,h=54,a=1,c:string=W)=>this.g.text(s,x,y,h,'anchor',{a:clamp(a),color:c});
 line=(x:number,y:number,u:number,v:number,c:string,t=1,a=1,w=4,arrow=false)=>
  this.g.line([x,y,mix(x,u,t),mix(y,v,t)],c,w,a*clamp(t*6),arrow,true);
 mark=(x:number,y:number,w:number,c:string,s:number,e:number)=>this.line(x-w/2,y,x+w/2,y,c,this.at(s,.64),1-this.at(e,.55),5);
 fill=(x:number,y:number,w:number,h:number,c:string,a:number)=>this.g.poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],{a:clamp(a),fill:c,main:false});
 // Trace from the lecturer's starting corner, down the left edge first.
 loop=(x:number,y:number,w:number,h:number,r:number,c:string,t:number,a=1,st=6)=>{
  if(t<=0||a<=0)return;
  const p:Point[]=[];
  const corners=[[x+r,y+h-r],[x+w-r,y+h-r],[x+w-r,y+r],[x+r,y+r]];
  corners.forEach(([u,v],i)=>{
   const l=i%2?w:h;
   for(let j=0;j<24;j++){
    let k=(1-i*.5)*Math.PI;
    p.push([u+r*Math.cos(k)-(1-j/24)*(l-2*r)*Math.sin(k),v+r*Math.sin(k)+(1-j/24)*(l-2*r)*Math.cos(k)]);
   }
   for(let j=0;j<10;j++){
    const k=(1-i*.5-.05*j)*Math.PI;
    p.push([u+r*Math.cos(k),v+r*Math.sin(k)]);
   }
  });
  p.push(p[0]);
  this.g.path(p.slice(0,Math.max(2,1+Math.floor(t*(p.length-1)))),c,st,a*clamp(t*7),true);
 };
}
function collection({g,at,tex,txt,span,line,mark}:Board){
 g.camera(1,0,32);
 const strip=1-at(1972.2,1.1),pair=1-at(1884.1,1);
 const narrow=at(1866.2,2.2);
 for(let i=0;i<10;i++){
  const x=mix(785+350*i,222+164*i,narrow),a=strip*(i<2?1:at(1867.4+(i-2)*.21,.62));
  const group=span(1893.8,1902.15)+span(1924.6,1968.5);
  const accent=i<3?group:i===4||i===5?span(1897,1902.15)+span(1931.1,1968.5):span(1897,1902.15);
  tex(String(i+1),x,202,45,1,a,L);
  g.dot(x,315,60,L,a*.82);
  g.dot(x,315,55,K,a);
  g.dot(x,315,55,i<3?X:Y,a*.25*accent);
  const heads=at([1912.2,1916.46,1921.1][i]??1923.2+.17*(i-3),.74);
  tex(S`\mathrm H`,x,315-25*(1-heads),44+22*heads,1,a);
  tex(S`\mathrm T`,x,342,44,1,a*clamp(1-3*heads),L);
  tex(ai(i+1),x,440,57,at([1912.2,1916.46,1921.1][i]??1923.2+.17*(i-3),.74),a);
 }
 tex(S`P(${A}\cap ${B})=P(${A})P(${B})`,960,566,74,at(1854.32,2.4),pair);
 line(157,407,416,407,X,at(1879.7),1-at(1883.8,.7),6);
 line(157,407,1763,407,Y,at(1885.8,1.9),1-at(1893.25,.55),6);
 txt('independent',960,566,63,span(1887.1,1901.67),Y);
 const exp=cap(ai(1),'('+ink('A_2^c',X)+S`\cup `+ai(3)+')'),cond=cap(ai(5),ink('A_6^c',X));
 line(154,496,620,496,X,at(1924.85,1.33),strip);
 line(805,496,1110,496,Y,at(1931.32,1.2),strip);
 tex('P('+exp,672,635,63,at(1925.6,2.44),1,W,'right');
 tex(S`\mid ${cond})`,700,635,63,at(1932.4,2.15),1,W,'left');
 tex('=',1140,635,63,at(1951.13,.55));
 tex(prob(exp),1200,635,63,at(1951.77,1.69),1,W,'left');
 mark(883,707,295,Y,1941.09,1944.04);mark(410,707,480,X,1944.41,1947.55);
 mark(410,707,480,X,1963.26,1968.38);mark(883,707,295,Y,1966.24,1968.38);
 const events=[ai('i'),ai('j'),S`\cdots`,ai('q')];
 tex([ai(1),ai(2),S`\ldots`,ai('n')].join(','),960,229,68,at(1981.24,1.8));
 tex(prob(cap(...events)),899,369,65,at(1985.15,2.22),1,W,'right');
 tex('=',960,369,65,at(1987.55,.48));
 tex(prob(events[0])+prob(events[1])+S`\cdots `+prob(events[3]),1021,369,65,at(1988,2.45),1,W,'left');
 tex(S`i,j,\ldots,q\in\{1,\ldots,n\},\quad\text{distinct}`,960,492,54,at(1992.74,2.5),1,Z);
}
function chalk({g,at,tex,mark,line}:Board){
 // Lift the first equation only as the three pairwise equations need the space below it.
 const more=at(2023.73,3.72);
 g.camera(1,0,194*(1-more));

 tex('n=3',300,108,61,at(2001.53,2.23));
 tex([ai(1),ai(2),ai(3)].join(','),960,108,63,1,1-at(2005.27,.92));
 line(217,162,387,162,W,at(2004,.54));
 const y=236;
 tex('P('+ai(1),612,y,66,at(2005.25,2.23));
 tex(S`\cap ${ai(2)}`,787,y,66,at(2007.52,1.84));
 tex(S`\cap ${ai(3)})`,969,y,66,at(2009.45,1.78));
 tex('=',1130,y,66,at(2011.32,.57));
 [2011.95,2013.9,2015.75].forEach((s,i)=>tex(prob(ai(i+1)),1301+215*i,y,66,at(s,1.92)));
 [[1,2,2028.6,2032.6,2033.04,2034.84],[2,3,2037.88,2048.4,2048.81,2049.14],[1,3,2043.08,2047.93,2049.8,2050.11]].forEach(([i,j,t,eq,a,b],k)=>{
  const v=416+k*166;
  tex('P('+ai(i),787,v,66,at(t,k?2.28:1.92));
  tex(S`\cap ${ai(j)})`,969,v,66,at(t+(k?2.28:1.92),k?2.28:1.72));
  tex('=',1130,v,66,at(eq,.48));
  tex(prob(ai(i)),1301,v,66,at(a,k?.49:1.74));
  tex(prob(ai(j)),1516,v,66,at(b,k?.61:1.86));
  mark(876,v+61,352,X,[2084.61,2088.75,2091.32][k],[2088.26,2090.97,2094.3][k]);
 });
 mark(1315,823,523,Y,2063.89,2066.37);
 mark(796,301,505,X,2069.68,2071.59);mark(876,477,352,X,2072.44,2074.58);
 // Vertical brace, traced from the top.
 const t=at(2078.12,1.73);
 const stroke:Point[]=[];
 for(let i=0;i<=100;i++){
  const f=t*i/100;
  const bump=(v:number)=>Math.exp(-v*v*310);
  stroke.push([572+35*(bump(f)+bump(f-1)-bump(f-.5)),352+464*f]);
 }
 g.path(stroke,Y,5,clamp(t*8),true);
 tex(S`\text{pairwise}`,282,536,61,at(2080.52,2.49),1,Y);
 tex(S`\text{independence}`,282,626,57,at(2083.1,1.12),1,Y);
 mark(1178,302,1314,Z,2098.84,2112.76);
}
export function paint(g:Stage,b:Clock,id:string){
 const board=new Board(g,b);
 const n=Number(id.slice(3,5));
 if(id.startsWith('a5_')){
 if(n<=3)collection(board);
 else if(n<=5)chalk(board);
 else fair(board);
 }else if(n<=2)royalty(board);
 else if(n<=5)royalGrid(board);
 else if(n===6)strategy(board);
 else kingdom(board);
}
// The same four atoms remain fixed throughout the counterexample.
function fair(q:Board){
 const {at,span,tex,txt,line,fill,loop,mark}=q;
 const grid=1;
 txt('independent',326,141,50,span(2124.67,2140.42),L);
 txt('fair',632,141,50,span(2127.78,2140.42),L);
 const a=at(2145.59,2.48),b=at(2155.66,2.27),c=at(2196.38,3.29);
 const selA=span(2249.99,2253.15)+span(2293.8,2296.17)+span(2325.76,2327.42)+span(2359.74,2379.8)+span(2429.47,2433.45);
 const selB=span(2251.58,2253.15)+span(2294.96,2296.17)+span(2326.91,2327.62)+span(2434.57,2436.33);
 const selC=span(2207.97,2212.85)+span(2277.46,2292.17)+span(2337.36,2339.89)+span(2385.76,2405.79);
 const hh=span(2174.86,2178.2)+span(2220.74,2223.53)+span(2230.8,2233.45)+span(2253.89,2262.96)+span(2296.52,2304.89)+span(2330.86,2335.91)+span(2342.62,2345.33)+span(2439.13,2447.05);
 const left=118,top=263,w=342,h=235;
 for(let i=0;i<4;i++){
  const x=left+w*(i%2),y=top+h*Math.floor(i/2),v=x+w/2,u=y+h/2;
  if(i<2)fill(x,y,w,h,X,.13*a+.24*selA);
  if(i%2===0)fill(x,y,w,h,Y,.09*b+.24*selB);
  if(i===0||i===3)fill(x,y,w,h,Z,.085*c+.26*selC);
  if(i===0)fill(x,y,w,h,Z,.45*hh);
  tex(S`\mathrm{${['HH','HT','TH','TT'][i]}}`,v,u-53,65,at(2121.79+.27*i,.82));
  tex(qt,v,u+61,44,at(2134.71+.21*i,.89),1,L);
 }
 for(let i=0;i<=2;i++){
  line(left+w*i,top,left+w*i,top+2*h,L,grid,1,2);
  line(left,top+h*i,left+2*w,top+h*i,L,grid,1,2);
 }
 loop(96,239,728,271,54,X,a,1,8);
 // The projected B was circled in black; key the ink in gold against black.
 loop(105,247,367,507,50,Y,b,1,13);
 loop(105,247,367,507,50,K,b,1,6);
 const diag=at(2196.32,1.12);
 line(383,356,542,524,Z,diag,1,6);
 loop(185,277,208,99,48,Z,at(2197.5,1.06));
 loop(527,512,208,99,48,Z,at(2198.6,1.03));
 tex(C,821,802,57,at(2200.5,.88));
 line(788,781,706,619,Z,at(2199.8,.83),1,5,true);
 mark(289,387,140,Z,2376.95,2381.71);
 mark(289,387,140,X,2399.59,2405.26);
 const base=1-at(2140.58,.81);
 tex(hf,1254,398,76,at(2128.23,1.2),base);
 tex(S`\times ${hf}`,1450,398,76,at(2132.75,1.2),base);
 tex('='+qt,1668,398,76,at(2134.71,1.13),base);
 const defs=1-at(2322.32,.61);
 function event(v:string,s:string,t:number,y:number,color:string){
  tex(v,1028,y,62,at(t,.75),defs);txt(s,1437,y,52,at(t+.61,.86)*defs,color);
 }
 event(A,'First toss is H',2141.45,92,X);
 event(B,'Second toss is H',2151.49,177,Y);
 event(C,'Same result',2192.49,263,Z);
 mark(1028,131,72,X,2144.16,2181.31);
 mark(1028,216,72,Y,2158.53,2181.31);
 loop(982,219,92,88,44,Z,at(2194.44,.95),1-at(2203));
 const start=1-at(2183.15,1.26);
 tex(prob(A)+'='+prob(B)+'='+hf,1398,412,62,at(2166.67,2.22),start);
 tex(prob(A)+prob(B),1178,594,61,at(2169.32,1.8),start);
 tex('='+qt,1431,594,61,at(2171.29,1.26),start);
 tex('='+prob(AB),1681,594,61,at(2173.92,2.46),start);
 txt('independent',1398,754,53,at(2180.38,.82)*start,Z);
 const summary=1-at(2322.52,.82);
 function eq(lhs:string,rhs:string,y:number,t:number,s:number,d:number){
  tex(lhs,1370,y,58,at(t,1.91),summary,W,'right');
  tex('=',1434,y,58,at(t+1.84,.41),summary);
  tex(rhs,1526,y,57,at(s,d),summary);
 }
 eq(prob(C),hf,371,2202.83,2213.6,1.44);
 eq(prob(CA),qt,503,2215.44,2223.38,1.87);
 eq(prob(ABC),qt,637,2226.43,2234.56,1.76);
 eq(given(C,AB),'1',770,2244.22,2266.3,1.07);
 mark(1526,441,76,Z,2282.46,2292.58);mark(1526,817,76,Z,2297.63,2304.38);
 mark(1526,817,76,Z,2305.84,2311.36);mark(1526,441,76,Z,2308.71,2311.36);
 line(1581,371,1710,482,R,at(2312.14,1.27),summary,4,true);
 line(1581,770,1710,633,R,at(2313.54,1.83),summary,4,true);
 tex(S`\text{not}`,1717,528,48,at(2316.66,1.17),summary,R);
 tex(S`\text{independent}`,1717,589,44,at(2318.02,2.55),summary,R);

 const first=1-at(2359.57,.95);
 function pair(u:string,v:string,y:number,l:number,r:number,p:number){
  tex(prob(cap(u,v)),1280,y,56,at(l,1.77),first,W,'right');
  tex('='+qt,1393,y,56,at(r,1.13),first);
  tex('='+prob(u)+prob(v),1490,y,56,at(p,1.96),first,W,'left');
 }
 pair(A,B,245,2325.78,2332.09,2329.59);
 pair(C,A,418,2337.12,2344.16,2345.85);
 tex('='+hf+S`\cdot`+hf,1626,598,55,at(2352.24,1.79),first);
 tex(qt,1402,598,55,at(2351.32,1.12),first);
 txt('independent',1376,754,55,at(2357.19,1.25)*first,Z);
 const rev=1-at(2411.75,1.05);
 function reverse(u:string,v:string,y:number,t:number,d:number,r:number){
  tex(given(u,v),1284,y,60,at(t,2.11),rev,W,'right');
  tex('='+prob(u),1447,y,60,at(d,1.87),rev);
  tex('='+hf,1700,y,60,at(r,1.57),rev);
 }
 reverse(C,A,301,2360.81,2365.03,2379.39);
 reverse(A,C,542,2384.42,2395.04,2401.17);
 txt('Pairwise independence',1390,97,57,at(2413.78,1.17),Y);
 const pairs=[[A,B],[C,A],[C,B]];
 pairs.forEach(([u,v],k)=>tex(prob(cap(u,v))+'='+prob(u)+prob(v),1385,211+k*103,53,at(2412.86+2.25*k,2)));
 mark(1379,472,717,Y,2420.68,2423.81);
 txt('All three: not independent',1385,547,55,at(2427.94,.97),R);
 tex(given(C,A),1178,670,52,at(2429.67,2.09));
 tex('='+given(C,B),1449,670,52,at(2434.69,1.62));
 tex('='+hf,1693,670,52,at(2436.29,1.1));
 tex(given(C,AB),1327,803,58,at(2438.82,2.23));
 tex('=1',1581,803,58,at(2445.46,1.18),1,Z);
}
function crown({g,line}:Board,x:number,y:number,scale:number,a:number){
 const v=(u:number,w:number):Point=>[x+u*scale,y+w*scale];
 const points:Point[]=[[-80,-38],[-36,-6],[0,-57],[36,-6],[80,-38],[58,28],[-58,28]];
 g.poly(points.map(([u,w])=>v(u,w)),{fill:Y,a});
 for(const [u,w] of [points[0],points[2],points[4]])g.dot(...v(u,w-4),7*scale,Y,a);
 line(x-scale*57,y+scale*40,x+scale*57,y+scale*40,Y,1,a,8*scale);
 g.poly([v(0,-16),v(10,-2),v(0,12),v(-10,-2)],{fill:K,a});
}
function royalty(q:Board){
 const {at,tex,txt,line,span,mark}=q;
 const begin=1-at(2483.46,1.38);

 crown(q,960,mix(423,279,1-begin),1.6+.45*begin,1);
 txt('The king’s sibling',960,626,62,span(2484.19,2496.85));
 const turns=1-at(2520,1);
 txt('Boys take precedence over girls',960,486,62,at(2498.86,1.57)*turns);
 const heir=span(2507.88,2519.94);
 tex(S`\text{boy}\;\longrightarrow\;\text{king}`,960,650,65,at(2507.99,2.36),heir,Y);
 txt('older sister',960,783,51,at(2513.34,1.21)*turns,L);
 const two=at(2523.67,1.33),legs=1-at(2548.43,1.25);
 line(960,378,960,437,L,two,legs);
 for(const s of [-1,1]){
  line(960,437,960+280*s,437,L,two,legs);
  line(960+280*s,437,960+280*s,511,L,at(2524.8,.72),legs);
 }
 const naive=at(2567.82,1.29);
 txt('king',680,585,64,at(2526.78,.84)*(legs+naive),Y);
 txt('sibling',1240,585,64,at(2539.68,.88)*(legs+naive),W);
 const condition=1-at(2548.47,1.04);
 txt('at least one boy',680,733,51,at(2533.09,1.16)*condition,L);
 txt('female?',1240,733,55,at(2541.07,.71)*condition,Z);
 const genes=span(2550.78,2567.53);
 txt("first child",680,585,54,span(2555.67,2567.1),X);
 txt("second child",1240,585,54,span(2557.82,2567.1),X);
 tex(S`P(\text{boy})=P(\text{girl})`,854,450,62,at(2551.57,1.96),genes);
 tex('='+hf,1233,450,63,at(2554.16,1.15),genes);
 txt('independent',960,746,58,span(2559.82,2578.36),Z);
 mark(680,646,164,Y,2570.47,2575.65);
 mark(1240,646,213,W,2573.32,2575.65);
 tex(S`P(\text{sibling is a girl})`,879,753,61,at(2579.14,2.37));
 tex('='+hf,1230,753,62,at(2581.57,1.42));
 txt('naive answer',1574,756,46,at(2586.05,1.04),L);
}
function royalGrid(q:Board){
 const {at,tex,txt,line,span,mark,fill}=q;
 const l=110,r=926,t=185,b=713,u=(l+r)/2,v=(t+b)/2;
 const hold=1-at(2591.88,.71);
 tex(S`P(\text{sibling is a girl})`,879,753,61,1,hold);
 tex('='+hf,1230,753,62,1,hold);
 txt('naive answer',1574,756,46,hold,L);
 line(l,t,r,t,L,at(2591.46,.66));line(l,t,l,b,L,at(2591.94,.51));
 line(r,t,r,b,L,at(2592.29,.68));line(l,b,r,b,L,at(2593,.61));
 line(u,t,u,b,L,at(2594.1,.81));line(l,v,r,v,L,at(2595.02,.81));
 const select=at(2610.34,7.83),gone=span(2607.18,2622.75)+span(2637.4,2643.47)+span(2723.34,2725.58);
 const hit=at(2651.8,2.18)*(1-at(2714.86,1.04))+at(2725.66,.76);
 const full=span(2716.34,2720.81);
 for(let i=0;i<4;i++){
  const x=l+(i%2)*(u-l),y=t+Math.floor(i/2)*(v-t),j=x+(u-l)/2,k=y+(v-t)/2;
  const valid=i!==3;
  if(valid)fill(x,y,u-l,v-t,Y,select*.095*(1-full));
  if(i===1||i===2)fill(x,y,u-l,v-t,Z,hit*.24);
  if(!valid)fill(x,y,u-l,v-t,R,gone*.155);
  const fade=valid?1:1-.61*gone;
  const onset=[2596.32,2597.88,2599.27,2600.69][i];
  tex(S`\mathrm{${['BB','BG','GB','GG'][i]}}`,j,k-43,77,at(onset,1.16),fade);
  tex(qt,j,k+68,51,at([2627.16,2628.87,2630.04,2631.68][i],1.32),1,L);
 }
 // L-shaped conditional space on the overhead projector. Trace the notch before the top.
 const path:Point[]=[[l,b],[u,b],[u,v],[r,v],[r,t],[l,t],[l,b]];
 const ts=[2610.28,2611.93,2613.28,2614.64,2615.88,2617.62,2619.43];
 path.slice(0,-1).forEach(([x,y],i)=>line(x,y,...path[i+1],Y,at(ts[i],ts[i+1]-ts[i]),1-full,8));
 const hidden=at(2683.82),condition=at(2603.01,1.29);
 txt('There is a king',1412,345,57,condition,Y);
 tex(S`\mathrm{BB},\quad\mathrm{BG},\quad\mathrm{GB}`,1412,448,60,at(2611.16,2.08),1-full);
 mark(1412,496,561,Y,2642.84,2645.41);
 tex(S`P(\text{sibling is a girl}\mid\text{king})`,1412,592,53,at(2645.88,2.64));
 mark(749,320,79,Z,2651.31,2677.81);
 mark(277,584,79,Z,2652.55,2677.81);
 tex('=',1351,745,68,at(2658.51,.73));
 tex(S`\frac{2}{3}`,1459,745,77,at(2659.48,1.61),1,Z);
 mark(1459,836,96,Z,2662.72,2665.23);
 mark(1459,836,96,R,2679.71,2682.61);
 txt('hidden assumptions',1412,220,54,hidden*(1-at(2701.61,.98)),R);
 txt('exactly two children',1412,220,54,at(2703.89,1.41),X);
 mark(1412,265,498,X,2715.62,2718.34);
 mark(1412,390,415,Y,2720.83,2723.25);
 mark(1459,836,96,Z,2727.37,2728.91);
}
function strategy(q:Board){
 const {at,tex,txt,line,mark}=q;
 q.g.dot(126,469,11,W,1);
 function branch(y:number,end:number,x:number,t:number,s:string,stop:boolean){
  line(x,y,x+198,end,L,at(t,.82),1,4,true);
  tex(S`\mathrm{${s}}`,x+279,end,65,at(t+.64,.66),1,stop?Y:W);
 }
 txt('until we get a boy',494,226,56,at(2739.47,1.61),Y);
 branch(469,349,126,2737.14,'B',true);
 branch(469,590,126,2737.22,'G',false);
 txt('stop',568,349,52,at(2742.7,.68),L);
 branch(590,474,479,2753.82,'GB',true);
 branch(590,714,479,2755.31,'GG',false);
 tex(S`\ldots`,901,714,59,at(2756.27,.89),1,L);
 mark(758,527,141,Z,2755.09,2764.45);
 txt('given two children',1414,349,59,at(2746.04,.91),X);
 tex(S`P(\text{sibling is a girl})`,1322,534,59,at(2747.33,1.64));
 tex('=1',1733,534,65,at(2750.96,.74),1,Z);
 tex(S`\mathrm{GB}`,1414,717,69,at(2755.84,1.38),1,Z);
}
function kingdom(q:Board){
 const {at,tex,txt,line}=q;
 const last=1-at(2778.44,1.44);
 crown(q,960,180,.95,1);
 txt('ancient kingdoms',960,315,63,at(2765.87,1.22)*last,L);
 txt('brothers',960,465,57,at(2770.36,.85)*last);
 line(813,465,1107,465,R,at(2771.21,.82),last,5);
 tex(S`P(\text{sibling is a girl})`,875,665,66,at(2772.51,2.3),last);
 tex('=1',1332,665,68,at(2775.41,.88),last,Z);
 // Return to the two assumptions just contrasted, on a single baseline.
 txt('exactly two children',529,406,56,at(2780.1,1.15),X);
 tex(S`\frac{2}{3}`,529,610,87,1,at(2780.93,1.1),Z);
 txt('until we get a boy',1391,406,56,at(2782.16,1.22),Y);
 tex('1',1391,610,87,1,at(2782.89,1.1),Z);
}
