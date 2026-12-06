// Final assembly only. During act development the master is a clock index, not an edit lock.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const file='src/data/cut.json';
const master=JSON.parse(fs.readFileSync(file,'utf8'));
const scenes=Array.from({length:7},(_,i)=>
  JSON.parse(fs.readFileSync(`src/acts/act${i+1}/cut.json`,'utf8')).scenes).flat();
assert.equal(scenes.length,84);
if(process.argv.includes('--write')) {
  fs.writeFileSync(file,JSON.stringify({...master,scenes},null,2)+'\n');
  console.log('Updated '+file+' from all seven act cuts.');
} else {
  assert.deepEqual(master.scenes,scenes,'Final assembly requires synchronized cuts: run npm run sync:master');
}
