// Imported by the Act 2 frame gate. Check what FullAct actually draws, including the s06 handoff.
import assert from 'node:assert/strict';
import {getHardSwitchesForScene,posesFor} from '../src/story';
import {isHardStep,poseStats} from '../src/hard-step';
import {Stage,type Text} from '../src/stage';
import {PALETTE as P} from '../src/theme/palette';
import type {Shot} from '../src/timeline';

export function checkMotion(table:Record<string,Shot>){
  const step=(a:Stage,b:Stage)=>isHardStep(poseStats([a.pose]),poseStats([b.pose]));
  const labels=(names:string[],x=0,a=1)=>{
    const g=new Stage();
    names.forEach((s,i)=>g.text(s,x,100*i,32,'anchor',{a}));
    return g;
  };
  const old=['loss = 1,024','Δ = −1.4e-7','step 99'];
  const now=['loss = 999','Δ = +0.05','step 100'];
  assert.ok(!step(labels(old,11,.44),labels(now,47,.46)),'moving readouts cross the old coordinate and alpha bins');
  const many=Array.from({length:48},(_,i)=>'channel '+i);
  assert.ok(!step(labels(many,0,.3),labels(many,0,.55)),'a gradual fade can change summed opacity by 12');
  assert.ok(step(labels(old),labels(['stride','offset','shape'])),'a same-opacity replacement of three labels is a cut');
  const block=(xs:number[],a:number)=>{
    const g=new Stage();for(const x of xs)g.data([x,100,300,200],P.blue,a);return g;
  };
  assert.ok(!step(block([0,30],1),block([60,20],1)),'both reordered blocks have a neighbour within 36 px');
  assert.ok(!step(block([],0),block([80],.34)));
  assert.ok(step(block([],0),block([80],.35))&&step(block([80],.35),block([],0)),'a large flash in either direction is a cut');

  const question=table.precision_dilemma_q;
  assert.deepEqual(getHardSwitchesForScene(question,table,true,2),[]);
  const marks=(s:Shot,f:number)=>posesFor(s,f,table,true,2).flatMap(p=>p.marks);
  let previous:Text[]=[],maxAlphaStep=0;
  for(let f=0;f<=60;f++){
    const bits=marks(question,f).filter((m):m is Text=>m.kind==='text'&&m.value==='0'&&m.y>400)
      .sort((a,b)=>a.x-b.x);
    assert.equal(bits.length,16,'missing or doubled FP16 glyph at frame '+f);
    assert.equal(new Set(bits.map(b=>b.x)).size,16);assert.equal(new Set(bits.map(b=>b.y)).size,1);
    bits.forEach((b,i)=>{
      if(f<=45)assert.equal(b.a,1,'carried ribbon faded at frame '+f);
      if(f){assert.equal(b.x,previous[i].x);maxAlphaStep=Math.max(maxAlphaStep,Math.abs(b.a-previous[i].a));}
    });
    previous=bits;
  }
  assert.ok(maxAlphaStep<.05);

  const fp=table.ieee754_fp32_anatomy,{ticks,resolution}=fp.cues;
  const ticksOnAxis=marks(fp,ticks).filter((m):m is Text=>m.kind==='text'&&/^k = [0-4]$/.test(m.value));
  assert.equal(ticksOnAxis.length,5);
  const lo=ticksOnAxis[0].x,hi=ticksOnAxis[4].x,ulp=2**-23;
  const word=new DataView(new ArrayBuffer(4)),seen=new Set<number>();
  let xPrev=lo,maxDx=0;
  for(let f=ticks;f<=resolution;f++){
    const ms=marks(fp,f),dot=ms.find(m=>m.kind==='dot'&&m.r===9&&m.color===P.lightCyan);
    assert.ok(dot&&dot.kind==='dot'&&lo<=dot.x&&dot.x<=hi);
    if(f===ticks)assert.equal(dot.x,lo);
    else {assert.ok(dot.x>xPrev,'lens stopped at frame '+f);maxDx=Math.max(maxDx,dot.x-xPrev);}
    if(f===resolution)assert.equal(dot.x,hi);
    xPrev=dot.x;
    const bits=ms.filter((m):m is Text=>m.kind==='text'&&/^[01]$/.test(m.value)).sort((a,b)=>a.x-b.x);
    assert.equal(bits.length,32);
    word.setUint32(0,parseInt(bits.map(b=>b.value).join(''),2));
    const value=word.getFloat32(0);
    assert.equal(value,Math.fround(1+(dot.x-lo)/(hi-lo)*4*ulp));
    seen.add(value);
  }
  assert.equal(seen.size,5);
  assert.ok(maxDx<=1.5*(hi-lo)/(resolution-ticks)); // max slope of smoothstep
  console.log(`Motion: s07 FP16 16/16, max |Δa|=${maxAlphaStep}; s05 lens ${lo}→${hi}, max Δx=${maxDx.toFixed(3)} px/frame, 5 FP32 words.`);
}
