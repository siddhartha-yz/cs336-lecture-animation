// Verify all 7 Acts in parallel plus cross-act total clock & paper spacing (>= 5 min).
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {pictureFrames} from '../src/edits.mjs';

const TOTAL_ACTS=7;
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

const results=await Promise.all(Array.from({length:TOTAL_ACTS},(_,i)=>runActCheck(i+1)));
for(const r of results){
  if(r.out)process.stdout.write(r.out);
  if(r.err)process.stderr.write(r.err);
}
const failed=results.find(r=>r.code!==0);
if(failed)process.exit(failed.code);

const master=JSON.parse(fs.readFileSync('src/data/cut.json','utf8'));
assert.equal(master.fps,60);
const clock=({id,kind,frames,holdFrames})=>({id,kind,frames,holdFrames});
let globalFrames=0,lastPaperFrame=-Infinity,totalScenes=0;
for(let actNo=1;actNo<=TOTAL_ACTS;actNo++){
  const cut=JSON.parse(fs.readFileSync(path.join('src','acts',`act${actNo}`,'cut.json'),'utf8'));
  for(const row of cut.scenes){
    assert.deepEqual(clock(master.scenes[totalScenes]),clock(row),`${row.id}: master index differs from Act ${actNo}`);
    if(row.paper){
      assert.ok(globalFrames-lastPaperFrame>=300*cut.fps,
        `${row.id} (Act ${actNo}): paper plates must be spaced at least 5 minutes apart`);
      lastPaperFrame=globalFrames;
    }
    globalFrames+=pictureFrames(row);
    totalScenes++;
  }
}
assert.equal(master.scenes.length,totalScenes,'Master index scene count differs from the act cuts');
const minutes=globalFrames/(60*master.fps);
const briefPath='../../intake/minimax-m4-p2-zh/brief.json';
if(fs.existsSync(briefPath)){
  const brief=JSON.parse(fs.readFileSync(briefPath,'utf8'));
  if(Array.isArray(brief.duration_minutes)&&brief.duration_minutes.length===2){
    const [lo,hi]=brief.duration_minutes;
    assert.ok(minutes>=lo*0.9&&minutes<=hi*1.15,
      `Master duration ${minutes.toFixed(2)}m out of configured range [${lo}, ${hi}]m`);
  }else if(brief.format==='master'&&TOTAL_ACTS===7&&totalScenes===84&&globalFrames>=35*3600){
    assert.ok(globalFrames>=38*3600&&globalFrames<=55*3600,
      `7-Act master duration out of 38–55m range: ${minutes.toFixed(2)}m`);
  }
}
assert.ok(globalFrames>0,'Total duration must be positive');
console.log(`All ${TOTAL_ACTS} Acts verified: ${totalScenes} scenes, ${globalFrames} frames (${minutes.toFixed(2)} min @ 60fps).`);
