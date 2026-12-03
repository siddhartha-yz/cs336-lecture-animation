import {Clock,Stage,P,four,ink,on,arrow,labelBox,stream,term,text,tile,title,type XY} from './bench';

export function lexicon(g:Stage,b:Clock){
  title(g,b,'集合通信','Collective algebra');
  const y=[291,467,643],accent=[P.green,P.cyan,P.gold] as const;
  const dist=on(b,'scatter',32),all=on(b,'all',32),end=on(b,'example',40);
  const intro=1-on(b,'reduce',36);
  const active=[Math.max(1-dist,end),Math.max(intro,dist*(1-all),end),Math.max(intro,all,end)];
  const a=active.map(v=>.23+.77*v);
  for(let i=0;i<3;i++)g.glass([250,y[i]-68,1420,136],accent[i],a[i]);
  term(g,'归约','Reduce',303,y[0],43,a[0],'left');
  text(g,'⊕',692,y[0],54,P.white,a[0]);
  text(g,'sum / min / max',961,y[0],36,P.white,a[0]);
  for(const j of four){
    const x=1188+54*j;tile(g,x,y[0],41,40,j,ink[j],a[0],26);
  }
  arrow(g,[[1401,y[0]],[1482,y[0]]],P.green,a[0],3);
  tile(g,1560,y[0],74,54,6,P.green,a[0]*on(b,'sum',25),32);

  term(g,'分发','Scatter / Broadcast',303,y[1]-28,35,a[1],'left');
  term(g,'收集','Gather',303,y[1]+29,31,a[1],'left');
  // Endpoints stay put: one packed vector on the left, four owners on the
  // right. Broadcast fills every mini-row; Gather reverses the sliced case.
  const copies=on(b,'broadcast',28)*(1-on(b,'gather',32,-32));
  for(const j of four)tile(g,883+40*j,y[1],40,40,j,ink[j],a[1],25);
  for(const r of four)for(const j of four){
    const alpha=a[1]*(r===j?1:copies);
    g.data([1434+33*j,y[1]-42+24*r,29,13],ink[j],alpha*.92);
  }
  const go:XY[]=[[1068,y[1]-19],[1371,y[1]-19]],back:XY[]=[[1371,y[1]+19],[1068,y[1]+19]];
  arrow(g,go,P.cyan,a[1],2.8);
  arrow(g,back,P.cyan,a[1],2.8);
  stream(g,go,on(b,'out',52),P.white,a[1]);
  stream(g,back,on(b,'inward',64),P.white,a[1]);
  // A gathered output is one vector, while All- specifies four destinations.
  term(g,'全员','All-',303,y[2],43,a[2],'left');
  text(g,'Destination = every rank',918,y[2],40,P.white,a[2]);
  for(const j of four){
    const x=1246+101*j,bright=on(b,'every',31,10*j);
    labelBox(g,x,y[2],76,54,'R'+j,P.gold,a[2]*(.32+.68*bright),29);
  }
  const next=on(b,'next',40);
  arrow(g,[[1007,815],[1204,815]],P.lightCyan,next,2.7);
  term(g,'第三幕','NCCL & PyTorch',1438,815,34,on(b,'nccl',30),'center',P.lightCyan);
}
