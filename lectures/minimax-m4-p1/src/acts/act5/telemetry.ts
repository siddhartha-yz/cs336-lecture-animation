import {Stage, Clock, P, at, on, off, ink, ease, mix, between, heading, block, rail, arc, stroke, packet, cycle, type XY} from './kit';

export function lostTime(g:Stage,b:Clock) {
  const a=b.intro(.4), cluster=on(b,'cluster');
  heading(g,'Time lost per interruption','集群中断消耗的训练工时','Eq. 18',a);
  // 32 × 32 intersections. The alarms mark individual devices, not whole rows.
  const x0=247,y0=430,dx=17.5,dy=10.4;
  for(let i=0;i<32;i++) {
    g.line([x0+i*dx,y0,x0+i*dx,y0+31*dy],P.axis,1,cluster*.68,false,true);
    g.line([x0,y0+i*dy,x0+31*dx,y0+i*dy],P.axis,1,cluster*.68,false,true);
  }
  ink(g,'Cluster stability',520,306,32,on(b,'speed')*off(b,'eq'),P.white);
  ink(g,'Routine faults',1012,349,29,on(b,'routine')*off(b,'eq'),P.coral);
  const faults=[
    ['timeout','EP / collective timeout',P.coral,22,7],
    ['ecc','Hardware ECC',P.orange,6,14],
    ['nan','Numerical NaN',P.gold,16,23],
    ['sdc','Silent data corruption',P.purple,26,27]
  ] as const;
  faults.forEach(([cue,label,color,col,row],i)=>{
    const v=on(b,cue), f=b.frame-at(b,cue);
    const x=x0+col*dx, y=y0+row*dy, r=8+3*Math.sin(f/19);
    g.dot(x,y,r,color,v,true);
    g.dot(x,y,3,P.white,v);
    g.dot(860,458+i*76,6,color,v);
    ink(g,label,892,458+i*76,24,v,P.white,'left');
  });
  ink(g,'GPU cluster',520,812,27,cluster,P.gloss);
  ink(g,'Training interrupted',1000,804,26,on(b,'stop')*off(b,'eq'),P.coral);
  const eq=on(b,'eq'), comp=on(b,'compress',48);
  ink(g,'T_lost  =',318,276,34,on(b,'lost'),P.white);
  const terms=[['detect',P.coral],['diagnose',P.orange],['restart',P.gold],['reload',P.cyan]];
  terms.forEach(([name,color],i)=>{
    const x=453+i*309, v=on(b,name);
    ink(g,'T_'+name,x+125,276,32,v,color);
    if(i<3) ink(g,'+',x+280,276,30,on(b,terms[i+1][0]),P.gloss);
    // An interruption consumes successive intervals; reducing all four frees training time.
    g.data([453+i*309*(1-.38*comp),329,305*(1-.38*comp),25],color,v);
  });
  rail(g,230,1683,385,eq);
  const ettr=on(b,'ettr');
  const cx=1500,cy=665,r=145;
  g.path(arc(cx,cy,r,Math.PI,2*Math.PI),P.axis,4,ettr,true);
  const angle=mix(1.24*Math.PI,1.82*Math.PI,comp);
  g.line([cx,cy,cx+(r-18)*Math.cos(angle),cy+(r-18)*Math.sin(angle)],P.green,4,ettr,false,true);
  g.dot(cx,cy,8,P.green,ettr);
  ink(g,'ETTR',cx,739,36,ettr,P.green);
  ink(g,'有效训练时间比',cx,800,25,ettr,P.gloss);
}

export function telemetry(g:Stage,b:Clock) {
  const a=b.intro(.4), stack=on(b,'stack'), global=on(b,'global',46);
  heading(g,'Telemetry on a common clock','压缩故障发现时间 T_detect','§ 3.2.4',a);
  const layers=[
    {y:636,color:P.blue,name:'Hardware',zh:'硬件层',cue:'hardware'},
    {y:440,color:P.lightCyan,name:'Middleware',zh:'中间件层',cue:'middle'},
    {y:244,color:P.green,name:'Application',zh:'应用层',cue:'app'}
  ];
  for(const {y,color,name,zh,cue} of layers) {
    const active=on(b,cue);
    g.rect([234,y,1452,162],P.axis,1,stack*.65,true);
    g.glass([234,y,307,162],color,active);
    ink(g,name,389,y+53,31,active);
    ink(g,zh,389,y+114,25,active,P.gloss);
  }
  ink(g,'GPU · link · node',599,697,30,on(b,'inspect'),P.white,'left');
  ink(g,'Fail-slow detection',599,757,25,on(b,'slow'),P.lightCyan,'left');
  // Three equal probes launched together. One response arrives late.
  for(let i=0;i<3;i++) {
    const y=679+i*37, slow=i===2?on(b,'slow'):0;
    g.line([1150,y,1611,y],P.axis,2,on(b,'net'),false,true);
    const span=220+200*slow;
    g.line([1150,y,1150+span,y],i===2?P.gold:P.blue,4,on(b,'node'));
    g.dot(1150+span,y,6,i===2?P.gold:P.lightCyan,on(b,'node'));
  }
  ink(g,'Detection time',960,839,26,on(b,'detect')*off(b,'stack'),P.blue);
  ink(g,'Collective probes',599,495,27,on(b,'collective')*off(b,'ep'),P.white,'left');
  ink(g,'Collective / EP probes',599,495,27,on(b,'ep'),P.white,'left');
  ink(g,'py-spy',599,556,25,on(b,'spy')*off(b,'kernel'),P.gloss,'left');
  ink(g,'py-spy  ·  GPU kernel debugger',599,556,25,on(b,'kernel'),P.gloss,'left');
  ink(g,'PyTorch Flight Recorder',1330,493,28,on(b,'flight'),P.lightCyan);
  const rec=on(b,'flight'), halt=at(b,'exit');
  const progress=Math.min(1,Math.max(0,(Math.min(b.frame,halt)-at(b,'flight'))/(halt-at(b,'flight'))));
  g.line([1136,556,1535,556],P.axis,2,rec);
  for(let i=0;i<16;i++) {
    const x=1144+25*i, top=552-(i%3)*5;
    g.data([x,top,9,571-top],P.lightCyan,ease((progress*16-i)*2)*rec);
  }
  g.line([1535,539,1535,574],P.gold,2,on(b,'hang'));
  ink(g,'现场留存',1603,553,20,on(b,'exit'),P.gold);
  ink(g,'Structured logs',599,297,28,on(b,'log'),P.white,'left');
  ink(g,'Per-rank operator timing',599,357,25,on(b,'event'),P.gloss,'left');
  for(let r=0;r<3;r++){
    const y=278+41*r, x=1137+(1-global)*r*40;
    g.line([1109,y,1608,y],P.axis,1,on(b,'event'));
    g.data([x+39,y-7,86,14],P.green,on(b,'rank'));
    g.data([x+152,y-7,79+r*22,14],P.blue,on(b,'rank'));
    g.data([x+298,y-7,63,14],P.green,on(b,'rank'));
  }
  g.line([1176,257,1176,389],P.gold,2,global,false,true,true);
  ink(g,'Global clock',960,839,26,global,P.gold);
}

