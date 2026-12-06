import {Clock, Stage, P, anchor, axes, circle, clamp, curve, dot, enter, ink, mix, motion,
  ruler, through, until, xTick, yTick, type Ink, type XY} from './drawing';
import {tokenRuns} from './observations';

export function budgetProduct(g:Stage,b:Clock) {
  const named=enter(b,'currency'),cost=enter(b,'costs'),six=enter(b,'six'),open=enter(b,'opening');
  const stretch=.58*motion(b,'double','size')+.42*motion(b,'size','half')-motion(b,'reverse','data')+motion(b,'data','trade');
  const unfold=.76*(1-motion(b,'scale','currency'));
  const factor=1+unfold+stretch, width=460*factor, height=352/factor, x=326, base=655;
  const top=base-height, right=x+width;
  // The count strip feeds one and the same area. Every gold tile keeps the same area during the trade.
  const cells=12,rows=4;
  g.data([x,top,width,height],P.gold,.87);
  for(let i=1;i<cells;i++){
    const xx=x+width*i/cells,opening=six*(i>=4&&i<=8?1:0);
    g.line([xx,top,xx,base],P.bg,1.6,.64*(1-opening));
    g.line([xx,top,xx,top+height*.17],P.bg,1.6,.64*opening);
    g.line([xx,base-height*.17,xx,base],P.bg,1.6,.64*opening);
  }
  for(let j=1;j<rows;j++){
    const yy=top+height*j/rows,opening=six;
    g.line([x,yy,right,yy],P.bg,1.6,.64*(1-opening));
    g.line([x,yy,x+width*.25,yy],P.bg,1.6,.64*opening);
    g.line([right-width*.25,yy,right,yy],P.bg,1.6,.64*opening);
  }
  g.line([x,base+4,right,base+4],P.cyan,5,1,false,true);
  g.line([x-4,base,x-4,top],P.green,5,1,false,true);
  // Dimension lines lie outside the changing area.
  g.line([x-38,base,x-38,top],P.green,2.5,1,false,true);
  for(const y of [top,base])g.line([x-50,y,x-26,y],P.green,2.5);
  g.line([x,base+38,right,base+38],P.cyan,2.5,1,false,true);
  for(const xx of [x,right])g.line([xx,base+27,xx,base+49],P.cyan,2.5);
  ink(g,'Training Tokens D',x,250,33,open,'left');
  ink(g,'Parameters N',x,736,34,open,'left');
  ink(g,'C / 6',x+width/2,top+height/2,58,six,'center',P.bg);
  const expose=enter(b,'double');
  ink(g,factor.toFixed(2)+' N',right,736,32,expose,'right',P.cyan,'number');
  ink(g,(1/factor).toFixed(2)+' D',right,top-34,31,expose,'right',P.green,'number');

  ruler(g,x,792,920,stretch,P.cyan);
  const bx=1320,bw=342;
  ink(g,'Training FLOPs',bx,226,36,open,'left');
  ruler(g,bx,294,bw,mix(.12,1,motion(b,'cluster','currency')),P.gold);
  ink(g,'C',bx+bw/2,355,56,open*(1-cost),'center',P.gold);
  const wallets=until(b,'costs');
  for(const [i,c] of [P.cyan,P.green].entries()){
    const y=414+i*106;
    const selected=enter(b,i?'tokens':'parameters');
    ink(g,i?'Tokens D':'Parameters N',bx,y,29,wallets,'left');
    g.line([bx,y+36,bx+bw,y+36],P.axis,1.6,wallets,false,true);
    g.data([bx,y+29,bw*(i?.86/factor:factor/2),14],c,(.78+.12*selected)*wallets);
  }
  for(const [i,c] of [P.cyan,P.green].entries()){
    const y=414+i*106,n=i===0?2:4;
    ink(g,i===0?'Forward':'Backward',bx,y,29,cost,'left');
    ink(g,String(n),bx+bw,y,35,six,'right',c,'number');
    for(let j=0;j<n;j++)g.data([bx+54*j,y+32,46,24],c,.88*six);
  }
  g.line([bx,610,bx+bw,610],P.gold,2.1,named,false,true);
  ink(g,'Dense Transformer',bx,678,29,enter(b,'dense')*until(b,'six'),'left');
  ink(g,'2 + 4 = 6',bx+bw/2,665,40,six);
  ink(g,'C fixed',bx+bw,775,30,enter(b,'locked'),'right',P.gold);
  ink(g,'C',x,139,62,named,'left',P.gold);
  ink(g,'≈',x+74,139,58,cost,'left',P.gold);
  ink(g,'6',x+156,139,62,enter(b,'six',14),'left',P.gold);
  ink(g,'N',x+214,139,62,enter(b,'n',14),'left',P.gold);
  ink(g,'D',x+295,139,62,enter(b,'d',14),'left',P.gold);
  ink(g,'FLOPs',x+381,139,52,enter(b,'d',16),'left',P.gold);
  anchor(g,b,'总算力近似 6ND · Compute C ≈ 6 N D','six','double',x,845);
  anchor(g,b,'等面积参数词元互换 · Fixed Area Tradeoff','double','reverse',x,845);
  anchor(g,b,'唯一预算零和权衡 · Zero-Sum N vs D','reverse',undefined,x,845);
}

