import type {Stage} from '../../stage';
import {P, clamp, compact, during, enter, line, mass, math, mesh, mix, smooth, sum, term,
  type Draw, type Point} from './ink';

// Redrawing the storage boundaries and the actual block operations in Dao (2023),
// Algorithm 1, rather than reproducing a whole page of surrounding text.
export const onChip: Draw=(g,b)=>{
  const pin=enter(b,'query'),init=enter(b,'init');
  const stream=during(b,'stream','zero'), phase=Math.min(stream*3,2.99999);
  const j=Math.floor(phase),t=phase-j,flight=smooth(t,.04,.42);
  const visible=stream>0&&stream<1?smooth(t,0,.05)*(1-smooth(t,.79,.20)):0;
  // One representative row of the resident state after each load.
  const blocks=[mass.slice(0,4),mass.slice(4),[2,4,2,4]];
  const base=Math.max(...blocks.slice(0,j+1).flat());
  const values=blocks[j].map(v=>v/base);
  const oldBase=j?Math.max(...blocks.slice(0,j).flat()):1;
  const oldMass=sum(blocks.slice(0,j).flat());
  const localScale=mix(1,oldBase/base,smooth(t,.48,.16));
  const den=oldMass/oldBase*localScale+sum(values)*smooth(t,.66,.22);
  const out=[0,1].map(k=>{
    const before=sum(blocks.slice(0,j).filter((_,idx)=>idx%2===k).flat())/oldBase;
    return before*localScale+(j%2===k?sum(values)*smooth(t,.66,.22):0);
  });
  g.paper([156,83,1608,709]);
  term(g,'片上数据流','FlashAttention-2',222,157,45,P.bg);
  math(g,'Forward pass',1694,157,30,P.bg,1,'right','anchor');
  // Two deliberately open ports on a single transfer lane. No tile crosses solid ink.
  const box=(x:number,X:number,c:string,gap:'left'|'right',dashed:boolean)=>{
    const y=233,Y=658,u=495,v=573;
    const path:Point[]=gap==='right'?[[X,u],[X,y],[x,y],[x,Y],[X,Y],[X,v]]:
      [[x,u],[x,y],[X,y],[X,Y],[x,Y],[x,v]];
    g.path(path,c,3,1,true,dashed);
  };
  box(218,1006,P.bg,'right',true);box(1190,1698,P.blue,'left',false);
  term(g,'片上','SRAM',257,285,34,P.bg);
  term(g,'显存','HBM',1227,285,34,P.bg);
  const state:[number,string,string,number,number][]=[
    [274,'Qᵢ',P.blue,139,pin],[486,'mᵢ',P.purple,32,init],[572,'ℓᵢ',P.purple,32,init],
    [716,'Oᵢ',P.green,178,init]];
  for(const [x,label,c,w,a] of state){
    math(g,label,x+w/2,351,37,P.bg);
    if(label==='Qᵢ')mesh(g,[x,392,w,63],5,3,c,.18+.82*a);
    else {
      g.rect([x,392,w,63],c,2,.25+.75*a,true);
      if(label==='Oᵢ'){
        out.forEach((v,k)=>{
          const ww=w*v/3;
          if(ww>.1)g.data([x,392+34*k,ww,28],k===0?P.blue:P.green,init);
        });
      }else{
        const h=label==='ℓᵢ'?63*den/4:63*Math.log2(mix(oldBase,base,smooth(t,.42,.18)))/4;
        if(h>.1)g.data([x,455-h,w,h],c,init);
      }
    }
  }
  const centers=[1326,1542];
  for(let k=0;k<2;k++){
    math(g,k===0?'Kⱼ':'Vⱼ',centers[k],353,37,P.bg);
    for(let n=0;n<3;n++){
      const highlighted=(n===j&&stream<1);
      mesh(g,[centers[k]-58,404+n*63,116,45],4,2,k===0?P.cyan:P.green,
        highlighted?.45+.55*enter(b,'stream'):.20);
    }
  }
  math(g,'j = '+(j+1),1450,612,31,P.bg,enter(b,'stream'));
  line(g,1207,534,864,534,P.bg,.38+.62*enter(b,'stream'),2,true);
  if(visible){
    const x=mix(1182,834,flight);
    mesh(g,[x-30,512,29,43],2,2,P.cyan,visible);
    mesh(g,[x+4,512,29,43],2,2,P.green,visible);
  }
  math(g,'Sᵢⱼ = Qᵢ Kⱼᵀ',273,531,38,P.bg,enter(b,'dot'),'left');
  math(g,'mᵢ = −∞      ℓᵢ = 0      Oᵢ = 0',272,606,34,P.bg,init*(1-enter(b,'stream')),'left');
  math(g,'Oᵢ ← r Oᵢ + exp(Sᵢⱼ − mᵢ) Vⱼ',272,606,33,P.bg,enter(b,'rescale'),'left');
  math(g,'N × N  →  HBM :  0',232,732,34,P.bg,enter(b,'zero'),'left');
  g.text(b.row.paper!.source,1696,738,22,'source',{font:'serif',align:'right',color:P.bg});
};

