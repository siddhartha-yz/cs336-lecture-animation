import {Clock, Stage, P, area, axes, bracket, clamp, ease, enter, glass, ink, line, mix,
  sample, span, stroke, until, type Point} from './canvas';
import {hat} from './normal';
import {neuralRuler, slopeEdge} from './slopes';

const left=268, top=222, size=497, bottom=top+size;
const cellX=.5,cellY=.5,center=.625;
const relief=(x:number)=>.38*(x-.5)+.16*Math.sin(2*Math.PI*(x+.265));
const fieldValue=(x:number,y:number)=>y-relief(x);
let seed=72491;
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return (seed+.5)/4294967296;}
const observations=Array.from({length:256},()=>{
  const x=random(),y=random(),noise=.046*Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random());
  return {x,y,noise,value:fieldValue(x,y)+noise};
});
type View={x:number;y:number;w:number;h:number};
const home:View={x:0,y:0,w:1,h:1};

function surface(g:Stage,view:View,h:number,count:number,a:number,grid:number,iso:number,obs:number) {
  if(a<=0)return;
  const py=(v:number)=>top+size*(1-clamp((v-view.y)/view.h));
  // Paint each tile at its own field value. As the camera picks out one
  // neighborhood, keep its average and leave the other cells as context.
  const colors=[P.blue,P.cyan,P.green,P.lightCyan];
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
    const xa=col*h,xb=Math.min(1,xa+h),ya=row*h,yb=Math.min(1,ya+h);
    const u=clamp((xa-view.x)/view.w),v=clamp((xb-view.x)/view.w);
    if(v<=u||py(ya)<=py(yb)||grid<=0)continue;
    const level=3*clamp(fieldValue((xa+xb)/2,(ya+yb)/2));
    const focus=ease(1-Math.max(Math.abs(center-(xa+xb)/2),Math.abs(center-(ya+yb)/2))/(h*.67));
    const strength=a*grid*mix(.18,.81,focus);
    colors.forEach((color,i)=>{
      const weight=ease(1-Math.abs(level-i));
      if(weight>0)g.items.push({kind:'rect',box:[left+u*size,py(yb),(v-u)*size,py(ya)-py(yb)],
        fill:color,st:0,a:strength*weight,main:true});
    });
  }
  for(const [i,c] of [P.blue,P.cyan,P.green,P.lightCyan].entries()) {
    const level=.16+.22*i;
    const height=(t:number)=>level+relief(view.x+t*view.w);
    area(g,left,left+size,t=>py(height(t)+.026),t=>py(height(t)-.026),c,.82*a*iso,166);
    // Only draw the isoline where it is in the viewport. Contact with the window is intentional.
    const pts:Point[]=[];
    for(let k=0;k<=72;k++){
      const t=k/72,y=height(t)+.026;
      if(y>=view.y&&y<=view.y+view.h)pts.push([left+size*t,py(y)]);
      else if(pts.length){g.path(pts.splice(0),P.white,1.25,a*iso,true);}
    }
    g.path(pts,P.white,1.25,a*iso,true);
  }
  for(let i=1;i<=4;i++){
    const wx=i*h;
    const tx=(wx-view.x)/view.w,ty=(wx-view.y)/view.h;
    if(tx>0&&tx<1)line(g,[left+tx*size,top],[left+tx*size,bottom],P.white,
      grid*a*ease(Math.min(tx,1-tx)/.045),1.7);
    if(ty>0&&ty<1)line(g,[left,top+(1-ty)*size],[left+size,top+(1-ty)*size],P.white,
      grid*a*ease(Math.min(ty,1-ty)/.045),1.7);
  }
  observations.forEach(({x,y,noise},i)=>{
    const u=(x-view.x)/view.w,v=(y-view.y)/view.h;
    const inside=ease(Math.min(u,v,1-u,1-v)/.025);
    const show=obs*a*inside*ease((count-i)/4);
    if(show<=0)return;
    const xx=left+u*size,yy=top+(1-v)*size;
    if(i%7===0)line(g,[xx,yy],[xx,Math.max(top+3,Math.min(bottom-3,yy+noise*110))],P.gold,show,1.45);
    g.dot(xx,yy,3.45,P.white,show,true);
  });
  g.rect([left,top,size,size],P.white,1.65,a,true);
}

