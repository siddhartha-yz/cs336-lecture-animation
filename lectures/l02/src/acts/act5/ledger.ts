import {P, type Painter, type Point, text, eq, rule, tick, on, away, between, mix, ease, clamp, bracket} from './ink';

export const odometer: Painter = (g,b) => {
  // The dial is the derivative of the counter, including between decimal carries.
  const t=b.frame/60, w=2*t-1.45*Math.sin(.60*t)/.60, v=2-1.45*Math.cos(.60*t);
  const begin=on(b,'open',23), chapter=begin*away(b,'chapterEnd',28);
  const a=on(b,'flop'), work=on(b,'work'), rate=on(b,'speed'), slash=on(b,'slash',11);
  const arc=(p:number,r:number):Point=>{
    const theta=Math.PI*(1.09+.82*p);
    return [1380+r*Math.cos(theta),576+r*Math.sin(theta)];
  };
  text(g,'第五幕 · ACT V',196,108,30,P.gold,chapter);
  text(g,'算力账本 · Compute accounting',196,188,58,P.white,chapter);
  rule(g,960,228,960,738,P.axis,1.5,begin);
  text(g,'累计运算 · Total work',245,239,33,P.cyan,work);
  text(g,'即时速率 · Speed',1104,239,33,P.gold,rate);

  const left=begin*(.48+.52*a), right=begin*(.35+.65*rate);
  const x=259, y=377, pitch=109, nDigits=5;
  bracket(g,x-20,x+pitch*nDigits+9,y-16,16,P.cyan,left);
  bracket(g,x-20,x+pitch*nDigits+9,y+147,-16,P.cyan,left);
  for(let k=0;k<nDigits;k++){
    const xx=x+k*pitch, power=10**(nDigits-1-k), digit=Math.floor(w/power)%10;
    const roll=ease(clamp((w%power-(power-.34))/.34));
    g.glass([xx,y,96,130],P.cyan,left);
    eq(g,String(digit),xx+48,y+65-39*roll,78,P.white,left*(1-roll),'center');
    eq(g,String((digit+1)%10),xx+48,y+104-39*roll,78,P.white,left*roll,'center');
  }
  eq(g,'FLOP',524,622,68,P.white,work,'right');
  eq(g,'s',526,624,70,P.cyan,work);
  eq(g,'1 FLOP',260,726,34,P.white,a);
  eq(g,'a + b',442,726,36,P.cyan,on(b,'plus',12));
  text(g,'or',590,726,26,P.white,on(b,'times'));
  eq(g,'a × b',657,726,36,P.cyan,on(b,'times',12));

  const rim=Array.from({length:77},(_,i)=>arc(i/76,277));
  g.path(rim,P.gold,3,right,true);
  for(let i=0;i<=32;i++){
    const outer=arc(i/32,277), inner=arc(i/32,i%8?266:244);
    rule(g,...outer,...inner,i%8?P.axis:P.white,i%8?1.5:3,right);
    if(i%8===0){const [xx,yy]=arc(i/32,218);eq(g,String(i/8),xx,yy,23,P.white,right,'center');}
  }
  const tip=arc(v/4,236);
  rule(g,1380,576,...tip,P.gold,6,right);
  g.dot(1380,576,12,P.gold,right,true);
  eq(g,v.toFixed(1),1380,645,65,P.white,right,'center');
  eq(g,'FLOP',1388,728,46,P.white,rate,'right');
  eq(g,'/s',1394,728,47,P.gold,Math.max(rate*.64,slash));
};