function walkGrid(g:Stage,x:number,colsFirst:boolean,traversal:number,active:number){
  const stepX=113,stepY=60,w=96,h=45,top=306;
  for(let i=0;i<4;i++)math(g,'KV'+['₁','₂','₃','₄'][i],x+i*stepX+w/2,264,27,P.white);
  for(let r=0;r<4;r++){
    math(g,'Q'+['₁','₂','₃','₄'][r],x-32,top+r*stepY+h/2,30,P.white,1,'right');
    for(let c=0;c<4;c++){
      const k=colsFirst?4*c+r:c;
      const amount=clamp(traversal-k);
      g.data([x+c*stepX,top+r*stepY,w,h],colsFirst?P.coral:P.green,.18);
      if(amount>0)g.data([x+c*stepX,top+r*stepY,w*amount,h],colsFirst?P.coral:P.green,
        active*(.48+.52*(k===Math.min(Math.floor(traversal),colsFirst?15:3)?1:0)));
    }
  }
}
export const loopOrder: Draw=(g,b)=>{
  const v1=enter(b,'outerK'),spill=enter(b,'spill'),v2=enter(b,'outerQ'),reg=enter(b,'pinned');
  const defer=enter(b,'defer'),warps=enter(b,'warps'),speed=enter(b,'speed');
  const t1=during(b,'outerK','outerQ')*16,t2=during(b,'outerQ','once')*4;
  math(g,'FlashAttention-1',274,142,55,P.coral,1,'left','anchor');
  math(g,'FlashAttention-2',1097,142,55,P.green,1,'left','anchor');
  math(g,'Outer KV   /   Inner Q',275,205,32,P.white,.20+.8*v1,'left');
  math(g,'Outer Q   /   Inner KV',1098,205,32,P.white,.20+.8*v2,'left');
  walkGrid(g,300,true,t1,v1); walkGrid(g,1124,false,t2,v2);
  term(g,'中间输出','Partial Oᵢ',266,600,31,P.white,spill);
  for(let k=0;k<4;k++){
    const x=293+112*k,a=spill*(.20+.80*clamp(t1/4-k));
    line(g,x,638,x,690,P.coral,a,3,true);
    line(g,x+45,690,x+45,638,P.coral,a,3,true);
  }
  g.glass([271,714,478,62],P.purple,.5+.50*spill);
  math(g,'HBM',510,745,29);
  term(g,'寄存器','Resident Oᵢ',1099,600,31,P.white,reg*(1-warps));
  term(g,'线程束分行','Sliced Q',1099,600,31,P.white,warps);
  for(let k=0;k<4;k++){
    const x=1100+k*69;
    g.data([x,650,54,45],P.green,reg*(1-warps));
    g.data([1100,637+k*18,264,12],P.cyan,warps);
  }
  line(g,1392,669,1489,669,P.green,reg,3,true);
  g.glass([1513,633,152,73],P.green,reg);
  math(g,'Oᵢ / ℓᵢ',1589,670,31,P.white,defer);
  math(g,'1 HBM write',1514,752,31,P.green,enter(b,'once'));
  // A throughput key, not a second graph of similarly-sized memory transfers.
  const ax=868,ay=474;
  g.data([ax-47,ay-44,30,44],P.coral,speed);
  g.data([ax+10,ay-88*speed,30,88*speed],P.green,speed);
  math(g,'≈ 2×',ax,ay+43,37,P.gold,speed);
};

