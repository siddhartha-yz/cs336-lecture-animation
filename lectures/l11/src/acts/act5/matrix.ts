import {bracket, Clock, curve, ease, mix, on, P, sample, span, Stage, until, write,
  type Ink, type Point} from './chalk';

// One rectangular operator throughout the three shots. U and V are orthonormal
// bases. A zero fifth singular value gives a visible null direction in the polar factor.
const singular=[2.58,.64,.34,.17,0];
const leftAngle=.45, rightAngle=-.54;
function basis(n:number, rotations:readonly (readonly [number,number,number])[]) {
  const q=Array.from({length:n},(_,r)=>Array.from({length:n},(_,c):number=>Number(r===c)));
  for(const [i,j,angle] of rotations)for(const row of q){
    const a=row[i], b=row[j], cs=Math.cos(angle), sn=Math.sin(angle);
    row[i]=cs*a+sn*b; row[j]=-sn*a+cs*b;
  }
  return q;
}
const U=basis(5,[[0,1,leftAngle],[2,3,.59],[3,4,-.37]]);
const V=basis(6,[[0,1,rightAngle],[2,4,.41],[3,5,.57]]);
const matrix=U.map(u=>V.map(v=>singular.reduce((s,k,i)=>s+k*u[i]*v[i],0)));
const components=[.91,-.42,.24,-.77,.49,-.19];

function matrixBracket(g:Stage,l:number,r:number,t:number,b:number,color:Ink,a:number) {
  g.path([[l+14,t],[l,t],[l,b],[l+14,b]],color,2.7,a,true);
  g.path([[r-14,t],[r,t],[r,b],[r-14,b]],color,2.7,a,true);
}
export function momentum(g:Stage,b:Clock) {
  const a=on(b,'open'), old=on(b,'state'), gradient=on(b,'add',54);
  const flat=span(b,'treat','flat')*(1-span(b,'unlike','twoD'));
  const spec=on(b,'spectrum',69);
  // First give every entry a distinct column inside the matrix bay. Lower the
  // separated rows, then expand the resulting strip below the vector plot.
  const packed=ease(flat/.46),lower=ease((flat-.46)/.27),stretch=ease((flat-.73)/.27);
  const joined=ease((stretch-.50)/.50);
  write(g,'Muon',213,126,44,on(b,'muon'),'left');
  g.tex('B_t',904,126,46,'formula',{a:old,align:'right',color:P.white});
  g.tex('= \\mu\\,B_{t-1}',945,126,44,'formula',{a:on(b,'mu'),align:'left',color:P.white});
  g.tex('+ G_t',1251,126,44,'formula',{a:gradient,align:'left',color:P.white});
  const axisY=421,x0=272,x1=842;
  g.line([x0,axisY,x1,axisY],P.white,2,.74*a,true,true);
  g.line([x0,537,x0,164],P.white,1.8,.74*a,true,true);
  const prev=[.69,-.37,.50,-.59,.25,-.24], accel=[.31,-.18,-.28,.42,.26,-.31];
  const mu=.8;
  for(let i=0;i<6;i++){
    const x=331+i*86, h=145*(prev[i]*(1-(1-mu)*on(b,'mu'))+accel[i]*gradient);
    g.data([x-18,Math.min(axisY,axisY-h),36,Math.abs(h)],P.cyan,.87*a);
    const y=axisY-prev[i]*145;
    g.line([x-23,y,x+23,y],P.white,1.8,gradient*.72);
    const cx=mix(x,232+40*i,stretch), cy=mix(603,667,lower),w=mix(28,20,stretch);
    g.data([cx-w/2,cy-15,w,30],P.cyan,.87*a);
  }
  write(g,'Gradient Coordinates',330,243,28,on(b,'momentum')*(1-flat),'left');
  write(g,'RMSNorm',545,735,35,on(b,'vector')*until(b,'adam'));
  write(g,'RMSNorm Vectors → AdamW',545,735,30,on(b,'adam',17));
  const vectorL=mix(270,198,stretch), vectorT=mix(565,625,lower), vectorB=mix(641,706,lower);
  matrixBracket(g,vectorL,mix(842,456,stretch),vectorT,vectorB,P.cyan,a*(1-joined));
  const sx=mix(81,48,spec), sy=mix(63,49,spec), start=mix(1069,1022,spec), top=mix(287,334,spec);
  const inspect=span(b,'open','deployed');
  const count=6;
  for(let r=0;r<matrix.length;r++)for(let c=0;c<count;c++){
    const value=matrix[r][c], index=r*count+c;
    const cx=mix(mix(start+sx*c,924+26*index,packed),475+40*index,stretch);
    const cy=mix(top+sy*r,667,lower);
    const w=mix(mix(sx-20,6,packed),20,stretch), h=mix(sy-20,26,packed);
    // An open cell is an exact zero. A signed entry's inner area is proportional to its magnitude.
    g.rect([cx-w/2,cy-h/2,w,h],P.purple,1.45,.67*a,true);
    if(value!==0){
      const k=Math.sqrt(Math.abs(value)/singular[0]);
      const lit=.22+.78*ease((inspect-index/40)/.24);
      g.data([cx-w*k/2,cy-h*k/2,w*k,h*k],value>0?P.purple:P.blue,.89*a*lit);
    }
  }
  const matrixL=mix(mix(start-sx*.75,901,packed),448,stretch);
  const matrixR=mix(mix(start+sx*5.75,1701,packed),1668,stretch);
  matrixBracket(g,matrixL,matrixR,mix(top-sy*.8,625,lower),mix(top+sy*4.8,706,lower),P.purple,a*(1-joined));
  matrixBracket(g,vectorL,matrixR,vectorT,vectorB,P.cyan,a*joined);
  write(g,'Attention / MLP',1342,199,34,on(b,'attention'));
  g.tex('W \\in \\mathbb{R}^{m \\times n}',1335,687,32,'formula',{a:on(b,'twoD'),color:P.white});
  write(g,'2D Weights → Muon',1342,745,32,on(b,'geometry'));
  const spectralX=1400, B=603;
  g.line([1328,467,1361,467],P.purple,2.6,spec,true,true);
  g.line([spectralX-27,B,1699,B],P.white,1.8,spec,false,true);
  for(const [i,s] of singular.entries()){
    const x=spectralX+58*i,h=s*97*spec;
    if(s>0)g.data([x-13,B-h,26,h],i?P.blue:P.coral,.89*spec);
    else g.line([x-13,B-3,x+13,B-3],P.white,2.2,spec);
  }
  write(g,'σ',1686,313,31,spec,'center',P.white,'formula');
  write(g,'vec(W)',1671,751,34,flat,'right',P.white,'formula');
  write(g,'标准动量拍扁全部参数 · Momentum Flattens Weights',216,813,32,on(b,'standard')*until(b,'vector'),'left');
  write(g,'向量交由 AdamW 矩阵归 Muon · Vectors vs 2D Matrices',960,813,31,on(b,'vector')*until(b,'spectrum'));
  write(g,'权重矩阵自带奇异值谱 · Matrices Carry Spectra',1695,813,32,spec,'right');
}

