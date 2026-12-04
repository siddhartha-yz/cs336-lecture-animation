import {Clock, Stage, P, bead, caliper, circle, glass, ink, mix, on, packet, ramp, ruler,
  span, tile, until, wire, type Point} from './engraving';

export function fourDays(g:Stage,b:Clock) {
  const dailyRate=8.6, trainingTotal=32, match=trainingTotal/dailyRate;
  const x=(days:number)=>320+167*days, y=(trillions:number)=>704-10.9*trillions;
  const axis=.65+.35*on(b,'scale'), daily=on(b,'daily'), ref=on(b,'total');
  // Five days contain 43T. Keep the 40T graduation and leave headroom above it.
  g.line([x(0),y(0),x(5)+26,y(0)],P.axis,2,axis,true,true);
  g.line([x(0),y(0),x(0),y(45)],P.axis,2,axis,true,true);
  ink(g,'Trillion tokens',227,164,30,axis,'left');
  ink(g,'Days',x(5)+10,764,27,axis,'right');
  for(const t of [0,10,20,30,40]){
    g.line([x(0)-10,y(t),x(0),y(t)],P.axis,1.6,axis);
    ink(g,t.toString(),x(0)-30,y(t),24,axis,'right');
    if(t)g.line([x(0)+2,y(t),x(5),y(t)],P.axis,1,axis*.37,false,false,true);
  }
  for(let d=0;d<=5;d++){
    g.line([x(d),y(0),x(d),y(0)+9],P.axis,1.7,axis);
    ink(g,String(d),x(d),y(0)+38,25,axis);
  }
  const days=span(b,'daily','day')+(match-1)*span(b,'rate','matches')+
    (4-match)*span(b,'four','raw')+span(b,'tomorrow','again');
  // A shelf counts completed days only. The sloping line includes the unfinished day.
  for(let d=1;d<=5;d++){
    const completed=ramp(days,d-.05,.05), right=Math.min(d+1,days);
    if(right>d){
      g.line([x(d),y(d*dailyRate),x(right),y(d*dailyRate)],P.lightCyan,2.3,.69*daily,false,true);
    }
    g.line([x(d),y((d-1)*dailyRate),x(d),y(d*dailyRate)],P.lightCyan,1.5,completed,false,true,true);
    for(let k=0;k<d;k++){
      const ht=y(k*dailyRate)-y((k+1)*dailyRate)-4;
      tile(g,[x(d)-14,y((k+1)*dailyRate)+2,28,ht],k===d-1?P.cyan:P.blue,completed);
    }
  }
  g.line([x(0),y(0),x(days),y(days*dailyRate)],P.cyan,4.4,daily,false,true);
  bead(g,x(days),y(days*dailyRate),7.5,P.cyan,daily);
  const refEnd=mix(x(0),x(5)+10,ref);
  g.line([x(0),y(trainingTotal),refEnd,y(trainingTotal)],P.gold,3,ref,false,true);
  const hit=on(b,'matches',12);
  g.line([x(match),y(trainingTotal)+12,x(match),y(0)],P.white,1.55,hit,false,true,true);
  circle(g,x(match),y(trainingTotal),14,P.white,hit,2.4);
  bead(g,x(match),y(trainingTotal),5,P.gold,hit);
  caliper(g,x(0),x(match),787,P.gold,hit,7);
  ink(g,'不到 4 天追平总训练 · < 4 Days to Match',x(match),831,30,on(b,'four'),'right');

  ink(g,'日产 8.6 万亿词元 · ~8.6T Tokens / Day',224,104,32,
    on(b,'daily')*until(b,'four'),'left');
  const right=1265, edge=1693, number=on(b,'numbers');
  ink(g,'OpenAI',right,215,32,on(b,'provider'),'left');
  ink(g,'8.6 T',right,294,64,daily,'left',P.cyan,'number');
  ink(g,'/ day',edge,300,37,daily,'right',P.white,'formula');
  ruler(g,right,edge,355,20,number);
  ink(g,'对比 32 万亿训练 · vs ~32T Training Tokens',edge,104,29,
    on(b,'reference'),'right');
  ink(g,'DeepSeek-V4',right,467,32,on(b,'reference'),'left');
  ink(g,'32 T',right,537,64,ref,'left',P.gold,'number');
  ink(g,'total',edge,543,35,ref,'right');
  ruler(g,right,edge,591,20,number);
  ink(g,'32 / 8.6 ≈ 3.72 days',edge,661,40,on(b,'four'),'right',P.white,'formula');
  ink(g,'3.72 days',x(match)+23,787,24,on(b,'four'),'left',P.gold,'number');
  glass(g,[1242,717,451,63],P.blue,on(b,'raw'));
  ink(g,'Raw token count',1467.5,748,29,on(b,'raw'));
  ink(g,'Token count ≠ FLOPs',edge,826,25,on(b,'flops'),'right');
}

