import assert from 'node:assert/strict';

// Offsets index the original string, including its spaces. Dotted identifiers,
// hyphenated names, numbers and an attached () are single tokens.
export function legalBreaks(text) {
  const inside=new Set();
  for(const m of text.matchAll(/[A-Za-z0-9_]+(?:[.:'’/+−-][A-Za-z0-9_]+)*(?:\(\))?|——/gu)){
    for(let i=m.index+1;i<m.index+m[0].length;i++)inside.add(i);
  }
  const offsets=new Set([0,text.length]);
  let i=0;
  for(const ch of text){
    i+=ch.length;
    if(i<text.length && !inside.has(i) && !/[「《（“‘(【]\s*$/u.test(text.slice(0,i)) &&
       !/^\s*[，。！？；：、」》）”’】)％%]/u.test(text.slice(i)))offsets.add(i);
  }
  return offsets;
}

// Keep intake time anchors; where a break moves within a sub_window,
// interpolate only inside that window, not across the whole shot.
export function alignCaptions(sub, timing) {
  const seed=timing.sub_windows;
  assert.equal(seed.map(c=>c[2]).join(''),sub,timing.id+': sub_windows disagree with narration');
  const wordStarts=new Set([...new Intl.Segmenter('zh-CN',{granularity:'word'}).segment(sub)].map(s=>s.index));
  const offsets=[...legalBreaks(sub)].sort((a,b)=>a-b);
  const target=[0],width=[0],time=[seed[0][0]];
  for(const [a,b,text] of seed){
    const start=target.at(-1);
    target.push(start+text.length);
    for(let j=1;j<=text.length;j++){
      width.push(width.at(-1)+(/[^\x00-\x7F]/u.test(text[j-1])?1:.60));
      time.push(Math.round(a+(b-a)*j/text.length));
    }
  }
  let layer=new Map([[0,{cost:0}]]);
  const layers=[layer];
  for(const [k,ideal] of target.entries()){
    if(k===0)continue;
    const next=new Map(),last=k===seed.length;
    for(const end of last?[sub.length]:offsets){
      if(end===0||(!last&&end===sub.length))continue;
      const boundaryCost=(end-ideal)**2+
        (/[，。！？；：、]\s*$/u.test(sub.slice(0,end))?-3:wordStarts.has(end)?0:8);
      for(const [start,prev] of layer){
        const w=width[end]-width[start];
        if(w<=0||w>27||!sub.slice(start,end).trim()||time[end]<=time[start])continue;
        const cost=prev.cost+boundaryCost+(Math.max(0,5-w)**2)*3;
        if(!next.has(end)||cost<next.get(end).cost)next.set(end,{cost,start});
      }
    }
    layers.push(next); layer=next;
  }
  assert.ok(layer.has(sub.length),timing.id+': no readable line split fits the intake windows');
  const caps=[]; let end=sub.length;
  for(let k=seed.length;k>0;k--){
    const {start}=layers[k].get(end);
    caps.unshift([time[start],time[end],sub.slice(start,end)]); end=start;
  }
  return caps;
}

export function checkCaptions(row,sub) {
  const {captions,frames,id}=row;
  assert.ok(captions.length,id+': missing subtitles');
  assert.equal(captions.map(c=>c[2]).join(''),sub,id+': caption text differs from narration');
  assert.ok(!sub.includes('**'),id+': Markdown in captions');
  const breaks=legalBreaks(sub);
  let prev=0,pos=0;
  for(const [a,b,text] of captions){
    assert.ok(Number.isInteger(a)&&Number.isInteger(b)&&prev<=a&&a<b&&b<=frames&&text.trim(),id+`: invalid caption [${a},${b})`);
    assert.ok(!/[「《（“‘(【]\s*$/u.test(text),id+': dangling opening punctuation: '+text);
    pos+=text.length;
    assert.ok(breaks.has(pos),id+`: split punctuation or word at “…${sub.slice(Math.max(0,pos-8),pos)}|${sub.slice(pos,pos+8)}…”`);
    prev=b;
  }
  assert.ok(captions[0][0]<=120,id+': caption head gap > 120f');
  assert.ok(frames-(row.black_tail??0)-prev<=60,id+': caption tail gap > 60f');
}
