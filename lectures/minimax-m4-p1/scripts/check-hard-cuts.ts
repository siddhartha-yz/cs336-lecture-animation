import assert from 'node:assert/strict';
import {detectHardSwitches} from '../src/hard-cuts';
import type {Shot} from '../src/timeline';
import {getHardSwitchesForScene} from '../src/story';
import {Stage} from '../src/stage';
import {PALETTE as P} from '../src/theme/palette';

function scan(frames:number,draw:(g:Stage,f:number)=>void){
  return detectHardSwitches(frames,f=>{
    const g=new Stage();draw(g,f);return [g.pose];
  },22);
}

export function checkHardCuts(table:Record<string,Shot>, act:number){
  // Smooth camera pan (<=36px/frame), opacity fade crossing 0.45, and numeric
  // readout updates must NEVER be misclassified as an intra-shot hard cut.
  assert.deepEqual(scan(2,(g,f)=>{
    g.camera(1,36*f);
    for(let i=0;i<100;i++){
      const x=80+i%10*145,y=80+Math.floor(i/10)*65;
      g.text('log Z = '+(f?'12.04':'−9.75'),x,y,26,'formula',{a:0.4+0.1*f});
      g.data([x,y+18,100,12],P.gold,0.4+0.1*f);
    }
  }),[]);

  // A shrinking bar's far edge and the tip of a growing trace must not trigger.
  assert.deepEqual(scan(2,(g,f)=>{
    g.data([600-27*f,180,380-12*f,240],P.gold);
    const pts:[number,number][]=Array.from({length:81},(_,i)=>[400+5*i,180+120*(i%2)]);
    g.path([...pts,[805,180+120*f]],P.cyan,7);
  }),[]);

  // Overlapping sliding strips in painter order stay paired cleanly.
  assert.deepEqual(scan(2,(g,f)=>{
    for(let i=0;i<8;i++)
      g.data([500+14*i+20*f,250,140,420],P.coral,i?1:0.55);
  }),[]);

  // Thin outlines and clouds of small dots do not cover their bounding box.
  assert.deepEqual(scan(2,(g,f)=>{
    if(f){
      for(let i=0;i<80;i++)g.dot(120+i*14,180,3,P.gold);
      g.rect([100,180,1200,500],P.white,2);
    }
  }),[]);

  // Genuine 3-label swap and 1-frame flash at STEP_ALPHA=0.35 ARE detected.
  assert.deepEqual(scan(2,(g,f)=>{
    const labels=f?['Query','Key','Value']:['Input','Gate','Output'];
    labels.forEach((s,i)=>g.text(s,200+i*300,200,32,'anchor'));
  }),[1]);
  for(const [alpha,expected] of [[0.349,[]],[0.35,[16]]] as const){
    assert.deepEqual(scan(48,(g,f)=>{
      if(f===16)g.data([300,200,600,300],P.cyan,alpha);
    }),expected);
  }

  assert.equal(Object.keys(table).length,([12, 12, 12, 12, 12, 12, 12])[act-1]);
  for (const row of Object.values(table)) {
    assert.ok(!('hardSwitches' in row), row.id+': saved scans may not bypass the live detector');
    assert.deepEqual(getHardSwitchesForScene(row,table,true,act),[],row.id+': unexpected intra-shot hard cut');
  }
}
