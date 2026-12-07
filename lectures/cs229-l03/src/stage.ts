import {PALETTE as P,PAPER_EDGE} from './theme/palette';
import {FPS,type Shot} from './timeline';

export type Bounds=[x:number,y:number,w:number,h:number];
export type TextRole='formula'|'number'|'anchor'|'sample'|'gloss'|'source'|'question'|'format';
type Font='serif'|'math'|'mono'|'symbol';
// Formats may supply their own ink. Body colors are checked from rendered marks.
type Ink=string;
type Rect={kind:'rect';box:Bounds;fill?:Ink;fill2?:Ink;gradDir?:'x'|'y';line?:Ink|typeof PAPER_EDGE;st:number;a:number;main?:boolean;dashed?:boolean;material?:'data'|'glass'|'paper'|'grad';glow?:number;seed?:number};
type Line={kind:'line';dots:[number,number,number,number];color:Ink;st:number;a:number;arrow?:boolean;main?:boolean;dashed?:boolean;glow?:number};
export type Point=[number,number];
type Path={kind:'path';points:Point[];color:Ink;st:number;a:number;main:boolean;dashed:boolean;glow?:number};
type Dot={kind:'dot';x:number;y:number;r:number;color:Ink;a:number;main:boolean;glow?:number};
type Arc={kind:'arc';x:number;y:number;r:number;t:number;color:Ink;st:number;a:number;timer:boolean;glow?:number};
export type Text={kind:'text';value:string;x:number;y:number;size:number;role:TextRole;color:Ink;a:number;align:'left'|'center'|'right';font:Font;rise:number;weight:400|700};
export type Tex={kind:'tex';latex:string;x:number;y:number;size:number;role:TextRole;color:Ink;a:number;align:'left'|'center'|'right';write:number;glow?:number;ink?:'default'|'fountain'};
export type Poly={kind:'poly';points:Point[];fill?:Ink;fill2?:Ink;line?:Ink;st:number;a:number;fillAlpha:number;main?:boolean;glow?:number};
export type Bezier={kind:'bezier';p0:Point;c1:Point;c2:Point;p1:Point;color:Ink;st:number;a:number;t:number;arrow?:boolean;dashed?:boolean;main?:boolean;glow?:number};
export type Ribbon={kind:'ribbon';from:[number,number,number];to:[number,number,number];fill:Ink;fill2?:Ink;line?:Ink;st:number;a:number;fillAlpha:number;t:number;main?:boolean;glow?:number};
export type Watercolor={kind:'watercolor';box:Bounds;color:Ink;a:number;t:number;style?:'wash'|'underline'|'bar';seed?:number;pooling?:number;main?:boolean};
export type InkLine={kind:'inkLine';dots:[number,number,number,number];color:Ink;st:number;a:number;t:number;arrow?:boolean;dashed?:boolean;seed?:number;wobble?:number;wetTip?:boolean;main?:boolean};
export type InkBezier={kind:'inkBezier';p0:Point;c1:Point;c2:Point;p1:Point;color:Ink;st:number;a:number;t:number;arrow?:boolean;dashed?:boolean;seed?:number;wobble?:number;wetTip?:boolean;main?:boolean};
export type BooktabsRule={kind:'booktabsRule';x0:number;x1:number;y:number;color:Ink;a:number;t:number;double?:boolean;seed?:number;main?:boolean};
type Plate={kind:'plate';id:string;box:Bounds;a:number;main:boolean;role:'formula'|'source';reveal:number};
export type Mark=Rect|Line|Path|Dot|Arc|Text|Tex|Poly|Bezier|Ribbon|Watercolor|InkLine|InkBezier|BooktabsRule|Plate;
export type Camera={scale:number;dx:number;dy:number;pivot:[number,number]};
export type Pose={marks:Mark[];iris?:{x:number;y:number;radius:number};camera?:Camera};

export const clamp=(x:number)=>Math.min(1,Math.max(0,x));
export const ease=(x:number)=>{const u=clamp(x);return u*u*(3-2*u);};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;

