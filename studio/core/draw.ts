const staticFile = (p: string) => p;
import {PALETTE as P} from './palette';
import {plates} from './plates';
import {H,W,type Shot} from './timeline';
import {fontFaces} from './fonts.mjs';
import {subtitleAt} from './captions';
import {clamp, mix, type Bounds, type Point, type Pose, type Text} from './stage';
import {paintTex} from './tex';
import {
  createOffscreenCanvas,
  paintBooktabsRule,
  paintInkBezier,
  paintInkLine,
  paintPaperSheet,
  paintPaperToothOverlay,
  paintWatercolor,
  resolvePaperInkColor,
} from './paper-texture';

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
const TEXT_SPRITE_CACHE_LIMIT=2048;
type TextSprite={canvas:CanvasImageSource;w:number;h:number;originX:number;originY:number};
const textSpriteCache=new Map<string,TextSprite>();
export function clearTextSpriteCache(){textSpriteCache.clear();}

function pickTextBakeSize(size:number):number{
  // Bake at ~2x target font size (exact 0.5x downscale for all even sizes) so Skia covers
  // every source texel without decimating thin serif hairlines (avoiding 128px -> 16px 8x aliasing)
  // while retaining smooth subpixel motion without hinting snap.
  return Math.min(256,Math.max(24,Math.ceil((Math.max(8,size)*2)/4)*4));
}

function getCachedTextSprite(key:string):TextSprite|undefined{
  const hit=textSpriteCache.get(key);
  if(hit){
    textSpriteCache.delete(key);
    textSpriteCache.set(key,hit);
  }
  return hit;
}

function bakeTextSprite(
  g:CanvasRenderingContext2D,
  bakeSize:number,
  fontSpec:string,
  resolvedColor:string,
  str:string,
):TextSprite|null{
  if(!str.trim())return null;
  const key=`${fontSpec}\0${resolvedColor}\0${str}`;
  const hit=getCachedTextSprite(key);
  if(hit)return hit;

  g.font=fontSpec;
  g.textAlign='left';
  g.textBaseline='alphabetic';
  const tm=g.measureText(str);
  const rawLeft=Math.max(0,Number.isFinite(tm.actualBoundingBoxLeft)?tm.actualBoundingBoxLeft:0);
  const rawRight=Math.max(tm.width,Number.isFinite(tm.actualBoundingBoxRight)?tm.actualBoundingBoxRight:tm.width);
  const rawAscent=Math.max(
    bakeSize*.85,
    Number.isFinite(tm.actualBoundingBoxAscent)?tm.actualBoundingBoxAscent:bakeSize*.9,
  );
  const rawDescent=Math.max(
    bakeSize*.25,
    Number.isFinite(tm.actualBoundingBoxDescent)?tm.actualBoundingBoxDescent:bakeSize*.3,
  );
  // Generous padding in 2x bake space so italic/serif overhangs never clip and bilinear sampling has clean alpha edges.
  const padX=Math.max(4,Math.ceil(bakeSize*.22));
  const padY=Math.max(4,Math.ceil(bakeSize*.20));
  const originX=Math.ceil(rawLeft)+padX;
  const originY=Math.ceil(rawAscent)+padY;
  const cw=Math.max(2,Math.ceil(rawLeft+rawRight)+padX*2);
  const ch=Math.max(2,Math.ceil(rawAscent+rawDescent)+padY*2);

  const oc=createOffscreenCanvas(cw,ch);
  if(!oc)return null;
  const octx=oc.getContext('2d');
  octx.font=fontSpec;
  octx.textAlign='left';
  octx.textBaseline='alphabetic';
  octx.fillStyle=resolvedColor;
  octx.fillText(str,originX,originY);

  const sprite:TextSprite={
    canvas:oc as unknown as CanvasImageSource,
    w:cw,
    h:ch,
    originX,
    originY,
  };
  if(textSpriteCache.size>=TEXT_SPRITE_CACHE_LIMIT){
    const oldest=textSpriteCache.keys().next().value;
    if(oldest!==undefined)textSpriteCache.delete(oldest);
  }
  textSpriteCache.set(key,sprite);
  return sprite;
}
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

