import {P, bracket, clamp, compact, during, ease, enter, line, logits, mass, math, mesh, mix, shifted, sum, term,
  type Draw} from './ink';

export const materialize: Draw = (g,b) => {
  const s=enter(b,'scores',58),p=enter(b,'prob',45),o=enter(b,'output');
  const grow=enter(b,'grow',86),store=enter(b,'store',55),cost=enter(b,'cost');
  const h=284+72*grow, y=382-h/2;
  term(g,'标准注意力','Standard attention',178,88,34);
  math(g,'N = 32,768   ·   d = 128   ·   FP16',1720,86,30,P.white,grow,'right');
  for(const [i,k] of ['Q','K','V','O'].entries()){
    const x=[224,343,1438,1622][i],a=i<2?1:i===2?(.22+.78*p):(.18+.82*o);
    math(g,i===3?'O = PV':k,x,154,i===3?39:50,i===3?P.green:P.lightCyan,a);
    mesh(g,[x-25,y,50,h],2,12,i===3?P.green:P.cyan,a);
    math(g,'N × d',x,y+h+37,26,P.white,a);
  }
  for(const [i,x] of [650,1100].entries()){
    const a=i===0?s:p, ink=.17+.83*a;
    g.tex(i===0?'S = Q K^\\top':'P = \\operatorname{softmax}(S)',x,158,34,'formula',{color:P.white,a:ink});
    const w=mix(74,h,a);
    mesh(g,[x-w/2,y,w,h],8,8,P.coral,ink);
    // Follow one actual score row through normalization before the HBM write.
    const rowFocus=(i===0?s:p)*(1-store);
    for(let j=0;j<8;j++){
      const u=i===0?logits[j]/Math.max(...logits):mass[j]/Math.max(...mass);
      g.data([x-w/2+j*w/8,y+h/2-h*u/8,w/8,h*u/8],i===0?P.gold:P.lightCyan,rowFocus);
    }
    math(g,'N × N',x,y+h+34,30,P.coral,ink*(1-cost));
    math(g,'N × N  ·  2 GiB',x,y+h+34,30,P.coral,cost);
  }
  // The four ports are independent reads and writes, not four copies of the matrix.
  const memoryY=721;
  g.glass([449,memoryY,861,66],P.purple,.58+.42*store);
  for(let k=1;k<16;k++)g.line([449+k*861/16,memoryY+1,449+k*861/16,memoryY+65],P.purple,1,.48);
  term(g,'显存','HBM',184,754,33);
  const keys=['scores','prob','prob','output'];
  const serial=4*during(b,'store','cost');
  for(let k=0;k<4;k++){
    const x=[566,737,1016,1187][k],a=enter(b,keys[k]),write=k%2===0;
    const from=write?y+h+78:memoryY-22,to=write?memoryY-22:y+h+78;
    const pulse=Math.sin(Math.PI*clamp(serial-k))**2;
    line(g,x,from,x,to,P.coral,.18+.82*a*mix(1,.22+.78*pulse,store*(1-cost)),3+2*store*pulse,true);
    const phase=store>0?clamp(serial-k):clamp((b.frame-b.row.cues[keys[k]])/80);
    g.dot(x,mix(from,to,phase),7,P.gold,a*Math.sin(Math.PI*phase)**2,true);
    math(g,['Write S','Read S','Write P','Read P'][k],x,824,27,P.white,a);
  }
  math(g,'d = 64, 128',1530,666,30,P.lightCyan,enter(b,'head')*(1-grow));
  math(g,'8 MiB',224,664,31,P.lightCyan,cost);
  term(g,'流量与容量','IO / space',1390,731,25,P.white,cost);
  math(g,'O(N²)',1530,799,58,P.coral,cost);
};

