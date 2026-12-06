import {Clock, Stage, P, brackets, curve, ellipse, enter, inscription, mix,
  point, span, tau, type, until, type XY} from './geometry';

const entries=[.84,-1.13,.66,1.06,-.78,.97];
export function coordinates(g:Stage,b:Clock) {
  const a=enter(b,'open'),h=enter(b,'vector'),unit=enter(b,'magnitude');
  const square=span(b,'square','squared'),sum=span(b,'sum','linear'),root=span(b,'root','rootQ');
  const left=237,right=894,base=430;
  type(g,'h = (h₁, …, h',left,208,39,a,P.white,'left');
  type(g,'q',left+235,220,23,a,P.white,'left');
  type(g,')',left+250,208,39,a,P.white,'left');
  brackets(g,left,273,right-left,344,P.lightCyan,a);
  g.line([left+24,base,right-24,base],P.white,1.7,a,false,true);
  for(const [i,v] of entries.entries()){
    const x=left+77+98*i,height=104*v;
    const barTop=Math.min(base,base-height),color=v>0?P.blue:P.purple;
    g.data([x-16,barTop,32,Math.abs(height)],color,.87*a);
    const side=50*Math.abs(v);
    // The tiles have areas proportional to the SQUARE of their corresponding entries.
    const width=mix(32,side,square);
    g.data([x-width/2,mix(barTop,705-side,square),width,mix(Math.abs(height),side,square)],color,.87*square);
    g.line([x,619,x,635],P.white,1.5,square,true);
    const yy=base-height;
    point(g,x,yy,5.3,P.lightCyan,unit);
  }
  type(g,'q coordinates',right,208,28,h,P.white,'right');
  const rx=1011,rr=1685;
  // The square at the right has the exact summed area of the six squares at the left.
  const total=entries.reduce((s,v)=>s+v*v,0),side=50*Math.sqrt(total);
  brackets(g,rx,261,rr-rx,390,P.gold,a);
  g.tex('h_i = \\Theta(1)',rx+48,314,40,'formula',{a,align:'left',color:P.white});
  const adding=enter(b,'sum');
  g.tex('\\sum_{i=1}^{q} h_i^2 = \\Theta(q)',rx+48,419,36,'formula',{a:adding,align:'left',color:P.white,write:enter(b,'sum',42)});
  g.tex('\\|h\\|_2 = \\Theta(\\sqrt{q})',rx+48,525,40,'formula',{a:enter(b,'euclidean'),align:'left',color:P.white,write:enter(b,'euclidean',42)});
  g.tex('\\|\\Delta h\\|_2 = \\Theta(\\sqrt{q})',rx+48,599,35,'formula',{a:enter(b,'rootQ'),align:'left',color:P.white});
  const sx=1480,sy=539;
  g.rect([sx,sy-side,side,side],P.gold,2,a,true);
  let yy=sy;
  for(let i=0;i<entries.length;i++){
    const area=(50*entries[i])**2,height=area/side;
    yy-=height;
    g.data([sx,yy,side*sum,height],entries[i]>0?P.blue:P.purple,.86*sum);
  }
  g.line([sx,sy+29,sx+side*root,sy+29],P.gold,3,root,false,true);
  g.tex('\\sqrt{\\sum h_i^2}',sx+side/2,sy+82,28,'formula',{a:root,color:P.white});
  g.path([[left,734],[left,749],[right,749],[right,734]],P.lightCyan,2.2,a,true);
  const distinct=enter(b,'compare');
  g.glass([302,766,1316,80],P.gold,distinct);
  type(g,'Per-entry scale  Θ(1)     ≠     Vector length  Θ(√q)',960,806,35,distinct);
  inscription(g,b,['open','root','compare'],[
    '逐坐标一阶化为整向量 · Coordinates to Vector Norm',
    '平方求和开根得根号 q · ‖h‖₂ = Θ(√q), ‖Δh‖₂ = Θ(√q)',
    '区分单元素与总长度尺度 · Entry Scale 1 vs Length √q'],220,100,37);
}

// A reproducible q-by-p Gaussian slice. Its entries and the two principal
// semiaxes below represent the same linear map throughout the shot.
const rows=6,cols=8;
function gaussianSlice() {
  let state=6670;
  const uniform=()=>{
    state=(1664525*state+1013904223)>>>0;
    return (state+.5)/4294967296;
  };
  return Array.from({length:rows},()=>Array.from({length:cols},()=>
    Math.sqrt(-2*Math.log(uniform()))*Math.cos(tau*uniform())));
}
const weights=gaussianSlice();
const dot=(a:number[],b:number[])=>a.reduce((v,t,j)=>v+t*b[j],0);
function principalSection() {
  const eigenvectors:number[][]=[],radii:number[]=[];
  const gram=weights.map(a=>weights.map(b=>dot(a,b)));
  for(let axis=0;axis<2;axis++){
    let v=gram.map((_,i)=>Math.cos(1+i+axis));
    for(let j=0;j<75;j++){
      const z=gram.map(row=>dot(row,v));
      for(const basis of eigenvectors){
        const projection=dot(z,basis);
        basis.forEach((d,i)=>{z[i]-=projection*d;});
      }
      const norm=Math.hypot(...z);
      v=z.map(d=>d/norm);
    }
    eigenvectors.push(v);
    radii.push(Math.sqrt(dot(v,gram.map(row=>dot(row,v)))));
  }
  return radii;
}
const [s1,s2]=principalSection();

