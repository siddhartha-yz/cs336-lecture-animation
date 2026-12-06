import {Clock, Stage, P, anchor, between, bracket, clamp, credit, ease, ink, mix, on, packet, strip, wire, type Bounds} from './ink';

const hues=[P.gold,P.lightCyan,P.orange,P.green];
const names=['TP','CP','PP','FSDP'];
const details=['NVSwitch','Context','Pipeline','Data replicas'];
function rim(g: Stage, box: Bounds, color: string, a: number) {
  g.glass(box,color,a*.15);
  g.rect(box,color,2.3,.20+.80*a,true);
}
function hierarchy(g: Stage, b: Clock, pivot: boolean) {
  const levels=pivot?[1,1,1,1]:['focus','context','pipeline','data'].map(c=>on(b,c));
  const [tp,cp,pp,dp]=levels;
  const trade=pivot?between(b,'context','eightWay'):0;
  const switchReadout=pivot?on(b,'eightWay',16):0;
  const shortLabel=1-ease(switchReadout/.48), longLabel=ease((switchReadout-.50)/.50);
  const phase=pivot?between(b,'focus','long'):0, ruler=pivot?on(b,'phase'):0;
  ink(g,'Llama 3 405B',208,112,51,P.white,1,'left','anchor');
  ink(g,'Meta  /  16,384 H100',1710,115,34,P.white,pivot?1:on(b,'cluster')*(.65+.35*on(b,'h100')),'right');

  // This outline is the physical fleet. Only logical groups move inside it.
  g.rect([198,187,970,560],P.white,2,pivot ? .67 : .27+.40*on(b,'dimensions'),true);
  if (pivot) {
    const fleet: [number,number][]=[[198,187],[1168,187],[1168,747],[198,747],[198,187]];
    packet(g,fleet,between(b,'same','phase'),P.white,on(b,'same'));
  }
  const dx=32*trade, dy=13*trade;
  rim(g,[223+dx,213+dy,920-2*dx,507-2*dy],P.green,dp);
  ink(g,'FSDP',250+dx,248+dy*.55,27,P.white,dp,'left');
  for (let i=0;i<8;i++) {
    const multiplicity=1-ease((trade*8-(7-i))/.92);
    g.data([795+i*36,239+dy,27,17],P.green,dp*(i===0?1:multiplicity));
  }
  rim(g,[264+dx*.55,286,838-dx*1.1,389],P.orange,pp);
  ink(g,'PP',292+dx*.55,320,28,P.white,pp,'left');
  strip(g,[726,312,318,15],16,P.orange,pp,4);
  const cw=mix(406,728,trade), cx=683-cw/2;
  rim(g,[cx,361,cw,263],P.lightCyan,cp);
  ink(g,'CP',cx+23,396,27,P.white,cp,'left');
  // At 8K the sequence occupies one shard. At 128K it occupies eight equal shards.
  const sx=cx+101, sw=cw-133;
  g.rect([sx,387,sw,18],P.lightCyan,1.5,cp);
  g.data([sx,387,sw,18],P.lightCyan,cp*(1-trade));
  for (let i=0;i<8;i++) {
    const gap=5*trade;
    g.data([sx+i*sw/8,387,sw/8-gap,18],P.lightCyan,cp*trade);
  }
  rim(g,[518,444,330,128],P.gold,tp);
  ink(g,'NVSwitch',683,478,27,P.white,pivot?1:on(b,'switch'));
  strip(g,[542,512,282,30],8,P.gold,.25+.75*tp);
  if (!pivot) {
    const flow=between(b,'axes','total');
    packet(g,[[500,509],[392,509],[392,639],[880,639]],flow,P.gold,tp*.8);
  }

  // A ruler gives the phase change its own beat, before the CP/DP exchange.
  const left=1240,right=1704;
  ink(g,'8K',left,221,29,P.gold,pivot?1:on(b,'short'),'left');
  ink(g,'128K',right,221,29,P.lightCyan,ruler,'right');
  wire(g,left,264,right,264,P.axis,.52);
  g.dot(mix(left,right,phase),264,7,P.gold,pivot?1:on(b,'short'),true);
  for (let i=0;i<4;i++) {
    const y=342+92*i, a=levels[i];
    wire(g,left,y+37,right,y+37,hues[i],.28+.35*a,1.5);
    ink(g,names[i],left,y,33,hues[i],.42+.58*a,'left');
    ink(g,details[i],left+110,y,27,P.white,.36+.64*a,'left');
    ink(g,String([8,1,16,128][i]),right,y,42,P.white,a*((i===1||i===3)?shortLabel:1),'right');
    if (i===1 || i===3) ink(g,i===1?'8':'16',right,y,42,hues[i],a*longLabel,'right');
  }
  if (pivot) {
    ink(g,'16× sequence',left,710,27,P.lightCyan,on(b,'activations'),'left');
    ink(g,'80 GB HBM',right,710,27,P.lightCyan,on(b,'hbm'),'right');
    // Both factors switch together, so the displayed product always names a real layout.
    const confirm=on(b,'data')*(.48+.52*on(b,'sixteen'));
    bracket(g,right-60,right+5,674,-8,P.green,confirm);
  }
  const product=pivot?1:on(b,'multiply');
  ink(g,'8 × 1 × 16 × 128  =  16,384',960,797,46,P.gold,product*shortLabel);
  ink(g,'8 × 8 × 16 × 16  =  16,384',960,797,46,P.gold,product*longLabel*(pivot ? .65+.35*on(b,'product') : 1));
  credit(g,'Dubey et al., 2024',pivot?1:on(b,'llama'));
}
export const llamaAnatomy=(g: Stage,b: Clock)=>hierarchy(g,b,false);
export const llamaContext=(g: Stage,b: Clock)=>hierarchy(g,b,true);

