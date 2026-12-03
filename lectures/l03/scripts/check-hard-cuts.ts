import assert from 'node:assert/strict';
import {detectHardSwitches} from '../src/hard-cuts';
import {Stage} from '../src/stage';
import {getHardSwitchesForScene} from '../src/story';
import {PALETTE as P} from '../src/theme/palette';
import type {Shot} from '../src/timeline';

function scan(frames:number,draw:(g:Stage,f:number)=>void){
  return detectHardSwitches(frames,f=>{
    const g=new Stage(true);draw(g,f);return [g.pose];
  },22);
}

export function checkHardCuts(table:Record<string,Shot>){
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

  // The adjacent strips in the MQA handoff overlap during their move.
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

  const shift=table.output_softmax_shift_overparameterization;
  assert.deepEqual(getHardSwitchesForScene(shift,table,true,6),[],
    'Act 6 s03: moving logits must not trigger a snapshot dissolve');
  console.log('Hard-cut checks passed: motion, fades, readouts, one-frame flashes and Act 6 s03.');
}