const expDigits:Record<number,string>={20:'²⁰',21:'²¹',22:'²²',23:'²³',24:'²⁴',25:'²⁵',26:'²⁶',27:'²⁷'};
export const landmarks: Painter=(g,b)=>{
  const unfold=between(b,'open','landmarks');
  const axisX=(power:number)=>mix(mix(239,202,unfold),mix(812,1714,unfold),(power-20)/7);
  const y=mix(508,660,unfold), start=on(b,'open',24);
  text(g,'累计运算 · FLOPs',201,130,49,P.white,start);
  rule(g,axisX(20),y,axisX(27),y,P.axis,3,start);
  for(let e=20;e<=27;e++){
    const x=axisX(e);
    tick(g,x,y,23,P.white,start);
    eq(g,'10'+expDigits[e],x,y+53,31,P.white,start,'center');
    if(e<27)for(const i of [2,4,6,8])tick(g,axisX(e+Math.log10(i)),y,10,P.axis,start);
  }
  const pins=[
    {e:21+Math.log10(4.8),who:'8 × H100',num:'4.8 × 10²¹',extra:'1 week',y:392,c:P.lightCyan,name:'node',val:'nodework'},
    {e:23+Math.log10(3.14),who:'GPT-3',num:'3.14 × 10²³',extra:'2020',y:294,c:P.cyan,name:'gpt3',val:'gpt3work'},
    {e:25+Math.log10(2),who:'GPT-4',num:'≈ 2 × 10²⁵',extra:'2023',y:378,c:P.gold,name:'gpt4',val:'gpt4work'},
    {e:26,who:'Former EO',num:'10²⁶',extra:'Revoked 2025',y:203,c:P.purple,name:'order',val:'threshold'},
  ];
  for (const p of pins){
    const a=on(b,p.name), v=on(b,p.val,18), x=axisX(p.e), h=(y-p.y)*a;
    if(h>0)g.data([x-10,y-h,20,h],p.c,.88*a);
    rule(g,x-29,y-h,x+29,y-h,p.c,3,a);
    const left=p.name!=='order', dx=left?-24:24, align=left?'right':'left';
    text(g,p.who,x+dx,p.y-18,35,P.white,a,align);
    eq(g,p.num,x+dx,p.y+29,33,p.c,v,align);
    const meta=p.name==='order'?on(b,'revoked'):p.name==='node'?on(b,'week'):a;
    text(g,p.extra,x+dx,p.y+76,23,P.white,meta,align);
  }
  const week=on(b,'week');
  eq(g,'8 × 604,800 s × 989.5 TFLOP/s',202,818,32,P.lightCyan,week);
};

export const specSheet: Painter=(g,b)=>{
  const paper=on(b,'open',24), ink=P.bg;
  g.paper([187,119,1546,641],paper);
  text(g,'NVIDIA',251,183,41,ink,paper);
  text(g,'峰值吞吐 · Peak throughput',528,184,35,ink,paper);
  text(g,'SXM   /   TFLOP/s',1653,184,30,ink,paper,'right');
  rule(g,249,223,1661,223,ink,2,paper);
  const x=[253,578,1010];
  text(g,'GPU',x[0],273,29,ink,paper);
  text(g,'FP32',x[1],273,29,ink,paper);
  text(g,'BF16 · Dense',x[2],273,29,ink,paper);
  const cols=[{name:'A100',y:355,id:'a100',fp:'19.5',v:19.5,c:'a32',bf:'312',d:312,bc:'a16'},
    {name:'H100',y:466,id:'h100',fp:'67.5',v:67.5,c:'h32',bf:'989.5',d:989.5,bc:'dense'}];
  for(const r of cols){
    const a=on(b,r.id), fp=on(b,r.c,14), bf=on(b,r.bc,14);
    text(g,r.name,x[0],r.y,53,ink,a);
    eq(g,r.fp,x[1],r.y,55,ink,fp);eq(g,r.bf,x[2],r.y,58,ink,bf);
    if(fp)g.data([x[1],r.y+40,.47*r.v*fp,8],P.blue,fp);
    if(bf)g.data([x[2],r.y+40,.47*r.d*bf,8],P.blue,bf);
  }
  rule(g,249,538,1661,538,ink,1,paper);
  const sparse=on(b,'sparse'), split=on(b,'halve'), gain=on(b,'gain'), hbm=on(b,'hbm');
  const start=252,end=944,mid=(start+end)/2;
  text(g,'2:4 sparse',start,583,29,ink,sparse);
  eq(g,'1,979',end,583,36,ink,on(b,'headline'),'right');
  if(sparse){
    g.data([start,613,mid-start,22],P.blue,.9*sparse);
    g.data([mid,613,end-mid,22],P.blue,.9*sparse*(1-.82*split));
    rule(g,mid,607,mid,644,ink,2,split);
  }
  eq(g,'÷ 2  =  989.5',start,681,33,ink,split);
  eq(g,'14.7× FP32',1654,465,35,ink,gain,'right');
  text(g,'HBM',1066,596,27,ink,hbm);
  eq(g,'3.35 TB/s',1066,654,44,ink,hbm);
  text(g,'NVIDIA A100 & H100 Architecture Whitepapers',1673,716,20,ink,paper,'right','source');
};