// The next shot contracts this very same matrix into the gain instrument.
export function matrixSection(g:Stage,x:number,y:number,dx:number,dy:number,
    a:number,filled:number,amplitude:number) {
  if(a<=0)return;
  brackets(g,x-16,y-17,dx*cols+26,dy*rows+29,P.lightCyan,a);
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const xx=x+j*dx,yy=y+i*dy,v=weights[i][j];
    g.rect([xx,yy,dx-8,dy-7],P.blue,1.3,a*.84,true);
    const width=(dx-13)*(.26+.71*Math.tanh(Math.abs(v)*amplitude));
    g.data([xx+(dx-8-width)/2,yy+6,width,dy-19],v>=0?P.blue:P.purple,.87*filled*a);
  }
}

function singularPlane(g:Stage,cx:number,cy:number,rx:number,ry:number,
    angle:number,a:number,vector:number,out:boolean) {
  const c=out?P.green:P.lightCyan;
  g.line([cx-169,cy,cx+169,cy],P.white,1.6,a,true,true);
  g.line([cx,cy+153,cx,cy-153],P.white,1.6,a,true,true);
  ellipse(g,cx,cy,rx,ry,c,a,3.4);
  const tip:XY=[cx+rx*Math.cos(angle),cy-ry*Math.sin(angle)];
  g.line([cx,cy,...tip],P.gold,3.3,vector,true,true);
  point(g,...tip,7,P.gold,vector);
}

export function operator(g:Stage,b:Clock) {
  const a=enter(b,'open'),draw=enter(b,'sample',52);
  const variance=span(b,'independent','sigma'),show=enter(b,'map',34);
  const gain=mix(.78,1,span(b,'scale','qTerm'));
  const angle=.24+.66*span(b,'map','gaussian')+.92*span(b,'theory','qTerm')-
    1.61*span(b,'bound','normH');
  const cx=955,cy=450;
  matrixSection(g,723,318,58,44,a,draw,gain*(.66+.34*variance));
  type(g,'W',cx,223,53,a);
  g.tex('W_{ij} \\sim \\mathcal{N}(0, \\sigma^2)',cx,652,34,'formula',{a:enter(b,'gaussian'),color:P.white});
  const unit=96,sigma=.30*gain,out=unit*sigma*s1;
  singularPlane(g,390,cy,unit,unit,angle,a,show,false);
  curve(g,t=>[1516+out*Math.cos(tau*t),cy+out*Math.sin(tau*t)],P.gold,
    .84*enter(b,'ceiling'),1.9,1,true);
  singularPlane(g,1516,cy,out,out*s2/s1,angle,a,show,true);
  type(g,'Fan-in  p',390,227,40,enter(b,'input'));
  type(g,'Fan-out  q',1516,227,40,enter(b,'output'));
  type(g,'h',390,651,40,show);
  type(g,'Wh',1516,651,40,show);
  g.line([582,cy,683,cy],P.lightCyan,2.7,a,true,true);
  g.line([1227,cy,1321,cy],P.green,2.7,a,true,true);
  const math=enter(b,'typical'),bound=enter(b,'bound');
  g.path([[220,733],[220,765],[1700,765],[1700,733]],P.gold,2.3,a,true);
  g.tex('h_\\ell = W_\\ell\\, h_{\\ell-1}',960,819,38,'formula',{a:enter(b,'init')*until(b,'theory'),color:P.white});
  g.tex('\\|W\\|_{\\text{op}} \\approx \\sigma(\\sqrt{p} + \\sqrt{q})',565,819,36,'formula',{a:math,color:P.gold,write:enter(b,'typical',42)});
  g.tex('\\|Wh\\|_2 \\le \\|W\\|_{\\text{op}}\\,\\|h\\|_2',1372,819,36,'formula',{a:bound,color:P.white,write:enter(b,'bound',42)});
  // Skia measures the 38px prefix at 548.15px. Typeset q×p as one superscript.
  const shape=a*until(b,'theory');
  type(g,'q 乘 p 独立高斯权重阵 · W ∈ ℝ',220,98,38,shape,P.white,'left','anchor');
  type(g,'q×p',770,83,25,shape,P.white,'left');
  type(g,',  N(0, σ²)',818,98,38,shape,P.white,'left');
  type(g,'随机矩阵典型算子范数 · ‖W‖ₒₚ ≈ σ(√p + √q)',220,98,38,
    enter(b,'theory')*until(b,'bound'),P.white,'left','anchor');
  type(g,'输出长度受控于算子范数 · ‖Wh‖₂ ≤ ‖W‖ₒₚ ‖h‖₂',220,98,38,bound,P.white,'left','anchor');
}
