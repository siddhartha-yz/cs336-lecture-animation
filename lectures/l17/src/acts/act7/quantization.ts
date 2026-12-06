import {mix} from '../../stage';
import {texRow} from '../../instruments';
import {P, caption, math, operator, phase, track, travel, type Painter, type Point} from './drawing';

const sites: Point[]=[[395,365],[513,293],[650,384],[819,285],[950,411],[448,534],[587,634],[762,530],[882,650]];
const field: Point[]=[[304,231],[1020,231],[1020,711],[304,711]];
// Clip to the half plane closer to p than to q. The same prototypes define
// both the drawn tessellation and the encoder's nearest-neighbour assignment.
function halfPlane(poly: Point[], p: Point, q: Point): Point[] {
  const signed=([x,y]: Point)=>(x-(p[0]+q[0])/2)*(q[0]-p[0])+(y-(p[1]+q[1])/2)*(q[1]-p[1]);
  const clipped: Point[]=[];
  poly.forEach((a,i)=>{
    const b=poly[(i+1)%poly.length], u=signed(a), v=signed(b);
    if(u<=0) clipped.push(a);
    if((u<0 && v>0)||(u>0 && v<0)) {
      const t=u/(u-v);
      clipped.push([mix(a[0],b[0],t),mix(a[1],b[1],t)]);
    }
  });
  return clipped;
}
const cells=sites.map(p=>sites.reduce((poly,q)=>p===q?poly:halfPlane(poly,p,q),field));
const latent: Point=[705,443];
const distance=(p: Point)=>Math.hypot(p[0]-latent[0],p[1]-latent[1]);
const closest=sites.reduce((best,p)=>distance(best)<=distance(p)?best:p);

export const voronoi: Painter = (g,b) => {
  const z=phase(b,'latent'), measure=phase(b,'measure',100), snap=phase(b,'nearest',63);
  g.paper([205,135,1510,626]);
  caption(g,'连续落点 · Latent Vector z',658,184,30,1,P.bg);
  cells.forEach((cell,i)=>{
    g.path([...cell,cell[0]],P.axis,1.6,.75);
    const [x,y]=sites[i];
    g.dot(x,y,7,P.bg);
    g.dot(x,y,4.5,P.purple);
    g.line([latent[0],latent[1],x,y],P.axis,1.8,measure*(1-.78*snap),false,false,true);
  });
  const [cx,cy]=closest;
  g.line([latent[0],latent[1],cx,cy],P.bg,3,snap);
  const zx=mix(346,latent[0],z), zy=mix(657,latent[1],z);
  g.dot(zx,zy,9,P.bg,phase(b,'patch'));
  g.dot(zx,zy,6,P.cyan,phase(b,'patch'));
  g.tex('z',zx+26,zy+25,29,'formula',{a:phase(b,'patch'),color:P.bg});
  g.dot(mix(zx,cx,snap),mix(zy,cy,snap),6,P.gold,snap,true);
  g.tex('e_k',cx+27,cy-24,27,'formula',{a:snap,color:P.bg});
  g.line([1070,228,1070,681],P.axis,1,.75);
  math(g,'VQ-VAE   /   Eq. 1',1388,241,40,1,P.bg);
  caption(g,'最近码本 · Nearest Entry argmin',1388,326,27,1,P.bg);
  g.tex('k = \\arg\\min_j \\|z - e_j\\|_2',1388,410,38,'formula',{color:P.bg,write:.55+.45*phase(b,'quantize')});
  g.line([1172,488,1604,488],P.axis,1,.65);
  caption(g,'离散索引 · Discrete Code Index k',1388,555,26,1,P.bg);
  g.rect([1334,601,108,66],P.bg,2,.45+.55*snap);
  g.tex('k',1388,634,36,'formula',{a:.35+.65*phase(b,'index',18),color:P.bg});
  g.text('van den Oord et al., 2017',1673,720,20,'source',{color:P.bg,align:'right'});
};

const ridge = (t: number) => .51+.14*Math.sin(5*t)+.11*Math.sin(12*t+.65)+.045*Math.sin(31*t);
function landscape(g: Parameters<Painter>[0], x: number, y: number, coarse: boolean, a: number) {
  const w=306,h=200,n=coarse?12:36;
  g.rect([x,y,w,h],P.cyan,2,a,true);
  g.dot(x+227,y+46,19,P.gold,a);
  // Each column represents a spatial sample. Decoding repeats the code over its support.
  for(let j=0;j<n;j++) {
    const u=(j+.5)/n, height=ridge(u);
    const top=y+h*(coarse?Math.round(height*10)/10:height);
    const near=y+h*(.77+.08*Math.sin(5*u-1));
    const start=x+(j+.5)*w/n;
    g.line([start,top,start,y+h-14],P.cyan,w/n*.84,a*.66);
    g.line([start,near,start,y+h-14],P.green,w/n*.84,a*.92);
  }
}

export const reconstruction: Painter = (g,b) => {
  const lookup=phase(b,'lookup'), decode=phase(b,'decode'), loss=phase(b,'loss');
  texRow(g,[
    {kind:'text',value:'查表还原 · Lookup'},
    {kind:'tex',latex:'e_k',size:34},
    {kind:'text',value:'& Decode'},
  ],953,157,34,{gap:12});
  caption(g,'原始像素',391,274,27);
  caption(g,'重建像素',1530,274,27);
  landscape(g,238,335,false,1);
  landscape(g,1377,335,true,.19+.81*phase(b,'restore'));
  g.line([569,432,639,432],P.cyan,2,.85,true);
  const ops: [number,string,string,number,boolean][]=[[729,'k',P.purple,1,true],[952,'e_k',P.purple,lookup,true],[1187,'Decoder',P.green,decode,false]];
  ops.forEach(([x,label,color,t,isTex],i)=>{
    const w=i===2?211:140, a=.36+.64*t;
    if(isTex){
      g.glass([x-w/2,431-36,w,72],color,a);
      g.tex(label,x,431,36,'formula',{a});
    } else {
      operator(g,x,431,w,label,color,a,36);
    }
  });
  g.line([820,431,861,431],P.white,2,.85,true);
  g.line([1042,431,1061,431],P.white,2,.85,true);
  g.line([1314,431,1354,431],P.green,2,.85,true);
  caption(g,'离散编号',729,533,23);
  caption(g,'码本向量',952,533,23,.4+.6*lookup);
  caption(g,'空间解码',1187,533,23,.4+.6*decode);
  // Two corresponding edges meet on the same difference ruler.
  const left: Point[]=[[391,561],[391,635],[750,635]];
  const right: Point[]=[[1530,561],[1530,635],[1170,635]];
  for(const path of [left,right]) {
    track(g,path,P.coral,.35+.65*loss);
    travel(g,path,phase(b,'compare',88),P.coral,loss);
  }
  for(let i=0;i<24;i++) {
    const t=(i+.5)/24, q=(Math.floor(t*12)+.5)/12;
    const residual=Math.abs(ridge(t)-Math.round(10*ridge(q))/10);
    g.line([767+i*17,644,767+i*17,637-325*residual],P.coral,7,.28+.72*loss);
  }
  caption(g,'重建监督 · Pixel Reconstruction Loss',960,698,28,.55+.45*phase(b,'train'));
  const back=phase(b,'snap');
  g.glass([369,748,1182,83],P.gold,.15+.85*back);
  caption(g,'不可微环节 · Non-Differentiable Step',668,789,25,.20+.80*back);
  caption(g,'辅助损失项与直通梯度',1220,789,25,phase(b,'commitment'));
  g.line([947,765,947,814],P.gold,1.4,phase(b,'straight'));
};
