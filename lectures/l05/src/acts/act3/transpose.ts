import {P, arrow, between, clamp, ease, focus, label, mix, on, packet, span, swap, term,
  type Clock, type Draw, type Point, type Stage} from './ink';

const hues=[P.cyan,P.green,P.purple,P.gold,P.blue,P.orange,P.magenta,P.lightCyan];
// Hue identifies a discrete source row; guide positions keep the fractional index.
const rowInk=(r:number)=>hues[Math.round(r)%hues.length];
const side=384, y=256, lx=282, rx=1254, left=lx+side/2, right=rx+side/2, pick=10;

// Project the permutation (i,j) -> (j,i) about the main diagonal.
// At the endpoints these are exactly 32 rows / 32 columns, not a
// quarter-turn (which would reverse an index). Draw one strip per scale.
function tile(g:Stage,x:number,Y:number,w:number,turn:number,a:number,which:number,
    selection:number,ink?:(r:number)=>string) {
  if(a<=0)return;
  const map=(u:number,v:number):Point=>[x+w*mix(u,v,turn),Y+w*mix(v,u,turn)];
  const n=32, pitch=w/n;
  const strip=Math.max(.85,pitch*Math.abs(1-2*turn)/Math.hypot(1-turn,turn)-1.1);
  for(let r=0;r<n;r++){
    const v=(r+.5)/n,p=map(0,v),q=map(1,v);
    const strength=1-selection*.70*clamp(Math.abs(r-which));
    const hue=ink?ink(r):rowInk(r),alpha=.90*a*strength;
    if(turn===0)g.data([x,Y+r*pitch,w,pitch-1.1],hue,alpha);
    else if(turn===1)g.data([x+r*pitch,Y,pitch-1.1,w],hue,alpha);
    else g.line([...p,...q],hue,strip,alpha,false,true);
  }
  // Column divisions move with the same projection as the colored rows.
  for(let c=0;c<=32;c++){
    const p=map(c/n,0),q=map(c/n,1);
    g.line([...p,...q],P.white,c%8===0?1.4:.8,a*(c%8===0?.52:.28));
  }
}
function rowGuide(g:Stage,x:number,Y:number,w:number,row:number,a:number){
  const dy=w/32, mid=Y+(row+.5)*dy;
  g.rect([x-4,mid-dy/2-1,w+8,dy+2],P.gold,2.5,a,true);
  g.line([x-50,mid,x-28,mid],P.gold,2.5,a,true);
}
function ribbon(g:Stage,cx:number,Y:number,mixed:boolean,a:number,r:number,inspect:number){
  const dx=14.8,x=cx-16*dx;
  for(let i=0;i<32;i++){
    const id=mixed?i:r;
    // Position encodes element index. Height and hue identify its source
    // scale even when the 16+1-color palette repeats.
    const h=mixed?17+id*.84:28;
    g.data([x+i*dx,Y-h,dx-1.6,h],rowInk(id),.90*a);
  }
  span(g,x,Y+22,32*dx-1.6,P.white,.6*a,true);
  label(g,mixed?'s₁, s₂, …, s₃₂':'sᵣ',cx,Y+60,30,mixed?P.gold:rowInk(r),a*inspect);
}
function pair(g:Stage,flip:number,back:number,group:number,shared:number,forward:number,
  cross:number,which:number,question:number,answer:number,stride:number,alpha=1){
  const a=alpha;
  term(g,'按行分块','Row blocks',left,113,36,P.white,a,'center');
  term(g,'转置','Transpose',right,113,36,P.white,focus(back)*a,'center');
  label(g,'Y = X W',left,190,42,P.green,focus(forward)*a);
  label(g,'dX = dY Wᵀ',right,190,42,P.purple,focus(back)*a);
  tile(g,lx,y,side,0,a,which,group*.75);
  // The empty contour is the destination, not another quantized copy.
  g.rect([rx,y,side,side],P.axis,1.5,.48*a,true,true);
  tile(g,rx,y,side,flip,back*a,which,.70*group*(1-cross));
  rowGuide(g,lx,y,side,which,group*a);
  rowGuide(g,rx,y,side,which,cross*a);
  ribbon(g,left,731,false,group*a,which,shared);
  ribbon(g,right,731,true,cross*a,which,answer);
  label(g,'1 × 32',left,766,28,P.white,group*a*(1-shared));
  const midY=397;
  arrow(g,772,midY,1134,midY,P.lightCyan,back*a);
  label(g,'W → Wᵀ',955,midY-61,41,P.white,back*a);
  label(g,'?',960,520,94,P.gold,question*a*(1-answer));
  label(g,'32 scales',960,532,44,P.gold,answer*a*(1-stride));
  label(g,'BF16: strides',960,534,31,P.white,stride*a);
  label(g,'(n, 1) → (1, n)',960,595,32,P.lightCyan,stride*a);
}
export const transposeQuestion:Draw=(g,b)=>{
  const group=on(b,'group',50), shared=on(b,'shared'), forward=on(b,'forward');
  const back=on(b,'back',50), flip=on(b,'transpose',86);
  const cross=on(b,'across',42);
  pair(g,flip,back,group,shared,forward,cross,pick,on(b,'why',29),0,0);
  term(g,'零拷贝','Zero-copy',960,625,29,P.white,on(b,'free'),'center');
};

