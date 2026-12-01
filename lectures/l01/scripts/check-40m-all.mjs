// Verify all 7 Acts of the 46-minute L01 master plus cross-act total clock & paper spacing (>= 5 min).
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {pictureFrames} from '../src/edits.mjs';

let globalFrames=0,lastPaperFrame=-Infinity,totalScenes=0;
for(let actNo=1;actNo<=7;actNo++){
  const res=spawnSync(process.execPath,['scripts/check-40m-act.mjs',String(actNo)],{stdio:'inherit'});
  if(res.status!==0)process.exit(res.status??1);
  const cut=JSON.parse(fs.readFileSync(path.join('src','acts',`act${actNo}`,'cut.json'),'utf8'));
  for(const row of cut.scenes){
    if(row.paper){
      assert.ok(globalFrames-lastPaperFrame>=300*cut.fps,
        `${row.id} (Act ${actNo}): paper plates must be spaced at least 5 minutes apart`);
      lastPaperFrame=globalFrames;
    }
    globalFrames+=pictureFrames(row);
    totalScenes++;
  }
}
const minutes=(globalFrames/3600).toFixed(2);
assert.ok(globalFrames>=40*3600&&globalFrames<=50*3600,`7-Act master duration out of 40–50m range: ${minutes}m`);
console.log(`All 7 Acts verified: ${totalScenes} scenes, ${globalFrames} frames (${minutes} min @ 60fps).`);
