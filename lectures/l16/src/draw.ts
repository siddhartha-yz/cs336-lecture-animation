import {staticFile} from 'remotion';
import {PALETTE as P} from './theme/palette';
import {plates} from './plates';
import {H,W,type Shot} from './timeline';
import {fontFaces} from './fonts.mjs';
import {subtitleAt} from './captions';
import {clamp, type Pose,type Text} from './stage';
import {paintTex} from './tex';

const fonts={
  symbol:'"Film Symbol", "Film Globe", "Film Mono", sans-serif',
  math:'"Film Latin", "Film Mono", "Film Symbol", "Film Globe", "Film Chinese", "Film Sans", serif',
  serif:'"Film Chinese", "Film Sans", "Film Latin", "Film Mono", "Film Symbol", "Film Globe", serif',
  mono:'"Film Mono", "Film Symbol", "Film Globe", "Film Chinese", "Film Sans", monospace',
};
const images=new Map<string,CanvasImageSource>();
export function setPlateImage(id:string,image:CanvasImageSource){images.set(id,image);}
export function clearPlateImages(){images.clear();}
const metricsCache=new Map<string,{width:number;y0:number;offsets?:number[]}>();
let ready:Promise<unknown>|undefined;
export function loadAssets(){
  return ready??=Promise.all([
    ...fontFaces.map(async ([family,file])=>{
      const f=await new FontFace(family,`url(${staticFile('fonts/'+file)})`).load();
      document.fonts.add(f);
    }),
    ...Object.entries(plates).map(async ([id,p])=>{
      const image=new Image();
      image.src=staticFile('plates/'+p.file);
      await image.decode();
      if(p.kind==='raster'&&(image.naturalWidth!==p.pixels[0]||image.naturalHeight!==p.pixels[1]))
        throw Error('Unexpected plate dimensions for '+id);
      images.set(id,image);
    }),
  ]);
}

function text(g:CanvasRenderingContext2D,m:Text){
  const {value,x,y,size,align,font,a,rise,color}=m;
  g.save();g.translate(x,y);g.scale(size/128,size/128);
  const fontSpec=`${m.weight} 128px ${fonts[font]}`;
  g.font=fontSpec;
  g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle=color;
  const cacheKey=`${fontSpec}\0${value}`;
  let cached=metricsCache.get(cacheKey);
  if(!cached){
    const line=g.measureText(value);
    cached={
      width:line.width,
      y0:(line.actualBoundingBoxAscent-line.actualBoundingBoxDescent)*.5,
    };
    if(metricsCache.size>=4096)metricsCache.clear();
    metricsCache.set(cacheKey,cached);
  }
  const l=-cached.width*({left:0,center:.5,right:1}[align]);
  const y0=cached.y0;
  const alpha=g.globalAlpha*clamp(a);
  if(rise>=1){
    g.globalAlpha=alpha;
    g.fillText(value,l,y0);
  }else{
    const glyphs=Array.from(value),delay=Math.min(.47,.04*(glyphs.length-1));
    if(!cached.offsets){
      const offs:number[]=new Array(glyphs.length);
      let prefix='';
      for(let i=0;i<glyphs.length;i++){
        offs[i]=i===0?0:g.measureText(prefix).width;
        prefix+=glyphs[i];
      }
      cached.offsets=offs;
    }
    const offs=cached.offsets;
    for(let i=0;i<glyphs.length;i++){
      const on=1-(1-clamp((rise-delay*i/Math.max(1,glyphs.length-1))/(1-delay)))**3;
      g.globalAlpha=alpha*on;
      if(on)g.fillText(glyphs[i],l+offs[i],y0+128*.15*(1-on));
    }
  }
  g.restore();
}

