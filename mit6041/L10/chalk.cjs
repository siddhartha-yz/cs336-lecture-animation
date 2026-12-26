// Timed from the 480x360 MIT original; frame times are source absolute.
module.exports=(m,rt,id,ps,idx)=>{
 const P=m.PALETTE,t=22.85+idx/60;
 const at=(s,e)=>m.onAt(new m.Clock({id,frames:174624},idx),Math.round((s-22.85)*60),Math.max(1,Math.round((e-s)*60)));
 const ramp=(s,e)=>Math.max(0,Math.min(1,(t-s)/(e-s)));
 const next=new m.Stage(true),add=(tex,x,y,size,color,a=1,write=1,align='center')=>next.tex(tex,x,y,size,'formula',{color,a,write,align});
 const raw=String.raw;
 const line=(x,y,w,s,e,c,a=1)=>{const q=at(s,e);next.line([x,y,x+w*q,y],c,4,a*q)};
 const all=f=>ps.forEach(p=>p.marks.forEach(f));
 const draw=(z,s,e)=>{z.write=ramp(s,e);z.a*=Math.min(1,8*z.write)};
 // 5:21 to 5:53 in the reading edition. Both rows stay visible together.
 if(id==='a1_07_posterior'&&t>=343.6&&t<375.42){
  const u=at(343.6,344.42)*(1-at(374.55,375.4));
  all(z=>z.a*=t<350?1-u:0);
  const X=P.cyan,Y=P.green,G=P.gold;
  add('X',307,149,80,X,u);add('Y',1515,149,80,Y,u);
  next.line([403,149,741,149],P.gloss,4,u,true);
  next.line([1179,149,1408,149],P.gloss,4,u,true);
  add(raw`p_{Y\mid X}(y\mid x)`,960,106,57,Y,u);
  add(raw`f_{Y\mid X}(y\mid x)`,960,206,57,Y,u);
  add('p_X(x)',307,429,68,X,u);add('f_X(x)',307,655,68,X,u);
  const p=raw`p_{X\mid Y}`,f=raw`f_{X\mid Y}`,arg=raw`(x\mid y)`;
  const rev=(h,s)=>{const q=at(s,s+1.6);next.line([526,h,526+590*q,h],P.axis,3,u*q,true)};
  rev(429,348.45);rev(655,362.25);
  add(p,1507,429,73,G,u,ramp(350.91,354.75),"right");
  add(arg,1514,429,73,G,u,ramp(354.62,359.68),"left");
  add(f,1507,655,73,G,u,ramp(363.83,367.76),"right");
  add(arg,1514,655,73,G,u,ramp(367.65,371.65),"left");
  line(1290,506,450,361.38,362.49,X,u*(1-at(364,364.58)));
  line(1290,732,450,371.86,373.13,X,u*(1-at(373.66,374.44)));
 }
 if(id==='a2_01_bit' && t>=638&&t<665){
  const u=at(638.2,639.05)*(1-at(663.08,665));
  all(z=>{if(z.value==='Gaussian noise')z.a*=t>650?0:1-u});
  add('W',958,119,72,P.gold,u,ramp(640.64,642.05));
  next.line([1006,147,1070,147+52*at(642.4,643.22)],P.gold,3,u*at(642.4,643.22),true);
  add(raw`\text{Gaussian noise}`,1304,217,50,P.gold,u,ramp(643.45,648.34));
 }
 if(id==='a2_02_conditional'&&t>=690.22&&t<715.1){
  const u=1;
  all(z=>{if(z.kind==='tex'&&z.y===105)z.a*=1-u});
  add(raw`f_{\textcolor{#2EC492}{Y}\mid\textcolor{#19B5FE}{X}}(\textcolor{#2EC492}{y}\mid\textcolor{#19B5FE}{x})`,960,105,74,P.white,u,ramp(690.22,695.96));
 }
 if(id==='a2_04_product')all(z=>{if(z.kind==='tex'&&z.x===1543&&z.y===805)draw(z,814.04,823.28)});
 if(id==='a2_05_delta')all(z=>{
  if(z.kind==='tex'&&z.x===691&&z.y===133)draw(z,861.44,866.56);
  if(z.kind==='tex'&&z.x===691&&z.y===415)draw(z,897.8,902.17);
 });
 if(id==='a4_05_derivative'&&t>1847.5&&t<1856.2){
  // Instructor clears the old board and constructs the axes, then draws the curve.
  const u=1;
  const tab=rt.actRows[3],full=rt.posesFor(tab[id],1118,tab,true,4)[0];
  const axis=z=>z.kind==='line'&&z.dots[0]<930&&z.color!==P.green||z.kind==='tex'&&z.x<940;
  all(z=>{if(axis(z))z.a*=1-u});
  for(const z of full.marks.filter(axis)){
   if(z.kind==='line'){
    const [x,y,a,b]=z.dots;
    if(z.arrow){
     const s=x===a?1847.75:1850.26, f=at(s,s+1.04);
     next.line([x,y,x+(a-x)*f,y+(b-y)*f],z.color,z.st,z.a*u*Math.min(1,4*f),true);
    }else next.line(z.dots,z.color,z.st,z.a*u*at(1851,1852.6));
   }else{
    const s=z.x<150?1848.72:z.x>890?1851.21:1851.64;
    add(z.latex,z.x,z.y,z.size,z.color,u*z.a,ramp(s,s+1.03));
   }
  }
 }
 if(id==='a5_02_time')all(z=>{
  if(z.kind!=='tex')return;
  if(z.x===1155&&z.y===139)draw(z,2038.23,2041.3);
  if(z.x===1184&&z.y===326)draw(z,2062.2,2072.9);
  if(z.x===1184&&z.y===526)draw(z,2094.1,2102.63);
 });
 if(id==='a5_03_range'&&t>2114&&t<2120)all(z=>{
  if(z.kind==='tex'&&z.y===535)draw(z,2116.14,2118.8)
 });
 if(id==='a5_04_tail')all(z=>{if(z.kind==='tex'&&z.x===1352&&z.y===326)draw(z,2193.48,2199.61)});
 if(id==='a5_05_differentiate'){
  all(z=>{
   if(z.kind==='tex'&&z.x===1377&&z.y===514)draw(z,2245,2249.64);
   if(z.kind==='tex'&&z.y===704){
    const v=at(2224.38,2225.73);
    z.a*=1-v+v*at(2254.88,2255.52);z.write=1-v+v*ramp(2255,2265.73)
   }
   if(z.kind==='line'&&z.dots[1]===788){
    z.a=at(2265.74,2266.58)*(1-at(2274.1,2276.62));
    z.dots[2]=1204+390*at(2265.74,2266.58);
   }
  });
 }
 if(id==='a6_06_positive')all(z=>{
  if(z.kind==='tex'&&z.x===1170&&z.y===570)draw(z,2687.73,2692.67);
  if(z.kind==='tex'&&z.x===1170&&z.y===751)draw(z,2701.33,2706.83)
 });
 if(id==='a6_07_chain')all(z=>{if(z.kind==='tex'&&z.x===1170&&z.y===606)draw(z,2753.75,2761.84)});
 return ps.concat(next.pose);
};
