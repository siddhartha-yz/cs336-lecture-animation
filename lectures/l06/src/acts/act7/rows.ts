import {P, clamp, ease, mix, on, span, context, term, formula, code, bracket, grid, line, slab, wire, packet, type Painter, type XY} from './ink';

const first=[3,1,4,1], second=[5,9,2,6];
const acc=first.map((v,i)=>v+second[i]);
export const rowSum:Painter=(g,b)=>{
  const gate=ease((b.frame-206)/34), inset=on(b,'example',46);
  // The chapter opens on the same four pieces of the row that it leaves behind.
  const Y=mix(520,222,gate), X=240, stride=360;
  const titleAlpha=1-gate;
  g.text('第七幕 · Act VII',960,267,45,'format',{color:P.gold,a:titleAlpha,rise:b.intro(.45)});
  g.text('硬件边界与分块归约',960,367,70,'format',{color:P.white,a:titleAlpha,rise:b.intro(.55)});
  const full=1-inset;
  term(g,'整行','One row',X,Y-74,37,P.white,full*gate);
  formula(g,'N = 4096',1680,Y-72,40,P.lightCyan,full*on(b,'columns',13),'right');
  const sweep=3*span(b,'sweep','loop');
  for(let k=0;k<4;k++){
    const x=X+k*stride, focus=context(1-Math.min(1,Math.abs(sweep-k)));
    grid(g,[x+4,Y,stride-8,62],8,1,P.lightCyan,full*mix(.92,focus,on(b,'block')));
    if(k)g.line([x,Y-17,x,Y+84],P.white,1.5,full*.75,false,true,true);
    formula(g,String(1024*k),x+stride/2,Y+116,29,P.white,full*on(b,'width'));
  }
  const bx=X+stride*sweep;
  bracket(g,bx+5,bx+stride-5,Y+82,11,P.gold,full*on(b,'width'));
  code(g,'BLOCK_SIZE = 1024',960,421,30,P.gold,full*on(b,'width'),'center');
  term(g,'迷你分块','Baby tiling',238,124,38,P.white,inset);
  code(g,'2 tiles × 4 lanes',1680,124,30,P.lightCyan,inset,'right');
  const accX=510,pitch=135,ay=589;
  // Two four-element tiles are a separate worked row; 31 is its output,
  // never the sum of the unspecified 4096 columns.
  for(let j=0;j<2;j++){
    const bx=j?1000:290, c=j?P.green:P.lightCyan, values=j?second:first;
    const show=on(b,j?'second':'first',14);
    code(g,'tile '+j,bx,205,28,c,inset);
    for(let i=0;i<4;i++){
      const x=bx+i*150, active=on(b,(j?'b':'a')+i,8);
      g.data([x,254,138,72],c,inset*context(show));
      formula(g,String(values[i]),x+69,290,43,j?P.white:P.bg,inset*active);
      const travel=on(b,(j?'b':'a')+i,j?35:28);
      if(travel>0 && travel<1){
        const xx=mix(x+69,accX+pitch*i+56,ease(travel)),yy=mix(342,ay-18,travel);
        g.data([xx-18,yy-7,36,14],c,Math.sin(Math.PI*travel));
      }
    }
  }
  const base=gate*(1-on(b,'reduce',74)*.56), resident=on(b,'block',20);
  g.rect([280,506,950,200],P.gold,2,base,true);
  term(g,'单个线程块','One block',310,548,30,P.white,base);
  code(g,'acc',354,ay+43,34,P.gold,base);
  for(let i=0;i<4;i++){
    const primed=on(b,'zero',8),one=on(b,'a'+i,10),two=on(b,'sum'+i,7);
    const x=accX+i*pitch,show=resident*base;
    g.glass([x,ay,112,84],P.gold,show);
    const v=two>0?acc[i]:one>0?first[i]:0;
    formula(g,primed?String(v):'·',x+56,ay+42,43,P.white,show);
  }
  const head=on(b,'sweep',24)*(1-inset);
  code(g,'for start in range(0, N, BLOCK_SIZE):',960,775,34,P.white,head,'center');
  const fold=on(b,'reduce',34);
  code(g,'tl.sum(acc, axis=0)',226,798,29,P.gold,fold);
  for(let i=0;i<4;i++){
    const x=accX+i*pitch+56;
    const path:XY[]=[[x,725],[x,742],[1096,770]];
    wire(g,path,P.gold,fold*.65,1.7);
    packet(g,path,on(b,'reduce',32,i*2),P.gold,fold,11);
  }
  const scalar:XY[]=[[1096,770],[1344,770],[1344,620],[1414,620]];
  wire(g,scalar,P.gold,fold);
  g.dot(1096,770,6,P.gold,fold,true);
  packet(g,scalar,on(b,'reduce',34,35),P.gold,fold,17);
  const write=on(b,'write',14);
  g.glass([1440,563,211,114],P.green,gate*context(write));
  formula(g,write?String(acc.reduce((x,y)=>x+y,0)):'Σ',1545,620,55,P.white,gate*context(write));
  code(g,'HBM',1545,723,29,P.green,gate,'center');
};

