import {clamp,glyphOpacity,glyphStagger,type Mark,type Pose} from './stage';
import {texBounds} from './tex';
import {ART_BOTTOM,W} from './timeline';

const STEP_ALPHA=.35, NEAR_SQ=36**2;
const LARGE_INK=.03*W*ART_BOTTOM; // 3% of the picture area above the subtitles.
const numbers=/[+−-]?(?:(?:\d+(?:,\d{3})*(?:\.\d+)?|\.\d+)(?:[eE][+−-]?\d+)?|∞)|[₊₋]?[₀-₉]+|[⁺⁻]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/gu;

type Sample={m:Mark;x:number;y:number;rx:number;ry:number;scale:number;alpha:number};
type Snapshot=Map<string,Sample[]>;
const distanceSq=(p:Sample,n:Sample)=>Math.max(
  (n.x-p.x)**2+(n.y-p.y)**2,(n.rx-p.rx)**2+(n.ry-p.ry)**2);

// Track screen-space centre and extent separately: a bar can slide and shrink
// on the same frame, moving its far corner faster than the bar itself.
function poseStats(poses:Pose[]):Snapshot {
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
          const label=m.value.replace(numbers,'#');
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
          // A trace can grow a steep last segment while the rest stays put.
          // Follow the trace's bounds, not the current tip of the pen.
          [x,y]=m.points[0];X=x;Y=y;
          for(const [px,py] of m.points){
            x=Math.min(x,px);X=Math.max(X,px);y=Math.min(y,py);Y=Math.max(Y,py);
          }
          break;
        }
        case 'dot':case 'arc':x=m.x-m.r;y=m.y-m.r;X=m.x+m.r;Y=m.y+m.r;break;
      }
      // A chapter label exists at full mark alpha before its letters are visible.
      // Use the brightest (first) glyph of the painter's staggered reveal.
      const alpha=clamp(m.a)*(m.kind==='text'&&m.rise<1
        ?glyphOpacity(m.rise,glyphStagger(Array.from(m.value).length)):1);
      const sample={m,x:(x+X)*s/2+dx,y:(y+Y)*s/2+dy,rx:(X-x)*s/2,ry:(Y-y)*s/2,scale:s,alpha};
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
      area=(m.fill?w*h*(m.material==='glass'?.38:1):0)+(m.line?2*(w+h)*m.st:0);break;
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

// The Amdahl bar can retract more than 36px in a frame. A turning matrix
// strip can change primitive (filled rectangle ↔ stroke) without leaving its
// pixels. Credit only their common painted interior, never a diagonal's bbox.
function solidInterior({m,x,y,rx,ry,scale,alpha}:Sample){
  let w=Math.abs(rx),h=Math.abs(ry);
  if(m.kind==='rect'&&m.fill&&m.material==='data')
    return {ink:m.fill,x,y,w,h,alpha};
  if(m.kind==='line'&&!m.dashed){
    const half=m.st*scale/2;
    if(w>=h)h=half-h;else w=half-w;
    if(w>0&&h>0)return {ink:m.color,x,y,w,h,alpha};
  }
}
type Interior=NonNullable<ReturnType<typeof solidInterior>>;
function commonInk(exits:Interior[],entries:Interior[]){
  let shared=0;
  for(const n of entries){
    let best=-1,area=0;
    for(const [i,p] of exits.entries()){
      if(n.ink!==p.ink||Math.abs(n.alpha-p.alpha)>=STEP_ALPHA)continue;
      const w=Math.min(p.x+p.w,n.x+n.w)-Math.max(p.x-p.w,n.x-n.w);
      const h=Math.min(p.y+p.h,n.y+n.h)-Math.max(p.y-p.h,n.y-n.h);
      if(w>0&&h>0&&w*h>area){best=i;area=w*h;}
    }
    if(best!==-1){shared+=area;exits.splice(best,1);}
  }
  return shared;
}

function isHardStep(before:Snapshot,after:Snapshot):boolean{
  const lost={labels:0,ink:0},gained={labels:0,ink:0};
  const exits:Interior[]=[],entries:Interior[]=[];
  function compare(prev?:Sample,next?:Sample){
    const delta=(next?.alpha??0)-(prev?.alpha??0);
    if(Math.abs(delta)<STEP_ALPHA)return;
    const side=delta>0?gained:lost, mark=(delta>0?next:prev)!;
    if(mark.m.kind==='text'||mark.m.kind==='tex')side.labels++;else{
      side.ink+=inkArea(mark);
      if(!prev||!next){
        const box=solidInterior(mark);
        if(box)(next?entries:exits).push(box);
      }
    }
  }
  for(const [key,now] of after){
    const old=before.get(key);
    if(!old){for(const n of now)compare(undefined,n);continue;}
    // Packed bars can move past a neighbour's previous centre. If painter
    // order already gives a complete, continuous pairing, none blinked.
    if(now.length===old.length&&now.every((n,i)=>distanceSq(old[i],n)<=NEAR_SQ&&
      Math.abs(n.alpha-old[i].alpha)<STEP_ALPHA))continue;
    const used=new Uint8Array(old.length);
    for(const n of now){
      let best=-1,bestD=Infinity,bestAlpha=Infinity;
      for(let i=0;i<old.length;i++){
        if(used[i])continue;
        const p=old[i];
        const d=distanceSq(p,n);
        const da=Math.abs(n.alpha-p.alpha);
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
  if(lost.labels>=3||gained.labels>=3)return true;
  const change=Math.max(lost.ink,gained.ink);
  return change>=LARGE_INK&&change-commonInk(exits,entries)>=LARGE_INK;
}

export function detectHardSwitches(frames:number,posesAt:(f:number)=>Pose[],minGap:number):number[]{
  const switches:number[]=[];
  let prev=poseStats(posesAt(0));
  for(let f=1;f<frames;f++){
    const next=poseStats(posesAt(f));
    // Don't freeze a second snapshot in the middle of the first dissolve.
    if(isHardStep(prev,next)&&(!switches.length||f-switches[switches.length-1]>=minGap))
      switches.push(f);
    prev=next;
  }
  return switches;
}
