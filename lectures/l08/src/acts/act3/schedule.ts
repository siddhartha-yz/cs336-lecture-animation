// One tick here denotes one block, not a measured wall-clock second.
export type Op='F'|'B'|'W';
export type Task={r:number;i:number;t:number;op:Op};
export const PIPES=4, MICROS=8;
export function gpipe(m:number):Task[] {
  const ops:Task[]=[],p=PIPES;
  for(let r=0;r<p;r++)for(let i=0;i<m;i++){
    ops.push({r,i,t:r+i,op:'F'}, {r,i,t:m+p-1+(p-1-r)+i,op:'B'});
  }
  return ops;
}

// Issue an op only after its predecessor on the adjacent GPU has completed.
// Warmup and drain are consequences of these dependencies, not painted guesses.
function alternating():Task[] {
  const p=PIPES,m=MICROS;
  const queues=Array.from({length:p},(_,r)=>{
    const q:Omit<Task,'t'>[]=[],warm=p-1-r;
    for(let i=0;i<warm;i++)q.push({r,i,op:'F'});
    for(let i=0;i<m-warm;i++)q.push({r,i:i+warm,op:'F'},{r,i,op:'B'});
    for(let i=m-warm;i<m;i++)q.push({r,i,op:'B'});
    return q;
  });
  const done=new Set<string>(),out:Task[]=[];
  for(let t=0;queues.some(q=>q.length);t++){
    const work=queues.flatMap(q=>{
      const n=q[0];if(!n)return [];
      const {r,i,op}=n;
      if(op==='F'&&r>0&&!done.has([r-1,i,'F'].join(':')))return [];
      if(op==='B'&&r<p-1&&!done.has([r+1,i,'B'].join(':')))return [];
      return [{...n,t}];
    });
    if(!work.length)throw Error('Cyclic pipeline dependencies');
    for(const n of work){done.add([n.r,n.i,n.op].join(':'));queues[n.r].shift();out.push(n);}
  }
  return out;
}
export const oneBatch=gpipe(1), allForward=gpipe(MICROS), oneFoneB=alternating();

// Qi et al., ICLR 2024, Fig. 3 (lower): one iteration of ZB-H2; t(F)=t(B)=t(W).
// Start per rank is staggered by one tick. Each colour's ordinal is the microbatch ID.
const h2=[
  'FFFFFFFBWFBWBWBWBWBWBWBW',
  'FFFFFBFBFBWFBWBWBWBWBWWW',
  'FFFBFBFBFBFBWFBWBWBWWWWW',
  'FBFBFBFBFBFBFBWFBWWWWWWW',
];
export const zbH2:Task[]=h2.flatMap((sequence,r)=>{
  const ids={F:0,B:0,W:0};
  return [...sequence].map((letter,j)=>{
    const op=letter as Op;
    return {r,i:ids[op]++,t:r+j,op};
  });
});
