import path from 'node:path';
import assert from 'node:assert/strict';
export const crossfade=4;

function resolveActGroups(tracks, totalActs, customMap){
  if(customMap){
    if(Array.isArray(customMap)){
      if(customMap.length>0&&Array.isArray(customMap[0])){
        return tracks.slice(0,customMap.length).map((t,i)=>({...t,acts:customMap[i]}));
      }
      if(customMap.length===totalActs&&customMap.every(Number.isInteger)){
        const grouped=[];
        for(let a=1;a<=totalActs;a++){
          const ti=customMap[a-1];
          assert.ok(ti>=0&&ti<tracks.length,`act_bgm_map track index out of range: ${ti}`);
          if(grouped.length&&grouped.at(-1).ti===ti)grouped.at(-1).acts.push(a);
          else grouped.push({ti,acts:[a]});
        }
        return grouped.map(g=>({...tracks[g.ti],acts:g.acts}));
      }
    }else if(typeof customMap==='object'){
      const grouped=[];
      for(let a=1;a<=totalActs;a++){
        const ref=customMap[String(a)]??customMap[`act${a}`];
        const ti=typeof ref==='number'?ref:tracks.findIndex(t=>t.role===ref||path.basename(t.file??'')===path.basename(String(ref??'')));
        assert.ok(ti>=0&&ti<tracks.length,`act_bgm_map could not resolve Act ${a}: ${ref}`);
        if(grouped.length&&grouped.at(-1).ti===ti)grouped.at(-1).acts.push(a);
        else grouped.push({ti,acts:[a]});
      }
      return grouped.map(g=>({...tracks[g.ti],acts:g.acts}));
    }
  }
  const expected=Array.from({length:totalActs},(_,i)=>i+1);
  const declared=tracks.flatMap(t=>Array.isArray(t.acts)?t.acts:[]);
  if(declared.length===totalActs&&declared.every((v,i)=>v===expected[i])){
    return tracks;
  }
  const m=Math.min(tracks.length,totalActs);
  assert.ok(m>=1,'music.json has no tracks');
  const assigned=[];
  for(let i=0;i<m;i++){
    const a0=Math.floor(i*totalActs/m)+1;
    const a1=Math.floor((i+1)*totalActs/m);
    const slice=[];
    for(let a=a0;a<=a1;a++)slice.push(a);
    if(slice.length)assigned.push({...tracks[i],acts:slice});
  }
  return assigned;
}

export function scorePlan(music, actFrames, musicDir, fps=60, customActBgmMap=null){
  if(!music||music.mode==='none'){
    return {mode:'none',bed:-22,eq:[],duck:false,output:null,tracks:[]};
  }
  assert.equal(music.mode,'lyria');
  assert.ok(Array.isArray(music.tracks)&&music.tracks.length>=1,'Expected at least one Lyria movement');
  const mapped=resolveActGroups(music.tracks,actFrames.length,customActBgmMap??music.act_bgm_map??null);
  const expected=Array.from({length:actFrames.length},(_,i)=>i+1);
  assert.deepEqual(mapped.flatMap(t=>t.acts),expected,'Movements must cover all acts in order');
  const {bed_db:bed,voice_eq_cuts:cuts=[],sidechain_duck:duck,master}=music.mix;
  assert.ok(Number.isFinite(bed)&&typeof duck==='boolean');
  const eq=cuts.map(s=>{
    const m=/^(\d+(?:\.\d+)?)Hz\s+(-?\d+(?:\.\d+)?)dB$/.exec(s);
    assert.ok(m,'Invalid voice EQ: '+s);
    return `equalizer=f=${m[1]}:t=q:w=${Number(m[1])<1000?1.2:1.4}:g=${m[2]}`;
  });
  const n=mapped.length;
  return {mode:'lyria',bed,eq,duck,output:path.basename(master),tracks:mapped.map((track,i)=>({
    file:musicDir?path.resolve(musicDir,path.basename(track.file)):path.resolve('../..',track.file),
    seconds:track.acts.reduce((s,k)=>s+actFrames[k-1],0)/fps+(n===1?0:(i===0||i===n-1?crossfade/2:crossfade)),
  }))};
}
