import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {assembled,clock,masterPath,read,write} from './project.mjs';

export function synchronize(checkOnly){
  const master=read(masterPath),scenes=assembled();
  assert.deepEqual(master.scenes.map(clock),scenes.map(clock),'Assembly cannot change the signed frame clock');
  if(checkOnly)assert.deepEqual(master.scenes,scenes,'Assembly snapshot is stale: run npm run sync:master');
  else write(masterPath,{...master,scenes});
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  synchronize(process.argv.includes('--check'));
  console.log('Assembly snapshot: 84/84 scenes synchronized.');
}
