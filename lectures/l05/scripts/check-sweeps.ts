import assert from 'node:assert/strict';
import {posesFor} from '../src/story';
import {PALETTE as P} from '../src/theme/palette';
import type {Shot} from '../src/timeline';

// Measure the visible guide, not its easing function: quantizing x in the
// painter would still pass a test on the input sweep.
function checkTravel(label:string,x:number[],travel:number){
  const steps=x.slice(1).map((n,i)=>n-x[i]);
  const moving=steps.filter(d=>d>0).length,peak=Math.max(...steps);
  assert.ok(Math.abs(x.at(-1)!-x[0]-travel)<1e-6,label+': wrong endpoint');
  assert.equal(moving,steps.length,label+': guide stopped inside the sweep');
  assert.ok(peak<=2*travel/steps.length,label+': guide jumped between frames');
  console.log(`${label}: ${moving}/${steps.length} moving steps, peak ${peak.toFixed(3)} px/frame.`);
}

export function checkSweeps(actNo:number,table:Record<string,Shot>){
  const marks=(row:Shot,f:number)=>posesFor(row,f,table,true,actNo).flatMap(p=>p.marks);
  if(actNo===3){
    const row=table.dual_quantized_copies_and_real_speedup, xs:number[]=[];
    for(let f=row.cues.axis;f<=row.cues.single;f++){
      const box=marks(row,f).find(m=>m.kind==='rect'&&!m.fill&&m.st===3&&m.box[3]>m.box[2]);
      assert.ok(box?.kind==='rect'&&box.a>.9,'missing transpose column at '+f);
      xs.push(box.box[0]);
    }
    checkTravel('Transpose column',xs,8*384/32);
  }
  if(actNo===6){
    const row=table.naive_matmul_re_reads_n_times, xs:number[]=[], boxes:number[]=[];
    const cell=248/8;
    for(let f=row.cues.sweep;f<=row.cues.nReads;f++){
      const ms=marks(row,f);
      const arrow=ms.find(m=>m.kind==='line'&&m.arrow&&m.color===P.coral&&m.dots[0]===m.dots[2]);
      const box=ms.find(m=>m.kind==='rect'&&!m.fill&&m.line===P.white&&m.st===2.5);
      assert.ok(arrow?.kind==='line'&&box?.kind==='rect'&&arrow.a>.9&&box.a>.9,'missing guides at '+f);
      const cx=arrow.dots[0];
      assert.ok(Math.abs(cx-(box.box[0]+box.box[2]/2))<1e-6,'arrow and output diverged at '+f);
      xs.push(cx);boxes.push(box.box[0]);
      const lit=ms.filter(m=>m.kind==='rect'&&m.fill===P.green&&m.a>0);
      assert.equal(lit.length,1+Math.floor((cx-xs[0])/cell+1e-8),'wrong number of completed cells at '+f);
    }
    checkTravel('Matmul arrow',xs,7*cell);
    checkTravel('Matmul output box',boxes,7*cell);
  }
}
