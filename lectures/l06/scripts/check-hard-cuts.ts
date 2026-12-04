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

  // Adjacent strips can overlap as they move.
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

function checkGeluProbe(table:Record<string,Shot>){
  const row=table.gelu_tanh_formula_and_two_pytorch_versions;
  const {half,versions}=row.cues;
  let prevX:number|undefined,moving=0,maxStep=0;
  // The probe is invisible at 'half'. Count only pairs with two visible poses.
  for(let f=half+1;f<=versions;f++){
    const marks=posesFor(row,f,table,true,3).flatMap(p=>p.marks);
    const dot=marks.find(m=>m.kind==='dot'&&m.color===P.gold);
    const stem=marks.find(m=>m.kind==='line'&&m.color===P.gold&&m.dashed);
    assert.ok(dot?.kind==='dot'&&stem?.kind==='line'&&
      stem.dots[0]===dot.x&&stem.dots[2]===dot.x&&stem.dots[3]===dot.y,
      row.id+'+'+f+': probe and guide must meet on the curve');
    if(prevX!==undefined){
      const dx=dot.x-prevX;
      if(dx>0)moving++;
      maxStep=Math.max(maxStep,dx);
    }
    prevX=dot.x;
  }
  const pairs=versions-half-1;
  assert.equal(moving,pairs,row.id+': probe must advance on every visible sweep frame');
  console.log(`Act 3 s02 GELU probe: ${moving}/${pairs} adjacent pairs advance, max Δx=${maxStep.toFixed(4)} px/frame.`);
}

export function checkHardCuts(table:Record<string,Shot>,actNo:number){
  if(actNo===1)checkDetector();
  // Use the same raw shot-local clock as the renderer, before it applies dissolves.
  const clean=Object.fromEntries(Object.values(table).map(s=>[s.id,{...s,black_head:0,black_tail:0}]));
  const hits=Object.values(clean).flatMap(row=>{
    const frames=getHardSwitchesForScene(row,clean,true,actNo);
    return frames.length?[{id:row.id,frames}]:[];
  });
  // None of the approved L06 shots needs an intra-scene snapshot dissolve.
  assert.deepEqual(hits,[],`Act ${actNo}: unexpected intra-scene snapshot dissolves`);
  console.log(`Act ${actNo} hard-cut audit: ${Object.keys(table).length} scenes, 0 switches.`);
  if(actNo===3)checkGeluProbe(table);
}
