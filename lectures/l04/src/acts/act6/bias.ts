import {P, Stage, type Scene, type Pt, beat, through, until, ease, clamp, mix, term, label,
  seg, line, solid, bracket, flow, source, node} from './ink';

const profiles=[
  [8,4,6,2,3,8,4,6,5,2,3,7,8,5,4,6,2,7,6,4],
  [4,8,2,7,5,3,6,4,6,8,7,2,5,4,6,3,8,2,4,5],
];
const mean=(s:number[])=>s.reduce((a,v)=>a+v,0)/s.length;
export const devices:Scene=(g,b)=>{
  const top=beat(b,'devices',45),special=beat(b,'unequal',56);
  const balance=through(b,'deviceLoss','system'),comm=through(b,'commLoss','system');
  const compute=beat(b,'compute',30),nic=beat(b,'network',28);
  term(g,'设备拓扑','Device Topology',548,120,39);
  label(g,'160 = 8 × 20',1376,120,49,P.gold,top);
  // Eight chips, twenty resident experts each. Expand two devices below. Eight of their
  // experts come into focus; the other twelve stay on the die and count toward its total.
  for(let d=0;d<8;d++){
    const x=478+134*d,y=195,a=d<2?1:.20;
    g.rect([x,y,93,48],P.lightCyan,2,a,true);
    for(let j=0;j<10;j++)seg(g,[x+10+j*8,y+11],[x+10+j*8,y+36],P.cyan,2,a*.75);
  }
  const xLeft=196,xRight=1102,w=622,base=580;
  const loadScales=[mix(1.50,1,balance),mix(.50,1,balance)],recvScales=[mix(1.38,1,comm),mix(.62,1,comm)];
  for(let d=0;d<2;d++){
    const x=d===0?xLeft:xRight,cx=x+w/2;
    const tap=524+134*d,ductY=267+18*d;
    line(g,[[tap,244],[tap,ductY],[cx,ductY],[cx,308]],P.lightCyan,2,.36+.64*top);
    g.glass([x,315,w,291],P.lightCyan,.8);
    label(g,'Device '+d,x+30,356,34,P.white,1,'left');
    label(g,'20 FFNs',x+w-31,356,27,P.white,top,'right');
    const prof=profiles[d],scale=loadScales[d],avg=mean(prof);
    for(let j=0;j<20;j++){
      const val=mix(1,prof[j]/avg,.30+.70*special)*scale;
      const h=val*72;
      solid(g,x+28+28.6*j,base-h,18,h,j===2?P.gold:P.cyan,j<8?1:.20);
    }
    const sw=448,barX=x+130;
    label(g,'Σ load',x+91,667,29,P.white,1,'right');
    g.rect([barX,653,sw,27],P.axis,1.4,.85,true);
    solid(g,barX,653,sw*.62*scale,27,balance>.91?P.green:P.orange,.35+.65*compute);
    label(g,'NIC Rx',x+91,739,29,P.white,1,'right');
    g.rect([barX,725,sw,27],P.axis,1.4,.85,true);
    solid(g,barX,725,sw*.62*recvScales[d],27,P.lightCyan,.28+.72*nic);
    for(const yy of [653,725])seg(g,[barX+sw*.62,yy-8],[barX+sw*.62,yy+35],P.white,1.4,.70);
  }
  // The link has its own corridor, not a line across expert labels or total-load gauges.
  const link:Pt[]=[[841,470],[1078,470]];
  line(g,link,P.green,4,.30+.70*nic);flow(g,link,b.frame,96,P.green,nic,2,6);
  const tilt=24*(1-balance),beam=beat(b,'split');
  seg(g,[878,406+tilt],[1042,406-tilt],P.green,4,beam);
  line(g,[[947,439],[960,411],[973,439],[947,439]],P.green,2,beam);
  for(const [px,dy] of [[878,tilt],[1042,-tilt]]){
    line(g,[[px,410+dy],[px-13,428+dy],[px+13,428+dy],[px,410+dy]],P.green,1.7,beam);
  }
  g.tex('\\alpha_{\\text{exp}}',960,542,33,'formula',{color:P.gold,a:beat(b,'gentle')});
  term(g,'设备与通信均衡','Device & Comm Balance',960,827,34,P.green,beat(b,'deviceLoss'));
};

