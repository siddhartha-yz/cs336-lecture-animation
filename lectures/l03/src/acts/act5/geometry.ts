import {Stage, Clock, P, clamp, ease, mix, at, txt, ref, line, span, dot, logX, tick,
  type Ink, type Pt} from './marks';
import {aspectSweep} from './measurements';

export function heads(g:Stage,b:Clock) {
  const a=at(b,'open',26), slices=at(b,'split',76), each=at(b,'headDim',40),
    fold=at(b,'multiply',56), one=at(b,'one',30), free=at(b,'free',40),
    out=at(b,'outliers',40), basin=at(b,'basin',48);
  const x=272,w=1376,n=32,dx=w/n;
  txt(g,'多头总维 · Attention width',x,111,36,P.white,a,'left','anchor',a);
  span(g,x,x+w,226,P.lightCyan,a); txt(g,'d',960,172,56,P.lightCyan,a,'center','formula');
  g.data([x,265,w,48],P.cyan,a);
  // A second copy is cut up and lifted back onto the same endpoints. No gaps
  // or rounding error survive the reconstruction; the parent width never moves.
  for(let i=0;i<n;i++){
    const u=ease(clamp(slices*1.36-.36*i/(n-1))), yy=mix(265,401,u);
    const gap=6*u*(1-fold);
    if(u>0)g.data([x+i*dx+gap/2,yy,dx-gap,48],i%4===0?P.lightCyan:P.cyan,u);
  }
  if(each>0) {
    const k=6, X=x+k*dx;
    span(g,X,X+dx,467,P.gold,each);
    line(g,X+dx/2,474,X+dx/2,496,P.gold,each,2);
    txt(g,'d / H',X+dx/2,527,33,P.gold,each,'center','formula');
  }
  txt(g,'H = 32',x,355,32,P.white,slices,'left','formula');
  txt(g,'H × (d / H) = d',x+w,527,42,P.white,fold,'right','formula');
  const Y=716,c=960;
  line(g,311,Y,1609,Y,P.axis,a);
  // In this categorical strip the exceptions are named, not assigned invented ratios.
  const cluster=[P.green,P.lightCyan,P.cyan,P.gold,P.green,P.cyan] as const;
  for(let i=0;i<cluster.length;i++){
    const start=460+i*186, X=mix(start,c,fold);
    dot(g,X,Y-8-i*9*fold,6.5,cluster[i],a*(.18+.82*one));
  }
  line(g,c,Y-86,c,Y+26,P.green,one,2.8);
  txt(g,'1.0',c,787,54,P.green,one);
  txt(g,'头维比 · Head ratio',x,790,27,P.white,a,'left','anchor',a);
  const exc=free*(.22+.78*out*(1-basin));
  txt(g,'T5',424,650,33,P.white,exc);txt(g,'LaMDA',1449,650,33,P.white,exc);
  dot(g,424,Y,7,P.orange,exc); dot(g,1449,Y,7,P.purple,exc);
  // Anchor each subscript to the right edge of its base on both renderers.
  for(const [base,sub,x] of [['H × d','head',1358],['/ d','model',1460]] as const) {
    txt(g,base,x,790,30,P.white,one,'right','formula');
    txt(g,sub,x+3,804,20,P.white,one,'left','formula');
  }
  if(basin>0)span(g,c-155,c+155,Y+24,P.green,basin,7);
}

// At fixed non-embedding parameters W²L is approximately constant: increasing
// width by k reduces the number of layers by k², not k. All three are 2D stacks.
function silhouette(g:Stage,cx:number,base:number,k:number,ink:Ink,a:number,scale:number) {
  const w=94*k*scale, h=(230/(k*k))*scale;
  const layers=Math.max(4,Math.round(14/(k*k)));
  for(let j=0;j<layers;j++){
    const dy=h/layers;
    g.data([cx-w/2,base-h+dy*j,w,Math.max(2,dy-2.5)],ink,a);
  }
  g.rect([cx-w/2-1,base-h-1,w+2,h+2],ink,2.4,a,true);
}

