const lib=require('module').createRequire(__dirname+'/../../studio/package.json')
const {createCanvas,GlobalFonts}=lib('@napi-rs/canvas'),fs=require('fs')
GlobalFonts.registerFromPath(__dirname+'/../../studio/assets/fonts/lmroman12-regular.otf','LM12')
const sheet=createCanvas(3840,2160),ctx=sheet.getContext("2d")
const out=createCanvas(1920,1080),d=out.getContext("2d")
ctx.scale(2,2);ctx.textAlign='center';ctx.textBaseline='middle'
function label(text,sz,y,font,col,space=0) {
 ctx.font=sz+'px "'+font+'"';ctx.fillStyle=col;ctx.letterSpacing=space+'px'
 ctx.fillText(text,960,y)
}
const gold='#FFD43B',blue='#15B8FF',green='#2AC596',paper='#FFFAEF'
function layer(name,draw) {
 ctx.clearRect(0,0,1920,1080);draw()
 d.clearRect(0,0,1920,1080);d.imageSmoothingQuality='high';d.drawImage(sheet,0,0,1920,1080)
 fs.writeFileSync(name+'.png',out.toBuffer('image/png'))
}
layer('type',()=>{
 label('概率系统分析与应用概率',119,444,'Noto Serif CJK SC',paper,6)
})
layer('series',()=>{
 label('下一集   ·   第 1 讲　概率模型与公理',51,619,'Noto Sans CJK SC','#71D5FA',2)
})
layer('thanks',()=>{
 label('感谢 John Tsitsiklis 教授与 MIT OpenCourseWare',37,827,'Noto Sans CJK SC','#E4E4E4')
 label('Music by Vincent Rubinetti',42,900,'LM12','#D7D7D7')
})
layer('curve',()=>{
 const map=x=>[960+126*x,281-181*Math.exp(-x*x/2)]
 for(let n=-16;n<=16;n++){
  const [x,y]=map(n/5)
  ctx.fillStyle=n<0?blue:green;ctx.fillRect(x-3,y,6,282-y)
 }
 ctx.beginPath();for(let j=0;j<=700;j++){const x=(j-350)/100;ctx.lineTo(...map(x))}
 ctx.lineWidth=6;ctx.lineCap='round';ctx.strokeStyle=gold;ctx.stroke()
})