export function paint(g:CanvasRenderingContext2D,poses:Pose[],width:number,height:number){
  g.setTransform(width/W,0,0,height/H,0,0);
  g.globalAlpha=1;g.fillStyle=P.bg;g.fillRect(0,0,W,H);
  g.lineCap='round';g.lineJoin='round';
  for(const p of poses){
    g.save();
    if(p.iris){
      g.beginPath();g.arc(p.iris.x,p.iris.y,p.iris.radius,0,2*Math.PI);g.clip();
    }
    if(p.camera){
      const {scale,dx,dy,pivot:[x,y]}=p.camera;
      g.translate(x+dx,y+dy);g.scale(scale,scale);g.translate(-x,-y);
    }
    for(const m of p.marks){
      if(m.kind==='text'){g.globalAlpha=1;text(g,m);continue;}
      if(m.kind==='tex'){g.globalAlpha=1;paintTex(g,m);continue;}
      if(m.kind==='plate'){
        const image=images.get(m.id);
        if(!image)throw Error('Undeclared artwork: '+m.id);
        g.globalAlpha=clamp(m.a);
        if(m.reveal<1){
          const [x,y,w,h]=m.box;
          g.save();g.beginPath();g.rect(x,y,w*m.reveal,h);g.clip();
          g.drawImage(image,...m.box);g.restore();
        }else g.drawImage(image,...m.box);
        continue;
      }
      g.globalAlpha=clamp(m.a);
      if(m.kind==='dot'){
        g.beginPath();g.arc(m.x,m.y,m.r,0,2*Math.PI);
        g.fillStyle=m.color;g.fill();continue;
      }
      g.lineWidth=m.st;
      if(m.kind==='rect'){
        if(m.fill){
          g.fillStyle=m.fill;
          g.globalAlpha=clamp(m.a)*(m.material==='glass'?.38:1);g.fillRect(...m.box);
        }
        if(m.line){
          g.strokeStyle=m.line;g.globalAlpha=clamp(m.a);
          g.setLineDash(m.dashed?[11,9]:[]);
          g.strokeRect(...m.box);g.setLineDash([]);
        }
      }else if(m.kind==='line'){
        const [x,y,a,b]=m.dots;
        g.beginPath();g.moveTo(x,y);g.lineTo(a,b);
        if(m.arrow&&Math.hypot(a-x,b-y)>6){
          const q=Math.atan2(b-y,a-x);
          g.moveTo(a-10*Math.cos(q-.53),b-10*Math.sin(q-.53));g.lineTo(a,b);
          g.lineTo(a-10*Math.cos(q+.53),b-10*Math.sin(q+.53));
        }
        g.setLineDash(m.dashed?[11,9]:[]);g.strokeStyle=m.color;g.stroke();g.setLineDash([]);
      }else if(m.kind==='path'){
        g.beginPath();
        for(const [i,[x,y]] of m.points.entries()){if(i)g.lineTo(x,y);else g.moveTo(x,y);}
        g.setLineDash(m.dashed?[11,9]:[]);g.strokeStyle=m.color;g.stroke();g.setLineDash([]);
      }else{
        g.beginPath();g.arc(m.x,m.y,m.r,-Math.PI/2,2*Math.PI*m.t-Math.PI/2);
        g.strokeStyle=m.color;g.stroke();
      }
    }
    g.restore();
  }
}

// Each engine measures once per caption; CJK may wrap between characters, Latin words stay intact.
const captionLayouts = new WeakMap<CanvasRenderingContext2D, Map<string,string[]>>();
function linesFor(ctx: CanvasRenderingContext2D, text: string) {
  let cache=captionLayouts.get(ctx);
  if(!cache) captionLayouts.set(ctx,cache=new Map());
  const found=cache.get(text);
  if(found)return found;
  const maxWidth=.88*W, lines:string[]=[];
  for(const para of text.split('\n')){
    if(ctx.measureText(para).width<=maxWidth){lines.push(para);continue;}
    let line='';
    for(const token of para.match(/[A-Za-z0-9]+(?:[.-][A-Za-z0-9]+)*|./gu)??[]){
      if(line&&ctx.measureText(line+token).width>maxWidth){
        lines.push(line.trimEnd());line=token.trimStart();
      }else line+=token;
    }
    if(line)lines.push(line);
  }
  if(lines.length>2)throw Error('Split this caption into shorter timed windows: '+text);
  cache.set(text,lines);
  return lines;
}
// Both Skia and Remotion burn captions with the same font metrics and frame.
export function paintSubtitle(ctx: CanvasRenderingContext2D, row: Shot, f: number, w: number, h: number) {
  const cap = subtitleAt(row, f);
  if (!cap) return;
  ctx.save();
  ctx.setTransform(w/W,0,0,h/H,0,0);
  const size = cap.text.length > 28 ? 48 : cap.text.length > 23 ? 54 : 60;
  ctx.font = '600 '+size+'px '+fonts.serif;
  ctx.fillStyle = P.white; ctx.globalAlpha = cap.opacity;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lines=linesFor(ctx,cap.text);
  lines.forEach((line,i)=>ctx.fillText(line,W/2,991+(i-(lines.length-1)/2)*size*1.24));
  ctx.restore();
}