const runs=tokenRuns.map((r,i)=>{
  const samples:XY[]=r.observations.map(([d,l])=>[Math.log10(d),l]);
  return {...r,samples,loss:through(samples),color:([P.purple,P.cyan,P.blue,P.green,P.lightCyan,P.gold] as Ink[])[i]};
});
const plot={left:300,right:1250,top:224,bottom:694};
const xp=(d:number)=>mix(324,1218,(d-7.2)/3.25);
const yp=(loss:number)=>mix(667,249,(loss-2.35)/2.45);

export function tinyPlateau(g:Stage,b:Clock) {
  axes(g,plot);
  ink(g,'Validation Loss',300,181,32,1,'left');
  ink(g,'Training Tokens D',775,791,34,enter(b,'data'));
  for(const [d,s] of [[8,'10⁸'],[9,'10⁹'],[10,'10¹⁰']] as const)xTick(g,xp(d),plot.bottom,s);
  for(const l of [2.5,3,3.5,4,4.5])yTick(g,plot.left,yp(l),String(l));
  const progress=motion(b,'curves','large');
  const focus=enter(b,'purple')*until(b,'compare');
  const equal=enter(b,'equal'),replace=enter(b,'unequal',44);
  const display=enter(b,'models'),v=8.98;
  runs.forEach((r,i)=>{
    const min=r.samples[0][0],max=r.samples.at(-1)![0];
    const end=mix(min,max,.12+.88*clamp((progress-i*.045)/.775));
    const plateauInk=i===0||i===5?1:mix(1,.18,focus);
    const ref=plateauInk*(i===0||i===2?1:mix(1,.18,equal));
    curve(g,u=>{const d=mix(min,end,u);return [xp(d),yp(r.loss(d))];},r.color,ref,3.2);
    for(const [d,l] of r.samples){
      const a=display*clamp((end-d+.035)/.08);
      dot(g,xp(d),yp(l),5.6,r.color,ref*a);
    }
    const y=264+i*50;
    g.line([1637,y,1690,y],r.color,3.5,ref,false,true);
    dot(g,1663,y,5.5,r.color,ref);
    ink(g,r.name+(i===0?'  Tiny Model':i===5?'  Large Model':''),1328,y,27,i===0?enter(b,'tiny',14):i===5?enter(b,'large',14):display,'left');
  });
  const follow=motion(b,'pour','flat'),tiny=runs[0];
  const probe=mix(tiny.samples[0][0],9.90,follow);
  circle(g,xp(probe),yp(tiny.loss(probe)),12,P.purple,enter(b,'pour')*until(b,'waste'));
  const plateau=enter(b,'flat');
  curve(g,u=>{const x=mix(8.84,10.33,u);return [xp(x),yp(runs[0].loss(x))];},
    P.coral,plateau,5.2,motion(b,'flat','yellow'));
  ink(g,'Wasted Compute Plateau',1338,589,27,enter(b,'waste')*until(b,'compare'),'left',P.coral);
  const slice=equal*until(b,'unequal'),cmp=[runs[0],runs[2]];
  g.line([xp(v),plot.top+19,xp(v),plot.bottom-12],P.blue,3,slice,false,true);
  for(const r of cmp)circle(g,xp(v),yp(r.loss(v)),11,P.lightCyan,slice);
  ink(g,'Equal Tokens D',1340,595,32,slice,'left',P.lightCyan);
  const cancel=enter(b,'budget')*until(b,'unequal');
  g.line([xp(v)-22,511,xp(v)+22,479],P.coral,3.5,cancel,false,true);
  // The diagonal joins readings from the SAME two runs at N₁D₁ = N₂D₂.
  const largeD=3.12e8,smallD=largeD*cmp[1].n/cmp[0].n;
  const a:XY=[xp(Math.log10(smallD)),yp(cmp[0].loss(Math.log10(smallD)))];
  const z:XY=[xp(Math.log10(largeD)),yp(cmp[1].loss(Math.log10(largeD)))];
  g.line([...a,...z],P.gold,3.2,replace,false,true,true);
  for(const p of [a,z])circle(g,...p,11,P.gold,replace);
  ink(g,'Equal Compute C',1340,595,32,replace,'left',P.gold);
  ink(g,'L(N, D)',1340,665,48,enter(b,'joint'),'left');
  anchor(g,b,'微型模型早早走平 · 393.2K Flat Plateau','flat','equal');
  anchor(g,b,'等词元非等算力 · Equal D ≠ Equal FLOPs','equal','joint');
  anchor(g,b,'呼唤联合损失曲面 · Need Joint Law L(N,D)','joint');
}