function selected(g:Stage,view:View,a:number) {
  const l=left+size*(cellX-view.x)/view.w, r=left+size*(cellX+.25-view.x)/view.w;
  const t=top+size*(1-(cellY+.25-view.y)/view.h),b=top+size*(1-(cellY-view.y)/view.h);
  g.rect([l,t,r-l,b-t],P.gold,3.6,a,true);
}

export function partition(g:Stage,b:Clock) {
  const turn=span(b,'turn','instead'),observe=enter(b,'inputs'), growth=span(b,'partition','count');
  const a=enter(b,'open'),grid=enter(b,'partition');
  const h=mix(.5,.25,growth), n=h**(-4);
  const edge=slopeEdge.map(([x,y],i):Point=>[mix(x,left+i*size,turn),mix(y,bottom,turn)]);
  g.path(edge,P.cyan,3.6,a,true);
  const first=a*(1-turn);
  axes(g,223,210,1060,729,first);
  ink(g,'Normalized Data Slopes',223,157,35,first*until(b,'final'));
  line(g,[287,304],[1002,631],P.gold,first,4);
  g.path([[287,304],[1002,304],[1002,631]],P.gold,1.8,first,true,true);
  ink(g,'−1.0',1056,625,32,first);
  ink(g,'≈ −0.1',1056,318,32,first);
  // Keep the incoming doubling span and pivot its shallow edge down into the square.
  surface(g,home,h,n,turn,grid,enter(b,'function'),observe);
  const badge=enter(b,'final');
  glass(g,[left,113,438,73],P.gold,badge);
  ink(g,'Final Statistics · 3/3',left+219,150,28,badge,'center');
  ink(g,'[0, 1]²',left+size+29,top+28,40,enter(b,'unit'));
  ink(g,'0',left,bottom+40,25,turn,'center');ink(g,'1',left+size,bottom+40,25,turn,'center');
  ink(g,'单位正方形切格 · Unit Square Partition',left,822,30,grid*until(b,'count'),'left',P.white,'anchor');
  selected(g,home,enter(b,'choose'));
  const x=1065,r=1693,firstFormula=enter(b,'estimate')*until(b,'estimator');
  ink(g,'yᵢ = f(xᵢ) + εᵢ',x,302,49,firstFormula);
  ink(g,'εᵢ ∼ N(0, σ²)',x,423,38,enter(b,'noise')*until(b,'estimator'));
  // Matching braces make the dependence of length, area and count visible at a glance.
  const side=enter(b,'side'), ar=enter(b,'area'), total=enter(b,'count');
  for(let i=0;i<3;i++) {
    const y=306+160*i;
    line(g,[x,y+58],[r,y+58],P.axis,a,1.5);
  }
  bracket(g,x,x+122*h/.5,304,P.gold,side);
  ink(g,'h = n⁻¹⁄⁴',x+181,302,42,side);
  ink(g,'边长 n 的负四分之一 · Box Side h = n⁻¹⁄⁴',x,209,26,side,'left',P.white,'anchor');
  const square=67*h/.5;
  if(ar>0)g.data([x+50-square/2,468-square/2,square,square],P.green,.86*ar);
  ink(g,'h² = n⁻¹⁄²',x+181,466,42,ar);
  for(let j=0;j<4;j++)for(let k=0;k<4;k++)g.data([x+18+16*j,600+16*k,14,14],P.cyan,.85*total);
  ink(g,'1 / h² = √n',x+181,624,42,total);
  ink(g,'总计约根号 n 格 · ~√n Local Boxes',r,759,30,total,'right',P.white,'anchor');
}

