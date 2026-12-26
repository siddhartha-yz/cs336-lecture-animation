// Usage: node mit6041/check.cjs [directory for sample PNGs]
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {openLecture,masterFrame} = require('./frame.cjs')
const dir=process.argv[2]
if (dir) fs.mkdirSync(dir,{recursive:true})
let total=0,pairs=0
for(let n=1;n<=25;n++){
  const key='L'+String(n).padStart(2,'0')
  const {info,rows,draw}=openLecture(key)
  const {frames,chapters,removedVideoSeconds,boardRevisions=[]}=info
  assert.equal(chapters.length,6)
  assert.equal(require('./'+key+'/mix.json').samples,frames*800)
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
  if(key!=='L10'){
    let next=0
    for (const row of rows) {
      assert.equal(next,row.startFrame,row.id)
      next+=row.frames
    }
    assert.equal(masterFrame(frames,removedVideoSeconds),next)
  }
  const points=chapters.map(([a,b])=>Math.floor((+a + +b)*30))
  for(const [a,b] of boardRevisions) points.push(Math.floor((a+b)/2))
  if(key==='L01') points.push(14*60,1564.25*60)
  if(key==='L09') points.push(1799*60)
  if(key==='L10') points.push(350*60)
  for(const f of points){
    const image=draw(f)
    assert.equal(image.width,1920)
    assert.equal(image.height,1080)
    if (dir) fs.writeFileSync(path.join(dir,key+'-'+f+'.png'),image.toBuffer('image/png'))
  }
  console.log(key,info.title,rows.length,'scenes,',points.length,'frames rendered')
  total+=frames
  pairs+=info.subtitlePairs
}
assert.equal(total,4518408)
assert.equal(pairs,18480)
const {shots,pages,voice}=require('./L00/timeline.json')
assert.equal(voice.length,6)
assert.equal(pages.length,18)
let end=0
for(const [a,b,i,x,y] of shots){
  assert.equal(a,end)
  if(i) assert(y<=require('./L'+String(i).padStart(2,'0')+'/lecture.json').frames)
  end=b
}
assert.equal(end,5190)
console.log(total,'lecture frames;',pairs,'caption pairs;',end,'trailer frames')
