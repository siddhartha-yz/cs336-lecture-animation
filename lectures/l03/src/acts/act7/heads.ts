import {Stage, Clock, P, clamp, ease, mix, on, between, txt, anchor, fraction, bracket, line, dimFrom, tail, type XY} from './ink';

// The very same 8 query addresses persist from MHA to MQA to GQA.
// A target owns a PAIR of K,V strips, not two independently routed heads.
const centers=[455,965,1475];
function topology(g:Stage,x:number,groups:1|2|8,collapse:number,alpha:number,focus=1){
  const pitch=43, xq=(i:number)=>x+(i-3.5)*pitch;
  const target=(i:number)=>x+(Math.floor(i/(8/groups))-(groups-1)/2)*(8/groups)*pitch;
  for(let i=0;i<8;i++){
    const xx=xq(i),xk=mix(xx,target(i),collapse);
    const pts:XY[]=Array.from({length:19},(_,n)=>{
      const t=n/18;return [mix(xx,xk,ease(t)),mix(290,452,t)];
    });
    g.path(pts,P.lightCyan,2,alpha*(.62+.38*focus),true);
    g.data([xx-16,236,32,51],P.cyan,alpha);
    const groupSize=8/groups, owner=i%groupSize===Math.floor((groupSize-1)/2);
    const ka=alpha*(owner?1:1-ease((collapse-.58)/.42));
    const ink=groups===1?P.gold:groups===2?P.green:P.blue;
    const baseW=mix(30,groups===8?30:58,collapse);
    // A short vertical spine makes each pair visually indivisible.
    line(g,xk,481,xk,541,ink,2.4,ka);
    g.data([xk-baseW/2,452,baseW,30],P.blue,ka*(1-collapse));
    g.data([xk-baseW/2,541,baseW,30],P.lightCyan,ka*(1-collapse));
    g.data([xk-baseW/2,452,baseW,30],ink,ka*collapse);
    g.data([xk-baseW/2,541,baseW,30],ink,ka*collapse);
  }
  txt(g,'Q',x-198,260,28,P.cyan,alpha);
  txt(g,'K',x-198,465,28,P.lightCyan,alpha);
  txt(g,'V',x-198,556,28,P.lightCyan,alpha);
  bracket(g,x-170,617,340,P.white,alpha);
}
function pair(g:Stage,share:number,mqaAlpha:number,allAlpha=1){
  const [x,z]=centers;
  anchor(g,'多头','MHA',x,156,40,allAlpha);
  anchor(g,'多查询','MQA',z,156,40,mqaAlpha*allAlpha);
  topology(g,x,8,0,allAlpha);
  topology(g,z,1,share,mqaAlpha*allAlpha);
  txt(g,'8 Q : 8 KV',x,680,37,P.lightCyan,allAlpha,'center','number');
  txt(g,'8 Q : 1 KV',z,680,37,P.gold,share*mqaAlpha*allAlpha,'center','number');
}
export function mqa(g:Stage,b:Clock){
  const share=between(b,'share','value'), mqa=.18+.82*on(b,'queries',40);
  const arrival=ease((b.frame-20)/77);
  pair(g,share,mqa,arrival);
  const budget=g.items.length;
  const x=centers[2], a=on(b,'traffic',26), drop=between(b,'traffic','factor');
  anchor(g,'键值流量','KV traffic',x,156,37,arrival);
  for(let i=0;i<8;i++){
    const y=477-i*27;
    g.rect([x-130,y,260,21],P.coral,1,.32*arrival);
    const box:[number,number,number,number]=[mix(360+i*24,x-130,arrival),mix(213,y,arrival),
      mix(22,260,arrival),mix(360,21,arrival)];
    g.data(box,P.coral,i===0?1-arrival:1-ease((drop*8-(7-i))/2));
    if(i===0)g.data(box,P.gold,arrival);
  }
  txt(g,'1 / 8',x,546,40,P.gold,a,'center','number');
  g.tex('\\frac{N}{d \\cdot H}',x,658,52,'formula',{color:P.gold,a:on(b,'denom',28),align:'center'});
  txt(g,'Shazeer, 2019',285,764,25,P.white,arrival,'left','source');
  txt(g,'Expressive power ↓',x,788,30,P.orange,on(b,'loss',20));
  dimFrom(g,budget,tail(b)); // Keep the two completed topologies exactly registered into GQA.
}

