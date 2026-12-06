import type {Bounds} from '../../stage';
import {type Painter,type Pt,Stage,P,ease,mix,clamp,on,travel,focus,text,term,
  chip,die,packet,trace,brace} from './ink';

const denseBox:Bounds=[1080,318,278,236];
const portY=denseBox[1]+denseBox[3]/2;
const bayX=[350,748,1146,1544],bayY=531;
function densePorts(g:Stage,a:number){
  g.line([670,portY,1064,portY],P.lightCyan,2.5,a,true,true);
  g.line([1367,portY,1694,portY],P.orange,2.5,a,true,true);
  g.dot(1696,portY,7,P.orange,a,true);
}
function coupling(g:Stage,a:number,opening=0){
  // Same shackle in both shots: the right hand end lifts out before the swap.
  const x=1210,y=730;
  g.glass([x-18,y,36,27],P.gold,a);
  g.path([[x-11,y],[x-11,y-13],[x-8,y-19],[x+8,y-19-12*opening],
    [x+11,y-13-12*opening],[x+11,y-20*opening]],P.gold,3,a,true);
}
function passingToken(g:Stage,s:string,t:number,a:number){
  if(t<=0||t>=1)return;
  const enter=t<.54, x=enter?mix(744,1051,t/.54):mix(1394,1660,(t-.54)/.46);
  // The word goes under the matrix; it never gets drawn over the weights.
  const edge=clamp(Math.min(t,1-t,Math.abs(t-.54))*12);
  chip(g,s,x,portY,73,64,P.cyan,a*edge,40);
}

export const bottleneck:Painter=(g,b)=>{
  const ch=1-ease((b.frame-b.row.cues.chapterEnd+30)/30);
  const body=ease((b.frame-b.row.cues.chapterEnd+6)/30);
  const dimBase=on(b,'ffn',28);
  if(ch>0){
    die(g,denseBox,P.orange,ch,mix(.38,.72,dimBase));
    text(g,'ACT IV',227,279,37,P.gold,ch,'left','format');
    g.text('稀疏专家',220,401,96,'format',{font:'serif',align:'left',a:ch,rise:b.intro(.45)});
    text(g,'Mixture of Experts',225,502,57,P.white,ch,'left','format');
    text(g,'FFN',1219,270,39,P.orange,ch);
  }
  if(body<=0)return;
  const a=body, scale=on(b,'scale'), share=on(b,'share');
  const meter:Bounds=[220,254,165,440], [x,y,w,h]=meter;
  text(g,'175B',x,y-84,76,P.white,a*focus(scale,.35),'left','number');
  text(g,'Transformer',x,y-33,29,P.white,a,'left','anchor');
  g.rect(meter,P.white,2,a,true);
  // The meter is the FLOP budget, not the fraction of parameters in a layer.
  g.data([x,y,w,h*.20],P.cyan,a*focus(share,.24));
  g.data([x,y+.20*h,w,h*.80],P.orange,a*focus(share,.24));
  text(g,'20%',410,299,49,P.cyan,a*share,'left','number');
  text(g,'Attention',412,346,31,P.white,a*share,'left','anchor');
  text(g,'≈80%',410,505,64,P.orange,a*share,'left','number');
  term(g,'前馈','FFN',412,564,32,P.white,a*share);
  term(g,'算力','FLOPs',x,746,32,P.white,a);
  densePorts(g,a);
  text(g,'Dense FFN',1219,268,48,P.orange,a);
  // Both tokens trigger the very same set, not a diagonal sweep through weights.
  const crossing=(start:string,hit:string,end:string)=>b.frame<=b.row.cues[hit]
    ?.54*travel(b,start,hit):.54+.46*travel(b,hit,end);
  const t1=crossing('token','comma','integral'),t2=crossing('integral','active','lock');
  const flash=(t:number)=>ease((t-.39)/.12)*(1-ease((t-.63)/.28));
  const active=on(b,'active');
  const light=Math.max(.23+.12*on(b,'dense'),flash(t1),flash(t2),active);
  die(g,denseBox,P.orange,a,light);
  passingToken(g,',',t1,a);passingToken(g,'∫',t2,a);
  chip(g,',',735,351,65,53,P.cyan,a*(1-t1)*on(b,'dense'),31);
  chip(g,'∫',825,351,65,53,P.cyan,a*(1-t2)*on(b,'dense'),33);
  text(g,'100%',1219,625,66,P.white,a*active);
  term(g,'全权重','Dense active',1219,686,29,P.orange,a*active,'center');
  const lock=on(b,'lock',28);
  brace(g,750,1675,738,-15,P.gold,a*lock);
  coupling(g,a*on(b,'coupled'));
  text(g,'Parameters ∝ per-token FLOPs',1212,797,39,P.gold,a*lock);
};

