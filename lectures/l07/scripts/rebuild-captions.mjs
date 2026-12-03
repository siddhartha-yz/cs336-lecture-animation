// Rebuild only the requested Act. Other Acts and the assembly snapshot stay untouched.
import path from 'node:path';
import {actPath,actNumber,intake,read,write} from './project.mjs';
import {alignCaptions,checkCaptions} from './caption-rules.mjs';

const file=actPath(actNumber(process.argv[2])), cut=read(file);
const mapById=xs=>new Map(xs.map(x=>[x.id,x]));
const narration=mapById(read(path.join(intake,'narration.json')));
const timings=mapById(read(path.join(intake,'word-timings.json')).cues);
for(const row of cut.scenes){
  const {sub}=narration.get(row.id);
  row.captions=alignCaptions(sub,timings.get(row.id));
  checkCaptions(row,sub);
}
write(file,cut);
console.log(`Act ${cut.act}: rebuilt captions for ${cut.scenes.length} shots.`);
