const req=require('module').createRequire(__dirname+'/../../studio/package.json');
const {createCanvas,loadImage}=req('@napi-rs/canvas'),fs=require('fs');

const cues=JSON.parse(fs.readFileSync('pages.json','utf8'));
const S=2,W=1920*S,H=180*S;
const cv=createCanvas(W,H),ctx=cv.getContext('2d');
const dst=createCanvas(W/S,H/S),d=dst.getContext('2d');
const start=Number(process.argv[2]);

async function add(j,zh){
 const line=createCanvas(W,160*S),g=line.getContext("2d");
 const img=await loadImage('line-'+String(j).padStart(String(cues.length*2).length,'0')+'.png');
 g.clearRect(0,0,line.width,line.height);
 g.drawImage(img,0,0);
 const a=g.getImageData(0,0,W,line.height);
 let t=400,b=0,x0=W,x1=0;
 for(let y=0;y<line.height;y++)for(let x=0;x<W;x++){
   let k=4*(y*W+x);
   if(a.data[k+3]<4)continue;
   t=Math.min(t,y);b=Math.max(b,y);x0=Math.min(x0,x);x1=Math.max(x1,x);
   a.data[k]=a.data[k+1]=a.data[k+2]=255;
 }
 const base=zh?-42:79;

 let dy=zh? Math.min(base, 90*S-b):base;
 if(zh)dy=Math.max(dy,6*S-t);
 if(x0<80*S||x1>W-80*S||t+dy<0||b+dy>=H)throw Error('margin '+j);
 g.putImageData(a,0,0);
 if(zh){
   const edge=createCanvas(W,160*S),e=edge.getContext('2d');
   e.drawImage(line,0,0);e.globalCompositeOperation='source-in';
   e.fillStyle='#100950';e.fillRect(0,0,W,160*S);
   for(let i=0;i<32;i++){
    const ang=i*Math.PI/16;
    ctx.drawImage(edge,Math.round(7*Math.cos(ang)),dy+Math.round(7*Math.sin(ang)));
   }
 }
 ctx.drawImage(line,0,dy);
 return [Math.floor((dy+t)/S),Math.ceil((dy+b)/S)];
}
function save(n){
 d.imageSmoothingEnabled=true;d.imageSmoothingQuality='high';
 d.drawImage(cv,0,0,W/S,H/S);
 fs.writeFileSync(n+'.png',dst.toBuffer('image/png'));
}
(async()=>{
 ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);save('blank');
 for(let i=start;i<Math.min(start+36,cues.length);i++){
   ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
   const z=await add(2*i+1,true),e=await add(2*i+2,false);
   if(e[0]-z[1]<9||z[0]<5||e[1]>=166)throw Error([i,z,e]);
   save('card'+i);

 }

})().catch(e=>{console.error(e);process.exit(1)});