export const decouple:Painter=(g,b)=>{
  const unlock=on(b,'unlock',30),replace=travel(b,'swap','four');
  const fan=travel(b,'four','parallel'),chosen=on(b,'one'),route=on(b,'router',20);
  densePorts(g,(1-unlock)*.90);
  text(g,'Dense FFN',1219,268,48,P.orange,1-on(b,'swap',36));
  const release=travel(b,'unlock','drop'),context=unlock*(1-on(b,'swap',36));
  text(g,'Parameters ∝ per-token FLOPs',1212,797,39,P.gold,1-release);
  coupling(g,1-release,unlock);
  if(context>0){
    // The attention and residual connection stay in place. Only the FFN socket changes.
    g.glass([221,361,322,151],P.cyan,context);
    for(let i=0;i<5;i++)for(let j=0;j<=i;j++)
      g.data([241+j*17,394+i*17,14,14],P.lightCyan,context*.88);
    text(g,'Attention',431,436,35,P.white,context,'center','anchor');
    g.line([555,portY,1064,portY],P.lightCyan,2.6,context,true,true);
    g.line([1367,portY,1694,portY],P.orange,2.6,context,true,true);
    g.path([[612,portY],[612,712],[1590,712],[1590,portY+18]],P.white,2.4,context,true);
    g.dot(1590,portY,16,P.white,context,true);
    g.line([1583,portY,1597,portY],P.bg,2,context);
    g.line([1590,portY-7,1590,portY+7],P.bg,2,context);
    text(g,'u',660,675,35,P.white,context);
  }
  const adapt=on(b,'drop',28)*(1-ease((b.frame-b.row.cues.params+35)/24));
  term(g,'原位替换','Drop-in MLP swap',192,142,42,P.white,adapt,'left',on(b,'drop',28));
  // The original die keeps its dimensions through the split; only its location changes.
  const w=denseBox[2],h=denseBox[3],cx=mix(denseBox[0]+w/2,bayX[0],replace);
  const cy=mix(portY,bayY,replace);
  if(fan<1){
    die(g,[cx-w/2,cy-h/2,w,h],P.orange,1-fan,1);
  }
  for(let i=0;i<4;i++){
    const f=ease(clamp((fan-.075*i)/(1-.075*i)));
    const x=mix(bayX[0],bayX[i],f);
    const a=i===0?fan:f;
    const intensity=i===1?1:mix(1,.16,chosen);
    if(a<=0)continue;
    die(g,[x-w/2,bayY-h/2,w,h],P.green,a*intensity,
      mix(.16,i===1?1:.14,chosen),8,5);
    text(g,'Expert '+(i+1),x,695,36,P.white,a*intensity*ease((fan-.80)/.20),'center','anchor');
  }
  const ry=293;
  chip(g,'Router',960,ry,169,76,P.gold,route,36);
  const entry:Pt[]=[[567,ry],[865,ry]];
  trace(g,entry,route,P.lightCyan,route,2.2);
  const passing=travel(b,'router','token');
  chip(g,'∫',mix(574,834,passing),ry,54,48,P.cyan,route*(1-ease((passing-.86)/.14)),32);
  for(let i=0;i<4;i++){
    const path:Pt[]=[[960,ry+40],[960,365],[bayX[i],365],[bayX[i],bayY-h/2-8]];
    const a=route*(i===1?1:mix(.48,.16,chosen));
    trace(g,path,1,P.green,a,2.3);
    if(i===1){
      trace(g,path,travel(b,'token','one'),P.gold,1,4,6);
      packet(g,path,travel(b,'flops','decouple'),P.gold,chosen,7);
    }
  }
  // Keep the capacity and price readouts attached to different physical groups.
  const cap=on(b,'params'),cost=on(b,'flops');
  text(g,'4×',345,148,110,P.green,cap,'center','number');
  term(g,'参数容量','FFN parameters',345,235,34,P.white,cap,'center');
  text(g,'1×',1535,148,110,P.gold,cost,'center','number');
  term(g,'单步算力','Active FLOPs',1535,235,34,P.white,cost,'center');
  brace(g,211,1683,761,-14,P.green,cap);
  text(g,'4 FFNs',948,808,34,P.green,cap);
};

