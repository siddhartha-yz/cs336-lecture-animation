import {P, Stage, clamp, ease, logUnit, mix, pathPart, point, ring, roundCorners, sample, type Color, type Plot, type XY} from './geometry';
import {billion, experts, type Surface} from './measurements';

const bands = [
  [.00125,P.gold], [.0025,P.green], [.005,P.lightCyan],
  [.01,P.blue], [.02,P.purple], [.04,P.orange], [.08,P.coral],
] as const;
type Node = {id:number; u:number; v:number; z:number|null};
type Isoline = {level:number; color:Color; points:XY[]};
type Crossing = {edge:string; uv:XY};

// Connect equal-loss crossings on the measured log B × log η lattice. A mesh edge
// has the same identity in both adjacent cells, including along the irregular B axis.
function isolines(grid:Node[][],minimum:number):Isoline[] {
  const lines:Isoline[]=[];
  for(const [level,color] of bands){
    const z=minimum*(1+level);
    const neighbors=new Map<string,Set<string>>(), coordinates=new Map<string,XY>();
    function join(p:Crossing,q:Crossing){
      for(const [a,b] of [[p,q],[q,p]]){
        if(!neighbors.has(a.edge))neighbors.set(a.edge,new Set());
        neighbors.get(a.edge)!.add(b.edge);
        coordinates.set(a.edge,a.uv);
      }
    }
    for(let i=1;i<grid.length;i++)for(let j=1;j<grid[i].length;j++){
      const square=[grid[i-1][j-1],grid[i][j-1],grid[i][j],grid[i-1][j]];
      if(square.some(p=>p.z===null))continue;
      const hits:Crossing[]=[];
      square.forEach((a,k)=>{
        const b=square[(k+1)%4];
        if((a.z!<z)===(b.z!<z))return;
        const t=(z-a.z!)/(b.z!-a.z!);
        hits.push({edge:[Math.min(a.id,b.id),Math.max(a.id,b.id)].join('/'),
          uv:[mix(a.u,b.u,t),mix(a.v,b.v,t)]});
      });
      // Resolve a saddle against the cell centre.
      if(hits.length===4&&(square.reduce((s,p)=>s+p.z!,0)/4<z)===(square[0].z!<z))hits.push(hits.shift()!);
      for(let h=1;h<hits.length;h+=2)join(hits[h-1],hits[h]);
    }
    for(const first of [...neighbors.keys()].sort((a,b)=>neighbors.get(a)!.size-neighbors.get(b)!.size)){
      let at=first;
      const chain:XY[]=[coordinates.get(at)!];
      while(neighbors.get(at)!.size){
        const next=neighbors.get(at)!.values().next().value!;
        neighbors.get(at)!.delete(next);neighbors.get(next)!.delete(at);
        chain.push(coordinates.get(next)!);at=next;
      }
      if(chain.length<2)continue;
      // Corner cutting is display smoothing. It does not change any measured dot.
      lines.push({level,color,points:roundCorners(roundCorners(chain))});
    }
  }
  return lines;
}
function prepare(s:Surface) {
  const u=s.batch.map(v=>logUnit(v,s.batch[0],s.batch[s.batch.length-1]));
  const v=s.rate.map(r=>logUnit(r,s.rate[0],s.rate[s.rate.length-1]));
  const grid=u.map((x,i)=>v.map((y,j)=>({id:i*v.length+j,u:x,v:y,z:s.loss[i][j]})));
  const known=grid.flat().filter(p=>p.z!==null);
  const best=known.reduce((p,q)=>q.z!<p.z!?q:p);
  return {grid,best,lines:isolines(grid,best.z!)};
}
export const basin=prepare(billion);
export const moeBasins=experts.map(e=>prepare(e.surface));
export function landscape(g:Stage,s:ReturnType<typeof prepare>,p:Plot,a:number,fill:number,
    grow:number,points=1,r=6.6) {
  if(a<=0)return;
  for(const line of s.lines){
    const path=line.points.map(([u,v])=>point(p,u,v));
    const t=ease(clamp(grow*1.4-(.08-line.level)*4.3));
    pathPart(g,path,t,line.color,a*.13,14);
    pathPart(g,path,t,line.color,a*.94,3.3);
  }
  for(const col of s.grid)for(const node of col){
    const [x,y]=point(p,node.u,node.v),lit=ease(fill*1.55-.28*node.u-.27*node.v);
    if(node.z===null){ring(g,x,y,r,P.white,a*points*.72,1.4);continue;}
    const relative=node.z/s.best.z!-1;
    const color=bands.find(([upper])=>relative<=upper)?.[1]??P.coral;
    sample(g,x,y,r,color,a*points*lit);
  }
}

// Shape-preserving cubic sections retain every measured ordinate and every local minimum.
export function section(points:XY[],u:number):number {
  const slope=(i:number)=>(points[i+1][1]-points[i][1])/(points[i+1][0]-points[i][0]);
  const tangent=(i:number)=>{
    if(!i)return slope(0);
    if(i===points.length-1)return slope(i-1);
    const l=slope(i-1),r=slope(i);
    return l*r<=0?0:2*l*r/(l+r);
  };
  let i=0;while(i+2<points.length&&points[i+1][0]<u)i++;
  const [x,y]=points[i],[X,Y]=points[i+1],h=X-x,t=clamp((u-x)/h),v=1-t;
  return v*v*(1+2*t)*y+t*t*(3-2*t)*Y+h*t*v*(v*tangent(i)-t*tangent(i+1));
}
