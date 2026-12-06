import {P, type Stage, type Painter, type Point, text, eq, rule, tick, bracket, trace, on, away, between, mix, ease, ridge, roofAt} from './ink';

type Plot={x0:number;x1:number;top:number;floor:number};
const full:Plot={x0:267,x1:1703,top:180,floor:713};
const compact:Plot={x0:250,x1:1074,top:183,floor:488};
function plotAt(k:number):Plot{
  return {x0:mix(full.x0,compact.x0,k),x1:mix(full.x1,compact.x1,k),
    top:mix(full.top,compact.top,k),floor:mix(full.floor,compact.floor,k)};
}
function scales(p:Plot){
  // log10 for BOTH axes; intersect the actual two limits, not a rounded tick.
  const x=(i:number)=>mix(p.x0,p.x1,(Math.log10(i)+1)/5);
  const y=(t:number)=>mix(p.floor,p.top,Math.log10(t/.25)/4);
  const at=(i:number):Point=>[x(i),y(roofAt(i))];
  return {x,y,at};
}
function axes(g:Stage,p:Plot,a:number,labels:number,unitX:number,unitY:number,small=false){
  const {x,y}=scales(p);
  g.line([p.x0,p.floor,p.x1+10,p.floor],P.axis,2,a,true,true);
  g.line([p.x0,p.floor,p.x0,p.top-8],P.axis,2,a,true,true);
  for(const [v,s] of [[.1,'0.1'],[1,'1'],[10,'10'],[100,'100'],[1000,'10³'],[10000,'10⁴']] as const){
    tick(g,x(v),p.floor,14,P.axis,a);
    eq(g,s,x(v),p.floor+32,small?22:25,P.white,labels,'center');
  }
  for(const [v,s] of [[1,'1'],[10,'10'],[100,'100'],[1000,'10³']] as const){
    const yy=y(v);
    rule(g,p.x0-7,yy,p.x0+7,yy,P.axis,2,a);
    eq(g,s,p.x0-20,yy,small?22:25,P.white,labels,'right');
  }
  text(g,small?'FLOPs/byte':'算术强度 · FLOPs/byte',p.x1,p.floor+(small?69:89),small?27:32,P.white,unitX,'right');
  text(g,'TFLOP/s',p.x0,p.top-45,small?26:32,P.white,unitY);
}
const pins=[
  {cue:'relu',i:.25,label:'ReLU · 0.25',dx:-12,dy:-68},
  {cue:'dot',i:.5,label:'Dot · 0.5',dx:34,dy:62},
  {cue:'matvec',i:1,label:'MatVec · 1',dx:10,dy:-69},
  {cue:'gelu',i:5,label:'GELU · 5',dx:37,dy:60},
  {cue:'matmul',i:1024/3,label:'MatMul · 341',dx:118,dy:80},
] as const;
function pin(g:Stage,p:Plot,i:number,s:string,dx:number,dy:number,a:number){
  const [x,y]=scales(p).at(i), c=i>ridge?P.green:P.coral;
  g.dot(x,y,8,P.white,a,true);g.dot(x,y,4,c,a,true);
  g.path([[x,y+Math.sign(dy)*10],[x+dx*.49,y+dy*.65],[x+dx,y+dy-Math.sign(dy)*21]],c,1.7,a,true);
  text(g,s,x+dx,y+dy,28,P.white,a,'center');
}
function envelope(g:Stage,p:Plot,ramp:number,roof:number,peak:number,slope:number){
  const {at,y,x}=scales(p), corner=at(ridge);
  trace(g,[at(.1),corner],ramp,P.coral,5);
  trace(g,[corner,at(10000)],roof,P.green,5);
  text(g,'3.35 TB/s',x(14),y(roofAt(14))-66,34,P.coral,slope,'center');
  eq(g,'989.5 TFLOP/s',p.x1-16,corner[1]-45,34,P.green,peak,'right');
}
function hinge(g:Stage,p:Plot,a:number,label:number){
  const {at}=scales(p), [x,y]=at(ridge);
  rule(g,x,y,x,p.floor,P.gold,1.8,a,true);g.dot(x,y,7,P.gold,a,true);
  eq(g,'295',x,p.floor+34,29,P.gold,label,'center');
}
export const roofline: Painter=(g,b)=>{
  const a=on(b,'open'), p=full;
  text(g,'屋顶线 · Roofline',p.x0,75,44,P.white,a);
  axes(g,p,a,a,on(b,'intensity'),on(b,'throughput'));
  envelope(g,p,on(b,'ramp',76),on(b,'roof',57),on(b,'peak'),on(b,'bandwidth'));
  for(const v of pins)pin(g,p,v.i,v.label,v.dx,v.dy,on(b,v.cue,15));
  hinge(g,p,on(b,'ridge'),on(b,'ridge'));
};