export class Clock {
  constructor(readonly row:Shot,readonly frame:number){}
  get head(){return this.row.black_head??0;}
  get tail(){return this.row.frames-(this.row.black_tail??0);}
  get black(){return this.frame<this.head||this.frame>=this.tail;}
  intro(seconds=.4){return ease((this.frame-this.head)/(seconds*FPS));}
  exit(seconds=.3){return ease((this.tail-this.frame)/(seconds*FPS));}
  fade(cue:string,seconds=.45){
    const f=this.row.cues[cue];
    if(f===undefined)throw Error(this.row.id+': unknown cue '+cue);
    return ease((this.frame-f)/(seconds*FPS));
  }
  get remaining(){return this.row.frames-this.frame;}
}
export class Stage {
  constructor(readonly bilingual=false){}
  readonly pose:Pose={marks:[]};
  get items(){return this.pose.marks;}
  camera(scale:number,dx=0,dy=0,pivot:Camera['pivot']=[960,450]){
    this.pose.camera={scale,dx,dy,pivot};
  }
  rect(box:Bounds,line:Ink=P.axis,width=2,a=1,main=false,dashed=false,glow=0){
    if(a>0)this.items.push({kind:'rect',box,line,st:width,a,main,dashed,glow:glow||undefined});
  }
  data(box:Bounds,fill:Ink,a=1,glow=0){
    if(a>0)this.items.push({kind:'rect',box,fill,line:P.white,st:1.25,a,main:true,material:'data',glow:glow||undefined});
  }
  glass(box:Bounds,fill:Ink,a=1,glow=0){
    if(a>0)this.items.push({kind:'rect',box,fill,line:fill,st:2,a,main:true,material:'glass',glow:glow||undefined});
  }
  gradRect(box:Bounds,fill:Ink,fill2:Ink,
           {dir='x',line=P.white,st=1.5,a=1,glow=0,main=true}:
           {dir?:'x'|'y';line?:Ink;st?:number;a?:number;glow?:number;main?:boolean}={}){
    if(a>0)this.items.push({kind:'rect',box,fill,fill2,gradDir:dir,line,st,a,main,material:'grad',glow:glow||undefined});
  }
  paper(box:Bounds,a=1,seed?:number){
    if(a>0)this.items.push({kind:'rect',box,fill:P.paper,line:PAPER_EDGE,st:1,a,main:true,material:'paper',seed});
  }
  watercolor(box:Bounds,color:Ink,
             {a=1,t=1,style='wash',seed,pooling=1,main=false}:
             {a?:number;t?:number;style?:'wash'|'underline'|'bar';seed?:number;pooling?:number;main?:boolean}={}){
    if(a>0&&t>0)this.items.push({kind:'watercolor',box,color,a,t:clamp(t),style,seed,pooling,main});
  }
  inkLine(dots:InkLine['dots'],color:Ink,
          {st=2,a=1,t=1,arrow=false,dashed=false,seed,wobble=0.65,wetTip=true,main=false}:
          {st?:number;a?:number;t?:number;arrow?:boolean;dashed?:boolean;seed?:number;wobble?:number;wetTip?:boolean;main?:boolean}={}){
    if(a>0&&t>0)this.items.push({kind:'inkLine',dots,color,st,a,t:clamp(t),arrow,dashed,seed,wobble,wetTip,main});
  }
  inkBezier(p0:Point,c1:Point,c2:Point,p1:Point,color:Ink,
            {st=2.4,a=1,t=1,arrow=false,dashed=false,seed,wobble=1.0,wetTip=true,main=false}:
            {st?:number;a?:number;t?:number;arrow?:boolean;dashed?:boolean;seed?:number;wobble?:number;wetTip?:boolean;main?:boolean}={}){
    if(a>0&&t>0)this.items.push({kind:'inkBezier',p0,c1,c2,p1,color,st,a,t:clamp(t),arrow,dashed,seed,wobble,wetTip,main});
  }
  booktabsRule(x0:number,x1:number,y:number,color:Ink,
               {a=1,t=1,double=true,seed,main=false}:
               {a?:number;t?:number;double?:boolean;seed?:number;main?:boolean}={}){
    if(a>0&&t>0)this.items.push({kind:'booktabsRule',x0,x1,y,color,a,t:clamp(t),double,seed,main});
  }
  plate(id:string,box:Bounds,role:Plate['role'],a=1,main=false,reveal=1){
    if(a>0&&reveal>0)this.items.push({kind:'plate',id,box,a,main,role,reveal:clamp(reveal)});
  }
  line(dots:Line['dots'],color:Ink=P.axis,st=2,a=1,arrow=false,main=false,dashed=false,glow=0){
    if(a>0)this.items.push({kind:'line',dots,color,st,a,arrow,main,dashed,glow:glow||undefined});
  }
  path(points:Point[],color:Ink,st=2,a=1,main=false,dashed=false,glow=0){
    if(a>0&&points.length>=2)this.items.push({kind:'path',points,color,st,a,main,dashed,glow:glow||undefined});
  }
  dot(x:number,y:number,r:number,color:Ink,a=1,main=false,glow=0){
    if(a>0&&r>0)this.items.push({kind:'dot',x,y,r,color,a,main,glow:glow||undefined});
  }
  poly(points:Point[],{fill,fill2,line,st=1.5,a=1,fillAlpha=1,glow=0,main=true}:
       {fill?:Ink;fill2?:Ink;line?:Ink;st?:number;a?:number;fillAlpha?:number;glow?:number;main?:boolean}={}){
    if(a>0&&points.length>=3)
      this.items.push({kind:'poly',points,fill,fill2,line,st,a,fillAlpha:clamp(fillAlpha),main,glow:glow||undefined});
  }
  bezier(p0:Point,c1:Point,c2:Point,p1:Point,color:Ink=P.white,
         {st=3,a=1,t=1,arrow=false,dashed=false,main=false,glow=0}:
         {st?:number;a?:number;t?:number;arrow?:boolean;dashed?:boolean;main?:boolean;glow?:number}={}){
    if(a>0&&t>0)
      this.items.push({kind:'bezier',p0,c1,c2,p1,color,st,a,t:clamp(t),arrow,dashed,main,glow:glow||undefined});
  }
  ribbon(p0:Point,c1:Point,c2:Point,p1:Point,color:Ink=P.white,
         opts:{st?:number;a?:number;t?:number;arrow?:boolean;dashed?:boolean;main?:boolean;glow?:number}={}){
    this.bezier(p0,c1,c2,p1,color,opts);
  }
  zoomRibbon(from:[number,number,number],to:[number,number,number],color:Ink,
             {fill2,line=color,st=2,a=1,fillAlpha=.34,t=1,main=true,glow=0}:
             {fill2?:Ink;line?:Ink;st?:number;a?:number;fillAlpha?:number;t?:number;main?:boolean;glow?:number}={}){
    if(a>0&&t>0)
      this.items.push({kind:'ribbon',from,to,fill:color,fill2,line,st,a,fillAlpha:clamp(fillAlpha),t:clamp(t),main,glow:glow||undefined});
  }
  text(value:string,x:number,y:number,size:number,role:TextRole,
       {color=P.white,a=1,align='center',font='serif',rise=1,weight=400}:
       Partial<Pick<Text,'color'|'a'|'align'|'font'|'rise'|'weight'>>={}){
    if(a>0&&rise>0&&value)this.items.push({kind:'text',value,x,y,size,role,color,a,align,font,rise,weight});
  }
  tex(latex:string,x:number,y:number,size:number,role:TextRole='formula',
      {color=P.white,a=1,align='center',write=1,glow=0,ink}:
      Partial<Pick<Tex,'color'|'a'|'align'|'write'|'glow'|'ink'>>={}){
    if(a>0&&write>0&&latex)this.items.push({kind:'tex',latex,x,y,size,role,color,a,align,write:clamp(write),glow:glow||undefined,ink});
  }
  countdown(frame:number,hold:Shot['hold'],y=843){
    if(!hold||frame<hold.start||frame>=hold.start+hold.frames)return;
    const t=(frame-hold.start+1)/hold.frames;
    this.items.push({kind:'arc',x:960,y,r:34,t:1,color:P.axis,st:1.4,a:1,timer:false});
    this.items.push({kind:'arc',x:960,y,r:34,t,color:P.gold,st:4.2,a:1,timer:true});
  }
}
