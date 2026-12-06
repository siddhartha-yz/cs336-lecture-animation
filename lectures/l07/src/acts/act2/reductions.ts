import {Clock,Stage,P,four,ink,input,sums,between,ease,mix,on,ramp,outgoing,incoming,arrow,bracket,
  labelBox,rank,slotHeads,socket,stream,term,text,tile,title,CW,CH,X,Y,type XY} from './bench';
import {gatherPresence,hops,ring} from './ring';

export function reduce(g:Stage,b:Clock){
  title(g,b,'归约','Reduce');
  const stack=between(b,'same','op'), op=on(b,'op',45), result=on(b,'six',14),comp=on(b,'compare',66);
  text(g,'dst = 0',1650,124,42,P.green,1,'right');
  const middle=517;
  g.path([[826,263],[1055,406],[1150,406]],P.gold,3,op,true);
  g.path([[826,771],[1055,628],[1150,628]],P.gold,3,op,true);
  text(g,'⊕',1102,middle,77,P.gold,op);
  for(const [j,name] of ['SUM','MIN','MAX'].entries()){
    const key=['sum','min','max'][j];
    const glow=j===0?Math.max(on(b,key,12)*(1-on(b,'min',12)),on(b,'fold',18)):
      on(b,key,12)*(1-on(b,j===1?'max':'root',18));
    text(g,name,927+111*j,255,28,P.gold,op*(.42+.58*glow));
  }
  for(const r of four){
    rank(g,r,r===0?1:1-.82*result);
    const sy=466+34*r;
    const route:XY[]=[[767,Y(r)],[826,Y(r)],[979,sy],[1023,sy]];
    g.path(route,ink[r],2.4,op*(1-.66*result),true);
    const key='v'+r;
    const send=ramp(b.frame,b.row.cues[key]-32,b.row.cues[key]+22);
    stream(g,route,send,ink[r],1,8);
    const a=1-.82*on(b,'six',38,-18);
    tile(g,mix(X(r),666,stack),Y(r),mix(CW,148,stack),CH,r,ink[r],a);
  }
  const out:XY[]=[[1183,middle],[1460,middle],[1460,Y(0)+CH/2+22]];
  arrow(g,out,P.green,.78*op,2.6);
  stream(g,out,ramp(b.frame,b.row.cues.v3-12,b.row.cues.six),P.green,1,8);
  socket(g,1460,Y(0),174,CH,(.42+.38*op)*(1-result),P.green);
  tile(g,1460,Y(0),174,CH,6,P.green,result,47);
  text(g,'Rank 0',1460,233,32,P.green,.52+.48*op);
  // A second possible operator, not a second output of this Reduce call.
  const cat=on(b,'concat',33);
  term(g,'拼接','Concat',1460,605,32,comp,'center',P.lightCyan);
  for(const j of four)tile(g,1352+72*j,682,72,54,j,ink[j],cat,29);
  const laws=op*(1-on(b,'fold',32,-32));
  g.tex('(a \\oplus b) \\oplus c = a \\oplus (b \\oplus c)',738,823,34,'formula',{color:P.gold,a:laws,write:laws});
  g.tex('a \\oplus b = b \\oplus a',1402,823,34,'formula',{color:P.gold,a:laws,write:laws});
  const xs=[643,736,829,922];
  for(const j of four){
    const show=on(b,'v'+j,15);
    text(g,String(j),xs[j],824,46,ink[j],show);
    if(j)text(g,'+',xs[j]-47,824,39,P.white,show);
  }
  text(g,'= 6',1049,824,49,P.green,result);
}

