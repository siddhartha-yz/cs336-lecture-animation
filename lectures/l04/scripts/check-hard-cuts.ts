import assert from 'node:assert/strict';
import {detectHardSwitches} from '../src/hard-cuts';
import {Stage} from '../src/stage';
import {getHardSwitchesForScene,posesFor} from '../src/story';
import {PALETTE as P} from '../src/theme/palette';
import type {Shot} from '../src/timeline';

function scan(frames:number,draw:(g:Stage,f:number)=>void){
  return detectHardSwitches(frames,f=>{
    const g=new Stage(true);draw(g,f);return [g.pose];
  },22);
}

function checkDetector(){
  // Enough ink crosses the old visibility threshold to move sumAlpha by >9.
  // Moving the camera by exactly 36px and updating signed readouts are not cuts.
  assert.deepEqual(scan(2,(g,f)=>{
    g.camera(1,36*f);
    for(let i=0;i<100;i++){
      const x=80+i%10*145,y=80+Math.floor(i/10)*65;
      g.text('log Z = '+(f?'12.04':'−9.75'),x,y,26,'formula',{a:.4+.1*f});
      g.data([x,y+18,100,12],P.gold,.4+.1*f);
    }
  }),[]);

  // A shrinking bar's far edge and the tip of a growing trace can move fast
  // even though the graph itself never disappears between the two frames.
  assert.deepEqual(scan(2,(g,f)=>{
    g.data([600-27*f,180,380-12*f,240],P.gold);
    const pts:[number,number][]=Array.from({length:81},(_,i)=>[400+5*i,180+120*(i%2)]);
    g.path([...pts,[805,180+120*f]],P.cyan,7);
  }),[]);

  // Adjacent strips can overlap during a handoff.
  assert.deepEqual(scan(2,(g,f)=>{
    for(let i=0;i<8;i++)
      g.data([500+14*i+20*f,250,140,420],P.coral,i?1:.55);
  }),[]);

  // Neither a cloud of tiny sparks nor a thin outline covers its bounding box.
  assert.deepEqual(scan(2,(g,f)=>{
    if(f){
      for(let i=0;i<80;i++)g.dot(120+i*14,180,3,P.gold);
      g.rect([100,180,1200,500],P.white,2);
    }
  }),[]);

  // Same total opacity, three different labels. And a single-frame flash that a
  // four-frame stride would miss. Test both sides of the per-mark alpha cutoff.
  assert.deepEqual(scan(2,(g,f)=>{
    const labels=f?['Query','Key','Value']:['Input','Gate','Output'];
    labels.forEach((s,i)=>g.text(s,200+i*300,200,32,'anchor'));
  }),[1]);
  for(const [alpha,expected] of [[.349,[]],[.35,[16]]] as const){
    assert.deepEqual(scan(48,(g,f)=>{
      if(f===16)g.data([300,200,600,300],P.cyan,alpha);
    }),expected);
  }

}

// Measure what the compositor draws, not the interpolation formula in isolation.
function checkCausalPointer(table:Record<string,Shot>){
  const row=table.causal_prefix_sum_derivation;
  let prevY=0,peak=0;
  const visited=new Set<number>();
  for(let f=row.cues.token;f<=row.cues.row;f++){
    const marks=posesFor(row,f,table,true,1).flatMap(p=>p.marks);
    const t=marks.find(m=>m.kind==='text'&&m.value==='t'&&m.color===P.gold);
    const arrow=marks.find(m=>m.kind==='line'&&m.arrow&&m.color===P.gold&&m.dots[0]===189);
    const band=marks.find(m=>m.kind==='rect'&&m.line===P.gold&&m.box[0]===251);
    assert.ok(t?.kind==='text'&&arrow?.kind==='line'&&band?.kind==='rect','missing causal row pointer or band');
    const [,top,width,pitch]=band.box;
    assert.equal(arrow.dots[1],t.y);
    assert.equal(arrow.dots[3],t.y);
    assert.ok(t.y>=top&&t.y<=top+pitch,'pointer and highlighted causal row disagree at frame '+f);
    visited.add(width/pitch); // Exactly t visible cells in row t.
    if(f===row.cues.token||f===row.cues.row)assert.equal(t.y,top+pitch/2);
    if(f>row.cues.token){
      assert.ok(t.y>=prevY,'causal scan reversed');
      peak=Math.max(peak,t.y-prevY);
    }
    prevY=t.y;
  }
  assert.deepEqual([...visited],[3,4,5,6]);
  assert.ok(peak<1,'causal row pointer jumped '+peak+' px in one frame');
  console.log('causal_prefix_sum_derivation: rows 3–6; peak arrow/label Δy '+peak.toFixed(3)+' px/frame.');
}

export function checkHardCuts(actNo:number,table:Record<string,Shot>){
  if(actNo===3)checkDetector();
  let pairs=0,total=0;
  const hits:string[]=[];
  for(const row of Object.values(table)){
    const frames=getHardSwitchesForScene(row,table,true,actNo);
    pairs+=row.frames-1;
    total+=frames.length;
    if(frames.length)hits.push(row.id+': '+frames.join(', '));
  }
  console.log('Act '+actNo+' hard-cut audit: '+total+' switches / '+pairs+' adjacent frame pairs.');
  // The locked L04 edit has no intra-scene layout cuts, including the DSA camera move.
  assert.equal(total,0,'Inspect the frame before and at each new switch:\n'+hits.join('\n'));
  if(actNo===1)checkCausalPointer(table);
}
