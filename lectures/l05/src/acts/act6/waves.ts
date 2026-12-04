import {P,clamp,ease,mix,math,term,mesh,filledCells,bracket,on,between,phase,
  type Stage,type Bounds,type Painter} from './ink';
import {graph,allBands} from './throughput';

const SMS=108, cols=18, rows=SMS/cols;
const grid=(n:number)=>[Math.ceil(n/256),Math.ceil(n/128)] as const;
const [r0,c0]=grid(1792), [r1,c1]=grid(1793);
const before=r0*c0, after=r1*c1, tail=after-SMS, idle=SMS-tail, slices=SMS/tail;
const qDie:Bounds=[560,621,840,136],one:Bounds=[492,223,532,155],
  two:Bounds=[492,521,532,155], late:Bounds=[1163,521,532,155];
function slot([x,y,w,h]:Bounds,i:number):Bounds{
  const dx=w/cols,dy=h/rows;
  // Column major: twelve live SMs take exactly two columns, not two whole rows.
  return [x+Math.floor(i/rows)*dx+2,y+(i%rows)*dy+2,dx-4,dy-4];
}
function die(g:Stage,box:Bounds,used:number,load:number,ink:string,a=1) {
  for(let i=0;i<SMS;i++){
    const r=slot(box,i),lit=clamp(used*load-i);
    g.rect(r,P.white,1.25,a*.41*(1-lit),true);
    if(lit)g.data(r,ink,lit*a);
  }
}
function tilePlan(g:Stage,x:number,y:number,n:number,a:number,build:number,count:number,heading=a){
  const [rs,cs]=grid(n),dx=15,dy=30;
  const col=n===1792?P.cyan:P.coral;
  math(g,'N = '+n,x,y-42,36,P.white,heading);
  mesh(g,[x,y,cs*dx,rs*dy],cs,rs,col,a*.55);
  filledCells(g,[x,y,cs*dx,rs*dy],cs,rs,(r,c)=>
    [r<r0&&c<c0?P.cyan:P.coral,a*.87*clamp(build*(rs*cs)-c*rs-r)],2.5);
  math(g,rs+' × '+cs+' = '+(rs*cs),x,y+rs*dy+44,39,col,count);
}

export const puzzle:Painter=(g,b)=>{
  const zoom=between(b,'zoom','highN'),out=clamp((zoom-.64)/.36);
  graph(g,{zoom,weights:allBands,cliffs:on(b,'saw',36),legend:1,
    wideText:1-phase(b,'zoom',24,-24),localText:on(b,'highN',24)});
  math(g,'1792',1243,95,43,P.coral,on(b,'lowN'));
  math(g,'→ 1793',1366,95,43,P.coral,on(b,'highN'));
  term(g,'输出分块','Output tiles',214,104,34,out);
  math(g,'256 × 128',214,161,34,P.lightCyan,on(b,'tile'));
  tilePlan(g,240,268,1792,on(b,'low'),between(b,'grid0','count0'),on(b,'count0'));
  tilePlan(g,615,268,1793,on(b,'high'),between(b,'grid1','count1'),on(b,'count1'));
  die(g,qDie,0,0,P.green,out);
  const sm=on(b,'sm'),ask=on(b,'ask');
  math(g,'A100',241,648,46,P.white,sm);
  math(g,'108 SM',241,718,52,P.lightCyan,sm);
  math(g,'?',1558,684,114,P.gold,ask,'center');
  // The centre below the slot array is reserved for story.ts's post-speech arc.
};

export const reveal:Painter=(g,b)=>{
  // Keep the two measured tile counts at the cut. Dimming 218 tiles in the
  // story's 26-frame dissolve would pulse; withdraw them before moving the die.
  const retain=1-ease((b.frame-8)/67);
  if(retain>0){
    tilePlan(g,240,268,1792,retain,1,0,0);
    tilePlan(g,615,268,1793,retain,1,0,0);
  }
  const move=ease((b.frame-72)/81), moving=qDie.map((v,i)=>mix(v,one[i],move)) as Bounds;
  const n0=on(b,'low'),n1=on(b,'high'),done=on(b,'done'),second=on(b,'second');
  const appear=ease((b.frame-28)/45);
  term(g,'执行波次','Waves',211,102,36,appear);
  math(g,'A100   ·   108 SM',1698,102,36,P.lightCyan,appear,'right');
  math(g,'Wave 1',one[0],163,35,P.white,move);
  math(g,'Wave 2',late[0],163,35,P.white,second);
  math(g,'1792',210,263,53,P.white,n0);
  math(g,'7 × 14',210,335,36,P.cyan,n0);
  die(g,moving,before,on(b,'tiles',61),P.green);
  math(g,'98 / 108',one[0],425,34,P.green,on(b,'tiles'));
  math(g,'1 wave',late[0],292,63,P.green,done);
  math(g,'N',213,174,29,P.lightCyan,move);
  math(g,'1793',210,562,53,P.white,n1);
  math(g,'8 × 15',210,637,36,P.coral,n1);
  die(g,two,SMS,on(b,'full',56),P.green,(.2+.8*n1)*move);
  const tailStart=g.items.length;
  die(g,late,tail,on(b,'twelve',34),P.orange,(.17+.83*n1)*move);
  const tailEnd=g.items.length;
  math(g,'108 / 108',two[0],723,34,P.green,on(b,'full'));
  math(g,tail+' busy',late[0],723,34,P.orange,second);
  const quiet=on(b,'idle',20);
  math(g,idle+' idle   ≈ 89%',late[0]+late[2],723,35,P.coral,quiet,'right');
  // Shared time scale, not a new array of SMs: each column lasts one full wave.
  g.line([one[0],788,late[0]+late[2],788],P.axis,1.7,appear,false,true);
  g.line([one[0],778,one[0],798],P.white,1.6,appear);
  g.line([1085,778,1085,798],P.white,1.6,appear);
  g.line([1695,778,1695,798],P.white,1.6,appear);
  term(g,'用时','Elapsed',210,788,28,appear);
  math(g,'0',492,841,26,P.white,appear,'center');
  math(g,'1 wave',1085,841,26,P.white,done,'center');
  math(g,'2 waves',1695,841,26,P.white,on(b,'overflow'),'center');
  math(g,'109 blocks → 107 idle SMs',late[0],450,27,P.white,on(b,'other')*(1-on(b,'name')));
  // Hand the unchanged 12 orange slots, rather than three ghost dies, to Stream-K.
  if(b.remaining<62)g.items.forEach((m,i)=>{
    if((i<tailStart||i>=tailEnd)&&m.kind!=='text')m.a*=ease((b.remaining-2)/60);
  });
};

