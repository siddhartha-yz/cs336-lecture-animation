// L10 was re-timed to live speech. Interpolate between source-time / scene-frame knots.
const map = require('./map.json')
const chunks = require('./chunks.json')
const chalk = require('./chalk.cjs')
const {offset} = require('./lecture.json')
const frame = t=>Math.round((t-offset)*60)
const omit = new Set(['Why is probability useful?', 'Is this useful?', "What's wrong?", 'The continuous case?', 'Uniform?', '?'])
module.exports = (m,rt) => {
  const intervals=[]
  for (const [id,knots] of Object.entries(map)) {
    const act=Number(id[1]), table=rt.actRows[act-1], row=table[id]
    for (let j=1;j<knots.length;j++) {
      const [a,lo]=knots[j-1], [b,hi]=knots[j]
      intervals.push({act,table,row,start:frame(a),end:frame(b),lo,hi})
    }
  }
  return idx=>{
    const {act,table,row,start,end,lo,hi}=intervals.find(u=>idx>=u.start && idx<u.end)
    const f=Math.min(row.frames-1,lo+(idx-start)*(hi-lo)/(end-start))
    const poses=rt.posesFor(row,f,table,true,act)
    for (const p of poses) p.marks=p.marks.filter(z=>!omit.has(z.value)&&(act===6||z.latex!=='?'))
    return chunks.some(([a,b])=>a<=idx && idx<b) ? chalk(m,rt,row.id,poses,idx) : poses
  }
}