export const obstacles:Painter=(g,b)=>{
  const left=203,right=1713,y=662, sw=on(b,'switch'),boom=on(b,'boom'),end=on(b,'heads',36);
  const v=on(b,'vram'),mem=travel(b,'vram','overflow'),net=on(b,'shard'),loss=on(b,'training');
  const rail=1-end;
  // One time base under three distinct physical bottlenecks.
  g.line([left,y,right,y],P.axis,2,rail,true,true);
  trace(g,[[left,y],[right,y]],travel(b,'switch','boom'),P.gold,rail,3);
  for(const [x,s,sub,t] of [[left,'2022','Switch',sw],[right,'2024+','Open MoEs',boom]] as const){
    g.line([x,y-19,x,y+14],P.gold,3,rail,true,true);
    text(g,s,x,y+64,58,P.gold,rail*focus(t,.44),x===left?'left':'right','number');
    text(g,sub,x,y+118,30,P.white,rail*focus(t,.43),x===left?'left':'right','anchor');
  }
  const fade=mix(1,.20,end);
  const vs=focus(v,.29)*fade,ns=focus(net,.26)*fade,ls=focus(loss,.26)*fade;
  term(g,'显存','VRAM',340,208,39,P.white,vs,'center',focus(v,.85));
  term(g,'跨卡通信','All-to-all',931,208,39,P.white,ns,'center',focus(net,.85));
  term(g,'训练损失','Loss',1494,208,39,P.white,ls,'center',focus(loss,.85));
  const h=46,sx=234,sy=574;
  for(let i=0;i<5;i++){
    const a=i<3?vs:vs*mem;
    g.data([sx,sy-(i+1)*h,211,h-6],i<3?P.blue:P.coral,a);
  }
  g.path([[sx-18,sy],[sx-18,sy-3*h-6],[sx+232,sy-3*h-6],[sx+232,sy]],P.white,2,vs,true,true);
  text(g,'1 GPU',338,sy+35,30,P.white,vs);
  const xs=[746,1121],ys=[308,399,490,581],t=travel(b,'shard','traffic');
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const path:Pt[]=[[xs[0]+29,ys[i]],[xs[1]-29,ys[j]]];
    trace(g,path,1,i===j?P.lightCyan:P.coral,ns*(i===j?.50:.68),1.8);
    packet(g,path,clamp(t*1.7-(i+j)*.09),P.coral,ns,4.5);
  }
  for(const x of xs)for(let i=0;i<4;i++)g.data([x-23,ys[i]-15,46,30],P.blue,ns);
  const pts:Pt[]=[[1314,432],[1346,462],[1370,453],[1406,489],[1429,478],[1460,497],[1482,490],[1512,499],[1534,484],[1547,299],[1562,525],[1590,508],[1623,533],[1656,509],[1687,524]];
  g.path([[1302,297],[1302,579],[1712,579]],P.axis,2,ls,true);
  trace(g,pts.slice(0,9),1,P.lightCyan,ls,3.5);
  trace(g,pts.slice(8),on(b,'spike',27),P.coral,ls,4,5);
  // In the closing phrase the time rail gives its place to the side-by-side ablation.
  const reject=on(b,'reject'), keep=on(b,'ffn');
  if(end>0){
    g.glass([414,646,370,104],P.purple,end*mix(1,.18,reject));
    text(g,'Attention-head MoE',599,698,33,P.white,end*mix(1,.30,reject),'center','anchor');
    trace(g,[[419,749],[778,649]],reject,P.orange,end,3.4);
    g.line([824,698,1015,698],P.axis,2,end,true,true);
    g.glass([1051,646,377,104],P.green,end*focus(keep,.35));
    term(g,'仅前馈','FFN-only MoE',1239,698,32,P.white,end*focus(keep,.35),'center');
  }
};