const blocks=[
  {id:'norm',name:'RMSNorm',w:112},{id:'project',name:'QKV',w:240},
  {id:'softmax',name:'Softmax',w:126},{id:'project',name:'O',w:144},
  {id:'residual',name:'Add',w:87},{id:'norm',name:'RMSNorm',w:112},
  {id:'project',name:'FFN ↑',w:205},{id:'gate',name:'SwiGLU',w:109},
  {id:'project',name:'FFN ↓',w:205},{id:'collective',name:'All-Reduce',w:122},
] as const;
export const layerTrace: Painter=(g,b)=>{
  const k=between(b,'mystery','project'), p=plotAt(k);
  const old=1-ease(k*3), small=ease((k-.78)/.22);
  text(g,'屋顶线 · Roofline',p.x0,75,44,P.white,old);
  axes(g,p,1,old,old,old);
  if(small)axes(g,p,0,small,small,small,true);
  envelope(g,p,1,1,old,old);
  for(const v of pins)pin(g,p,v.i,v.label,v.dx,v.dy,old);
  hinge(g,p,.75+.25*old,old);
  const {at}=scales(p);
  // Illuminate a regime, rather than inventing an intensity for each unmeasured kernel.
  const projection=on(b,'project'), glue=on(b,'low'), end=on(b,'total');
  trace(g,[at(ridge),at(10000)],1,P.green,9,projection*(1-.78*glue));
  trace(g,[at(.1),at(ridge)],1,P.coral,7,glue*(1-.55*end));
  text(g,'带宽 · Bandwidth',p.x0+277,p.floor-61,27,P.coral,glue);
  text(g,'算力 · Compute',p.x1-5,p.top-14,27,P.green,small,'right');
  const xx=1211, meterY=488, width=449;
  text(g,'利用率 · MFU',xx,188,34,P.white,small);
  eq(g,'?',xx,306,96,P.gold,small*away(b,'half'));
  g.tex('\\approx 0.50',xx,310,82,'formula',{color:P.gold,a:on(b,'half',14),align:'left'});
  g.tex('\\frac{\\sum \\text{FLOPs}}{\\text{Peak} \\times \\sum \\Delta t}',xx,412,34,'formula',{color:P.white,a:on(b,'total'),align:'left'});
  rule(g,xx,meterY,xx+width,meterY,P.axis,3,small);
  for(let j=0;j<=10;j++)tick(g,xx+j*width/10,meterY,j%5?12:22,P.axis,small);
  // The ceiling is 1; adding the non-projection intervals pulls the aggregate down.
  const frac=1-.5*between(b,'total','half');
  const ceiling=on(b,'roof')*away(b,'total');
  rule(g,xx,meterY,xx+width,meterY,P.green,6,ceiling);
  text(g,'Dense peak',xx+width,meterY-48,26,P.green,ceiling,'right');
  if(end)g.data([xx,meterY-8,width*frac,16],P.gold,end);
  eq(g,'0',xx,meterY+41,25,P.white,small,'center');
  eq(g,'1',xx+width,meterY+41,25,P.white,small,'center');

  const x0=210, y=694, h=52, gap=4, fade=small;
  const stripWidth=blocks.reduce((w,s)=>w+s.w+gap,-gap);
  const cursor=x0+stripWidth*between(b,'stalls','half');
  const running=on(b,'stalls',15)*away(b,'half',12);
  text(g,'单层执行 · Layer execution',x0,606,35,P.white,small);
  let x=x0;
  const focused=['norm','gate','softmax','residual','collective'].reduce((last,id)=>
    b.frame>=b.row.cues[id]?id:last,'');
  for(const [i,op] of blocks.entries()){
    const dense=op.id==='project', c=dense?P.green:P.coral;
    const lit=dense?projection:on(b,op.id);
    const focus=focused===op.id?1:.23;
    const a=fade*(.18+.79*lit)*mix(1,focus,glue*(1-end));
    g.data([x,y,op.w,h],c,a);
    const active=running*ease(Math.min(cursor-x,x+op.w-cursor)/9);
    if(active){
      g.rect([x,y,op.w,h],P.white,3,active,true);
      if(dense)trace(g,[at(ridge),at(10000)],1,P.white,2,active);
      else if(op.id!=='collective')trace(g,[at(.1),at(ridge)],1,P.white,2,active);
    }
    const labelY=i%2===0?y-37:y+h+39, cx=x+op.w/2;
    rule(g,cx,i%2===0?y-4:y+h+4,cx,i%2===0?y-17:y+h+19,c,1.4,fade);
    text(g,op.name,cx,labelY,26,P.white,fade*(.27+.73*lit),'center');
    // Retain the transit between the two FFN projections; fusion removes its HBM excursion.
    if(op.id==='gate'){
      const fusion=on(b,'fuse');
      bracket(g,x-15,x+op.w+15,823,-13,P.gold,fusion);
      text(g,'Triton · SRAM',cx,857,27,P.gold,on(b,'triton'),'center');
    }
    x+=op.w+gap;
  }
  tick(g,cursor,y+h/2,h+16,P.gold,running);
  g.line([x0,816,x0+468,816],P.axis,1.6,fade,true,true);
  eq(g,'t',x0+495,816,26,P.white,fade);
  text(g,'跨卡 · Link',x-gap,842,27,P.coral,on(b,'collective')*away(b,'total'),'right');
};
