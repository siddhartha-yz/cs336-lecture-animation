import path from 'node:path';
import assert from 'node:assert/strict';
export const crossfade=4;
// Place the midpoint of each four-second overlap exactly on the act boundary.
export function scorePlan(music, actFrames, musicDir, fps=60){
  assert.equal(music.mode,'lyria');
  assert.equal(music.tracks.length,4,'Expected four Lyria movements');
  assert.deepEqual(music.tracks.flatMap(t=>t.acts),[1,2,3,4,5,6,7],'Movements must cover all acts in order');
  const {bed_db:bed,voice_eq_cuts:cuts,sidechain_duck:duck,master}=music.mix;
  assert.ok(Number.isFinite(bed)&&typeof duck==='boolean');
  const eq=cuts.map(s=>{
    const m=/^(\d+(?:\.\d+)?)Hz\s+(-?\d+(?:\.\d+)?)dB$/.exec(s);
    assert.ok(m,'Invalid voice EQ: '+s);
    return `equalizer=f=${m[1]}:t=q:w=${Number(m[1])<1000?1.2:1.4}:g=${m[2]}`;
  });
  return {bed,eq,duck,output:path.basename(master),tracks:music.tracks.map((track,i)=>({
    file:musicDir?path.resolve(musicDir,path.basename(track.file)):path.resolve('../..',track.file),
    seconds:track.acts.reduce((s,k)=>s+actFrames[k-1],0)/fps+(i===0||i===3?crossfade/2:crossfade),
  }))};
}
