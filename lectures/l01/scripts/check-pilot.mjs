// Without private media the checked-in cut is still a complete render clock.
// A voiced export additionally verifies it against the actual signed-off take.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const cut = JSON.parse(readFileSync('src/data/pilot.json','utf8'));
assert.equal(cut.fps, 60);
assert.deepEqual(cut.scenes.map(r => [r.id, r.frames]), [['cold_open',1291], ['token_atom',1137]]);
const ref = process.argv[2] && JSON.parse(readFileSync(process.argv[2], 'utf8'));
let start = 0, lines = 0;
if (ref) {
  assert.equal(cut.fps,ref.fps);
  assert.deepEqual(cut.scenes.map(r=>r.id),ref.cues.map(c=>c.id));
}
for (const [i,row] of cut.scenes.entries()) {
  assert.equal(row.captions.length, row.beats.length, row.id + ': missing beat');
  assert.equal(new Set(row.beats.map(b=>b.cue)).size,row.beats.length);
  for (const [j,beat] of row.beats.entries()) {
    assert.equal(beat.wordFrame,row.cues[beat.cue]);
    assert.equal(beat.wordFrame,row.captions[j][0]);
  }
  if (ref) {
    const cue=ref.cues[i];
    assert.deepEqual([start,start+row.frames,row.frames], [cue.start_frame,cue.end_frame,cue.frames]);
    assert.deepEqual(row.captions.map(([a,b,t])=>[a+start,b+start,t]),
      ref.beats.filter(b=>b.cue===row.id).map(b=>[b.start_f,b.end_f,b.text]));
  }
  start += row.frames; lines += row.beats.length;
}
assert.equal(start,2428); assert.equal(lines,14);
if (ref) { assert.equal(start,ref.total_frames); assert.equal(lines,ref.beats.length); }
console.log(`L01 pilot: ${start} frames @ ${cut.fps} fps; ${lines} caption/beat pairs` +
  (ref?' match the locked voice manifest.':' (public cut, no audio required).'));