export const blocksAndTiles:Painter=(g,b)=>{
  const fork=on(b,'dispatch',72),tiles=on(b,'stream'),soft=on(b,'softmax',45);
  const upper=1-.80*soft;
  const start=g.items.length;
  term(g,'空间并行','Blocks',227,123,42,P.lightCyan);
  for(const m of g.items.slice(start))m.a*=upper;
  for(let k=0;k<4;k++){
    const x=235+k*366,dst=x+27*(k-1.5);
    grid(g,[x,182,254,49],6,1,P.lightCyan,context(on(b,'cut'))*upper);
    const path:XY[]=[[x+127,245],[dst+127,310]];
    wire(g,path,P.lightCyan,upper*context(on(b,'dispatch')));
    packet(g,path,fork,P.lightCyan,upper,15);
    slab(g,dst,329,254,69,'SM '+k,P.cyan,upper*context(on(b,'parallel')),29);
  }
  term(g,'时间串行','Tiles',227,482,42,P.green);
  const x=231,y=575,pitch=105, storeX=790;
  const period=b.row.cues.loop-b.row.cues.sequence, clock=clamp((b.frame-b.row.cues.sequence)/period)*3;
  for(let k=0;k<4;k++){
    const xx=x+k*pitch;
    g.data([xx,y,92,64],P.green,context(tiles*(1-Math.min(1,Math.abs(k-clock)))));
    formula(g,String(k),xx+46,y+32,32,P.white,tiles);
  }
  const feed:XY[]=[[662,607],[764,607]];
  wire(g,feed,P.green,context(tiles));packet(g,feed,clock%1,P.green,tiles,16);
  slab(g,storeX,553,246,108,'1 CTA',P.green,context(on(b,'owner')),43);
  code(g,'SRAM',storeX+123,709,27,P.green,on(b,'owner'),'center');
  // The same two tiles as the preceding shot set both scales explicitly.
  const m1=Math.max(...first),m2=Math.max(...second);
  const old=first.reduce((s,x)=>s+Math.exp(x-m1),0);
  const fix=Math.exp(m1-m2), added=second.reduce((s,x)=>s+Math.exp(x-m2),0);
  const rescale=on(b,'rescale',44),newTile=on(b,'new',36),result=old*fix+added;
  term(g,'在线归约','Online softmax',1130,474,32,P.white,soft);
  formula(g,'m′ = max(m, max x)',1130,541,35,P.white,soft,'left');
  formula(g,'m : 4 → 9',1130,604,32,P.lightCyan,on(b,'max',10),'left');
  formula(g,'α = exp(4 − 9)',1370,604,31,P.gold,on(b,'exp',10),'left');
  formula(g,'l′ = αl + Σ exp(x − m′)',1130,677,36,P.white,on(b,'rescale'),'left');
  const w=346, length=w*mix(old,old*fix,rescale)/2, gain=w*added/2*newTile;
  if(length>0)g.data([1131,741,length,27],P.gold,soft);
  if(gain>0)g.data([1131+length,741,gain,27],P.green,newTile);
  formula(g,'l′ = '+result.toFixed(3),1130,814,32,P.green,on(b,'online',12),'left');
};
