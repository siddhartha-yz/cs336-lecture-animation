// Adjacent-frame true hard-cut detector for intra-shot dissolve scheduling.
// Never bucket text coordinates on a 24px grid, threshold alpha at 0.45, or
// compare raw digit strings / global sumAlpha — those trigger 18-frame freeze
// ghosts on smooth slides, fades, and live numeric readouts.
import {clamp,type Mark,type Pose} from './stage';
import {texBounds} from './tex';
import {ART_BOTTOM,W} from './timeline';

const STEP_ALPHA=0.35;
const NEAR_SQ=36**2;
const LARGE_INK=0.03*W*ART_BOTTOM; // 3% of the picture area above the subtitles.
const NUMBERS=/[+−-]?(?:(?:\d+(?:,\d{3})*(?:\.\d+)?|\.\d+)(?:[eE][+−-]?\d+)?|∞)|[₊₋]?[₀-₉]+|[⁺⁻]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu;

type Sample={m:Mark;x:number;y:number;rx:number;ry:number;scale:number};
export type Snapshot=Map<string,Sample[]>;

const distanceSq=(p:Sample,n:Sample)=>Math.max(
  (n.x-p.x)**2+(n.y-p.y)**2,(n.rx-p.rx)**2+(n.ry-p.ry)**2);

// Track screen-space centre and extent separately: a bar can slide and shrink
// on the same frame, moving its far corner faster than the bar itself.
export function poseStats(poses:Pose[]):Snapshot{
  const groups:Snapshot=new Map();
  for(const {marks,camera} of poses){
    const s=camera?.scale??1;
    const dx=camera?camera.dx+(1-s)*camera.pivot[0]:0;
    const dy=camera?camera.dy+(1-s)*camera.pivot[1]:0;
    for(const m of marks){
      let key:string=m.kind,x:number,y:number,X:number,Y:number;
      switch(m.kind){
        case 'text':{
          // Keep the label/units of a readout, not its current digits.
          const label=m.value.replace(NUMBERS,'#');
          if(!/\p{L}/u.test(label))continue;
          key='text:'+label;x=X=m.x;y=Y=m.y;break;
        }
        case 'tex':{
          key='tex:'+m.latex;
          [x,y,X,Y]=texBounds(m.latex,m.x,m.y,m.size,m.align);
          break;
        }
        case 'rect':case 'plate':{
          key=m.kind==='plate'?'plate:'+m.id:m.fill?'fill':'outline';
          const [left,top,w,h]=m.box;
          x=left;y=top;X=x+w;Y=y+h;break;
        }
        case 'line':[x,y,X,Y]=m.dots;break;
        case 'path':{
          // Follow the trace's bounds rather than just the growing pen tip.
          [x,y]=m.points[0];X=x;Y=y;
          for(const [px,py] of m.points){
            x=Math.min(x,px);X=Math.max(X,px);y=Math.min(y,py);Y=Math.max(Y,py);
          }
          break;
        }
        case 'dot':case 'arc':x=m.x-m.r;y=m.y-m.r;X=m.x+m.r;Y=m.y+m.r;break;
      }
      const sample:Sample={m,x:(x+X)*s/2+dx,y:(y+Y)*s/2+dy,rx:(X-x)*s/2,ry:(Y-y)*s/2,scale:s};
      const group=groups.get(key);
      if(group)group.push(sample);else groups.set(key,[sample]);
    }
  }
  return groups;
}

// Painted area, not the bounding box of a diagonal stroke or an empty frame.
function inkArea({m,scale}:Sample):number{
  let area=0;
  switch(m.kind){
    case 'rect':{
      const [,,w,h]=m.box;
      area=(m.fill?w*h*(m.material==='glass'?0.38:1):0)+(m.line?2*(w+h)*m.st:0);break;
    }
    case 'plate':area=m.box[2]*m.box[3]*m.reveal;break;
    case 'dot':area=Math.PI*m.r**2;break;
    case 'arc':area=2*Math.PI*m.r*m.t*m.st;break;
    case 'line':{
      const [x,y,X,Y]=m.dots;area=m.st*Math.hypot(X-x,Y-y);break;
    }
    case 'path':
      for(let i=1;i<m.points.length;i++){
        const [x,y]=m.points[i-1],[X,Y]=m.points[i];area+=m.st*Math.hypot(X-x,Y-y);
      }
  }
  return area*scale**2;
}

export function isHardStep(before:Snapshot,after:Snapshot):boolean{
  const lost={labels:0,ink:0},gained={labels:0,ink:0};
  function compare(prev?:Sample,next?:Sample){
    const delta=clamp(next?.m.a??0)-clamp(prev?.m.a??0);
    if(Math.abs(delta)<STEP_ALPHA)return;
    const side=delta>0?gained:lost,mark=(delta>0?next:prev)!;
    if(mark.m.kind==='text'||mark.m.kind==='tex')side.labels++;else side.ink+=inkArea(mark);
  }
  for(const [key,now] of after){
    const old=before.get(key);
    if(!old){for(const n of now)compare(undefined,n);continue;}
    if(now.length===old.length&&now.every((n,i)=>distanceSq(old[i],n)<=NEAR_SQ&&
      Math.abs(n.m.a-old[i].m.a)<STEP_ALPHA))continue;
    const used=new Uint8Array(old.length);
    for(const n of now){
      let best=-1,bestD=Infinity,bestAlpha=Infinity;
      for(let i=0;i<old.length;i++){
        if(used[i])continue;
        const p=old[i];
        const d=distanceSq(p,n);
        const da=Math.abs(n.m.a-p.m.a);
        if(d<=NEAR_SQ&&(d<bestD||(d===bestD&&da<bestAlpha))){
          best=i;bestD=d;bestAlpha=da;if(d===0&&da===0)break;
        }
      }
      if(best!==-1)used[best]=1;
      compare(old[best],n);
    }
    for(let i=0;i<old.length;i++)if(!used[i])compare(old[i]);
  }
  for(const [key,old] of before)if(!after.has(key))for(const p of old)compare(p);
  return lost.labels>=3||gained.labels>=3||lost.ink>=LARGE_INK||gained.ink>=LARGE_INK;
}

export function detectHardSwitches(frames:number,posesAt:(f:number)=>Pose[],minGap:number):number[]{
  const switches:number[]=[];
  if(frames<=1)return switches;
  let prev=poseStats(posesAt(0));
  for(let f=1;f<frames;f++){
    const next=poseStats(posesAt(f));
    if(isHardStep(prev,next)&&(!switches.length||f-switches[switches.length-1]>=minGap))
      switches.push(f);
    prev=next;
  }
  return switches;
}