export function neighborhood(g:Stage,b:Clock) {
  const open=enter(b,'open'),zoom=span(b,'distribute','neighborhood');
  const slice=span(b,'averaging','variance'),back=span(b,'root','end');
  const view={x:cellX*zoom*(1-back),y:cellY*zoom*(1-back),w:1-.75*zoom*(1-back),h:1-.75*zoom*(1-back)};
  const map=(1-slice)+slice*back;
  surface(g,view,.25,256,map,1,1,1);
  selected(g,view,map);
  ink(g,'每格约根号 n 样本 · ~√n Samples/Box',left,157,31,open,'left',P.white,'anchor');
  const side=.25+.24*span(b,'meanwhile','bias')-.24*span(b,'shrink','sparse');
  const show=slice*(1-back), width=side/.49, mid=left+size/2, dx=213*width;
  const screenY=(v:number)=>mix(687,253,(v-.22)/.94);
  const graph=(x:number)=>screenY(fieldValue(x,center));
  const xx=(x:number)=>mid+(x-center)*426/.49;
  const weight=(x:number,y:number)=>ease((side/2-Math.max(Math.abs(x-center),Math.abs(y-center)))/.014);
  let sum=0,mass=0;
  for(const p of observations){const w=weight(p.x,p.y);sum+=w*p.value;mass+=w;}
  const mean=screenY(sum/Math.max(mass,1));
  if(show>0){
    g.rect([left,top,size,size],P.white,1.65,show,true);
    const q=(u:number)=>center+side*(u-.5);
    area(g,mid-dx,mid+dx,u=>graph(q(u)),()=>mean,P.purple,.36*show*enter(b,'curved'));
    stroke(g,u=>[xx(q(u)),graph(q(u))],P.green,show,0,1,4.3);
    line(g,[mid-dx,mean],[mid+dx,mean],P.gold,show,3.6);
    for(const p of observations){
      const w=weight(p.x,p.y);if(!w)continue;
      // Residuals include both the spread within the selected 2D box and observation noise.
      const y=screenY(p.value), inside=ease(Math.min(y-top-9,bottom-9-y)/12);
      sample(g,xx(p.x),y,P.cyan,show*w*inside,4.8);
    }
    for(const x of [mid-dx,mid+dx])line(g,[x,top+14],[x,bottom-45],P.gold,show,1.7,true);
    bracket(g,mid-dx,mid+dx,bottom-27,P.gold,show);
    ink(g,'h',mid,bottom-58,26,show*enter(b,'variance')*until(b,'root'),'center');
  }
  ink(g,'f(x)',left,781,32,show,'left',P.green);
  hat(g,'f = mean(yᵢ)',left+136,781,30,show);
  const handoff=span(b,'root','end'), keep=1-ease(handoff/.47);
  const x=992,end=1685, variance=enter(b,'variance')*keep, bias=enter(b,'constant')*keep, total=enter(b,'rate')*keep;
  ink(g,'n · h² ≈ √n',x,169,42,open*until(b,'averaging'));
  ink(g,'噪声方差 σ²/√n · Variance vs Bias',x,169,29,variance,'left',P.white,'anchor');
  ink(g,'Noise Variance',x,286,34,variance);
  ink(g,'σ² / (nh²)',end,286,32,variance,'right');
  line(g,[x,366],[end,366],P.axis,open*keep,1.6);
  g.data([x,331,397*(.25/side)**2,27],P.coral,.86*variance);
  ink(g,'Smoothing Bias²',x,439,34,bias);
  line(g,[x,519],[end,519],P.axis,open*keep,1.6);
  g.data([x,484,102*(side/.25)**2,27],P.purple,.86*bias);
  ink(g,'σ² / √n',end,404,26,enter(b,'std')*until(b,'shrink'),'right');
  ink(g,'MSE  ≈  1 / √n',x,628,48,total);
  ink(g,'局部瓜分拖慢收敛 · Shared Data Slows Rate',x,735,29,total,'left',P.white,'anchor');
  neuralRuler(g,ease((handoff-.45)/.55));
}