export const ioCost: Draw=(g,b)=>{
  const naive=enter(b,'naive'),io=enter(b,'io',55),traffic=enter(b,'traffic'),speed=enter(b,'speed');
  const capacity=enter(b,'capacity'),linear=enter(b,'linear',65),context=enter(b,'context');
  term(g,'显存访存','HBM traffic',207,113,39);
  term(g,'显存占用','Storage',1057,113,39);
  // Dao et al. (2022), Fig. 2 (left), reads + writes for forward AND backward.
  const base=572,unit=7.65;
  math(g,'A100  ·  N = 1,024  ·  d = 64',208,171,28,P.white,1,'left');
  math(g,'B = 64   ·   Fwd + Bwd',848,219,23,P.white,1,'right','anchor');
  [[382,40.3,P.coral],[716,4.4,P.green]].forEach(([xc,gb,c],k)=>{
    const x=Number(xc),v=Number(gb),col=String(c);
    const a=k===0?.22+.78*naive:.18+.82*io;
    // Only the green column shortens, on the same physical GB scale as red.
    const ht=(k===0?v:mix(40.3,v,io))*unit;
    g.data([x-65,base-ht,130,ht],col,a);
    math(g,compact(v)+' GB',x,base-ht-43,37,col,k===0?naive:io===1?1:0);
    math(g,k===0?'Standard':'FlashAttention',x,base+36,31,P.white,a);
    g.tex(k===0?'\\Theta(N^2)':'\\Theta\\!\\left(\\frac{N^2 d^2}{M}\\right)',x,base+96,k===0?36:28,'formula',{color:col,a,write:k===1?io:1});
  });
  line(g,230,base+1,864,base+1,P.axis,1,1.5);
  term(g,'片上容量','M = SRAM capacity',220,754,31,P.purple,
    enter(b,'sram')*(1-smooth(traffic,0,.40)));
  math(g,'5–9× less IO',220,754,37,P.green,smooth(traffic,.55,.45),'left');
  math(g,'2–4× kernel speedup',220,814,34,P.white,speed,'left');
  const x0=1080,y0=650,w=567,h=359;
  line(g,x0,y0,x0+w+37,y0,P.white,.8,2,true);
  line(g,x0,y0,x0,y0-h-58,P.white,.8,2,true);
  math(g,'N',x0+w+75,y0,34,P.white);
  math(g,'d fixed',x0+22,198,26,P.white,1,'left','anchor');
  const q=(t:number):Point=>[x0+t*w*.69,y0-h*t*t];
  const l=(t:number):Point=>[x0+t*w,y0-h*.43*t];
  const draw=(fn:(t:number)=>Point,u:number,c:string,a:number)=>{
    const ps=Array.from({length:51},(_,i)=>fn(u*i/50));
    g.path(ps,c,4,a,true);g.dot(...fn(u),7,c,a,true);
  };
  draw(q,1,P.coral,.18+.82*capacity);
  draw(l,1,P.lightCyan,.18);
  if(linear)draw(l,linear,P.lightCyan,1);
  g.tex('O(N^2)',x0+w*.69+39,y0-h-45,36,'formula',{color:P.coral,a:.38+.62*capacity,align:'left'});
  g.tex('O(N)',x0+w+39,y0-h*.43-46,36,'formula',{color:P.lightCyan,a:linear,align:'left'});
  math(g,'128K–1M tokens',x0,752,38,P.lightCyan,context,'left');
  math(g,'Dao et al., 2022',x0,817,23,P.white,1,'left','source');
};