export const coupling: Draw=(g,b)=>{
  const tiles=enter(b,'tile'),src=enter(b,'products'),cuts=enter(b,'fuse',42);
  const tied=enter(b,'couple',40),sweep=during(b,'span','mass'),focus=enter(b,'first');
  const y=286,w=164,h=202,start=591,step=187;
  term(g,'分块矩阵乘','Tiled products',196,145,34);
  for(const [j,x] of [226,1498].entries()){
    const a=.64+.36*src;
    math(g,j===0?'QKᵀ':'PV',x+91,231,49,j===0?P.lightCyan:P.green,a);
    for(let r=0;r<3;r++)for(let c=0;c<3;c++){
      const hl=r===1&&c===(j===0?2:0);
      mesh(g,[x+c*64,y+r*70,54,61],2,2,j===0?P.cyan:P.green,hl?a:mix(.58,.20,tiles));
    }
  }
  math(g,'Row-wise softmax',956,200,47,P.white);
  line(g,447,381,552,381,P.white,.8,2,true);
  line(g,1354,381,1457,381,P.white,.8,2,true);
  for(let k=0;k<4;k++){
    const x=start+k*step;
    for(let r=0;r<4;r++){
      mesh(g,[x,y+r*52,w,46],2,1,r===1?P.coral:P.blue,r===1?.85+.15*tied:.20);
    }
    if(k<3)line(g,x+w+11,249,x+w+11,y+h+20,P.gold,cuts,2,false,true);
  }
  const right=start+step*3+w;
  bracket(g,start,544,right-start,P.coral,tied,29);
  line(g,956,546,956,593,P.coral,tied,2.5,true);
  const xx=mix(start,right,ease(sweep));
  g.dot(xx,544,6,P.gold,tied*Math.sin(Math.PI*sweep),true);
  // x₁ never changes. It is the denominator under that very same cell that grows.
  const partial=[0,1,2,3].map(k=>sum(mass.slice(k*2,k*2+2)));
  const maxMass=sum(partial),width=right-start;
  let offset=0;
  for(let k=0;k<4;k++){
    const w=width*partial[k]/maxMass,u=k===0?1:clamp(3*sweep-(k-1));
    g.rect([start+offset,616,w,45],k===0?P.gold:P.coral,1.5,.6,true);
    if(u>0)g.data([start+offset,616,w*u,45],k===0?P.gold:P.coral);
    math(g,String(partial[k]),start+offset+w/2,698,28,k===0?P.gold:P.coral,u);
    offset+=w;
  }
  term(g,'分母','Denominator',start-36,639,27,P.white,1,'right');
  math(g,'Tile 1 :   2 / 6 = ⅓',956,754,38,P.gold,1-tied);
  math(g,'p₁ = 2 / ?',956,754,41,P.gold,tied*(1-enter(b,'mass')));
  math(g,'p₁ = 2 / 48 = 1/24',956,754,41,P.gold,enter(b,'mass'));
  math(g,'m = max(xⱼ)       ℓ = Σ exp(xⱼ − m)',956,829,36,P.white,tied);
  const inspectX=start-12;
  g.rect([inspectX,y+52-7,w+24,60],P.gold,2.6,focus,true);
};

export const threePasses: Draw=(g,b)=>{
  const first=during(b,'first','second'),second=during(b,'second','third'),third=during(b,'third','long');
  const xs=Array.from({length:8},(_,i)=>699+128*i), bar=84;
  const vals=logits,expVals=shifted.map((v,i)=>v*(i<4?.5:1));
  const long=enter(b,'long',44);
  term(g,'安全归一化','Safe softmax',194,117,39);
  math(g,'FP16 :  exp(12)  →  ∞',1668,115,36,P.coral,enter(b,'overflow')*(1-enter(b,'scan')),'right');
  const f=[first,second,third],formula=['m = max xᵢ','ℓ = Σ exp(xᵢ − m)','pᵢ = exp(xᵢ − m) / ℓ'];
  for(let r=0;r<3;r++){
    const base=316+174*r, c=[P.lightCyan,P.gold,P.green][r], t=clamp(f[r]);
    const a=r===0?1:.20+.80*enter(b,r===1?'second':'third');
    math(g,['Maximum','Exponential sum','Normalize'][r],195,base-91,25,c,a,'left','anchor');
    math(g,formula[r],195,base-31,39,P.white,a,'left');
    for(let i=0;i<xs.length;i++){
      const lit=clamp(xs.length*t-i);
      const z=r===0?vals[i]/Math.max(...vals):r===1?expVals[i]:expVals[i]/sum(expVals);
      const hh=r===2?z*219:z*99;
      g.data([xs[i],base-hh,bar,hh],c,(.20+.80*lit)*a*(i===6?1-long:1));
      if(i===6)math(g,'⋯',xs[i]+bar/2,base-44,37,c,long);
    }
    line(g,xs[0]-13,base+2,xs.at(-1)!+bar+14,base+2,P.axis,1,1.6);
    if(t>0&&t<1){
      const x=mix(xs[0]-10,xs.at(-1)!+bar+10,t);
      line(g,x,base-121,x,base+8,P.white,Math.sin(Math.PI*t)**.3,2);
    }
    const to=Math.floor(xs.length*t);
    if(to>0){
      const readout=r===0?'m = ln '+Math.max(...mass.slice(0,to)):
        r===1?'ℓ = '+compact(sum(expVals.slice(0,to))):'Σ pᵢ = '+compact(sum(expVals.slice(0,to))/sum(expVals));
      math(g,readout,1685,base-135,28,c,a*(r===2?1:1-long),'right');
    }
  }
  g.glass([199,748,139,58],P.purple,.60+.40*long);
  math(g,'SRAM',268,777,28);
  math(g,'Bᵣ × Bc',372,777,32,P.purple,long,'left');
  bracket(g,685,764,1010,P.purple,.55+.45*long,20);
  math(g,'Bᵣ × N    ·    N = 32,768    ·    64 KiB / FP16 row',1188,815,32,P.white,long);
};
