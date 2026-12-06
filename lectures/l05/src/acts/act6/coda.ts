import {P,clamp,ease,mix,math,term,mesh,filledCells,on,between,flight,
  type Stage,type Painter,type Pt} from './ink';

type Mini = (g:Stage,x:number,y:number,a:number,u:number)=>void;
const mask:Mini=(g,x,y,a,u)=>{
  const bits=[1,1,0,1,0,0,1,1];
  for(let i=0;i<bits.length;i++){
    const on=bits[i],xx=x+i*35;
    g.rect([xx,y,29,30],P.blue,1.8,a,true);
    if(on)g.data([xx,y,29,30],P.blue,a);
    g.line([xx+14,y+41,xx+14,y+56],P.blue,1.5,on?a:a*.27);
  }
  g.line([x,y+60,x+273,y+60],P.blue,1.6,a);
  g.dot(x+273*u,y+60,5,P.lightCyan,a);
};
const coalesce:Mini=(g,x,y,a,u)=>{
  for(let i=0;i<16;i++){
    const xx=x+i*17.2;
    g.line([xx+7,y-4,xx+7,y+13],P.cyan,1.4,a);
    g.data([xx,y+17,14,23],P.cyan,a*(.76+.24*clamp(8*u-i/2)));
  }
  g.path([[x,y+51],[x,y+59],[x+272,y+59],[x+272,y+51]],P.lightCyan,2,a,true);
  math(g,'128 B',x+308,y+29,25,P.cyan,a);
};
const fusion:Mini=(g,x,y,a,u)=>{
  // The same forward expression as Act 5; no intermediate HBM round-trip.
  g.glass([x,y-7,260,74],P.purple,a);
  math(g,'sin²(x) + cos²(x)',x+130,y+30,26,P.white,a,'center');
  g.line([x+282,y+30,x+340,y+30],P.purple,2.5,a,true,true);
  flight(g,[[x+282,y+30],[x+340,y+30]],u,P.white,a,4);
};
const micro:Mini=(g,x,y,a,u)=>{
  g.glass([x,y-1,72,66],P.magenta,a);
  math(g,'S',x+36,y+32,31,P.white,a,'center');
  for(let i=0;i<32;i++){
    const rr=Math.floor(i/16),c=i%16;
    g.data([x+99+c*13.3,y+rr*28+6,10.3,22],P.magenta,a*(.78+.22*clamp(u*32-i)));
  }
};
const recompute:Mini=(g,x,y,a,u)=>{
  math(g,'x',x,y+30,30,P.white,a);
  g.line([x+46,y+30,x+99,y+30],P.orange,2,a,true,true);
  g.rect([x+121,y-6,176,72],P.gold,1.7,a,true,true);
  math(g,'σ(σ(x))',x+209,y+30,31,P.white,a,'center');
  flight(g,[[x+46,y+30],[x+99,y+30]],u,P.gold,a,4);
};
const sram:Mini=(g,x,y,a,u)=>{
  for(let k=0;k<2;k++)filledCells(g,[x+k*99,y-2,70,70],4,4,()=>[k?P.purple:P.cyan,a],2.5);
  g.line([x+190,y+33,x+235,y+33],P.green,2.3,a,true,true);
  filledCells(g,[x+258,y-2,70,70],4,4,(r,c)=>[P.green,a*(.34+.66*clamp(16*u-r*4-c))],2.5);
};
const instruments=[
  {zh:'无发散',en:'No divergence',cue:'mask',col:P.blue,mini:mask},
  {zh:'合并读取',en:'Coalescing',cue:'coalesce',col:P.cyan,mini:coalesce},
  {zh:'融合',en:'Fusion',cue:'fusion',col:P.purple,mini:fusion},
  {zh:'微缩放',en:'Microscaling',cue:'micro',col:P.magenta,mini:micro},
  {zh:'重计算',en:'Recomputation',cue:'recompute',col:P.orange,mini:recompute},
  {zh:'分块',en:'SRAM tiling',cue:'tiling',col:P.green,mini:sram},
] as const;
export const finale:Painter=(g,b)=>{
  const gather=between(b,'gather','together'),attention=on(b,'attention',22);
  const cx=956,cy=438,span=174+62*gather;
  instruments.forEach(({zh,en,cue,col,mini},i)=>{
    const right=i>=3,idx=i%3,y=210+idx*213,x=right?1330:232;
    const lit=on(b,cue,18),focus=1-.69*ease((b.frame-b.row.cues[cue]-92)/48);
    const a=mix(lit?(.24+.76*lit*focus):.21,1,gather)*(1-.65*attention);
    term(g,zh,en,x,y-64,32,a);
    const u=(Math.max(0,b.frame-b.row.cues[cue])%94)/94;
    mini(g,x,y,a,u);
    const X=right?cx+span/2+18:cx-span/2-18,
      Y=cy+(idx-1)*54;
    const wire:Pt[]=[[right?1297:670,y+31],[right?1256:704,y+31],[right?1142:785,Y],[X,Y]];
    g.path(wire,col,2.2,.12+.68*gather,true);
    flight(g,wire,clamp((gather-i*.027)*1.17),col,1,6.5);
  });

  // The six routes meet at an actual attention block. Q identifies a row, K a
  // column; only the causal lower triangle is populated as the final tile lands.
  const x=cx-span/2,y=cy-span/2;
  mesh(g,[x,y,span,span],4,4,P.lightCyan,.37+.55*gather);
  filledCells(g,[x,y,span,span],4,4,(r,c)=>[c===r?P.gold:P.green,
    c>r?0:(.14+.83*attention)*clamp(gather*18-r*4-c)],4);
  math(g,'Q × Kᵀ',cx,y-52,37,P.lightCyan,attention,'center');
  term(g,'搬运','Data movement',cx,612,32,(.44+.56*on(b,'memory'))*(1-gather),'center');
  math(g,'FlashAttention',cx,722,65,P.gold,attention,'center');
};