// Follow a concrete 32×32 W through both quantizers. Its ordinary entries
// are 2^-10 and one entry is 1000. With E4M3 and power-of-two scales
// chosen to fit each maximum, the affected row uses 2^2 instead of 2^-18.
// Transposing the FP8 bytes alone cannot produce the second dark stripe.
const hot=[5,22] as const;
function grid(g:Stage,x:number,y:number,w:number,h:number,a:number){
  for(let i=0;i<=32;i++){
    const t=i/32, k=i%8===0?.53:.23;
    g.line([x+w*t,y,x+w*t,y+h],P.white,1,a*k);
    g.line([x,y+h*t,x+w,y+h*t],P.white,1,a*k);
  }
}
function copyTile(g:Stage,x:number,Y:number,w:number,h:number,ink:string,t:number,a:number,transposed:boolean){
  const [r,c]=transposed?[hot[1],hot[0]]:hot,dy=h/32,dx=w/32;
  const grown=h*t,above=Math.min(grown,r*dy),after=(r+1)*dy,sx=x+w+33;
  g.rect([x,Y,w,h],ink,1.2,.48*a,true);
  if(above>0)g.data([x,Y,w,above],ink,.86*a);
  if(grown>after)g.data([x,Y+after,w,grown-after],ink,.86*a);
  if(grown>above)g.data([x+c*dx,Y+above,dx,Math.min(dy,grown-above)],P.yellow,.97*a);
  grid(g,x,Y,w,h,a);
  // 01101101 = 109 (k = -18); 10000001 = 129 (k = +2).
  // Paint identical ordinary scale bits in runs rather than 32 copies.
  for(let j=0;j<8;j++){
    const xx=sx+j*7.5, regular=(109>>(7-j))&1, extreme=(129>>(7-j))&1;
    g.rect([xx,Y,6.5,h],ink,1,.36*a,true);
    if(regular&&above>0)g.data([xx,Y,6.5,above],ink,.88*a);
    if(regular&&grown>after)g.data([xx,Y+after,6.5,grown-after],ink,.88*a);
    if(extreme&&grown>above)g.data([xx,Y+above,6.5,Math.min(dy,grown-above)],P.yellow,.98*a);
  }
  label(g,'E8M0',sx+30,Y-33,23,ink,a);
}
function forks(g:Stage,b:Clock,a:number){
  const q=on(b,'requant',100), col=on(b,'col',86), copies=on(b,'copies',88);
  const net=on(b,'net',30), low=on(b,'twenty',36), high=on(b,'thirty',32);
  const baseX=211,Y=365,sw=240,d=sw/32;
  term(g,'母矩阵','Master weights',baseX,248,31,P.white,a);
  label(g,'W : BF16',baseX,309,38,P.white,a,'left');
  g.data([baseX,Y,sw,sw],P.blue,.84*a);
  grid(g,baseX,Y,sw,sw,a);
  g.data([baseX+hot[1]*d,Y+hot[0]*d,d,d],P.yellow,a);
  label(g,'32 × 32',baseX+sw/2,Y+sw+46,29,P.white,a);
  g.dot(baseX+8,722,6,P.blue,a);
  label(g,'2⁻¹⁰',baseX+36,722,27,P.white,a,'left');
  g.dot(baseX+139,722,6,P.yellow,a);
  label(g,'10³',baseX+168,722,27,P.white,a,'left');
  term(g,'按行量化','Rowwise',700,115,31,P.white,a);
  const paths:Point[][]=[
    [[476,484],[552,484],[552,327],[674,327]],
    [[476,484],[552,484],[552,625],[674,625]],
  ];
  for(let k=0;k<2;k++){
    const ink=k?P.purple:P.cyan,t=k?col:q,path=paths[k];
    g.path(path,ink,2.5,focus(t)*a,true);
    arrow(g,path[2][0]+48,path[2][1],path[3][0],path[3][1],ink,focus(t)*a);
    packet(g,path,between(b,k?'col':'requant',k?'two':'copies'),ink,a*t,6);
    const x=700,yy=k?545:247;
    g.tex(k?'Q_r(W^\\top)':'Q_r(W)',x,yy-(k?46:55),36,'formula',{color:ink,a,align:'left'});
    copyTile(g,x,yy,312,160,ink,t,a,k===1);
    term(g,k?'反向':'前向',k?'Backward':'Forward',x,yy+193,28,P.white,focus(copies)*a);
    g.text(k?'W_t_q':'W_q',1138,yy+80,30,'sample',
      {font:'mono',color:ink,a:on(b,k?'transposed':'normal')*a,align:'left'});
  }
  const lo=1370,hi=1640,base=672,unit=202;
  term(g,'矩阵乘','Matmul',1296,175,34,P.white,a);
  const cost=on(b,'cost',32),chart=focus(cost)*a;
  for(let k=0;k<=2;k++){
    const yy=base-k*unit;
    g.line([lo-10,yy,hi+65,yy],k===2?P.gold:P.axis,k===2?1.8+on(b,'ideal'):1.2,chart,false,true,k!==0);
    label(g,k+'×',lo-32,yy,25,k===2?P.gold:P.white,chart,'right');
  }
  label(g,'Peak',hi+59,base-2*unit-37,26,P.gold,chart,'right');
  g.data([lo+12,base-unit,74,unit],P.blue,.88*chart);
  label(g,'BF16',lo+49,base+45,26,P.white,chart);
  const fx=hi-53,fw=84;
  g.rect([fx,base-2*unit,fw,2*unit],P.gold,1.6,chart,true,true);
  // The outlined 2× ceiling stays put while the effective column retreats.
  const retained=unit*mix(2,1.20,ease(between(b,'cost','twenty')));
  if(cost>0)g.data([fx,base-retained,fw,retained],P.green,.94*a*cost);
  if(high>0)g.glass([fx,base-retained-.10*unit*high,fw,.10*unit*high],P.green,a);
  label(g,'MXFP8',fx+fw/2,base+45,26,P.white,chart);
  term(g,'净提速','Net gain',1512,761,25,P.white,net*a,'center');
  label(g,'20–30%+',1512,816,48,P.green,low*a);
}
export const dualCopies:Draw=(g,b)=>{
  const move=on(b,'requant',60),[old,fresh]=swap(move);
  if(old>0){
    const ans=on(b,'orthogonal',32);
    const r=pick+8*between(b,'axis','single');
    const strides=on(b,'strides',26)*(1-on(b,'axis',26));
    pair(g,1,1,1,1,1,1,r,1,ans,strides,old);
    // Follow one original row to its actual column; the gold horizontal
    // contraction window now intersects it in only one element.
    g.rect([rx+r*side/32-1,y-4,side/32+2,side+8],rowInk(r),3,on(b,'flip')*old,true);
    term(g,'零拷贝','Zero-copy',960,625,29,P.white,(1-ans)*old,'center');
    label(g,'1 × E8M0',960,629,31,P.gold,on(b,'single')*old);
  }
  if(fresh>0)forks(g,b,fresh);
};
