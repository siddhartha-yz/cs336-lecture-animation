// Verify all 7 Acts of the L04 master in parallel plus cross-act total clock & paper spacing (>= 5 min).
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {pictureFrames} from '../src/edits.mjs';

function runActCheck(actNo){
  return new Promise((resolve,reject)=>{
    const p=spawn(process.execPath,['scripts/check-40m-act.mjs',String(actNo)],{stdio:['ignore','inherit','inherit']});
    p.once('error',reject);
    p.once('close',code=>resolve({actNo,code:code??1}));
  });
}

const results=await Promise.all([1,2,3,4,5,6,7].map(runActCheck));
const failed=results.find(r=>r.code!==0);
if(failed){
  console.error(`Act ${failed.actNo}: frame check failed`);
  process.exit(failed.code);
}

const master=JSON.parse(fs.readFileSync('src/data/cut.json','utf8'));
assert.equal(master.fps,60);
// The shared edit locks timing, not the visual cues and poses authored in each Act.
const clock=({id,kind,frames,holdFrames,captions})=>({id,kind,frames,holdFrames,captions});
let globalFrames=0,lastPaperFrame=-Infinity,totalScenes=0;
for(let actNo=1;actNo<=7;actNo++){
  const cut=JSON.parse(fs.readFileSync(path.join('src','acts',`act${actNo}`,'cut.json'),'utf8'));
  for(const row of cut.scenes){
    const fullRow=master.scenes[totalScenes];
    assert.ok(fullRow,`src/data/cut.json is missing ${row.id}`);
    assert.deepEqual(clock(fullRow),clock(row),`${row.id}: master and Act clocks differ`);
    if(row.paper){
      assert.ok(globalFrames-lastPaperFrame>=300*cut.fps,
        `${row.id} (Act ${actNo}): paper plates must be spaced at least 5 minutes apart`);
      lastPaperFrame=globalFrames;
    }
    globalFrames+=pictureFrames(row);
    totalScenes++;
  }
}
assert.equal(totalScenes,master.scenes.length,'master/Act scene count mismatch');
const minutes=(globalFrames/3600).toFixed(2);
assert.ok(globalFrames>=40*3600&&globalFrames<=50*3600,`7-Act master duration out of 40–50m range: ${minutes}m`);
console.log(`All 7 Acts verified: ${totalScenes} scenes, ${globalFrames} frames (${minutes} min @ 60fps).`);
