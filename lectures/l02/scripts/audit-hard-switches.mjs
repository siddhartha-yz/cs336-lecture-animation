// From lectures/l02: run once before editing (> before.json), then pass before.json
// to print only changed shots. Use the same clean clock and overrides as the native render.
import {deepStrictEqual} from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {bundleStoryRuntime} from './render-native-canvas.mjs';

const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'l02-switches-'));
try{
  const rt=createRequire(import.meta.url)(await bundleStoryRuntime(process.cwd(),tmp));
  const shots=[];
  for(let act=1;act<=7;act++){
    const rows=read(`src/acts/act${act}/cut.json`).scenes.map(s=>({...s,black_head:0,black_tail:0}));
    const table=Object.fromEntries(rows.map(s=>[s.id,s]));
    for(const [i,s] of rows.entries()){
      const frames=rt.storyMod.getHardSwitchesForScene(s,table,true,act);
      shots.push({act,shot:i+1,id:s.id,frames});
    }
  }
  if(!process.argv[2])console.log(JSON.stringify(shots,null,2));
  else {
    const before=read(process.argv[2]);
    deepStrictEqual(before.map(s=>[s.act,s.shot,s.id]),shots.map(s=>[s.act,s.shot,s.id]));
    const total=rows=>rows.reduce((n,s)=>n+s.frames.length,0);
    for(const [i,s] of shots.entries()){
      const old=before[i].frames;
      if(old.join()!==s.frames.join())console.log(`Act ${s.act} s${String(s.shot).padStart(2,'0')} ${s.id}: [${old}] -> [${s.frames}]`);
    }
    console.log(`${shots.length} shots: ${total(before)} -> ${total(shots)} switches`);
  }
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
