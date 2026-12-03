import {P, at, between, clamp, ease, exchange, math, mix, packet, term, wire,
  type Painter, type Point, type Stage} from './ink';
import {lengthPlane, memoryPorts} from './attention';

// Dataflow crop, Dao et al., arXiv:2205.14135v2, p. 2.
// Coordinates are transcribed from the printed panel: the eight Kᵀ columns, Q/V rows,
// dashed unmaterialized matrix and its two highlighted coordinates share the original origin.
// A single uniform transform preserves the figure's aspect ratio in both Canvas engines.
const scale=1.29;
const px=(x:number)=>298+(x-600)*scale;
const py=(y:number)=>183+(y-120)*scale;
const point=([x,y]:Point):Point=>[px(x),py(y)];
const mapped=(points:Point[])=>points.map(point);

function originalTiles(g:Stage,x:number,y:number,horizontal:boolean,a:number) {
  for(let i=0;i<8;i++) {
    const dx=horizontal?i*26:0, dy=horizontal?0:i*26;
    g.data([px(x+dx),py(y+dy),26*scale-1.5,26*scale-1.5],P.green,.87*a);
  }
}
const qRoute:Point[]=[[680,342],[714,342],[768,342]];
const kRoute:Point[]=[[783,180],[783,216],[777,216],[777,327]];
const vRoute:Point[]=[[1010,290],[977,290],[790,290],[790,327]];
const yRoute:Point[]=[[783,355],[783,412],[835,412],[835,489]];

// Draw the part of the actual copied route that this block has traversed.
function transfer(g:Stage,path:Point[],t:number,a:number) {
  if(t<=0 || t>=1 || a<=0) return;
  const seg=path.slice(1).map(([x,y],i)=>Math.hypot(x-path[i][0],y-path[i][1]));
  let d=t*seg.reduce((sum,v)=>sum+v,0);
  const trace:Point[]=[path[0]];
  for(let i=0;i<seg.length;i++) {
    const u=clamp(d/seg[i]);
    trace.push([mix(path[i][0],path[i+1][0],u),mix(path[i][1],path[i+1][1],u)]);
    d-=seg[i];
    if(d<=0) break;
  }
  const alpha=a*ease(t/.06)*ease((1-t)/.10);
  g.path(trace,P.bg,4.8,alpha);
  g.path(trace,P.gold,2.8,alpha);
  packet(g,path,t,P.bg,a,8);
  packet(g,path,t,P.gold,a,5.5);
}

export const tiledAttention:Painter=(g,b)=>{
  const appear=at(b,'boundary',52), retire=at(b,'favorable',75);
  const sheet=appear*(1-retire), diagram=1-retire;
  const [memory,chip]=exchange(at(b,'scores',38));
  const [onChip,hbm]=exchange(at(b,'count',40));
  term(g,'高带宽显存','HBM',1090,105,memory+chip*hbm);
  term(g,'片上存储','SRAM',1090,105,chip*onChip);

  lengthPlane(g,.50,retire,350,Math.max(0,2*retire-1));
  g.paper([212,145,812,622],sheet);
  const [white,black]=exchange(appear), labelOn=1-Math.min(1,3*retire);
  const light=labelOn*white, dark=labelOn*black;
  const ink=(s:string,x:number,y:number,size=28)=>{
    math(g,s,px(x),py(y),size,P.white,light);
    math(g,s,px(x),py(y),size,P.bg,dark);
  };
  originalTiles(g,743,154,true,diagram);
  originalTiles(g,655,250,false,diagram);
  originalTiles(g,1010,250,false,diagram);
  originalTiles(g,743,489,true,diagram);
  ink('Kᵀ',700,166,31);
  ink('Q',668,222,31);
  ink('V',1023,222,31);
  ink('Y',701,502,31);
  ink('Q Kᵀ',878,350,30);
  ink('SRAM',878,387,23);
  ink('HBM',1002,502,24);
  // The dashed square is just an address space. Only its SRAM tile ever receives ink.
  g.rect([px(743),py(250),208*scale,208*scale],P.axis,1.6,diagram,true,true);
  for(const x of [769,796])
    g.line([px(x),py(251),px(x),py(458)],P.axis,1.1,diagram,false,true,true);
  for(const [x,y] of [[702,329],[770,203],[964,277],[770,329]]) {
    g.data([px(x),py(y),26*scale,26*scale],P.orange,.89*diagram);
  }
  const traces=[qRoute,kRoute,vRoute,yRoute].map(mapped);
  for(const [i,path] of traces.entries()) {
    wire(g,path,i===3?P.green:P.purple,.82*diagram,i!==3);
  }
  wire(g,mapped([[751,145],[942,145]]),P.coral,.85*diagram);
  wire(g,mapped([[806,240],[945,240]]),P.coral,.85*diagram);
  wire(g,mapped([[1048,251],[1048,450]]),P.coral,.85*diagram);
  wire(g,mapped([[642,256],[642,449]]),P.blue,.85*diagram);
  wire(g,mapped([[752,527],[944,527]]),P.blue,.85*diagram);

  const q=between(b,'memory','scores'), k=between(b,'boundary','scores');
  const v=between(b,'scores','chip'), out=between(b,'chip','back');
  for(const [i,t] of [q,k,v,out].entries()) {
    transfer(g,traces[i],t,diagram);
  }
  const tile=at(b,'scores',22)*(1-at(b,'back',35));
  g.rect([px(768),py(327),30*scale,30*scale],P.gold,3,diagram*tile,true);
  g.text('Dao et al., 2022',994,736,22,'source',{font:'math',align:'right',color:P.bg,a:sheet});
  const levels=['queries','outputs','keys','values'].map(n=>.20+.80*at(b,n,30));
  const t=.5-.23*at(b,'shorter',27)+.23*between(b,'longer','chosen');
  memoryPorts(g,0,t,levels);
  math(g,'BF16',1430,169,38,P.white,.88);
  math(g,'bytes',1430,723,35,P.white,at(b,'count',32));
};
