import cut from './cut.json';
import {Clock,Stage,P,four,ink,at,between,bracket,clamp,ease,mix,on,ramp,outgoing,incoming,
  CW,CH,X,Y,packedX,pointAlong,rank,slotHeads,socket,stream,term,text,tile,title,arrow,type XY} from './bench';

const leftIds =[0,1,2,3,4,5,6,8];
const rightIds=[9,10,11,12,13,15,17,92];
const wires=[[0,5],[0,1],[1,4],[1,7],[2,0],[2,6],[3,6],[3,1],[4,7],[4,2],[5,0],[5,3],
             [6,1],[6,5],[7,3],[7,2]];
export function networks(g:Stage,b:Clock){
  const manual=on(b,'manual',64), specify=on(b,'template',100), ordered=on(b,'align',94);
  const left=1-.84*specify, right=mix(.20,1,Math.max(.56*on(b,'history')*(1-manual),specify));
  const warning=on(b,'wait',30)*(1-specify);
  const row=(i:number)=>292+55*i;
  term(g,'点对点','Point-to-point',194,130,59,1,'left');
  term(g,'集合通信','Collectives',1060,130,59,1,'left',P.lightCyan);
  text(g,'send / recv',230,213,33,P.coral,left,'left');
  text(g,'1980s HPC',1673,201,32,P.lightCyan,on(b,'history',35),'right');
  // A particular send (3 → 17) and a waiting receive have identifiable ports.
  for(const [i,[s,d]] of wires.entries()){
    const pts:XY[]=[[322,row(s)],[374+17*(i%4),row(s)],[720-17*(i%5),row(d)],[812,row(d)]];
    const a=left*mix(.24,.85,manual);
    g.path(pts,P.coral,2.6,a,true);
    if(s===7&&d===3){
      // A receive waiting on rank 12 has no outbound packet from rank 8.
      g.rect([276,row(7)-18,36,36],P.coral,2,warning,true);
    }else{
      const call=s===3&&d===6?on(b,'send',96):on(b,'wire',150,7*i);
      stream(g,pts,call,P.coral,left,6);
    }
  }
  for(let i=0;i<8;i++){
    for(const [x,id,side] of [[294,leftIds[i],-1],[840,rightIds[i],1]]){
      g.glass([x-11,row(i)-11,22,22],P.coral,left);
      text(g,String(id),x+42*side,row(i),25,P.white,left,side<0?'right':'left','number');
    }
  }
  const warnGlow=.76+.24*Math.cos((b.frame-b.row.cues.fault)*Math.PI/40);
  term(g,'死锁','Deadlock',573,760,39,warning*warnGlow,'center',P.coral);
  // Same ranks on the right, but one routing rule orders all four streams.
  const lift=22*(1-on(b,'collective',60));
  g.rect([1047,244+lift,651,463],P.lightCyan,2.4,right,true);
  term(g,'全局模板','Collective template',1372,301+lift,37,right);
  for(const r of four){
    const y=374+87*r+lift,off=[68,-51,52,-69][r]*(1-ordered);
    const pts:XY[]=[[1170,y],[1250,y],[1465,y+off],[1576,y+off]];
    arrow(g,pts,r%2?P.green:P.lightCyan,right*.88,2.8);
    g.glass([1115,y-15,32,30],P.lightCyan,right);
    g.glass([1597,y+off-15,32,30],P.green,right);
    const u=between(b,'align','optimize');
    for(const j of four){
      const [x,py]=pointAlong(pts,.12+.12*j+.34*u);
      g.data([x-7,py-6,14,12],r%2?P.green:P.lightCyan,right*.93);
    }
  }
  term(g,'全局路由','Global routing pattern',1370,768,33,on(b,'template',38),'center',P.lightCyan);
}

