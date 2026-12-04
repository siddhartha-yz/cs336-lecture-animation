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

export function checkHardCutDetector(){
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

  // Adjacent strips overlap during their move.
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

  // Chapter letters start to rise at f=1, but aren't fully visible at f=1.
  for(const [rise,expected] of [[.004,[]],[1,[1]]] as const){
    assert.deepEqual(scan(2,(g,f)=>{
      for(const [i,s] of ['Title','Detail','Subtitle'].entries())
        g.text(s,200,200+i*90,32,'format',{rise:f*rise});
    }),expected);
  }
  // The green time bar retracts at a fixed origin. Count the part it loses,
  // not the whole previous bar; a genuinely large removal is still a cut.
  for(const [loss,expected] of [[120,[]],[1200,[1]]] as const){
    assert.deepEqual(scan(2,(g,f)=>g.data([200,180,1300-f*loss,50],P.green)),expected);
  }
  // A thin diagonal crossing the old rectangle doesn't preserve its ink.
  assert.deepEqual(scan(2,(g,f)=>{
    if(f)g.line([200,200,1000,400],P.cyan,2);else g.data([200,200,800,200],P.cyan);
  }),[1]);
}

// Audit the same raw, bilingual speech frames as the native renderer. Never
// allow a saved switch list to mask a detector regression (or vice versa).
export function checkActHardCuts(actNo:number,table:Record<string,Shot>){
  const cleanTable:Record<string,Shot>=Object.fromEntries(Object.values(table).map(row=>{
    const {hardSwitches,...shot}=row as Shot&{hardSwitches?:number[]};
    return [row.id,{...shot,black_head:0,black_tail:0}];
  }));
  let pairs=0;
  const hits:Record<string,number[]>={};
  for(const row of Object.values(cleanTable)){
    const switches=getHardSwitchesForScene(row,cleanTable,true,actNo);
    assert.deepEqual(getHardSwitchesForScene(table[row.id],table,true,actNo),switches,
      row.id+': precomputed switches differ from the adjacent-frame scan');
    if(switches.length)hits[row.id]=switches;
    pairs+=row.frames-1;
  }
  assert.deepEqual(hits,{},'Unexpected intra-shot switches in Act '+actNo+': '+JSON.stringify(hits));
  console.log(`Act ${actNo} hard-cut audit: ${Object.keys(table).length} scenes, ${pairs} adjacent pairs, 0 switches.`);
}