const affinity=[.60,.54,.48],delta=[0,-.06,.06];
export const bypass:Scene=(g,b)=>{
  const cutIn=beat(b,'free',30),split=beat(b,'split',40),bias=beat(b,'bias',28),rank=through(b,'rank','plus');
  const clean=beat(b,'clean',32),read=beat(b,'apply',39);
  term(g,'无辅助损失','Aux-Loss-Free',536,123,37);
  label(g,'DeepSeek-V3 · Top-8',1420,122,46);
  const xs=[1030,1306,1582],ys=400,yw=685,h=120;
  const branchX=416,sourceY=477;
  g.glass([176,sourceY-50,166,100],P.blue,1);
  g.tex('s_i',176+83,sourceY,50,'formula',{color:P.white});
  seg(g,[342,sourceY],[branchX,sourceY],P.cyan,4);
  g.dot(branchX,sourceY,7,P.white,1,true);
  const up:Pt[]=[[branchX,sourceY],[branchX,ys-50],[538,ys-50]];
  const bypass:Pt[]=[[branchX,sourceY],[branchX,yw-48],[837,yw-48]];
  line(g,up,P.gold,4,.42+.58*split);line(g,bypass,P.cyan,4,.35+.65*split);
  flow(g,up,b.frame,102,P.gold,split,1,5);flow(g,bypass,b.frame,139,P.cyan,split,2,5);
  term(g,'选拔','Selection',584,230,32,P.gold,cutIn);
  term(g,'加权','Weighting',591,730,32,P.cyan,split);
  // A movable bias is in series with the ranking comparator, never with the blue value bus.
  seg(g,[564,ys-50],[766,ys-50],P.gold,2,bias);
  const bx=mix(601,715,rank);
  if(bias>0){solid(g,bx-7,ys-67,14,34,P.gold,bias);g.tex('+ b_i',660,ys+10,38,'formula',{color:P.gold,a:bias});}
  seg(g,[790,ys-50],[864,ys-50],P.gold,2,cutIn,true);
  g.tex('\\operatorname{Top\\text{-}K}(s_i + b_i)',1310,215,38,'formula',{color:P.gold,a:cutIn});
  label(g,g.bilingual?'若 K = 2':'if K = 2',1708,217,26,P.white,cutIn,'right');
  const scores=affinity.map((v,i)=>v+delta[i]*rank);
  const order=[0,1,2].sort((x,y)=>scores[y]-scores[x]||x-y),selected=order.slice(0,2);
  const z=selected.reduce((sum,i)=>sum+affinity[i],0);
  for(let i=0;i<3;i++){
    const x=xs[i],has=selected.includes(i),light=has?1:.19;
    const rawH=(affinity[i]-.36)*532, topped=(scores[i]-.36)*532;
    const w=78;
    solid(g,x-w/2,ys-Math.min(rawH,topped),w,Math.min(rawH,topped),P.cyan,.84);
    if(delta[i]<0&&rank>0){
      // Keep the raw height as an outline; the selected amount is the shorter filled bar.
      // (An opaque cover would make a falsely filled data bin.)
      g.rect([x-w/2,ys-rawH,w,rawH-topped],P.gold,2,bias,true,true);
    }else if(topped>rawH)solid(g,x-w/2,ys-topped,w,topped-rawH,P.gold);
    seg(g,[x-68,ys+2],[x+68,ys+2],P.axis);
    label(g,scores[i].toFixed(2),x,ys-Math.max(rawH,topped)-30,31,P.white);
    label(g,'E'+(i+1),x,ys+39,29,has?P.gold:P.white);
    const ma=.25+.75*beat(b,'select',30);
    g.glass([x-46,ys+81,92,54],has?P.gold:P.blue,ma*light);
    label(g,has?'1':'0',x,ys+108,29,P.white,ma*(has?1:.6));
    seg(g,[x,ys+155],[x,yw-106],P.gold,2,ma*light,true);
    g.glass([x-88,yw-82,176,76],P.cyan,light*(.38+.62*split));
    label(g,affinity[i].toFixed(2),x,yw-44,38,P.white,light*(.38+.62*split));
    label(g,has?(affinity[i]/z).toFixed(3):'0',x,ys+349,31,has?P.green:P.white,read*light);
  }
  g.tex('g_i',872,749,36,'formula',{color:P.green,a:read});
  g.tex('g_i \\propto s_i',1160,827,39,'formula',{color:P.cyan,a:clean});
  g.tex('g_i \\cdot \\operatorname{FFN}_i(u)',1570,827,38,'formula',{color:P.white,a:read});
  // The broken return wire is a different branch from the intact forward path.
  const open=beat(b,'free',30),sever=beat(b,'cut',27);
  const alpha=.72-.28*open+.45*sever;
  line(g,[[739,303],[739,278],[276,278],[276,309]],P.purple,2.5,alpha,true);
  seg(g,[276,322+13*open],[276,403],P.purple,2.5,alpha,true,true);
  if(open>0){
    seg(g,[260,322],[281,303],P.coral,3.5,open);seg(g,[274,328],[295,309],P.coral,3.5,open);
  }
  source(g,'Wang et al., 2024',750,825);
};

