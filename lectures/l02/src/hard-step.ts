// Intra-shot cuts are changes in visible ink between *adjacent* raw frames.
// The identity of an object must not depend on a position bin or an opacity bin.
import type {Mark,Pose} from './stage';
import {ART_BOTTOM,W} from './timeline';

const JUMP=.35, NEAR2=36**2;
const LARGE_INK=W*ART_BOTTOM/40; // 2.5% of the artboard, not the enclosing box of a thin line.
const numbers=/[+−-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)(?:[eE][+−-]?\d+)?|[⁺⁻]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+|[₊₋]?[₀-₉]+/g;
type Sample={m:Mark;x:number;y:number;scale:number};
type Stats=Map<string,Sample[]>;

export function poseStats(poses:Pose[]):Stats {
  const groups:Stats=new Map();
  for(const {marks,camera} of poses){
    const s=camera?.scale??1, dx=camera?camera.dx+(1-s)*camera.pivot[0]:0, dy=camera?camera.dy+(1-s)*camera.pivot[1]:0;
    for(const m of marks){
      let key:string=m.kind,x:number,y:number;
      switch(m.kind){
        case 'text':{
          const name=m.value.replace(numbers,'#');
          if(name.includes('#')&&!/\p{L}/u.test(name))continue; // bare numbers/bits are readouts, not new labels
          key='text:'+name; x=m.x; y=m.y; break;
        }
        case 'tex':{
          const name=m.latex.replace(numbers,'#');
          if(name.includes('#')&&!/\p{L}/u.test(name))continue;
          key='tex:'+name; x=m.x; y=m.y; break;
        }
        case 'rect':key='rect:'+(m.material??(m.fill?'fill':'outline')); [x,y]=m.box; break;
        case 'plate':key='plate:'+m.id; [x,y]=m.box; break;
        case 'line':[x,y]=m.dots; break;
        case 'path':[x,y]=m.points[0]; break;
        default:x=m.x; y=m.y;
      }
      const sample={m,x:x*s+dx,y:y*s+dy,scale:s};
      const group=groups.get(key);
      if(group)group.push(sample); else groups.set(key,[sample]);
    }
  }
  return groups;
}

function inkArea(m:Exclude<Mark,{kind:'text'|'tex'}>):number {
  switch(m.kind){
    case 'rect':{
      const [,,w,h]=m.box;
      const fill=m.fill?(m.material==='glass'?.38:1):0;
      return w*h*fill+(m.line?2*(w+h)*m.st:0);
    }
    case 'plate':return m.box[2]*m.box[3]*m.reveal;
    case 'dot':return Math.PI*m.r*m.r;
    case 'arc':return 2*Math.PI*m.r*m.t*m.st;
    case 'line':return Math.hypot(m.dots[2]-m.dots[0],m.dots[3]-m.dots[1])*m.st;
    case 'path':return m.points.reduce((n,[x,y],i,p)=>i?n+Math.hypot(x-p[i-1][0],y-p[i-1][1])*m.st:n,0);
  }
}

const dist2=(a:Sample,b:Sample)=>(a.x-b.x)**2+(a.y-b.y)**2;
export function isHardStep(before:Stats,after:Stats):boolean {
  const lost={labels:0,area:0},gained={labels:0,area:0};
  function account(a?:Sample,b?:Sample){
    const delta=(b?.m.a??0)-(a?.m.a??0);
    if(Math.abs(delta)<JUMP)return;
    const side=delta>0?gained:lost, ink=delta>0?b!:a!;
    if(ink.m.kind==='text'||ink.m.kind==='tex')side.labels++;
    else side.area+=inkArea(ink.m)*ink.scale**2;
  }

  for(const [key,old] of before){
    const next=after.get(key);
    if(!next){for(const a of old)account(a);continue;}
    // Painter order usually persists. A complete, quiet one-to-one match needs no search.
    if(old.length===next.length&&old.every((a,i)=>dist2(a,next[i])<=NEAR2&&Math.abs(a.m.a-next[i].m.a)<JUMP))continue;

    // When a rack reorders, a greedy nearest match can steal a neighbour's
    // only partner. Find a one-to-one match for continuous tracks first.
    const near=old.map(a=>next.map((b,j)=>({j,d:dist2(a,b)})).filter(p=>p.d<=NEAR2)
      .sort((p,q)=>p.d-q.d).map(p=>p.j));
    const owner=new Int32Array(next.length).fill(-1);
    const keep=(i:number,seen:Set<number>):boolean=>{
      for(const j of near[i]){
        if(seen.has(j)||Math.abs(old[i].m.a-next[j].m.a)>=JUMP)continue;
        seen.add(j);
        if(owner[j]===-1||keep(owner[j],seen)){owner[j]=i;return true;}
      }
      return false;
    };
    const kept=old.map((_,i)=>keep(i,new Set()));
    // The residuals are abrupt alpha changes, births or deaths.
    old.forEach((a,i)=>{
      if(kept[i])return;
      const j=near[i].find(k=>owner[k]===-1);
      if(j!==undefined)owner[j]=i;
      account(a,j===undefined?undefined:next[j]);
    });
    next.forEach((b,j)=>{if(owner[j]===-1)account(undefined,b);});
  }
  for(const [key,group] of after)if(!before.has(key))for(const b of group)account(undefined,b);
  return lost.labels>=3||gained.labels>=3||lost.area>=LARGE_INK||gained.area>=LARGE_INK;
}
