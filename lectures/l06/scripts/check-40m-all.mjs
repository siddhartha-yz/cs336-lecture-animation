// Check the 7 Acts in parallel, then verify the master clock and paper spacing.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {pictureFrames} from '../src/edits.mjs';

function runActCheck(actNo){
  return new Promise((resolve,reject)=>{
    const p=spawn(process.execPath,['scripts/check-40m-act.mjs',String(actNo)],{stdio:['ignore','pipe','pipe']});
    let out='',err='';
    p.stdout.on('data',d=>{out+=d.toString();});
    p.stderr.on('data',d=>{err+=d.toString();});
    p.on('error',reject);
    p.on('close',code=>resolve({actNo,code:code??1,out,err}));
  });
}

const results=await Promise.all([1,2,3,4,5,6,7].map(runActCheck));
for(const r of results){
  if(r.out)process.stdout.write(r.out);
  if(r.err)process.stderr.write(r.err);
}
const failed=results.find(r=>r.code!==0);
if(failed)process.exit(failed.code);

const master=JSON.parse(fs.readFileSync('src/data/cut.json','utf8'));
assert.equal(master.fps,60);
// Per-Act captions and animation cues can change without editing the master.
const clock=({id,kind,frames,holdFrames})=>({id,kind,frames,holdFrames});
let globalFrames=0,lastPaperFrame=-Infinity,totalScenes=0;
for(let actNo=1;actNo<=7;actNo++){
  const cut=JSON.parse(fs.readFileSync(path.join('src','acts',`act${actNo}`,'cut.json'),'utf8'));
  assert.equal(cut.fps,master.fps);
  for(const row of cut.scenes){
    const fullRow=master.scenes[totalScenes];
    assert.ok(fullRow,'Missing master scene: '+row.id);
    assert.deepEqual(clock(row),clock(fullRow),row.id+': master and Act clocks differ');
    if(row.paper){
      assert.ok(globalFrames-lastPaperFrame>=300*cut.fps,
        `${row.id} (Act ${actNo}): paper plates must be spaced at least 5 minutes apart`);
      lastPaperFrame=globalFrames;
    }
    globalFrames+=pictureFrames(row);
    totalScenes++;
  }
}
assert.equal(totalScenes,master.scenes.length,'Master and Act scene counts differ');
const minutes=(globalFrames/3600).toFixed(2);
assert.ok(globalFrames>=40*3600&&globalFrames<=50*3600,`7-Act master duration out of 40–50m range: ${minutes}m`);
console.log(`All 7 Acts verified: ${totalScenes} scenes, ${globalFrames} frames (${minutes} min @ 60fps).`);