export function aspect(g:Stage,b:Clock) {
  const a=at(b,'open',26), ratio=at(b,'ratio',42), grow=at(b,'scale',100), census=at(b,'models',44),
    sweep=at(b,'sweep',90), middle=at(b,'hundred',36), layers=at(b,'perLayer',40);
  txt(g,'深宽纵横比 · Aspect ratio',204,113,36,P.white,a,'left','anchor',a);
  txt(g,'width / depth',208,191,42,P.lightCyan,a*(1-ratio),'left','formula');
  txt(g,'d',208,190,48,P.white,ratio,'left','formula');
  txt(g,'model',235,207,22,P.white,ratio,'left','formula');
  txt(g,'/ n',316,190,43,P.white,ratio,'left','formula');
  txt(g,'layers',380,207,22,P.white,ratio,'left','formula');
  const base=655, sc=mix(.81,1,grow);
  const dim=a*(1-.81*middle);
  silhouette(g,326,base,.76,P.cyan,dim,sc);
  silhouette(g,544,base,1,P.gold,a,sc);
  silhouette(g,755,base,1.65,P.blue,dim,sc);
  line(g,204,base+1,855,base+1,P.axis,a);
  txt(g,'N ∝ L × d²',205,755,37,P.white,ratio,'left','formula');
  txt(g,'≈ 100',592,755,56,P.gold,middle);
  // The percent-loss curves belong to Kaplan's three parameter budgets;
  // the larger production models below the axis are architecture observations,
  // not additional measured losses for those curves.
  const x=(r:number)=>logX(r,2,2000,961,741),y=(v:number)=>611-42*v;
  txt(g,'相对损失 · Loss increase',954,142,32,P.white,a,'left','anchor',a);
  line(g,951,611,1722,611,P.axis,a,2,false,true);
  line(g,951,620,951,237,P.axis,a,2,false,true);
  [10,100,1000].forEach(v=>tick(g,x(v),611,String(v),a));
  [0,4,8].forEach(v=>txt(g,v+'%',931,y(v),21,P.white,a,'right'));
  const colors=[P.cyan,P.purple,P.green] as const;
  aspectSweep.forEach(({name,values},i)=>{
    const ink=colors[i];
    const pts=values.map(([r,v]):Pt=>[x(r),y(v)]);
    // Reveal left-to-right, including the continuous segment under the moving pen.
    const max=mix(x(2),x(2000),sweep);
    const active=pts.filter(p=>p[0]<=max);
    if(active.length){
      const last=active[active.length-1],next=pts[active.length];
      const partial=[...active];
      if(next)partial.push([max,mix(last[1],next[1],(max-last[0])/(next[0]-last[0]))]);
      g.path(partial,ink,3,1,true);active.forEach(([X,Y])=>dot(g,X,Y,5.5,ink));
    }
    line(g,982+i*186,214,1015+i*186,214,ink,sweep,3);
    txt(g,name,1027+i*186,214,23,P.white,sweep,'left');
  });
  const hundred=x(100);
  line(g,hundred,300,hundred,619,P.gold,middle,2,true);
  txt(g,'≈ 100',hundred,271,41,P.gold,middle);
  // Architecture ratios: GPT-3 Table 2.1, LLaMA Tables 2/1, Qwen2.5-72B config.
  const ratios=[2048/24,4096/32,8192/80,12288/96];
  const rugY=711;
  ratios.forEach((r,i)=>{line(g,x(r),rugY-9,x(r),rugY+9,P.gold,census,2.5);dot(g,x(r),rugY-15-6*i,4,P.gold,census);});
  span(g,x(2),x(2000),rugY,P.axis,census,4);
  txt(g,'GPT-3 · LLaMA 1–3 · Qwen',958,761,27,P.white,census,'left');
  txt(g,'1B → 100B+',1703,762,25,P.gold,census,'right');
  if(layers>0)span(g,500,588,base+22,P.gold,layers);
}

