import {mix, type Stage} from '../../stage';
import {arrow, caption, dog, formula, heading, icon, palette as P} from './geometry';
import type {Painter} from './geometry';

// Leave an actual gap for the omitted indices so the drawn minor cannot
// be mistaken for the size of the batch. Both shots use the very same minor.
const left=846, top=287, stride=95, side=74;
const slots=[0,1,2,4];
const sub=['1','2','3','N'];
const place=(slot:number)=>slot*stride+side/2;
function grid(g:Stage,image:number,text:number,compare:number,pos:number,neg:number) {
  slots.forEach((slot,i)=>{
    const x=left+place(slot),y=top+place(slot);
    g.tex(`T_{${sub[i]}}`,x,top-47,31,'formula',{a:text,color:P.white});
    g.tex(`I_{${sub[i]}}`,left-62,y,31,'formula',{a:image,color:P.white});
    slots.forEach((col,j)=>{
      const gx=left+col*stride,gy=top+slot*stride, diag=i===j;
      g.rect([gx,gy,side,side],P.axis,1.5,.42+.23*compare,true);
      g.data([gx,gy,side,side],diag?P.green:P.coral,diag?.87*pos:.42*neg);
    });
    for(let d=-1;d<=1;d++){
      g.dot(left+place(3)+d*11,y,2.4,P.gloss,.78,true);
      g.dot(x,top+place(3)+d*11,2.4,P.gloss,.78,true);
    }
  });
  for(let d=-1;d<=1;d++) g.dot(left+place(3)+d*11,top+place(3)+d*11,2.4,P.gloss);
}

function vector(g:Stage,x:number,y:number,color:string,alpha:number,values:number[]) {
  g.line([x,y,x+151,y],P.gloss,1.6,alpha);
  values.forEach((v,i)=>{
    const h=v*alpha;
    g.data([x+8+i*24,y-Math.max(h,0),14,Math.abs(h)],color,.88*alpha);
  });
}

export const correspondence: Painter = (g,b) => {
  const images=b.fade('image'),texts=b.fade('caption'), dots=b.fade('grid',1.5);
  const positive=b.fade('positive',1.2), negative=b.fade('negative',1.2);
  heading(g,['超大批量 · Batch N = 32,768','双塔编码 · Image & Text Vectors','对角配对 · Diagonal True Pairs'],
    images,positive);
  g.tex('N = 32{,}768',491,223,46,'formula',{a:b.fade('exact')});
  const approx=b.fade('approx')*(1-b.fade('exact'));
  g.tex('N \\approx 32{,}000',491,223,46,'formula',{a:approx});
  g.glass([248,319,204,144],P.cyan,.88);
  dog(g,350,397,.88,false,P.white);
  g.glass([248,552,204,144],P.purple,.88);
  formula(g,'a photo',350,596,29);
  formula(g,'of a dog',350,652,29);
  g.path([[233,390],[204,390],[204,624],[232,624]],P.green,2.5,b.fade('batch'),true);
  arrow(g,[478,391],[533,391],P.cyan,images);
  arrow(g,[478,624],[533,624],P.purple,texts);
  vector(g,555,391,P.cyan,b.fade('imageVector'),[38,-19,43,20,-28,33]);
  vector(g,555,624,P.purple,b.fade('textVector'),[26,-28,38,32,-31,23]);
  g.tex('I_i',627,477,36,'formula',{a:images});
  g.tex('T_j',627,709,36,'formula',{a:texts});
  grid(g,.30+.7*images,.30+.7*texts,dots,positive,negative);
  const edge=left+4*stride+side;
  g.path([[edge+27,top],[edge+44,top],[edge+44,top+454],[edge+27,top+454]],P.gloss,2,.82,true);
  const product=b.fade('product');
  g.tex('I_i \\cdot T_j',1515,top+57,46,'formula',{a:product,color:P.gold});
  g.data([1415,top+176,34,34],P.green,.9*positive);
  caption(g,'配对',1533,top+193,29,positive);
  g.data([1415,top+282,34,34],P.coral,.84*negative);
  caption(g,'错配',1533,top+299,29,negative);
};

export const retrieval: Painter = (g,b) => {
  const row=b.fade('row',1.4), col=b.fade('column',1.4), many=b.fade('repeat',1.6);
  heading(g,['行向竞胜 · Image-to-Text Row','列向竞胜 · Text-to-Image Column','双向竞赛 · 2N Classification Tasks'],col,many);
  grid(g,1,1,1,.70,.46);
  const x0=left-8,y0=top-8,end=4*stride+side;
  const cx=left+side/2,cy=top+side/2;
  const along=b.fade('similarity',2.5),down=b.fade('reverse',2.5);
  const rowInk=row*(1-.83*col),colInk=col*(1-.72*many);
  g.rect([x0,y0,side+16+4*stride*along,side+16],P.gold,3,rowInk,true);
  g.rect([x0,y0,side+16,side+16+4*stride*down],P.gold,3,colInk,true);
  g.dot(cx+4*stride*along,y0,6,P.gold,rowInk,true);
  g.dot(x0,cy+4*stride*down,6,P.gold,colInk,true);
  g.rect([left+5,top+5,side-10,side-10],P.gold,2,b.fade('corner'),true);
  // Query and candidate axes sit outside the score field.
  const queryX=351, targetX=593,cardY=341;
  icon(g,'image',queryX,cardY,49,P.cyan,.56+.44*b.fade('image'));
  icon(g,'text',targetX,cardY,49,P.purple,.56+.44*b.fade('text'));
  arrow(g,[419,cardY-15],[521,cardY-15],P.gold,row);
  arrow(g,[521,cardY+24],[419,cardY+24],P.gold,col);
  g.tex('I_1',queryX,438,38,'formula');
  g.tex('T_1',targetX,438,38,'formula');
  g.line([260,509,682,509],P.axis,1.5,.85,false,true);
  g.tex('N',363,591,58,'formula',{a:b.fade('rows')});
  g.tex('+',472,591,43,'formula',{a:b.fade('columns')});
  g.tex('N',580,591,58,'formula',{a:b.fade('columns')});
  caption(g,'行',363,657,28,b.fade('rows'));
  caption(g,'列',580,657,28,b.fade('columns'));
  const bracketX=left+end+44;
  g.path([[bracketX-15,top],[bracketX,top],[bracketX,top+end],[bracketX-15,top+end]],
    P.gloss,2,1,true);
  const total=b.fade('total');
  g.tex('2N',1528,482,72,'formula',{a:total,color:P.gold});
  caption(g,'N 选 1',1528,584,34,total);
  slots.forEach(slot=>{
    g.line([left+slot*stride+6,top+end+28,left+slot*stride+side-6,top+end+28],P.purple,4,many,false,true);
    g.line([left-116,top+slot*stride+6,left-116,top+slot*stride+side-6],P.cyan,4,many,false,true);
  });
  // Grouping lines tie the tallies to the axes rather than to the square's area.
  g.line([1428,543,mix(1428,1628,total),543],P.gold,2,total,false,true);
};