// Sixteen tokens competing for the last open slot, with fixed affinity margins in units of γ.
// Adding/subtracting one γ at each side moves the decision boundary by 2γ (one token).
const margins=Array.from({length:16},(_,i)=>2*(i-3.75));
export const thermostat:Scene=(g,b)=>{
  const servo=beat(b,'servo',40), inspect=beat(b,'batch',36),minus=beat(b,'subtract',43),plus=beat(b,'add',43);
  // Narration first explains the two branches of a *single* controller step. The next three
  // steps only run after both branches are visible. Above-target and below-target use the same batch.
  const stepClock=3*clamp((b.frame-b.row.cues.add-68)/(b.row.cues.guard-b.row.cues.add-68));
  const whole=Math.floor(stepClock);
  const later=whole+ease((stepClock-whole-.18)/.43);
  const hot=-minus-later,cold=plus+later;
  const nh=margins.filter(m=>m+hot-cold>=0).length,nc=16-nh;
  term(g,'在线恒温器','Bias Thermostat',581,123,39);
  term(g,'二选一','T = 16',1425,123,37,P.white,inspect);
  const xa=508,xb=756,base=665,unit=25,xTarget=306;
  seg(g,[xTarget,base],[913,base],P.axis,2);
  let left=xTarget;
  for(const [x,count] of [[xa,nh],[xb,nc]]){
    if(Math.abs((8-count)*unit-35)<42){
      seg(g,[left,base-8*unit],[x-49,base-8*unit],P.gold,1.7,.85,false,true);
      left=x+49;
    }
  }
  seg(g,[left,base-8*unit],[897,base-8*unit],P.gold,1.7,.85,false,true);
  label(g,'T/2',241,base-8*unit,30,P.gold);
  for(const [i,n] of [nh,nc].entries()){
    const x=i?xb:xa,col=i?P.green:P.coral;
    solid(g,x-56,base-unit*n,112,unit*n,col);
    label(g,String(n),x,base-unit*n-35,45,col);
    label(g,i?'E₃':'E₂',x,base+43,35);
  }
  term(g,'批次负载','Batch Load',607,219,31,P.white);
  const tx=1194,tw=389;
  for(let i=0;i<2;i++){
    const y=i===0?326:521,v=i===0?hot:cold,col=i===0?P.coral:P.green,branch=i===0?minus:plus;
    g.tex(i===0?'b_2 \\leftarrow b_2 - \\gamma':'b_3 \\leftarrow b_3 + \\gamma',1369,y-71,40,'formula',{color:col,a:servo*(.30+.70*branch)});
    seg(g,[tx,y],[tx+tw,y],P.white,2,.58+.42*servo);
    for(let j=-4;j<=4;j++){const x=tx+tw*(j+4)/8;seg(g,[x,y+9],[x,y+17],P.axis,1.5);}
    const x=tx+tw*(4+v)/8;
    solid(g,x-8,y-19,16,38,P.gold,.45+.55*servo);
    label(g,(v===0?'0':(v<0?'−':'+')+Math.round(Math.abs(v))+'γ'),x,y+52,26,P.white,servo);
  }
  // The return leg runs outside the sliders, then up to the two counters.
  const loop:Pt[]=[[1622,325],[1687,325],[1687,669],[991,669],[991,420],[930,420]];
  line(g,loop,P.gold,2.5,servo*.78);flow(g,loop,b.frame,170,P.gold,servo,3,5);
  const guard=beat(b,'guard',38);
  if(guard>0){
    const x=1110,y=744;
    line(g,[[x,y],[x+75,y],[x+87,y-9],[x+102,y+9],[x+117,y-9],[x+132,y+9],[x+145,y],[x+215,y]],P.lightCyan,2.3,guard);
    g.tex('\\alpha = 10^{-4}',1479,y,35,'formula',{color:P.lightCyan,a:guard});
    term(g,'序列保险丝','Tiny Seq Guard',1360,810,32,P.white,guard);
  }
  term(g,'困惑度','Perplexity ↓',599,810,33,P.green,beat(b,'lower',28));
};
