import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {actNumbers,actPath,clock,masterPath,read} from './project.mjs';
import {checkActData,signedInputs,bundledCharset,inspectorModule,reportAct} from './check-40m-act.mjs';
import {editFrames,forPlayback} from '../src/edits.mjs';
import {lintProject} from './lint-visuals.mjs';

lintProject();
const inputs=signedInputs(),charset=bundledCharset(),moduleURL=await inspectorModule();
const master=read(masterPath);assert.equal(master.lecture,7);assert.equal(master.fps,60);
const acts=actNumbers.map(k=>read(actPath(k)));
const frames=acts.map((cut,i)=>checkActData(i+1,cut,inputs));
const rows=acts.flatMap(a=>a.scenes);
assert.equal(rows.length,84);
assert.deepEqual(rows.map(clock),master.scenes.map(clock),'Master/Act clock mismatch');
const locked=acts.reduce((n,a)=>n+editFrames(forPlayback(a)),0),study=acts.reduce((n,a)=>n+editFrames(forPlayback(a,true)),0);
assert.equal(locked,166386);assert.equal(editFrames(master),locked);assert.equal(study,locked+7*180);

// Share one compiled audit and one font map. Each Act scans its own frame range.
const entry=new URL('data:text/javascript,'+encodeURIComponent(`
  import {parentPort,workerData} from 'node:worker_threads';
  const {inspectAct}=await import(workerData.moduleURL);
  parentPort.postMessage(inspectAct(workerData.cut,workerData.cut.act));
`));
const glyphs=await Promise.all(acts.map(cut=>new Promise((resolve,reject)=>{
  const w=new Worker(entry,{workerData:{moduleURL,cut}});let result;
  w.once('message',value=>{result=value;});w.once('error',reject);
  w.once('exit',code=>code===0&&result?resolve(result):reject(Error('Act '+cut.act+' audit failed: '+code)));
})));
acts.forEach((_,i)=>reportAct(i+1,frames[i],glyphs[i],charset));
console.log(`7 Acts / 84 scenes: ${locked} locked frames @ 60 fps; ${study} with study pauses.`);