const faults=[
  {c:2,r:2,start:.01}, {c:11,r:6,start:.13}, {c:6,r:1,start:.28},
  {c:13,r:4,start:.43}, {c:5,r:5,start:.56}, {c:9,r:3,start:.74},
  {c:3,r:7,start:.86}, {c:14,r:0,start:.94},
];
export function llamaReliability(g: Stage, b: Clock) {
  const scale=on(b,'scale'), history=between(b,'failure','count'), days=on(b,'days');
  const checkpoint=on(b,'checkpoint'), diagnose=on(b,'diagnose'), spare=on(b,'spare');
  const recovery=between(b,'spare','replace');
  anchor(g,'集群容错','Llama 3 405B',208,116,45);
  ink(g,'16,384 H100',1710,118,37,P.lightCyan,.32+.68*scale,'right');
  const x=224,y=278,dx=57,dy=43,w=42,h=25;
  for (let r=0;r<8;r++) for (let c=0;c<16;c++) {
    const X=x+c*dx,Y=y+r*dy;
    g.data([X,Y,w,h],P.lightCyan,.30+.26*scale);
  }
  // One cell represents 128 GPUs. The animation illustrates affected groups;
  // the paper supplies an aggregate count, not a per-GPU incident trace.
  for (const f of faults) {
    const X=x+f.c*dx,Y=y+f.r*dy;
    const hit=ease((history-f.start+.018)/.055);
    const restored=ease((recovery*1.4-f.c/40)/.72);
    g.data([X,Y,w,h],P.coral,hit*(1-restored));
    g.rect([X-5,Y-5,w+10,h+10],P.coral,2,hit*(1-restored));
    g.path([[X+7,Y+h/2],[X+15,Y+h/2],[X+20,Y+4],[X+24,Y+h-4],[X+29,Y+h/2],[X+35,Y+h/2]],
      P.white,2,hit*(1-restored));
    g.data([X,Y,w,h],P.green,restored);
  }
  const scan=between(b,'diagnose','replace');
  const beam=mix(x-15,x+16*dx-1,scan);
  wire(g,beam,y-15,beam,y+7*dy+h+14,P.cyan,diagnose*(1-scan),2.5);
  bracket(g,x,x+15*dx+w,242,10,P.lightCyan,.65);
  ink(g,'128 H100 / cell',x,191,24,P.white,.6+.4*scale,'left');
  const end=x+15*dx+w;
  wire(g,x,683,end,683,P.axis,.85,2);
  wire(g,x,683,mix(x,end,history),683,P.gold,days,3);
  g.dot(mix(x,end,history),683,7,P.gold,days,true);
  ink(g,'0',x,727,25,P.white,days);
  ink(g,'54 days',end,727,29,P.gold,days,'right');
  const left=1254;
  ink(g,'GPU failures',left,267,33,P.white,.60+.40*on(b,'focus'),'left');
  ink(g,String(Math.round(148*history)),left,371,97,P.coral,on(b,'failure'),'left','number');
  ink(g,'148 / 54  ≈  3 per day',left,485,32,P.gold,on(b,'rate'),'left');
  ink(g,'> 90% uptime',left,558,37,P.green,on(b,'uptime'),'left');
  wire(g,left,619,1706,619,P.green,.50+.50*checkpoint);
  ink(g,'Switch  /  HBM',left,674,29,P.white,on(b,'network')*(1-on(b,'checkpoint',16)),'left');
  ink(g,'Async checkpoint',left,663,29,P.green,checkpoint*checkpoint,'left');
  ink(g,'Corruption check',left,715,29,P.lightCyan,diagnose,'left');
  ink(g,'Hot-spare swap',left,767,29,P.cyan,spare,'left');
  const snapshot=clamp((b.frame-b.row.cues.checkpoint)/64);
  for (let i=0;i<4;i++) {
    const sx=340+i*150;
    g.rect([sx,778,108,23],P.green,1.8,checkpoint,true);
    g.data([sx,778,108*ease(snapshot*1.5-i*.14),23],P.green,checkpoint*.82);
  }
  credit(g,'Dubey et al., 2024');
}