const questionX=1067, questionPitch=121, baseY=653, unitH=117;
function spectrum(g:Stage,x:number,pitch:number,flat:number,active:number,identity:number,zero:number) {
  const right=x+pitch*4, bw=pitch*.40;
  matrixBracket(g,x-58,right+58,201,baseY+24,P.purple,active);
  g.line([x-32,baseY,right+32,baseY],P.white,1.8,.82*active,false,true);
  for(const [i,s] of singular.entries()){
    const cx=x+i*pitch,h=unitH*(s===0?0:mix(s,1,flat));
    if(s===0){
      g.line([cx-bw/2,baseY-3,cx+bw/2,baseY-3],P.lightCyan,3,active);
      write(g,'0',cx,baseY+62,25,zero,'center',P.white,'number');
    }else{
      const aligned=h*identity;
      if(h>aligned)g.data([cx-bw/2,baseY-h,bw,h-aligned],i?P.blue:P.coral,.88*active);
      if(aligned>0)g.data([cx-bw/2,baseY-aligned,bw,aligned],P.gold,.89*active);
    }
  }
}
export function normalizeQuestion(g:Stage,b:Clock) {
  const a=on(b,'open'), dividing=span(b,'divide','unit'), decomp=on(b,'svd'), q=on(b,'question');
  const y=457, unit=110;
  write(g,'AdaGrad',220,148,43,on(b,'adagrad'),'left');
  write(g,'/  Adam',420,148,43,on(b,'adam'),'left');
  const formula=on(b,'divide');
  g.tex('\\frac{g_i}{|g_i|} \\to \\pm 1',539,242,34,'formula',{a:formula,color:P.white,write:on(b,'divide',42)});
  g.line([244,y,839,y],P.white,1.9,.78*a,true,true);
  g.line([244,665,244,285],P.white,1.8,.78*a,true,true);
  for(const sign of [-1,1]){
    const yy=y-sign*unit;
    g.line([266,yy,829,yy],P.cyan,1.8,on(b,'unit'),false,false,true);
    write(g,sign>0?'+1':'−1',213,yy,26,on(b,'unit'),'right');
  }
  for(const [i,value] of components.entries()){
    const x=318+i*91, before=value*183, h=mix(before,Math.sign(value)*unit,dividing);
    g.data([x-24,Math.min(y,y-h),48,Math.abs(h)],P.cyan,.87*a);
    const old=y-before;
    g.line([x-25,old,x+25,old],P.lightCyan,1.7,on(b,'running')*(1-dividing));
  }
  const right=on(b,'matrix'), sigma=on(b,'sigma');
  const bridge=on(b,'shift')*until(b,'svd');
  const tip=mix(861,984,span(b,'shift','matrix'));
  g.line([861,y,tip,y],P.lightCyan,3.2,bridge,true,true);
  // An unmeasured matrix is present on the bench; its singular values appear only at decomposition.
  matrixBracket(g,questionX-58,questionX+4*questionPitch+58,201,baseY+24,P.purple,a*(1-decomp));
  const cx=1309, cy=457, preview=a*until(b,'svd');
  for(let r=0;r<5;r++)for(let c=0;c<6;c++){
    const x=cx+(c-2.5)*69,y0=cy+(r-2)*56, v=matrix[r][c];
    g.rect([x-23,y0-17,46,34],P.purple,1.4,.50*preview,true);
    if(v!==0)g.data([x-14,y0-10,28,20],v>0?P.purple:P.blue,.86*preview);
  }
  g.tex('B_t',1159,148,44,'formula',{a:right,align:'right',color:P.white});
  g.tex('=',1209,148,44,'formula',{a:decomp,color:P.white});
  g.tex('U',1278,148,44,'formula',{a:on(b,'u'),color:P.white});
  g.tex('\\Sigma',1348,148,44,'formula',{a:sigma,color:P.white});
  g.tex('V^\\top',1450,148,44,'formula',{a:on(b,'v'),color:P.white});
  spectrum(g,questionX,questionPitch,0,decomp,0,0);
  // This lane is above the tallest column. The shared timer occupies (960,831) for the hold.
  write(g,'?',1632,157,75,on(b,'ask'),'center',P.gold,'question');
  write(g,'Spectral Norm',1565,270,25,on(b,'spectral'),'right');
  write(g,'Adam 逐坐标拉齐步长 · Coordinate-Wise Norm',220,746,29,on(b,'force'),'left');
  write(g,'动量矩阵奇异值分解 · Matrix SVD: Bₜ = U Σ Vᵀ',1686,746,28,on(b,'v')*until(b,'question'),'right');
  write(g,'极大极小奇异值该咋变？ · What Happens to Σ?',1686,746,29,q,'right');
  const p=span(b,'huge','tiny');
  g.line([questionX+39,baseY-unitH*singular[0],questionX+69,baseY-unitH*singular[0]],P.gold,2.2,on(b,'huge')*(1-p));
  g.line([questionX+3*questionPitch+34,baseY-unitH*singular[3],questionX+3*questionPitch+61,baseY-unitH*singular[3]],P.gold,2.2,on(b,'tiny'));
}