const rows=[365,509,653];
const columns=[925,1140,1355,1570];
type Edge=[number,number,number,number];
const edges:Edge[]=[];
for(let row=0;row<3;row++) for(let col=0;col<3;col++) edges.push([col,row,col+1,row]);
edges.push([0,1,1,0],[0,1,1,2],[1,0,2,1],[1,2,2,1],[2,1,3,0],[2,1,3,2]);
function linkPoints(c:number,r:number,d:number,s:number):XY[] {
  const x=columns[c],y=rows[r],dx=columns[d]-x,dy=rows[s]-y;
  const len=Math.hypot(dx,dy);
  return [[x+dx*23/len,y+dy*23/len],[x+dx*(1-26/len),y+dy*(1-26/len)]];
}

export function replay(g:Stage,b:Clock) {
  const a=b.intro(.4);
  heading(g,'Tracing a stall to its source','用健康基线重放可疑算子，定位根因','MGraph',a);
  const layers=on(b,'layers'), agent=on(b,'agent');
  ['Hardware','Middleware','Application'].forEach((s,i)=>{
    const y=310+70*i;
    ink(g,s,260,y,25,layers,P.gloss,'left');
    g.path([[450,y],[486,y],[535,484]],P.purple,2,agent);
  });
  block(g,240,508,447,115,'Diagnostic LLM agent',P.purple,on(b,'skills'),34);
  ink(g,'可复用诊断技能',463,679,25,agent,P.gloss);
  g.line([709,563,825,563],P.purple,3,on(b,'graph'),true,true);
  ink(g,'Synchronous ranks',1280,830,25,on(b,'sync')*off(b,'victims'),P.gloss);
  ink(g,'受阻的对等卡同时发出告警',1280,830,25,on(b,'victims')*off(b,'maps'),P.coral);
  ink(g,'Runtime latency',1280,830,25,on(b,'maps')*off(b,'template'),P.gloss);
  ink(g,'Shared execution template',1280,830,25,on(b,'template')*off(b,'replay'),P.lightCyan);
  const graph=on(b,'graph'), cp=on(b,'path'), replaying=on(b,'replay');
  ink(g,'All-rank execution graph',1250,267,30,graph);
  ink(g,'Rank 17',842,365,24,graph,P.gloss,'right');
  ink(g,'⋮',842,509,28,graph,P.gloss,'right');
  ink(g,'Rank 63',842,653,24,graph,P.gloss,'right');
  edges.forEach(([c,r,d,s])=>{
    const [p,q]=linkPoints(c,r,d,s);
    g.line([...p,...q],P.axis,2,graph,true,true);
    if((c===0&&r===1&&s===0)||(c===1&&r===0&&s===1)||(c===2&&r===1&&s===2)) {
      stroke(g,[p,q],cp,P.gold);
      packet(g,[p,q],cycle(b.frame-at(b,'replay'),150,-c/3),P.gold,replaying);
    }
  });
  columns.forEach((x,c)=>rows.forEach((y,r)=>{
    const root=c===0&&r===1;
    const flagged=root?on(b,'degraded'):c>0?on(b,'peers',34+c*18):0;
    const residual=root?flagged:flagged*(1-on(b,'healthy',48+c*26));
    g.dot(x,y,16,P.blue,graph,true);
    g.dot(x,y,16,P.coral,residual,true);
    if(root) g.path(arc(x,y,29,0,2*Math.PI),P.gold,3,on(b,'isolate'),true);
  }));
  const recover=between(b,'reset','recover');
  ink(g,'Step time',878,768,26,on(b,'latency'),P.gloss,'right');
  g.rect([922,754,652,24],P.axis,2,on(b,'latency'),true);
  g.data([922,754,mix(652,398,recover),24],P.lightCyan,on(b,'latency'));
  ink(g,'What-if replay · healthy baseline',1280,830,26,replaying*off(b,'root'),P.gold);
  ink(g,'Degraded root-cause GPU',1250,830,30,on(b,'root'),P.coral);
}
