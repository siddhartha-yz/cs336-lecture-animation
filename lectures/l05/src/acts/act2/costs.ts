import {P,L,R,Stage,type Clock,type Scene,type XY,at,bracket,circle,line,solid,
  term,text,tile} from './ink';
const base=694, high=227, ordinate=(v:number)=>base-(base-high)*v/1000;
export const peaks:Scene=(g,b)=>{
  term(g,'峰值吞吐','Peak throughput (TFLOP/s)',230,126,44,P.white);
  const ratio=at(b,'gap');
  text(g,'>10×',1687,128,68,P.gold,ratio,R);
  const axis=at(b,'chart',52);
  line(g,330,base,330,212,P.axis,axis,2,true,true);
  line(g,330,base,1682,base,P.axis,axis,2,true,true);
  for(const v of [0,250,500,750,1000]){
    const y=ordinate(v);
    line(g,318,y,330,y,P.axis,axis,2);
    text(g,String(v),292,y,25,P.white,axis,R);
  }
  // Both generations have the same zero and exactly the same TFLOP/s per pixel.
  const pairs=[
    {name:'A100 SXM4',cx:685,label:'a100',scalar:'aScalar',tensor:'aTensor',done:'aRatio',
      f:19.5,t:312,tint:P.gold},
    {name:'H100 SXM5',cx:1338,label:'h100',scalar:'hScalar',tensor:'hTensor',done:'hScalar',
      f:67,t:989.5,tint:P.green},
  ];
  for(const p of pairs){
    const named=at(b,p.label), a=.28+.72*named;
    const opts=[
      {x:p.cx-111,v:p.f,key:p.scalar,col:P.cyan,text:p.f===67?'≈67':'19.5',label:'FP32'},
      {x:p.cx+104,v:p.t,key:p.tensor,col:p.tint,text:String(p.t),label:'Dense BF16'},
    ];
    for(const q of opts){
      const n=at(b,q.key,43),y=ordinate(q.v*n);
      solid(g,[q.x-62,y,124,base-y],q.col,1);
      text(g,q.text,q.x,y-37,38,P.white,n);
      text(g,q.label,q.x,736,28,q.col,a);
    }
    bracket(g,p.cx-176,p.cx+169,780,-8,P.white,a*.75);
    text(g,p.name,p.cx,833,34,P.white,a);
    const gain=at(b,p.done,25,p.f===67?35:0);
    // Place the ratio beside, not above, the data label.
    const tall=ordinate(p.t),xx=p.cx+202;
    line(g,xx,tall,xx,ordinate(p.f),p.tint,gain,1.6);
    line(g,xx-6,tall,xx+6,tall,p.tint,gain,1.6);
    line(g,xx-6,ordinate(p.f),xx+6,ordinate(p.f),p.tint,gain,1.6);
    text(g,p.f===67?'14.8×':'16×',xx+23,(tall+ordinate(p.f))/2,35,p.tint,gain,L);
  }
};