export function coordinates(g:Stage,b:Clock){
  title(g,b,'设备坐标','World size & rank');
  const world=on(b,'world',40),ids=on(b,'rank',40),written=on(b,'four',16);
  // Stretch the brace over the actual participants before naming W = 4.
  const measured=between(b,'count','four'),bottom=mix(365,766,measured),mid=(274+bottom)/2;
  const hook=Math.min(46,(bottom-274)/5);
  const brace:XY[]=[[262,274],[250,276],[240,288],[238,301],[238,mid-hook],[234,mid-hook*.43],[222,mid-5],
    [210,mid],[222,mid+5],[234,mid+hook*.43],[238,mid+hook],[238,bottom-26],[240,bottom-14],[250,bottom-2],[262,bottom]];
  g.path(brace,P.gold,3,world,true);
  text(g,'W',179,mid,43,P.gold,world*outgoing(written),'right');
  text(g,'W = 4',179,mid,39,P.gold,incoming(written),'right');
  slotHeads(g,X,229,on(b,'terms'));
  for(const r of four){
    rank(g,r,.64+.36*Math.max(ids,on(b,'terms',35,12*r)));
    // Trace the four IDs in spoken order, then leave them all equally available.
    const focus=on(b,'r'+r,12)*(1-on(b,'rule',45));
    if(focus)g.rect([291,Y(r)-CH/2,192,CH],P.lightCyan,3,focus*.88);
    for(const j of four){
      const enter=ramp(b.frame,28+18*r+8*j,100+18*r+8*j);
      socket(g,X(j),Y(r),CW,CH,.25+.67*enter);
    }
  }
  term(g,'世界大小','World size',1655,124,34,world*outgoing(ids),'right',P.gold);
  text(g,'r ∈ {0, 1, 2, 3}',1655,124,38,P.lightCyan,incoming(ids),'right');
  const mark=on(b,'slice',38);
  bracket(g,X(0)-CW/2,X(3)+CW/2,795,-12,P.cyan,mark);
  term(g,'张量槽','Tensor slots',1056,837,28,mark,'center',P.lightCyan);
}

export function broadcast(g:Stage,b:Clock){
  title(g,b,'广播','Broadcast');
  const apply=on(b,'execute',96),arrive=on(b,'every',54);
  const checkpoint=on(b,'startup',32);
  const configurable=on(b,'any',22)*(1-on(b,'tensor',22,-22));
  text(g,'src = 0',1620,124,42,P.gold,outgoing(checkpoint)*outgoing(configurable),'right');
  text(g,'src ∈ {0, 1, 2, 3}',1620,124,38,P.gold,incoming(configurable),'right');
  text(g,'Checkpoint init',1662,106,38,P.white,incoming(checkpoint),'right','anchor');
  if(g.bilingual)text(g,'开局权重分发',1662,157,26,P.gloss,incoming(checkpoint),'right','gloss');
  term(g,'源节点','Root rank',386,233,28,on(b,'root',35),'center',P.gold);
  // The three copies leave above the source. Higher channels go to farther
  // ranks; no line ever traverses a digit or another receiving row.
  for(const r of [1,2,3]){
    const x=X(3)+22*r-50,outer=1580+45*r,ceiling=255-21*r;
    const path:XY[]=[[x,Y(0)-CH/2-20],[x,ceiling],[outer,ceiling],[outer,Y(r)],[X(3)+CW/2+24,Y(r)]];
    arrow(g,path,P.gold,.58*on(b,'execute',25)*(1-.60*arrive),2.4);
    stream(g,path,apply,P.gold,1,8);
  }
  for(const r of four){
    rank(g,r,r===0?1:.56+.44*arrive);
    for(const j of four){
      const reading=on(b,'tensor',23)*(1-on(b,'execute',22));
      const spoken=on(b,['zero','one','two','three'][j],14,-5);
      const a=r===0?1-.72*reading*(1-spoken):arrive;
      if(r)socket(g,X(j),Y(r),CW,CH,(1-a)*.85);
      tile(g,X(j),Y(r),CW,CH,j,P.gold,a);
    }
  }
  const note=on(b,'copies',36);
  bracket(g,X(0)-CW/2,X(3)+CW/2,801,-12,P.gold,note);
  g.tex('x[r] = x[0]',(X(0)+X(3))/2,845,32,'formula',{color:P.gold,a:note});
}

const shardNames=['keep','one','two','three'] as const;
const dealScore=cut.scenes.find(s=>s.id==='scatter_slicing_across_ranks')!.cues as
  Record<'partition'|(typeof shardNames)[number],number>;
