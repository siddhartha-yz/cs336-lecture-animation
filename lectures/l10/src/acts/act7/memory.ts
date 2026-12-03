import {Stage, P, before, bracket, clamp, ease, ink, mix, move, on, term, tile, trace,
  type Painter, type Point} from './drawing';

// The same increasing physical-address ruler underlies the reservation, holes and page tables.
export const memoryLeft = 228, pageWidth = 162, memoryRight = memoryLeft + 9*pageWidth;
export const memoryTop = 586, memoryHeight = 82, rulerY = 705;
export const pageLeft = (index: number) => memoryLeft + index*pageWidth;
export const pagePort = (index: number): Point => [pageLeft(index)+pageWidth/2,memoryTop-5];

export function ruler(g: Stage, a = 1, numbered = false) {
  g.line([memoryLeft,rulerY,memoryRight+22,rulerY],P.axis,1.6,a,true,true);
  for(let i=0;i<=9;i++) {
    const x=pageLeft(i);
    g.line([x,rulerY-7,x,rulerY+9],P.axis,1.5,a);
    if(numbered && i<9) ink(g,'P'+i,x+pageWidth/2,rulerY+45,29,a);
  }
  ink(g,'physical address',memoryRight+12,rulerY+(numbered?105:56),30,a,P.white,'right');
}

function hatch(g: Stage, x: number, y: number, w: number, h: number, color: string, a: number) {
  // Clip each stroke to the interior; memory outside the reservation stays black.
  for(let d=0;d<w+h;d+=22) {
    const l=Math.max(0,d-h), r=Math.min(w,d);
    if(r>l) g.line([x+l,y+h-(d-l),x+r,y+h-(d-r)],color,1.8,a,false,true);
  }
}

export const reserve: Painter = (g,b) => {
  const x=pageLeft(1), end=pageLeft(7.5), width=end-x;
  const max=on(b,'limit'), reserve=on(b,'reserve',44), inside=on(b,'unused',32);
  const writing=move(b,'reserve','early'), used=width*mix(.13,.43,writing);
  ruler(g);
  tile(g,[245,222,192,80],'KV',P.cyan,1,42);
  ink(g,'request',245,175,31,1,P.lightCyan,'left');
  const toMemory: Point[] = [[341,302],[341,538],[x+used,538],[x+used,560]];
  const link = on(b,'where')*before(b,'other');
  g.path(toMemory,P.blue,1.7,link*.55,true);
  trace(g,toMemory,move(b,'growing','maximum'),P.cyan,link);

  // Braces measure the address interval. The scale has no invented stop position.
  const reserveEnd=mix(x+8,end,move(b,'maximum','positions'));
  bracket(g,x,reserveEnd,431,17,P.gold,on(b,'maximum'));
  ink(g,'1024',x+width/2,370,56,max,P.gold);
  const unit=on(b,'positions');
  ink(g,'token positions',x+width/2,487,29,unit);
  const stop=x+used;
  g.rect([x,memoryTop,width,memoryHeight],P.gold,2.5,reserve,true);
  for(let i=0;i<24;i++) {
    const dx=width/24, occupied=clamp((used-i*dx)/(dx-3));
    g.data([x+3+i*dx,memoryTop+7,(dx-5)*occupied,memoryHeight-14],
      P.cyan,.88*reserve*ease(occupied/.16));
  }
  g.line([stop,memoryTop-13,stop,memoryTop+memoryHeight+12],P.lightCyan,2.4,reserve,false,true);
  hatch(g,stop+4,memoryTop+5,end-stop-9,memoryHeight-10,P.coral,.85*inside);
  term(g,'预留区','Reservation',184,99,b.intro()*before(b,'internal'));
  term(g,'内部碎片','Internal fragmentation',184,99,on(b,'internal')*b.exit());
  const other=on(b,'other'), barrier=on(b,'held');
  const start=pageLeft(8.1);
  tile(g,[start-79,226,158,74],'KV',P.purple,other);
  const turn: Point[] = [[start,300],[start,534],[end+12,534]];
  g.path(turn,P.purple,2,other,true,true);
  trace(g,turn,move(b,'other','held'),P.purple,other);
  g.line([end+5,512,end+5,555],P.coral,3,barrier,false,true);
  bracket(g,stop+4,end-4,802,-12,P.coral,on(b,'inside'));
};