// Fill a real 5% circular sector without adding a new Canvas primitive.
// Scan lines run from the twelve-o'clock radius to the diagonal/rim boundary.
function workPie(g:Stage,x:number,y:number,r:number,a:number){
  g.dot(x,y,r,P.green,.90*a,true);
  const pts:XY[]=[],theta=.05*2*Math.PI;
  for(let k=0;k<=r;k++){
    const dy=k-r,extent=Math.min(Math.sqrt(Math.max(0,r*r-dy*dy)),-dy*Math.tan(theta));
    const y0=y+dy;
    if(k%2)pts.push([x+extent,y0],[x,y0]);
    else pts.push([x,y0],[x+extent,y0]);
  }
  g.path(pts,P.coral,1.45,a,true);
  circle(g,x,y,r,P.white,a);
  line(g,x,y,x,y-r,P.white,a,1.4);
  line(g,x,y,x+r*Math.sin(theta),y-r*Math.cos(theta),P.white,a,1.4);
}
function proportional(g:Stage,x:number,y:number,w:number,h:number,f:number,a:number){
  solid(g,[x,y,w*f,h],P.green,a);solid(g,[x+w*f,y,w*(1-f),h],P.coral,a);
}
function linearLayer(g:Stage,b:Clock,a:number){
  const pack=at(b,'architecture',72),matrix=at(b,'matrix',45),s=102;
  term(g,'线性层','Linear layer',233,195,45,P.white,a);
  text(g,'Y = X W',237,331,76,P.white,a,L);
  text(g,'MatMul',241,440,42,P.green,a*matrix,L);
  const xs=[828,1155,1501];
  for(const [i,col] of [P.lightCyan,P.purple,P.green].entries()){
    const x=xs[i];text(g,'XWY'[i],x,327,42,P.white,a);
    if(i!==1){
      for(let j=0;j<4;j++)for(let k=0;k<4;k++){
        const gap=2+(1-pack)*(j+1)*5;
        solid(g,[x-s/2+k*(s/4),397+j*(s/4+gap),s/4-1,s/4-1],col,a*(i===0?1:.25+.75*matrix));
      }
    }else tile(g,x-s/2,397,s,4,col,a);
  }
  text(g,'×',993,452,43,P.white,a);line(g,1265,452,1387,452,P.white,a,2,true,true);
  bracket(g,774,1556,603,-17,P.green,a);
  text(g,'Tensor core',1167,681,42,P.gold,a);
  text(g,'15×',1690,201,72,P.gold,a*at(b,'gap'),R);
}
export const amdahl:Scene=(g,b)=>{
  const law=at(b,'law',27,16),share=at(b,'share',29),fast=at(b,'speed',42),other=at(b,'other'),
    wrt=at(b,'time'), formats=at(b,'formats');
  if(b.frame<b.row.cues.law+20)linearLayer(g,b,1-at(b,'law',20));
  if(law<=0)return;
  const oldSpeed=1-at(b,'speed',14,-9), newSpeed=at(b,'speed',16,27);
  const speed=1+14*fast, tMat=95/speed, tOther=5, total=tMat+tOther, frac=tOther/total;
  term(g,'运算量','FLOPs',231,134,41,P.white,law);
  workPie(g,479,346,135,law*(.54+.46*share));
  text(g,'95%',413,348,48,P.white,law*share);
  text(g,'MatMul',461,416,28,P.white,law*share);
  g.path([[518,193],[568,184],[616,184]],P.coral,2,law*share,true);
  text(g,'5%',639,184,33,P.coral,law*share,L);
  // The work fraction never changes. Elapsed time is the only quantity that shrinks.
  term(g,'非矩阵耗时','Non-matmul time',936,133,39,P.white,law);
  const afterTime=95/15+tOther, afterPct=100*tOther/afterTime;
  text(g,'5%',930,265,88,P.coral,law*share*oldSpeed,L);
  text(g,afterPct.toFixed(1)+'%',930,265,88,P.coral,law*share*newSpeed,L);
  text(g,'5 / (95 + 5)',936,358,43,P.white,law*share*oldSpeed,L);
  text(g,'5 / (95 / 15 + 5)',936,358,43,P.white,law*share*newSpeed,L);
  const ops=[['Softmax','softmax'],['RMSNorm','norm'],['RoPE','rope'],['Activation','activation']];
  const starts=[937,1104,1291,1417];
  ops.forEach(([op,key],i)=>text(g,op,starts[i],448,29,P.coral,at(b,key),L));
  const x=434,w=1248;
  text(g,'MatMul speed',x-40,515,25,P.green,law,R);
  term(g,'相对耗时','Relative time',x,515,25,P.white,law,L);
  text(g,'1×',x-40,572,39,P.white,law,R);
  proportional(g,x,549,w,46,.95,law*(.44+.56*share));
  text(g,'100',x+w,628,26,P.white,law*share,R);
  text(g,'1×',x-40,716,39,P.gold,law*oldSpeed,R);
  text(g,'15×',x-40,716,39,P.gold,law*newSpeed,R);
  const end=x+w*total/100;
  proportional(g,x,693,w*total/100,46,1-frac,law*(.44+.56*share));
  text(g,'100',x+w,785,28,P.white,law*share*oldSpeed,R);
  text(g,afterTime.toFixed(2),x+w*afterTime/100,785,28,P.white,law*share*newSpeed,R);
  // Zoom just the shortened bar, after it has settled. Red is the same 5 time
  // units in both absolute bars, but now accounts for 44.1% of the new total.
  const zoom=other*wrt, nx=1000,nw=682;
  line(g,end+24,716,nx-28,716,P.white,zoom*.59,1.6,true);
  proportional(g,nx,693,nw,46,1-frac,zoom);
  text(g,'耗时占比 · Time share',nx,648,28,P.white,zoom,L);
  text(g,(100*(1-frac)).toFixed(1)+'%',nx+nw*(1-frac)/2,785,29,P.green,zoom);
  text(g,(100*frac).toFixed(1)+'%',nx+nw*(1-frac/2),785,29,P.coral,zoom);
  text(g,'BF16',x-40,788,26,P.gold,formats,R);
};