export function allGather(g:Stage,b:Clock){
  title(g,b,'全收集','All-Gather');
  const cx=(j:number)=>519+160*j;
  const rounds=hops(b,'gather',['h0','h1','h2','h3']);
  const prefix=on(b,'prefix'),root=on(b,'root',22)*(1-on(b,'shards',30));
  const shards=on(b,'shards',27),restored=on(b,'reconstruct',38);
  term(g,'全员','Every rank',1680,124,37,prefix,'right',P.gold);
  for(const r of four){
    labelBox(g,296,Y(r),163,CH,'Rank '+r,P.cyan,1-.82*root*(r?1:0),32);
    for(const j of four){
      const keep=gatherPresence(r,j,rounds);
      const a=keep || (r===0?root:0);
      socket(g,cx(j),Y(r),136,CH,(1-a)*.80);
      tile(g,cx(j),Y(r),136,CH,sums[j],ink[j],a,42);
      if(j===r){
        const k=['six','ten','fourteen','eighteen'][j];
        const shine=on(b,k,10)*(1-on(b,'h0',24));
        g.rect([cx(j)-68,Y(r)-CH/2,136,CH],P.white,3,shine);
      }
    }
  }
  ring(g,1443,520,187,rounds,.24+.44*on(b,'name',42)+.32*Math.max(prefix,shards));
  text(g,'All',1443,499,65,P.gold,prefix);
  text(g,'r = 0 … 3',1443,569,27,P.white,prefix);
  term(g,'局部分片','Shards',765,219,32,1-on(b,'h0',36),'center',P.lightCyan);
  term(g,'全量张量','Full tensor',765,219,32,on(b,'h3',32),'center',P.lightCyan);
  bracket(g,cx(0)-68,cx(3)+68,796,-12,P.lightCyan,on(b,'weights',34));
  term(g,'还原权重','Reconstruct weights',760,839,30,restored,'center',P.lightCyan);
}

export function reduceScatter(g:Stage,b:Clock){
  title(g,b,'归约散播','Reduce-Scatter');
  const deal=on(b,'deal',58,-64), grad=on(b,'gradient',24);
  text(g,'Σ  →  shard',1662,124,38,P.gold,on(b,'fuse',29)*outgoing(grad),'right');
  term(g,'梯度分片','Gradient shard',1694,124,33,incoming(grad),'right',P.lightCyan);
  slotHeads(g,X,229,on(b,'trace',36));
  for(const r of four)rank(g,r);
  for(const j of four){
    const x=X(j), val='s'+j, dest='d'+j;
    const scan=ramp(b.frame,b.row.cues.scan+12*j,b.row.cues[val]);
    const beam=on(b,'scan',24,12*j)*(1-deal);
    const y=mix(Y(0)-CH/2-17,Y(3)+CH/2+16,scan);
    const edge=x+CW/2+23;
    g.line([edge,Y(0)-CH/2-17,edge,y],ink[j],3,beam);
    g.dot(edge,y,4,ink[j],beam);
    for(const r of four){
      const reading=on(b,'trace',31)*(1-on(b,'scan',30));
      const emphasis=1-.81*reading*(1-on(b,'r'+r,23));
      const a=emphasis*(1-deal);
      tile(g,x,Y(r),CW,CH,input(r,j),ink[j],a,40);
    }
    // Collect the column at its foot, then move that *same* sum into
    // rank j. The input clears before a result passes through its lane.
    const sum=on(b,val,12,-5),start=b.row.cues.deal+9*j;
    const t=ramp(b.frame,start,b.row.cues[dest]);
    const foot=833,h=mix(58,CH,t);
    const movingY=mix(foot,Y(j),t);
    if(sum<1){
      socket(g,x,foot,CW,58,(1-sum)*beam*.82,ink[j]);
      // The socket is an accumulator until the spoken final sum becomes a
      // movable shard. Prefixes come from the same four input cells.
      let prefix=0;
      for(const r of [0,1,2]){
        prefix+=input(r,j);
        const enter=ease((y-Y(r)+14)/28);
        const leave=r===2?sum:ease((y-Y(r+1)+14)/28);
        text(g,'Σ = '+prefix,x,foot,29,ink[j],beam*incoming(enter)*outgoing(leave));
      }
    }
    const distance=Math.abs(movingY-Y(j));
    socket(g,x,Y(j),CW,CH,deal*ease((distance-CH-19)/30)*.78,ink[j]);
    tile(g,x,movingY,CW,h,sums[j],ink[j],incoming(sum),39);
  }
}