const paperRows=[
  {name:'MQA',time:.24,score:46.6,color:P.blue},
  {name:'GQA-8',time:.28,score:47.1,color:P.green},
  {name:'MHA',time:1.51,score:47.2,color:P.orange},
] as const;
// Table 1, T5-XXL only: T_infer is in seconds per sample per TPUv4 chip.
// GQA-8 is the measured model. The adjacent eight-query, TWO-group mechanism is not its benchmark.
function measurement(g:Stage,b:Clock,a:number){
  if(a<=0)return;
  g.glass([189,148,970,633],P.cyan,a);
  txt(g,'T5-XXL',250,211,43,P.white,a,'left','source');
  txt(g,'TPUv4',1092,209,27,P.lightCyan,a,'right','source');
  const x0=335,x1=1068,y0=608,y1=309;
  const X=(t:number)=>x0+(x1-x0)*t/1.65;
  const Y=(s:number)=>y0-(s-46.4)*(y0-y1)/.95;
  txt(g,'Downstream score',250,277,25,P.lightCyan,a,'left');
  line(g,x0,y0,x1+10,y0,P.axis,1.7,a,true);line(g,x0,y0,x0,y1-10,P.axis,1.7,a,true);
  for(const v of [0,.5,1,1.5]){
    const x=X(v);line(g,x,y0,x,y0+8,P.axis,1.3,a);
    txt(g,v.toFixed(v%1===0?0:1),x,y0+30,23,P.white,a,'center','number');
  }
  for(const v of [46.5,47.0]){
    const y=Y(v);line(g,x0-9,y,x0,y,P.axis,1.5,a);
    txt(g,v.toFixed(1),x0-17,y,23,P.white,a,'right','number');
  }
  txt(g,'Time / sample (s)',(x0+x1)/2,680,29,P.white,a);
  const show=on(b,'point',28),lat=on(b,'latency',32),qual=on(b,'quality',32);
  const [mq,gq,mh]=paperRows;
  g.line([X(mq.time),Y(mq.score),X(mq.time),y0],P.axis,1.5,lat*a,false,false,true);
  g.line([X(gq.time),Y(gq.score),X(gq.time),y0],P.axis,1.5,lat*a,false,false,true);
  g.line([X(gq.time),Y(gq.score),X(mh.time),Y(gq.score)],P.axis,1.6,qual*a,false,false,true);
  g.line([X(mh.time),Y(mh.score),X(mh.time),Y(gq.score)],P.axis,1.6,qual*a,false,false,true);
  for(const p of paperRows){
    const hi=p===gq?show:1, x=X(p.time), y=Y(p.score);
    g.dot(x,y,p===gq?12:9,P.white,a*hi,true);
    g.dot(x,y,p===gq?8.5:6,p.color,a*hi,true);
    const right=p!==mh;
    txt(g,p.name,x+(right?24:-17),y-20,29,p.color,a*hi,right?'left':'right');
    txt(g,p.time.toFixed(2)+' s  /  '+p.score.toFixed(1),x+(right?24:-17),y+16,24,P.white,a*hi,right?'left':'right','number');
  }
  g.text('Ainslie et al., 2023',1113,743,22,'source',{font:'serif',align:'right',color:P.axis,a});
}
export function gqa(g:Stage,b:Clock){
  const cardIn=ease((b.frame-b.row.cues.paper-20)/18);
  const split=between(b,'partition','groups'), appear=.18+.82*on(b,'gqa',28);
  pair(g,1,1,1-on(b,'paper',16));
  const x=centers[2];
  anchor(g,'分组查询','GQA',x,156,40,appear);
  topology(g,x,2,split,appear);
  txt(g,'H = 8',x,202,27,P.lightCyan,on(b,'queries'),'center','number');
  const gy=645;
  for(let k=0;k<2;k++)bracket(g,x-168+k*174,gy,159,P.green,split);
  txt(g,'G = 2',x,707,48,P.green,split,'center','number');
  txt(g,'4 Q / KV',x,773,33,P.white,on(b,'knob'),'center','formula');
  measurement(g,b,cardIn);
}