// Image of a unit vector in the first two singular directions. The bases are fixed
// rotations; the operator changes only its semiaxes. Both diagrams follow the same input.
function section(g:Stage,x:number,angle:number,major:number,minor:number,theta:number,
    color:Ink,a:number,lit:number) {
  const y=487, radius=69;
  const project=(u:number,v:number):Point=>[x+radius*(u*Math.cos(angle)-v*Math.sin(angle)),
    y-radius*(u*Math.sin(angle)+v*Math.cos(angle))];
  for(const [u,v] of [[1,0],[0,1]]){
    const p=project(-1.86*u,-1.86*v),end=project(1.86*u,1.86*v);
    g.line([...p,...end],P.white,1.8,.64*a,true,true);
    g.line([...p,...end],color,2.4,lit*a,true,true);
  }
  const at=(t:number):Point=>project(major*Math.cos(t*2*Math.PI),minor*Math.sin(t*2*Math.PI));
  curve(g,at,color,a,1,3.2);
  const hit=at(theta/(2*Math.PI));
  g.line([x,y,...hit],color,3.8,a,true,true);
  sample(g,...hit,color,a,6.8+2*lit);
}
export function polar(g:Stage,b:Clock) {
  // Clear the output bay by the word "orthogonalization" before its ellipse appears.
  const move=.77*span(b,'answer','ortho')+.23*span(b,'ortho','strip');
  const sides=on(b,'open',55), output=on(b,'ortho',58);
  const flat=.33*span(b,'strip','replace')+.49*span(b,'replace','stroke')+.18*span(b,'nonzero','one');
  const x=mix(questionX,753,move), pitch=mix(questionPitch,102,move);
  const gold=span(b,'nonzero','one');
  const close=span(b,'replace','polar');
  const initial=until(b,'replace',20), formulaY=mix(148,140,move);
  // Start in exact register with the frozen question. Relocate the complete factorization
  // first; only then remove Σ and close the gap between the surviving factors.
  g.tex('B_t',mix(1159,803,move),formulaY,44,'formula',{a:initial,align:'right',color:P.white});
  g.tex('=',mix(1209,870,move),formulaY,44,'formula',{a:initial,color:P.white});
  write(g,'Polar Factor =',878,formulaY,47,on(b,'polar'),'right',P.gold,'formula');
  g.tex('U',mix(1278,947,move),formulaY,44,'formula',{color:P.white});
  g.tex('\\Sigma',mix(1348,1035,move),formulaY,44,'formula',{a:initial,color:P.white});
  g.tex('V^\\top',mix(1450,1137,move)-92*close,formulaY,44,'formula',{color:P.white});
  const theta=-.2+1.15*span(b,'open','ortho')-.95*span(b,'ortho','replace')
    +1.15*span(b,'polar','nonzero')-1.15*span(b,'one','huge')
    +Math.PI/2*span(b,'shrink','tiny')+.65*span(b,'keep','intact')+.55*span(b,'intact','entries')
    +1.7*span(b,'entries','equal');
  const leftX=411, targetX=1503;
  section(g,leftX,rightAngle,1,1,theta,P.cyan,sides,on(b,'left'));
  section(g,targetX,leftAngle,mix(singular[0],1,flat),mix(singular[1],1,flat),theta,P.green,output,on(b,'right'));
  g.tex('V^\\top',leftX,241,42,'formula',{a:on(b,'ortho'),color:P.white});
  g.tex('U',targetX,241,42,'formula',{a:on(b,'strip'),color:P.white});
  write(g,'Input Directions',leftX,711,29,on(b,'ortho'));
  write(g,'Output Directions',targetX,711,29,output);
  spectrum(g,x,pitch,flat,1,gold,on(b,'nonzero'));
  // U Vᵀ denotes the compact factors, even though the chart keeps the null slot in view.
  g.tex('U, V \\quad\\text{for}\\; \\sigma_i > 0',960,278,27,'formula',{a:on(b,'nonzero'),color:P.white});
  const unit=on(b,'one',17);
  g.line([x-26,baseY-unitH,x+3*pitch+32,baseY-unitH],P.gold,2,unit,false,false,true);
  write(g,'1.0',x+4*pitch,baseY-unitH,31,unit,'center',P.gold,'number');
  // Revisit each change against its initial outline, without undoing the normalized update.
  for(const [i,key,next] of [[0,'huge','small'],[3,'tiny','keep']] as const){
    const show=on(b,key)*until(b,next);
    const cx=x+i*pitch,h=singular[i]*unitH;
    g.rect([cx-pitch*.2,baseY-h,pitch*.4,h],i?P.blue:P.coral,1.8,show,true,true);
    const guide=cx+pitch*.2+22;
    bracket(g,guide,Math.min(baseY-h,baseY-unitH),Math.max(baseY-h,baseY-unitH),P.white,show);
    const replay=i?span(b,'boost','up'):span(b,'shrink','unit');
    sample(g,guide,mix(baseY-h,baseY-unitH,replay),i?P.blue:P.coral,show,5.4);
  }
  write(g,'抹平奇异值全部归一 · Flatten Every σᵢ → 1',960,799,33,on(b,'strip')*until(b,'polar'));
  write(g,'化作正交极因子 U Vᵀ · Polar Factor U Vᵀ',218,810,34,on(b,'polar')*until(b,'keep'),'left');
  write(g,'保留左右正交奇异子空间 · Subspaces U, Vᵀ Intact',1695,810,33,on(b,'keep'),'right');
}