export function parallel(g:Stage,b:Clock) {
  const a=at(b,'open',28), evidence=at(b,'tay',39), flat=at(b,'flops',60), hw=at(b,'hardware',48),
    pipe=at(b,'pipeline',110), bubble=at(b,'bubbles',40), tensor=at(b,'tensor',100), link=at(b,'link',40);
  txt(g,'等算力 · Fixed FLOPs',235,113,37,P.white,a,'left','anchor',a);
  ref(g,'Tay et al., 2021',1685,118,evidence);
  // Measure loss across a band of depth/width choices before comparing the
  // very different ways those same choices occupy eight physical devices.
  const k=at(b,'open',170);
  line(g,247,286,1682,286,P.axis,a,2,false,true);
  line(g,247,297,247,174,P.axis,a,2,false,true);
  txt(g,'Loss',271,172,24,P.white,a,'left');
  const levels:Pt[]=[[357,202],[568,229],[867,231],[1146,230],[1429,229],[1604,202]];
  g.path(levels,P.lightCyan,3,a,true);
  levels.forEach(([x,y],i)=>dot(g,x,y,6,P.lightCyan,ease(k*1.7-i*.12)));
  span(g,568,1429,261,P.green,flat);
  txt(g,'深 · Deep',249,324,24,P.white,a,'left');txt(g,'宽 · Wide',1675,324,24,P.white,a,'right');
  txt(g,'d / L ≈ 100',960,323,32,P.gold,flat);
  const latent=.22+.78*hw;
  const y0=476, dy=33, h=24, cols=11, x1=307, cell=49;
  txt(g,'流水线 · Pipeline parallel',240,414,33,P.white,latent*a,'left');
  txt(g,'张量并行 · Tensor parallel',1052,414,33,P.white,latent*a,'left');
  txt(g,'GPU',243,461,20,P.white,a*.86,'left');
  for(let r=0;r<8;r++) {
    const y=y0+dy*r;
    txt(g,String(r),270,y+h/2,22,P.white,latent*a,'center','number');
    line(g,x1,y+h+3,x1+cols*cell,y+h+3,P.axis,latent*a,1);
    for(let c=0;c<cols;c++){
      const x=x1+c*cell, time=ease((pipe*1.5-c*.044-r*.012)*3);
      if(c>=r&&c<r+4) {
        const colors=[P.cyan,P.blue,P.lightCyan,P.green] as const;
        g.data([x+1,y,cell-4,h],colors[c-r],time);
      }else{
        // The slashes are idle device-time, not another microbatch.
        g.rect([x+1,y,cell-4,h],P.coral,1.2,bubble*.45);
        line(g,x+13,y+h-3,x+31,y+3,P.coral,bubble*.82,1.5);
      }
    }
  }
  const x2=1060, group=132;
  for(let r=0;r<8;r++){
    const y=y0+dy*r;
    line(g,x2,y+h+3,x2+4*group-8,y+h+3,P.axis,latent*a,1);
    for(let c=0;c<4;c++){
      const u=ease(tensor*1.75-c*.19);
      if(u)g.data([x2+c*group,y,(group-12)*u,h],c%2?P.green:P.cyan,u);
    }
  }
  // Thin collective slots line up across all eight shards: TP still communicates.
  for(let c=1;c<4;c++){
    const x=x2+c*group-6;
    line(g,x,y0-2,x,y0+7*dy+h,P.gold,link,2.5,false,true);
  }
  if(pipe>0){line(g,310,765,840,765,P.axis,pipe,2,false,true);txt(g,'微批次 · Microbatches',310,803,25,P.white,pipe,'left');}
  txt(g,'气泡 · Idle',844,804,25,P.coral,bubble,'right');
  txt(g,'8 GPU',1057,796,27,P.white,hw,'left');
  txt(g,'NVLink',1582,796,31,P.gold,link,'right');
}
