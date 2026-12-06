import {Clock,Stage,P,four,ink,input,sums,at,between,ease,on,outgoing,incoming,arrow,bracket,
  labelBox,socket,term,text,tile,type XY} from './bench';
import {gatherPresence,hops,reception,ring} from './ring';

export function question(g:Stage,b:Clock){
  term(g,'如何构造','All-Reduce?',177,130,67,1,'left');
  const all=on(b,'all',34), naive=on(b,'naive',48), cross=on(b,'choke',28);
  const pair=on(b,'chain',39),bound=on(b,'bound',36);
  // Show the specification on the right (not the route that achieves it).
  term(g,'输入','Gradients',484,295,36);
  term(g,'目标','Every rank',1430,295,36,.40+.60*on(b,'target',32),'center',P.lightCyan);
  for(const r of four){
    const y=390+r*101;
    labelBox(g,163,y,103,62,'R'+r,P.cyan,1,31);
    labelBox(g,1741,y,103,62,'R'+r,P.cyan,.50+.50*all,31);
    for(const j of four){
      tile(g,290+108*j,y,87,62,input(r,j),ink[j],.91,36);
      const x=1266+108*j,goal=on(b,'v'+j,16,-5);
      socket(g,x,y,87,62,.72*(1-goal));
      tile(g,x,y,87,62,sums[j],ink[j],goal,36);
    }
  }
  bracket(g,246,658,770,-15,P.lightCyan,on(b,'bytes',33));
  text(g,'M bytes / GPU',452,819,34,P.lightCyan,on(b,'bytes',33));
  // The naive bound grows linearly with W. Draw a line, not an exponential.
  arrow(g,[[1282,231],[1658,231]],P.axis,naive,2);
  arrow(g,[[1282,231],[1282,74]],P.axis,naive,2);
  term(g,'发送量','Sent',1248,95,25,naive,'right',P.coral);
  text(g,'W',1697,228,27,P.white,naive);
  g.tex('O(W \\cdot M)',1381,102,30,'formula',{color:P.coral,a:naive});
  const t=between(b,'naive','linear');
  const slope:XY[]=[[1304,213],at([1304,213],[1607,91],t)];
  g.path(slope,P.coral,3.4,naive,true);
  g.path([[1514,97],[1545,137]],P.coral,4,cross);
  g.path([[1516,137],[1543,97]],P.coral,4,cross);
  for(const x of [800,1055]){
    const light=x===800?pair:on(b,'two',39);
    socket(g,x,524,169,105,.37+.63*light,P.gold);
    text(g,'?',x,524,64,P.gold,.44+.56*light);
  }
  arrow(g,[[907,524],[946,524]],P.gold,.42+.58*pair,3);
  term(g,'每卡发送','Sent / GPU',930,652,29,bound,'center',P.lightCyan);
  g.tex('< 2M\\,?',930,715,50,'formula',{color:P.gold,a:bound});
  // y=836 is owned by story.ts; this pose also remains valid in its hold.
}

export function identity(g:Stage,b:Clock){
  term(g,'全归约','All-Reduce',179,130,54,1,'left');
  const rsTitle=on(b,'rs',19,-5),agTitle=on(b,'ag',19,-5),cost=on(b,'sent',30);
  const first=on(b,'rs0',38)*(1-on(b,'ag0',38)),second=on(b,'ag0',38)*(1-on(b,'total',38));
  text(g,'≡',731,130,56,P.gold,.33+.67*on(b,'identity'));
  for(const [cx,label,v,other] of [[973,'Reduce-Scatter',rsTitle,second],[1456,'All-Gather',agTitle,first]] as const){
    socket(g,cx,130,371,94,1-v,P.gold);
    text(g,'?',cx,130,56,P.gold,outgoing(v));
    g.glass([cx-185.5,83,371,94],P.gold,v*(1-.78*other));
    text(g,label,cx,130,45,P.white,incoming(v)*(1-.44*other));
  }
  text(g,'+',1215,130,47,P.gold,.42+.58*rsTitle);
  const rs=hops(b,'reduce',['rs0','rs1','rs2','rs3']);
  const ag=hops(b,'gather',['ag0','ag1','ag2','ag3']);
  const rounds=[...rs,...ag],sharded=rs[2].land;
  ring(g,503,492,192,rounds);
  g.tex('W - 1 = 3\\text{ hops}',503,226,31,'formula',{color:P.lightCyan,a:on(b,'rs2',28)});
  const sent=on(b,'total',27),chunk=on(b,'rs0',30);
  g.tex('W = 4',503,486,44,'formula',{color:P.white,a:outgoing(chunk)});
  g.tex('\\frac{M}{4}',503,465,42,'formula',{color:P.gold,a:incoming(chunk)*outgoing(sent)});
  term(g,'每跳','Per hop',503,544,25,incoming(chunk)*outgoing(sent));
  g.tex('\\frac{3M}{2}',503,465,42,'formula',{color:P.gold,a:incoming(sent)});
  g.tex('W = 4',503,544,30,'formula',{color:P.white,a:incoming(sent)});
  const X=(j:number)=>1046+159*j, Y=(r:number)=>308+108*r, w=129,h=65;
  for(const r of four){
    labelBox(g,885,Y(r),132,h,'Rank '+r,P.cyan,1,29);
    for(const j of four){
      const x=X(j),y=Y(r),hop=rs.find(h=>reception('reduce',h.n,r).col===j);
      const change=hop?.land??0;
      const keep=r===j?1:1-sharded;
      const copied=r===j?0:gatherPresence(r,j,ag);
      // Old and new digits never print on top of each other. A receive adds
      // the local summand in the first three hops, but only copies thereafter.
      socket(g,x,y,w,h,(1-keep)*(1-copied)*.70);
      g.data([x-w/2,y-h/2,w,h],ink[j],keep*(j===2?.96:.84));
      const fg=j===2?P.bg:P.white;
      text(g,String(input(r,j)),x,y,36,fg,keep*(1-ease(2*change)),'center','number');
      if(hop){
        text(g,String(reception('reduce',hop.n,r).value),x,y,36,fg,keep*ease(2*change-1),'center','number');
      }
      tile(g,x,y,w,h,sums[j],ink[j],copied,36);
    }
  }
  const a=on(b,'rs0',32);
  term(g,'发送分片','Chunks sent',500,746,31,a,'center',P.lightCyan);
  // Each tooth is one transmitted M/4 chunk, not a cumulative byte estimate.
  for(const [i,h] of rounds.entries()){
    const x=860+113*i+(i>=3?79:0),y=730,c=i<3?P.green:P.gold;
    g.rect([x,y,91,26],c,1.6,a*.80,true);
    if(h.land>0)g.data([x,y,91*h.land,26],c,a*.91);
  }
  const hook=Math.max(on(b,'rs3',24)*(1-on(b,'ag0',32)),on(b,'hook',28,-7));
  g.line([1239,730,1239,771],P.lightCyan,2.6,sharded,false,true,true);
  text(g,'ZeRO / FSDP',1239,696,29,P.lightCyan,hook);
  // Total bytes SENT. The exact expression depends on W; its ceiling does not.
  term(g,'每卡发送','Sent / GPU',488,835,33,cost,'center',P.lightCyan);
  g.tex('= 2\\,\\frac{W - 1}{W}\\cdot M',1058,832,38,'formula',{color:P.gold,a:on(b,'twice',22),write:on(b,'twice',48)});
  g.tex('< 2M',1511,832,50,'formula',{color:P.gold,a:on(b,'bound',32)});
}