const freed=[1,3,7];
const allocColors=[P.purple,P.green,P.blue,P.magenta,P.purple,P.purple,P.blue,P.lightCyan,P.green];

export const fragmentation: Painter = (g,b) => {
  const release=move(b,'release','gaps'), demand=on(b,'large',25);
  const fromFirst=move(b,'large','device'), fromSecond=move(b,'next','region');
  const target=pageLeft(1+2*fromFirst+4*fromSecond);
  const request=1.92*pageWidth;
  const mapped=on(b,'paging');
  ruler(g);
  term(g,'空隙','Free gap',184,99,b.intro()*before(b,'external'));
  term(g,'外部碎片','External fragmentation',184,99,on(b,'external')*b.exit());
  const blocks: [number,number][] =
    [[0,1],[1,1],[2,1],[3,1],[4,2],[6,1],[7,1],[8,1]];
  for(const [slot,len] of blocks) {
    const rank=freed.indexOf(slot);
    const freedAmount=rank<0?0:ease(release*1.6-rank*.30);
    const x=pageLeft(slot);
    g.data([x+3,memoryTop+3,pageWidth*len-6,memoryHeight-6],allocColors[slot],.87*(1-freedAmount));
    if(rank>=0) {
      const cx=x+pageWidth/2, owners=ease((b.frame-24)/32)*before(b,'large',44);
      tile(g,[cx-70,226,140,70],['A','B','C'][rank],allocColors[slot],owners,33);
      const route: Point[]=[[cx,memoryTop-8],[cx,305]];
      g.path(route,allocColors[slot],1.6,owners*mix(.6,.18,freedAmount),true,true);
      trace(g,route,freedAmount,allocColors[slot],owners);
      g.rect([x+3,memoryTop+3,pageWidth-6,memoryHeight-6],P.lightCyan,1.5,freedAmount,true,true);
      bracket(g,x+3,x+pageWidth-3,memoryTop+memoryHeight+17,-7,P.lightCyan,freedAmount);
    }
  }
  // One stencil, at the same scale as memory, tests the three holes in turn.
  const y=461;
  g.rect([target+3,y,request,67],P.gold,2.5,demand*(1-mapped),true,true);
  const distance=Math.min(...freed.map(slot=>Math.abs(target-pageLeft(slot))));
  const aligned=ease(1-distance/(.16*pageWidth));
  hatch(g,target+pageWidth+3,y+3,request-pageWidth-3,61,P.coral,demand*aligned*(1-mapped)*.8);
  g.line([target+3,y+68,target+3,memoryTop-8],P.gold,1.7,demand*(1-mapped),false,true,true);
  g.line([target+request+3,y+68,target+request+3,memoryTop-8],P.coral,2,demand*(1-mapped),false,true,true);
  const compare=on(b,'spread');
  const legendX=495, labelX=legendX-32;
  ink(g,'free',labelX,228,37,compare,P.lightCyan,'right');
  ink(g,'request',labelX,315,37,demand,P.gold,'right');
  freed.forEach((_,i)=>g.rect([legendX+i*pageWidth,205,pageWidth-4,46],P.lightCyan,2,compare,true,true));
  g.rect([legendX,292,request,46],P.gold,2,demand,true);
  const f=on(b,'guess')*before(b,'region');
  bracket(g,pageLeft(4)+3,pageLeft(6)-3,556,-12,P.purple,f);
  const toPages=on(b,'systems',60);
  for(let i=1;i<9;i++)
    g.line([pageLeft(i),memoryTop-18,pageLeft(i),memoryTop+memoryHeight+4],
      P.lightCyan,1.5,toPages*.72,false,true);
};
