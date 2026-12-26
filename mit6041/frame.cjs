// Draw on the reading edition's 60 fps clock. No recordings or cloud services required.
const fs = require('node:fs')
const path = require('node:path')
const { once } = require('node:events')
const studio = path.resolve(__dirname, '../studio')
const dep = require('node:module').createRequire(path.join(studio,'package.json'))
const { createCanvas, GlobalFonts, Path2D } = dep('@napi-rs/canvas')
globalThis.Path2D = Path2D
globalThis.__skiaCreateCanvas = createCanvas
for (const face of ['regular','bold']) {
  const file = path.join(studio,'assets/fonts/lmroman12-'+face+'.otf')
  GlobalFonts.registerFromPath(file,'Film Latin')
  if (face==='regular') GlobalFonts.registerFromPath(file,'Latin')
}

function bundle(key) {
  // Bundle the project and Studio together, loading npm modules from studio/node_modules.
  const temp = fs.mkdtempSync(path.join(studio,'node_modules/.reader-'))
  const outfile = path.join(temp,'frame.cjs')
  try {
    dep('esbuild').buildSync({
      stdin:{contents:`export * from '../studio/core'; export * as proj from './${key}/index';`,
             resolveDir:__dirname,loader:'ts'},
      bundle:true, platform:'node', packages:'external', outfile
    })
    return require(outfile)
  } finally {
    delete require.cache[outfile]
    fs.rmSync(temp,{recursive:true,force:true})
  }
}

// The two reading cuts remove different intervals from the picture and sound.
function masterFrame(frame, cuts=[]) {
  for (const [a,b] of cuts)
    if (frame>=Math.round(a*60)) frame+=Math.round(b*60)-Math.round(a*60)
  return frame
}

function openLecture(key) {
  if (!/^L(0[1-9]|1[0-9]|2[0-5])$/.test(key)) throw Error('Expected L01 … L25')
  const info = require('./'+key+'/lecture.json')
  const m = bundle(key), {proj} = m
  const rt = proj.continuous?.() ?? m.createStoryRuntime(proj.actCuts,proj.actPainters)
  const cv = createCanvas(m.W,m.H), ctx = cv.getContext('2d')
  const rows = proj.actCuts.flatMap(c=>c.scenes)
  const board = key==='L10' ? require('./L10/board.cjs')(m,rt) : null
  function draw(frame) {
    if (!Number.isInteger(frame) || frame<0 || frame>=info.frames) throw RangeError(key+' frame '+frame)
    const f=masterFrame(frame,info.removedVideoSeconds)
    if (key==='L01' && (f<19140 || (f>=53880 && f<75090))) {
      require('./L01/performance.cjs')(ctx,m.paintTex,22+f/60)
    } else if (board) {
      m.paint(ctx,board(f),m.W,m.H)
    } else {
      const row=rows.find(s=>s.startFrame<=f && f<s.startFrame+s.frames)
      if (!row) throw Error('Unmapped frame '+f)
      const local=f-row.startFrame
      const poses=proj.continuous ? rt(row,local) :
        rt.posesFor(row,local,rt.actRows[row.act-1],true,row.act)
      m.paint(ctx,poses,m.W,m.H)
    }
    return cv
  }
  return {info,rows,draw}
}
module.exports={openLecture,masterFrame}

async function main([key,seconds,out,count='1']) {
  const start=Math.round(Number(seconds)*60), n=Number(count)
  if (!out || !Number.isInteger(start) || !Number.isSafeInteger(n) || n<1 || (n>1 && out!=='-'))
    throw Error('Usage: node frame.cjs L09 1799 still.png  OR  node frame.cjs L09 1799 - 120 | ffmpeg …')
  const {draw,info}=openLecture(key)
  if (start<0 || start+n>info.frames) throw RangeError('Outside the lecture')
  if (out!=='-') return fs.writeFileSync(out,draw(start).toBuffer('image/png'))
  for (let i=0;i<n;i++) {
    if (!process.stdout.write(draw(start+i).data())) await once(process.stdout,'drain')
  }
}
if (require.main===module) main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1})
