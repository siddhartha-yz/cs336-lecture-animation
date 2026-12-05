import {Stage, Clock, P, on, mix, text, anchor, lines, page, type Point} from './ink';

export function seam(g: Stage,b: Clock) {
  const scan=on(b,'slide',92), shared=on(b,'same'), cut=on(b,'rip',102);
  const close=on(b,'scar',87), next=on(b,'near',94);
  anchor(g,'C4 连续 3 句匹配 · C4 Exact 3-Sentence Spans',680,161,34);
  const left=258, right=830, top=220, w=441;
  for(const [x,name] of [[left,'Document A'],[right,'Document B']] as const){
    page(g,x,top,w,482,P.lightCyan);
    text(g,name,x+w/2,275,38,P.white);
    const second=x===right, inner=x+50;
    lines(g,inner,341,w-100,0,second?[.73]:[.91],P.lightCyan);
    const rows=[.91,.73,.86];
    rows.forEach((length,i)=>{
      const a=second?1-cut:1;
      const dx=second?78*cut:0;
      g.line([inner+dx,417+i*54,inner+dx+(w-100)*length,417+i*54],P.orange,5.5,a);
    });
    const y=mix(358,383,scan);
    g.rect([x+28,y,w-56,174],P.orange,2.4,second?(1-cut)*mix(.47,1,shared):.88,true);
    const bottom=mix(605,414,second?close:0);
    lines(g,inner,bottom,w-100,24,second?[.85,.61]:[.70,.93],P.lightCyan);
  }
  // Pivot and two blades close around the second copy; the seam stays at the join.
  const pivot:Point=[1237,mix(475,377,close)];
  const spread=mix(35,7,cut);
  const scissors=on(b,'same')*(1-close);
  for(const sign of [-1,1]){
    g.line([pivot[0]-115,pivot[1]+sign*spread,pivot[0]+39,pivot[1]-sign*spread*.48],P.white,4,scissors);
    const cx=pivot[0]+52, cy=pivot[1]-sign*(spread*.48+7);
    const loop=Array.from({length:23},(_,i):Point=>[
      cx+13*Math.cos(Math.PI*i/11),cy+10*Math.sin(Math.PI*i/11)]);
    g.path(loop,P.gold,3,scissors);
  }
  g.dot(...pivot,5,P.gold,scissors);
  const crack:Point[]=Array.from({length:17},(_,i)=>[right+40+i*22,378+(i%2?7:-5)]);
  g.path(crack,P.orange,3.5,close,true);
  anchor(g,'中段删除留下断层 · Broken Document Flow',1036,771,31);
  const x=1507;
  page(g,x-101,295,124,161,P.lightCyan,mix(.61,1,next));
  page(g,x-11,376,124,161,P.gold,mix(.61,1,next));
  lines(g,x-80,350,71,19,[.95,.70,.83],P.lightCyan);
  lines(g,x+10,431,71,19,[.95,.77,.83],P.gold);
  text(g,'Jaccard',x,605,40,P.gold,mix(.46,1,next));
  text(g,'+ MinHash',x,662,40,P.gold,mix(.46,1,next));
  anchor(g,'整篇近似查重 · Near-Duplicate Docs',1507,206,26);
}
