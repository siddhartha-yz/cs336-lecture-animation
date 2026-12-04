import {Clock, Stage, P, anchor, axes, batchLaw, between, cross, ease, label, logUnit, mix, on,
  pathPart, point, rateLaw, ring, roundCorners, star, until, type Color, type Plot, type XY} from './geometry';
import {experts} from './measurements';
import {landscape, moeBasins} from './terrain';
import {corpusCurves} from './corpus-curves';

export function transfer(g:Stage,b:Clock) {
  const a=on(b,'open'),forgiving=on(b,'forgiving',72),transfer=on(b,'transfer');
  const predicted=on(b,'star',32),observed=on(b,'cross'),align=on(b,'active');
  anchor(g,'常规学习率经验区间 · Ballpark 10⁻³ to 10⁻⁴',218,121,on(b,'tenThousand')*until(b,'star'));
  anchor(g,"稠密星标对标 MoE 红叉 · Dense Stars vs MoE X's",218,121,on(b,'star')*until(b,'active'));
  anchor(g,'对齐激活参迁移稳健 · Transfers via Active Params',218,121,align);
  label(g,'Learning rate η',211,216,34,a,'left');
  // A continuous log ruler first locates the familiar decade, then the three tests below it.
  g.line([552,216,1703,216],P.white,1.9,a*(.56+.44*on(b,'ballpark')),false,true);
  for(let i=1;i<=10;i++){
    const x=mix(564,1692,Math.log10(i));
    g.line([x,208,x,i===1||i===10?230:223],P.white,1.65,a,false,true);
  }
  label(g,'10⁻⁴',564,172,30,on(b,'tenThousand'),'center',P.gold);
  label(g,'10⁻³',1692,172,30,on(b,'thousand'),'center',P.gold);
  const sweep=between(b,'thousand','tenThousand');
  const cursor=mix(564,1692,between(b,'train','reach'));
  ring(g,cursor,216,9,P.gold,on(b,'train')*until(b,'thousand'),2.4);
  g.line([1692,216,mix(1692,564,sweep),216],P.gold,4.2,on(b,'thousand'),false,true);
  for(const [i,e] of experts.entries()){
    const left=208+i*530;
    const p:Plot={left,right:left+439,top:333,bottom:718};
    const field:Plot={left:left+28,right:left+414,top:365,bottom:690};
    axes(g,p,a);label(g,'η',left-27,348,28,a);
    label(g,'B',p.right+39,p.bottom,28,a);
    const desc='Nₐ / N = '+(e.active/e.total).toFixed(2);
    label(g,desc,left+225,294,32,transfer);
    const surface=moeBasins[i];
    landscape(g,surface,field,a,1,forgiving,.30,3.7);
    const {batch,rate}=e.surface;
    const [px,py]=point(field,logUnit(batchLaw(2e9),batch[0],batch[batch.length-1]),
      logUnit(rateLaw(e.active,2e9),rate[0],rate[rate.length-1]));
    const [ox,oy]=point(field,surface.best.u,surface.best.v);
    g.line([px,py,ox,oy],P.white,1.8,align,false,true,true);
    star(g,px,py-42*(1-predicted),15,predicted);
    cross(g,ox,oy,9,observed);
    label(g,e.routing+' experts per token',left+199,770,25,transfer*until(b,'active'));
    label(g,'Active '+(e.active/1e9).toFixed(2)+'B',left+199,770,25,align);
  }
  label(g,'MoE  /  2B training tokens',974,844,29,on(b,'experts')*until(b,'active'));
  label(g,'Control for Active Parameters',974,844,30,on(b,'predict'),'center',P.gold);
}