const splitLength=68, flight=140;
// Read the *same* animation in reverse, retiming the three phrases to the
// words of Gather. Even the opening of the contiguous vector is reversible.
function rewind(b:Clock){
  const source=[dealScore.three,dealScore.one-flight,dealScore.partition+splitLength,dealScore.partition];
  const local=['pull','concat','order','full'].map(k=>b.row.cues[k]);
  for(let i=1;i<local.length;i++)if(b.frame<=local[i])
    return mix(source[i-1],source[i],clamp((b.frame-local[i-1])/(local[i]-local[i-1])));
  return source[3];
}
function deal(g:Stage,b:Clock,back:boolean){
  title(g,b,back?'收集':'散播',back?'Gather':'Scatter');
  text(g,back?'dst = 0':'src = 0',1640,124,42,P.lightCyan,1,'right');
  const release=back?1-on(b,'alone',45):on(b,'partition',48);
  const f=back?rewind(b):b.frame,unpack=ramp(f,dealScore.partition,dealScore.partition+splitLength);
  for(const r of four)rank(g,r,r===0?1:back?.18+.82*release:1);
  for(const j of four){
    // First open the strip into parallel lanes; only then deal. Neighbouring
    // chips no longer clip one another as their staggered flights cross a row.
    const from:XY=[mix(packedX(j),X(j)-16*j,unpack),Y(0)],to:XY=[X(j),Y(j)];
    const arrival=dealScore[shardNames[j]];
    const u=j?ramp(f,arrival-flight,arrival):0;
    const pos=at(from,to,u);
    if(j){
      const pad=CH/2+20,y1=Y(0)+pad,y2=Y(j)-pad;
      const line=(y:number):XY=>at(from,to,(y-Y(0))/(Y(j)-Y(0)));
      // The empty outlines mark only these two sockets; the middle is a
      // travel lane. A socket withdraws while its tile is close to the edge.
      const nearFrom=ease((pos[1]-Y(0)-CH-20)/24),nearTo=ease((Y(j)-pos[1]-CH-20)/24);
      socket(g,...from,CW,CH,nearFrom*.40);
      socket(g,...to,CW,CH,nearTo*(back?.40:.65));
      for(const [lo,hi] of [[y1,Math.min(y2,pos[1]-pad)],[Math.max(y1,pos[1]+pad),y2]])
        if(hi>lo)g.path([line(lo),line(hi)],ink[j],2,.48*release,true,true);
    }
    tile(g,...pos,CW,CH,j,ink[j]);
    if(back){
      // The narrator names four separate owners before calling Gather.
      const named=on(b,'v'+j,15,-4)*(1-on(b,'call',30));
      g.rect([pos[0]-CW/2,pos[1]-CH/2,CW,CH],P.white,3,named);
    }else if(j===0){
      const kept=on(b,'keep',20)*(1-on(b,'one',24));
      g.rect([pos[0]-CW/2,pos[1]-CH/2,CW,CH],P.white,3,kept);
    }
  }
  const brace=back?on(b,'order',50):1-on(b,'partition',45);
  bracket(g,packedX(0)-CW/2,packedX(3)+CW/2,240,13,back?P.green:P.lightCyan,brace);
  text(g,back?'[0, 1, 2, 3]':'x[0 : 4]',(packedX(0)+packedX(3))/2,196,30,back?P.green:P.lightCyan,brace);
  if(back){
    const joining=on(b,'concat',45);
    term(g,'逆运算','Inverse of Scatter',1022,824,33,on(b,'inverse',27)*outgoing(joining),'center',P.lightCyan);
    term(g,'按秩拼接','Concatenate in rank order',1022,824,33,incoming(joining),'center',P.green);
  }else{
    const local=on(b,'local',32);
    term(g,'分片归属','Shard r → Rank r',1022,824,34,on(b,'deal',45)*outgoing(local),'center',P.lightCyan);
    term(g,'局部输入','Local shard input',1022,824,34,incoming(local),'center',P.lightCyan);
  }
}
export const scatter=(g:Stage,b:Clock)=>deal(g,b,false);
export const gather=(g:Stage,b:Clock)=>deal(g,b,true);