function readerEye(g:Stage,cx:number,cy:number,a:number,look:number) {
  const outline:Point[]=[];
  for(let i=0;i<=36;i++){
    const t=i/36; outline.push([cx-68+136*t,cy-33*Math.sin(Math.PI*t)]);
  }
  for(let i=36;i>=0;i--){
    const t=i/36; outline.push([cx-68+136*t,cy+33*Math.sin(Math.PI*t)]);
  }
  wire(g,outline,P.green,a,2.7);
  circle(g,cx-12+19*look,cy,21,P.lightCyan,a,2.3);
  bead(g,cx-12+19*look,cy,8,P.green,a);
}

export function readerAndAgent(g:Stage,b:Clock) {
  const chat=on(b,'chatbot'), agent=on(b,'agentic'), gen=on(b,'generation');
  const upper:Point[]=[[435,422],[474,422],[474,273],[539,273]];
  const lower:Point[]=[[435,422],[474,422],[474,563],[539,563]];
  glass(g,[226,371,191,102],P.cyan);
  ink(g,'User Query',321.5,422,31);
  wire(g,upper,P.green,.55+.45*chat,2.6,true);
  wire(g,lower,P.lightCyan,.36+.64*agent,2.6,true);
  packet(g,lower,on(b,'query',42),P.cyan);
  ink(g,'Chatbot Mode',555,217,39,1,'left');
  const speed=span(b,'generation','reading');
  for(let i=0;i<5;i++){
    const x=557+i*73;
    g.rect([x,249,54,48],P.green,1.5,.48,true);
    tile(g,[x,249,54,48],P.green,gen*ramp(speed,i*.152,.26));
  }
  g.line([555,320,1000,320],P.green,1.9,chat,false,true);
  const ceiling=on(b,'reading'), stopX=1003;
  g.line([stopX,181,stopX,346],P.axis,2.8,.6+.4*ceiling,false,true,true);
  bead(g,mix(568,stopX,speed),320,7,P.gold,on(b,'pace'));
  ink(g,'人类阅读速度上限 · Human Reading Ceiling',stopX,125,33,
    ceiling*until(b,'tokens'));
  const gaze=span(b,'pace','ceiling');
  readerEye(g,1418,269,.72+.28*chat,gaze);
  ink(g,'Visible output',1418,349,28,chat);
  ink(g,'a person can only read so fast',1418,176,29,chat,'center',P.white,'sample');
  const caret=mix(1250,1586,gaze);
  g.line([caret-16,207,caret+16,207],P.green,2.8,on(b,'pace'),false,true);

  const hidden=on(b,'ceiling');
  ink(g,'智能体隐藏思考链 · Hidden Agentic Trace',555,412,31,hidden,'left');
  const segments=[
    {x:554,w:278,n:10,col:P.cyan,term:'Think & Reason',cue:'reason'},
    {x:863,w:209,n:6,col:P.gold,term:'Tool Call',cue:'call'},
    {x:1106,w:277,n:9,col:P.purple,term:'Inspect & Loop',cue:'inspect'},
  ] as const;
  for(const [i,s] of segments.entries()){
    const event=on(b,s.cue,22);
    ink(g,s.term,s.x+s.w/2,492,27,.50+.50*event);
    for(let j=0;j<s.n;j++){
      const pitch=s.w/s.n, x=s.x+j*pitch;
      g.rect([x,539,pitch-7,48],s.col,1.2,.36+.36*hidden,true);
      tile(g,[x,539,pitch-7,48],s.col,event*ramp(b.frame,b.row.cues[s.cue]+j*2.4,16));
    }
    if(i<2)g.line([s.x+s.w+1,563,segments[i+1].x-7,563],s.col,2,hidden,true);
  }
  const returning:Point[]=[[1349,600],[1349,635],[715,635],[715,603]];
  wire(g,returning,P.purple,.3+.7*on(b,'loop'),2.4,true);
  packet(g,returning,span(b,'loop','answer'),P.purple);
  caliper(g,555,1382,675,P.lightCyan,hidden,8);
  ink(g,'Hidden from user',969,714,26,hidden);
  g.line([1394,563,1446,563],P.green,2.6,on(b,'answer'),true);
  ink(g,'Final answer',1579,492,28,.50+.50*on(b,'answer'));
  for(let i=0;i<3;i++){
    const x=1474+i*78;
    g.rect([x,539,63,48],P.green,1.45,.48,true);
    tile(g,[x,539,63,48],P.green,on(b,'answer',22+i*7));
  }
  const compute=on(b,'compute');
  ink(g,'词元即无上限算力 · Tokens = Compute',225,771,34,on(b,'tokens'),'left');
  const ray=mix(1014,1693,span(b,'compute','bound'));
  g.line([981,771,ray,771],P.gold,2.8,compute,true,true);
  ink(g,'No reading ceiling',1692,820,25,compute,'right');
}