// Register the published prediction stars, then transpose the paper's (η,B)
// plots into the (B,η) coordinates used by the preceding scenes.
const starsOnPaper:XY[]=[[237,134],[744.5,134],[1251,134]];
const optimaOnPaper:XY[]=[[286,134],[792.5,81],[1199.5,134]];
const corpusField:Plot={left:265,right:1146,top:289,bottom:729};
const reference:XY=[752,486];
function transpose(i:number,p:XY):XY {
  const [x,y]=starsOnPaper[i];
  return [reference[0]+(y-p[1])*2.50,reference[1]-(p[0]-x)*1.39];
}
const outlines=corpusCurves.map((recipe,i)=>recipe.map(({level,points})=>({
  level,points:roundCorners(points.map(p=>transpose(Math.max(0,i-1),p))),
})));
const positions=optimaOnPaper.map((p,i)=>transpose(i,p));
const shares=[[79.53,0,4.62],[44.99,34.52,4.63],[44.75,0,32.36],[20,0,57.05]];
const media=[['General Web',P.cyan],['Bilingual Mix',P.green],['Code-Dominated',P.purple]] as const;

export function corpus(g:Stage,b:Clock) {
  const a=on(b,'open'),bi=on(b,'bilingual',42),blend=on(b,'blend',49),code=on(b,'code',62);
  const weights=[1-bi,bi*(1-blend),blend*(1-code),code];
  anchor(g,'切换语料最优点漂移 · Corpus Shift Moves Optima',212,117,a*until(b,'swap'));
  anchor(g,'网页双语代码各异 · Web vs Bilingual vs Code',212,117,on(b,'swap')*until(b,'constants'));
  anchor(g,'拟合常数依附语料 · Constants Are Data-Contingent',212,117,on(b,'constants'));
  media.forEach(([name,c],i)=>{
    const x=211+i*505,active=[weights[0],weights[1],blend][i];
    g.glass([x,183,475,73],c,a*(.38+.62*active));
    label(g,name,x+237,219,34,a);
  });
  axes(g,corpusField,a);
  label(g,'η',233,314,35,a);label(g,'Batch size B',1124,779,30,a,'right');
  g.line([reference[0],corpusField.bottom-12,reference[0],corpusField.top+20],P.axis,1.5,a,false,true,true);
  g.line([corpusField.left+20,reference[1],corpusField.right-19,reference[1]],P.axis,1.5,a,false,true,true);
  outlines.forEach((curves,i)=>{
    const color=[P.cyan,P.green,P.lightCyan,P.purple][i];
    for(const {level,points} of curves){
      g.path(points,color,level===0?3.7:2.3,a*weights[i]*(1-level*.20),true);
    }
  });
  const shift=(axis:0|1)=>mix(mix(mix(reference[axis],positions[0][axis],bi),positions[1][axis],blend),positions[2][axis],code);
  const x=shift(0),y=shift(1);
  g.line([...reference,x,y],P.white,1.8,bi,false,true,true);
  const projection=on(b,'batch')*until(b,'distribution');
  g.line([x,y,x,corpusField.bottom-14],P.gold,1.8,projection,false,true,true);
  g.line([x,y,corpusField.left+15,y],P.lightCyan,1.8,on(b,'drift')*until(b,'distribution'),false,true,true);
  // Retrace the measured optima on the same axes after the corpus mix has settled.
  const history=between(b,'distribution','risk');
  for(const [i,where] of positions.entries()){
    if(i<2)ring(g,...where,8,[P.green,P.lightCyan][i],history,2.2);
  }
  pathPart(g,positions,history,P.white,history*.78,1.7,true);
  ring(g,...reference,27,P.gold,a*.55,1.4);
  star(g,...reference,16,a);cross(g,x,y,11,bi);
  label(g,'Training mix',1240,325,40,a,'left');
  (['English web','Chinese web','Code'] as const).forEach((name,i)=>{
    const cy=414+i*117,c:Color=[P.cyan,P.green,P.purple][i];
    const share=weights.reduce((total,w,k)=>total+shares[k][i]*w,0);
    label(g,name,1241,cy,29,a,'left');
    label(g,share.toFixed(1)+'%',1700,cy,28,a,'right');
    g.rect([1242,cy+36,455,18],c,1.4,a,true);
    if(share>0)g.data([1242,cy+36,455*share/100,18],c,.88*a);
  });
  star(g,316,808,12,a);label(g,'Published fit',351,808,26,a,'left');
  cross(g,634,808,8,bi);label(g,'Grid minimum',668,808,26,bi,'left');
}
