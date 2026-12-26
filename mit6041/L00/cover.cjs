// Frame pair: original 26:26.25, reading edition 26:04.25 (22 s intro removed).
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process')
const studio=path.resolve(__dirname,'../../studio')
const {createCanvas,GlobalFonts,loadImage}=require('module').createRequire(studio+'/package.json')('@napi-rs/canvas')
GlobalFonts.registerFromPath(studio+'/assets/fonts/lmroman12-regular.otf','LM12')
const [original,animation]=process.argv.slice(2)
if(!original||!animation)throw Error('Usage: node cover.cjs original.mp4 edition.mp4')
const start=require('../L01/lecture.json').offset
const t=1586.25
function grab(file,time,crop){
 const args=['-v','error','-threads','1','-ss',String(time),'-i',file,'-map','0:v:0','-vf',crop,'-frames:v','1','-threads','1','-f','image2pipe','-c:v','png','-']
 return loadImage(execFileSync('ffmpeg',args,{maxBuffer:8000000}))
}
async function main(){
 const frame=await grab(original,t,'crop=286:288:14:4,scale=1072:1080:flags=lanczos')
 const diagram=await grab(animation,t-start,'crop=810:382:118:48,scale=900:424:flags=lanczos')
 const c=createCanvas(1920,1080),g=c.getContext('2d')
 g.fillStyle='#000';g.fillRect(0,0,1920,1080)
 g.drawImage(frame,0,0)
 // The chalk marks reach farther to the right than the lectern.
 function veil(x,y,u,v,stops){
  const grad=g.createLinearGradient(x,y,u,v)
  for(const [p,a] of stops)grad.addColorStop(p,'rgba(0,0,0,'+a+')')
  g.fillStyle=grad;g.fillRect(0,0,1072,1080)
 }
 veil(436,480,815,912,[[0,0],[.19,.09],[.5,.58],[.8,.94],[1,1]])
 veil(570,0,942,0,[[0,0],[.2,.06],[.49,.19],[.72,.48],[.9,.91],[1,1]])
 veil(0,0,0,132,[[0,.65],[.42,.39],[1,0]])
 veil(0,0,118,0,[[0,.71],[.65,.13],[1,0]])
 g.globalCompositeOperation='screen'
 g.drawImage(diagram,974,42)
 g.globalCompositeOperation='source-over'
 function label(s,x,y,f,ls,col,stroke=0){
  g.font=f;g.letterSpacing=ls+'px';g.fillStyle=col;g.fillText(s,x,y)
  if(stroke){g.strokeStyle=col;g.lineWidth=stroke;g.strokeText(s,x,y)}
 }
 label('概率论',1028,711,'600 254px "Noto Serif CJK SC"',13,'#FFFFFF')
 label('MIT 6.041',1044,871,'81px LM12',1,'#FFFFFF',1.3)
 label('课堂原声',1478,868,'500 75px "Noto Sans CJK SC"',5,'#FFD43B')
 fs.writeFileSync('cover.png',c.toBuffer('image/png'))
 for(const width of [896,320]){
  const p=createCanvas(width,width*9/16),a=p.getContext('2d')
  a.imageSmoothingQuality='high';a.drawImage(c,0,0,p.width,p.height)
  fs.writeFileSync('proof-'+width+'.png',p.toBuffer('image/png'))
 }
}
main()