function text(g:CanvasRenderingContext2D,m:Text,onPaper=false){
  const {value,x,y,size,align,font,a,rise,color}=m;
  const alpha=g.globalAlpha*clamp(a);
  if(alpha<=0||!value)return;
  g.save();
  if(onPaper)g.globalCompositeOperation='multiply';
  const bakeSize=pickTextBakeSize(size);
  const fontSpec=`${m.weight} ${bakeSize}px ${fonts[font]}`;
  const resolvedColor=resolvePaperInkColor(color,onPaper);
  const cacheKey=`${fontSpec}\0${value}`;
  let cached=metricsCache.get(cacheKey);
  if(!cached){
    g.font=fontSpec;
    g.textAlign='left';g.textBaseline='alphabetic';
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
  const sc=size/bakeSize;

  const paintPiece=(str:string,drawX:number,drawY:number,effAlpha:number)=>{
    if(effAlpha<=0||!str.trim())return;
    const sprite=bakeTextSprite(g,bakeSize,fontSpec,resolvedColor,str);
    if(sprite){
      g.globalAlpha=effAlpha;
      g.imageSmoothingEnabled=true;
      g.imageSmoothingQuality='high';
      g.drawImage(
        sprite.canvas,
        x+(drawX-sprite.originX)*sc,
        y+(drawY-sprite.originY)*sc,
        sprite.w*sc,
        sprite.h*sc,
      );
      return;
    }
    // Safe fallback when offscreen canvas factory is unavailable
    g.save();
    g.translate(x,y);g.scale(sc,sc);
    g.font=fontSpec;
    g.textAlign='left';g.textBaseline='alphabetic';
    g.fillStyle=resolvedColor;
    g.globalAlpha=effAlpha;
    g.fillText(str,drawX,drawY);
    g.restore();
  };

  if(rise>=1){
    paintPiece(value,l,y0,alpha);
  }else{
    const glyphs=Array.from(value),delay=Math.min(.47,.04*(glyphs.length-1));
    if(!cached.offsets){
      g.font=fontSpec;
      g.textAlign='left';g.textBaseline='alphabetic';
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
      if(on>0)paintPiece(glyphs[i],l+offs[i],y0+bakeSize*.15*(1-on),alpha*on);
    }
  }
  g.restore();
}

function splitCubic(p0:Point,c1:Point,c2:Point,p1:Point,t:number):[Point,Point,Point,Point]{
  if(t>=1)return [p0,c1,c2,p1];
  const q0:Point=[mix(p0[0],c1[0],t),mix(p0[1],c1[1],t)];
  const q1:Point=[mix(c1[0],c2[0],t),mix(c1[1],c2[1],t)];
  const q2:Point=[mix(c2[0],p1[0],t),mix(c2[1],p1[1],t)];
  const r0:Point=[mix(q0[0],q1[0],t),mix(q0[1],q1[1],t)];
  const r1:Point=[mix(q1[0],q2[0],t),mix(q1[1],q2[1],t)];
  const s0:Point=[mix(r0[0],r1[0],t),mix(r0[1],r1[1],t)];
  return [p0,q0,r0,s0];
}
function applyGlow(g:CanvasRenderingContext2D,glow:number|undefined,color:string){
  if(glow&&glow>0){g.shadowColor=color;g.shadowBlur=glow;}
}
function resetGlow(g:CanvasRenderingContext2D,glow:number|undefined){
  if(glow&&glow>0){g.shadowBlur=0;}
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
    let activePaper:{box:Bounds;cached:ReturnType<typeof paintPaperSheet>;a:number}|null=null;
    for(const m of p.marks){
      const onPaper=Boolean(activePaper);
      if(m.kind==='text'){g.globalAlpha=1;text(g,m,onPaper);continue;}
      if(m.kind==='tex'){g.globalAlpha=1;paintTex(g,m,onPaper);continue;}
      if(m.kind==='watercolor'){
        g.globalAlpha=1;
        paintWatercolor(g,{box:m.box,color:m.color,a:m.a,t:m.t,style:m.style,seed:m.seed,pooling:m.pooling});
        continue;
      }
      if(m.kind==='inkLine'){
        g.globalAlpha=1;
        paintInkLine(g,{dots:m.dots,color:m.color,st:m.st,a:m.a,t:m.t,arrow:m.arrow,dashed:m.dashed,seed:m.seed,wobble:m.wobble,wetTip:m.wetTip});
        continue;
      }
      if(m.kind==='inkBezier'){
        g.globalAlpha=1;
        paintInkBezier(g,{p0:m.p0,c1:m.c1,c2:m.c2,p1:m.p1,color:m.color,st:m.st,a:m.a,t:m.t,arrow:m.arrow,dashed:m.dashed,seed:m.seed,wobble:m.wobble,wetTip:m.wetTip});
        continue;
      }
      if(m.kind==='booktabsRule'){
        g.globalAlpha=1;
        paintBooktabsRule(g,m.x0,m.x1,m.y,m.color,m.a,m.t,m.double!==false,m.seed??101);
        continue;
      }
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
        applyGlow(g,m.glow,m.color);
        g.beginPath();g.arc(m.x,m.y,m.r,0,2*Math.PI);
        g.fillStyle=m.color;g.fill();
        resetGlow(g,m.glow);continue;
      }
      g.lineWidth=m.st;
      if(m.kind==='rect'){
        if(m.material==='paper'){
          const cached=paintPaperSheet(g,m.box,m.a,m.seed);
          activePaper={box:m.box,cached,a:m.a};
          continue;
        }
        if(m.fill){
          if(m.fill2){
            const [rx,ry,rw,rh]=m.box;
            const gr=m.gradDir==='y'?g.createLinearGradient(rx,ry,rx,ry+rh):g.createLinearGradient(rx,ry,rx+rw,ry);
            gr.addColorStop(0,m.fill);gr.addColorStop(1,m.fill2);
            g.fillStyle=gr;
          }else{
            g.fillStyle=m.fill;
          }
          g.globalAlpha=clamp(m.a)*(m.material==='glass'?.38:1);
          applyGlow(g,m.glow,m.fill);
          g.fillRect(...m.box);
          resetGlow(g,m.glow);
        }
        if(m.line){
          g.strokeStyle=m.line;g.globalAlpha=clamp(m.a);
          g.setLineDash(m.dashed?[11,9]:[]);
          applyGlow(g,m.fill?0:m.glow,m.line);
          g.strokeRect(...m.box);g.setLineDash([]);
          resetGlow(g,m.fill?0:m.glow);
        }
      }else if(m.kind==='poly'){
        g.beginPath();
        for(const [i,[px,py]] of m.points.entries()){if(i)g.lineTo(px,py);else g.moveTo(px,py);}
        g.closePath();
        if(m.fill){
          if(m.fill2){
            let minY=Infinity,maxY=-Infinity;
            for(const [,py] of m.points){if(py<minY)minY=py;if(py>maxY)maxY=py;}
            const gr=g.createLinearGradient(0,minY,0,Math.max(minY+1,maxY));
            gr.addColorStop(0,m.fill);gr.addColorStop(1,m.fill2);
            g.fillStyle=gr;
          }else g.fillStyle=m.fill;
          g.globalAlpha=clamp(m.a)*m.fillAlpha;
          applyGlow(g,m.line?0:m.glow,m.fill);
          g.fill();
          resetGlow(g,m.line?0:m.glow);
        }
        if(m.line&&m.st>0){
          g.globalAlpha=clamp(m.a);g.strokeStyle=m.line;
          applyGlow(g,m.glow,m.line);
          g.stroke();
          resetGlow(g,m.glow);
        }
      }else if(m.kind==='bezier'){
        const [s0,s1,s2,s3]=splitCubic(m.p0,m.c1,m.c2,m.p1,m.t);
        g.beginPath();g.moveTo(s0[0],s0[1]);g.bezierCurveTo(s1[0],s1[1],s2[0],s2[1],s3[0],s3[1]);
        if(m.arrow&&Math.hypot(s3[0]-s2[0],s3[1]-s2[1])>2){
          const q=Math.atan2(s3[1]-s2[1],s3[0]-s2[0]);
          g.moveTo(s3[0]-10*Math.cos(q-.53),s3[1]-10*Math.sin(q-.53));g.lineTo(s3[0],s3[1]);
          g.lineTo(s3[0]-10*Math.cos(q+.53),s3[1]-10*Math.sin(q+.53));
        }
        g.setLineDash(m.dashed?[11,9]:[]);g.strokeStyle=m.color;
        applyGlow(g,m.glow,m.color);
        g.stroke();g.setLineDash([]);
        resetGlow(g,m.glow);
      }else if(m.kind==='ribbon'){
        const [x0,x1,y0]=m.from,[X0,X1,y1]=m.to,ym=(y0+y1)*.5;
        const [l0,l1,l2,l3]=splitCubic([x0,y0],[x0,ym],[X0,ym],[X0,y1],m.t);
        const [r0,r1,r2,r3]=splitCubic([x1,y0],[x1,ym],[X1,ym],[X1,y1],m.t);
        g.beginPath();
        g.moveTo(l0[0],l0[1]);g.bezierCurveTo(l1[0],l1[1],l2[0],l2[1],l3[0],l3[1]);
        g.lineTo(r3[0],r3[1]);g.bezierCurveTo(r2[0],r2[1],r1[0],r1[1],r0[0],r0[1]);
        g.closePath();
        if(m.fill2){
          const gr=g.createLinearGradient(0,y0,0,y1);
          gr.addColorStop(0,m.fill);gr.addColorStop(1,m.fill2);
          g.fillStyle=gr;
        }else g.fillStyle=m.fill;
        g.globalAlpha=clamp(m.a)*m.fillAlpha;
        g.fill();
        if(m.line&&m.st>0){
          g.beginPath();
          g.moveTo(l0[0],l0[1]);g.bezierCurveTo(l1[0],l1[1],l2[0],l2[1],l3[0],l3[1]);
          g.moveTo(r0[0],r0[1]);g.bezierCurveTo(r1[0],r1[1],r2[0],r2[1],r3[0],r3[1]);
          g.globalAlpha=clamp(m.a);g.strokeStyle=m.line;
          applyGlow(g,m.glow,m.line);
          g.stroke();
          resetGlow(g,m.glow);
        }
      }else if(m.kind==='line'){
        const [x,y,a,b]=m.dots;
        g.beginPath();g.moveTo(x,y);g.lineTo(a,b);
        if(m.arrow&&Math.hypot(a-x,b-y)>6){
          const q=Math.atan2(b-y,a-x);
          g.moveTo(a-10*Math.cos(q-.53),b-10*Math.sin(q-.53));g.lineTo(a,b);
          g.lineTo(a-10*Math.cos(q+.53),b-10*Math.sin(q+.53));
        }
        g.setLineDash(m.dashed?[11,9]:[]);g.strokeStyle=m.color;
        applyGlow(g,m.glow,m.color);
        g.stroke();g.setLineDash([]);
        resetGlow(g,m.glow);
      }else if(m.kind==='path'){
        g.beginPath();
        for(const [i,[x,y]] of m.points.entries()){if(i)g.lineTo(x,y);else g.moveTo(x,y);}
        g.setLineDash(m.dashed?[11,9]:[]);g.strokeStyle=m.color;
        applyGlow(g,m.glow,m.color);
        g.stroke();g.setLineDash([]);
        resetGlow(g,m.glow);
      }else{
        g.beginPath();g.arc(m.x,m.y,m.r,-Math.PI/2,2*Math.PI*m.t-Math.PI/2);
        g.strokeStyle=m.color;
        applyGlow(g,m.glow,m.color);
        g.stroke();
        resetGlow(g,m.glow);
      }
    }
    if(activePaper){
      paintPaperToothOverlay(g,activePaper.box,activePaper.cached,activePaper.a);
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