export const balance:Painter=(g,b)=>{
  const sx=238,sy=239,sw=543,sh=331,dy=sh/tail,dx=sw/slices;
  const dest:Bounds=[1030,239,652,331];
  const slice=on(b,'slice',75),wave=on(b,'share',89),end=on(b,'even',25);
  term(g,'尾部工作','Tail tiles',sx,112,36);
  math(g,'12 × K',sx,185,40,P.orange);
  math(g,'A100   ·   108 SM',dest[0],161,39,P.lightCyan);
  math(g,'H100: 132 SM',1682,705,28,P.white,on(b,'sm')*(1-on(b,'slice')),'right');

  // Each output tile is a strip of K iterations. Splitting never creates work:
  // 12 strips of length K become 108 short ranges; partials of the same tile add.
  for(let t=0;t<tail;t++){
    const yy=sy+t*dy;
    g.rect([sx,yy,sw,dy-5],P.orange,1.4,.29,true);
    g.data([sx,yy,sw,dy-5],P.orange,.86*(1-slice));
  }
  const moved=ease((b.frame-26)/98), carried=late.map((v,k)=>mix(v,dest[k],moved)) as Bounds;
  die(g,carried,tail,1-wave,P.orange);
  for(let i=0;i<SMS;i++){
    const r=Math.floor(i/slices),c=i%slices;
    const t=ease(clamp((wave*1.40-(r+c*.4)/42)));
    const [xx,yy,ww,hh]=slot(dest,i);
    // Distance travelled by a piece is not elapsed kernel time. In the final
    // die, each green slot owns K/9; the bracket below compares the work lengths.
    const from:Bounds=[sx+c*dx+1.6,sy+r*dy,dx-3.2,dy-5];
    const box=from.map((v,k)=>mix(v,[xx,yy,ww,hh][k],t)) as Bounds;
    g.data(box,t>.65?P.green:(r===0?P.gold:P.orange),slice*.92);
  }
  bracket(g,sx,sx+sw,600,P.orange);
  math(g,'K',sx+sw/2,646,35,P.orange,1,'center');
  math(g,'Br × Bc',sx,746,34,P.white,on(b,'small')*(1-phase(b,'split',13,-14)));
  // Inspect one output separately: nine pieces belong to ONE accumulator.
  const reduce=on(b,'split');
  for(let j=0;j<slices;j++)g.data([sx+j*31,720,25,26],P.gold,reduce);
  bracket(g,sx,sx+8*31+25,761,P.gold,reduce);
  math(g,'Σ',sx+322,737,40,P.gold,reduce,'center');
  g.line([sx+363,737,sx+410,737],P.green,2.2,reduce,true);
  g.glass([sx+436,701,100,72],P.green,reduce);
  math(g,'C₀₀',sx+486,737,32,P.white,reduce,'center');
  term(g,'归约','Split-K',sx,822,29,on(b,'split'),'left',P.gold);
  term(g,'持久调度','Stream-K',dest[0],822,29,on(b,'stream'),'left',P.green);
  const bx=dest[0],by=621,width=dest[2];
  const rail=ease((b.frame-82)/29);
  g.rect([bx,by,width,20],P.axis,1.6,rail,true);
  g.data([bx,by,width*mix(1,1/slices,wave),20],wave>.55?P.green:P.orange,rail);
  term(g,'每核工作量','Work / SM',bx,704,28,(1-phase(b,'even',16,-17))*rail);
  math(g,'12 K / 108 = K / 9',bx,704,40,P.green,end);
};
