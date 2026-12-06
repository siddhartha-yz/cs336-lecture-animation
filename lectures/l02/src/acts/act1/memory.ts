import {type Painter, Stage, clamp, ease, mix, on, between, part, ink, term, line, measure, P} from './marks';

const rackX=624, rackW=1090, pitch=rackW/8;
const colors=[P.cyan,P.green,P.purple,P.magenta,P.gold];
const fields=['W','dW','m','v','master'], bytes=[2,2,4,4,4];
const ceiling=8*80;

// The first answer stays written on the left as the fold moves out of the way.
function margin(g: Stage, a=.18) {
  line(g,552,146,552,753,P.axis,.75,1.5);
  term(g,'训练时间','Wall time',206,166,29,P.white,a);
  g.tex('\\frac{6 N D}{G \\times \\text{peak} \\times \\text{MFU}}',354,344,38,'formula',{color:P.gold,a,align:'center'});
  ink(g,'143.9',209,555,75,P.gold,a);
  ink(g,'days',408,565,32,P.gold,a);
  for(let i=0;i<5;i++)g.data([211+i*56,661,52*(i===4?.80:1),21],P.gold,a*.88);
}
function bank(g: Stage, count: number, capacity: number, beam: number, alpha=1) {
  for(let i=0;i<8;i++){
    const x=rackX+i*pitch, a=alpha*(.16+.84*part(count,i*.057,.60+i*.057));
    g.glass([x,213,pitch-10,92],P.blue,a);
    ink(g,'80 GB',x+(pitch-10)/2,259,29,P.white,a*capacity,'center');
  }
  measure(g,rackX,rackX+rackW-10,342,alpha*beam,P.lightCyan);
}
function memoryHeader(g: Stage, a=1) {term(g,'显存总池','HBM capacity',rackX,141,39,P.lightCyan,a);}

export const riddleCapacity: Painter = (g,b) => {
  const turn=on(b,'space',45), node=on(b,'node',65), slots=on(b,'eight',30),
    size=on(b,'size',21), pool=on(b,'pool',26), opt=on(b,'optimizer',25), query=on(b,'max',24);
  margin(g); memoryHeader(g,mix(.25,1,turn));
  bank(g,Math.max(node*.42,slots),size,pool);
  ink(g,'8 × H100',1704,145,33,P.white,slots,'right');
  ink(g,ceiling+' GB',1165,420,75,P.lightCyan,pool,'center');
  ink(g,'8  ×  80 GB',1165,487,28,P.white,pool,'center');
  g.glass([rackX,564,265,97],P.purple,.18+.82*opt);
  ink(g,'AdamW',rackX+132,613,44,P.white,opt,'center');
  line(g,890,613,1013,613,P.purple,opt,2);
  g.rect([1013,563,690,99],P.gold,2,.25+.75*query,true,true);
  g.tex('P_{\\max}',1165,616,49,'formula',{color:P.white,a:.3+.7*query,align:'left'});
  g.tex('= \\; ?',1314,614,52,'formula',{color:P.gold,a:.38+.62*query,align:'left'});
  term(g,'最大可训规模','Max parameters',1014,723,28,P.white,query);
};

function ruler(g: Stage,y: number,levels: number[],base: number,lower: boolean) {
  const x0=rackX, unit=43.6, h=46;
  let offset=0;
  for(const [i,p] of levels.entries()){
    const x=x0+offset*unit,w=bytes[i]*unit; offset+=bytes[i];
    g.rect([x,y,w,h],colors[i],1.3,base*.26);
    if(p>0) {
      g.data([x,y,w*p,h],colors[i],.88*base);
      for(let j=1;j<bytes[i];j++) if(j/bytes[i]<p)line(g,x+unit*j,y+h-8,x+unit*j,y+h,P.white,base*.9,1,false,false);
    }
    ink(g,fields[i],x+w/2,y-25,23,i===4?P.gold:P.white,p*base,'center');
    ink(g,bytes[i]+' B',x+w/2,y+23,24,i===4?P.bg:P.white,base*part(p,.75,1),'center');
  }
  if(!lower)line(g,x0+12*unit+8,y+h/2,x0+16*unit,y+h/2,P.axis,base*.52,1.2,true);
}
export const riddleBytes: Painter = (g,b) => {
  const weights=on(b,'weights',19), grads=on(b,'grads',19), m=on(b,'m',21), v=on(b,'v',21),
    sum=on(b,'twelve',17), limit=on(b,'fiftyThree',18), copy=on(b,'master',27),
    fp32=on(b,'allFp32',20), sixteen=on(b,'sixteen',16), forty=on(b,'forty',17);
  margin(g); memoryHeader(g); bank(g,1,1,1,.66);
  ink(g,'640 GB',1704,145,40,P.lightCyan,1,'right');
  const vals=[weights,grads,m,v];
  ruler(g,449,vals,1,false);
  ruler(g,626,[...vals,copy],.16+.84*copy,true);
  term(g,'静态账单','Bytes / parameter',rackX,383,24,P.white);
  g.tex('P = 640\\text{ GB} / b',1720,383,29,'formula',{color:P.lightCyan,a:1,align:'right'});
  ink(g,'2 + 2 + 4 + 4 = 12 B/param',rackX,540,30,P.white,sum);
  ink(g,'53.3B',1530,473,66,P.lightCyan,limit,'center');
  ink(g,'parameters',1530,529,25,P.white,limit,'center');
  ink(g,'+4 B  FP32 master',rackX,711,28,P.gold,copy);
  ink(g,'16 B/param',1272,711,30,P.gold,sixteen,'right');
  ink(g,'FP32:   4 + 4 + 4 + 4',rackX,769,26,P.white,fp32);
  ink(g,'40B',1530,649,66,P.gold,forty,'center');
  ink(g,'parameters',1530,704,25,P.white,forty,'center');
  ink(g,'Rajbhandari et al., 2019',1704,785,20,P.white,copy,'right','source');
};

export const riddleActivations: Painter = (g,b) => {
  const act=on(b,'activations',28), fixed=on(b,'static',30), cache=on(b,'cache',34),
    batch=on(b,'batch',36), seq=on(b,'sequence',42), pack=between(b,'pack','brim'),
    feed=between(b,'firstBatch','over'), oom=on(b,'oom',17);
  term(g,'静态状态','Static state',205,151,37,P.lightCyan);
  term(g,'动态激活','Activations',929,151,37,P.orange,act);
  g.tex('P \\times b',206,268,60,'formula',{color:P.white,a:1,align:'left'});
  g.tex('b = 12\\text{--}16\\text{ B/param}',206,350,32,'formula',{color:P.lightCyan,a:1,align:'left'});
  // This is the 12 B case: at 53 billion parameters, 636 of 640 GB
  // are occupied before one activation from the batch can be saved.
  g.tex('53\\text{B} \\times 12\\text{ B} = 636\\text{ GB}',206,411,30,'formula',{color:P.white,a:pack,align:'left'});
  g.tex('O(B \\cdot S \\cdot D \\cdot L)',206,555,46,'formula',{color:P.orange,a:act,align:'left'});
  term(g,'批量与序列','Batch × Seq',206,638,27,P.white,act);
  // Empty the example batch before loading the 53B model; the slider and
  // orange allocation always describe the same batch, including that reset.
  const clear=on(b,'pack',30);
  const load=act*(.10+.16*cache+.18*batch+.22*seq)*(1-clear)+feed;
  const slider=load;
  measure(g,209,716,704,act,P.axis);
  line(g,209,704,mix(209,716,slider),704,P.orange,act,4);
  g.dot(mix(209,716,slider),704,9,P.gold,act,true);

  const left=919,right=1698,w=right-left, floor=744, cap=331, h=floor-cap;
  const staticH=h*mix(.63,636/640,part(pack,.18,1));
  const activeH=h*.33*load;
  const top=floor-staticH-activeH;
  const dim=1-.32*cache;
  let y=floor;
  for(let i=0;i<4;i++){
    const dh=staticH*bytes[i]/12;
    g.data([left,y-dh,w,dh],colors[i],.86*dim);
    ink(g,fields[i],left+20,y-dh/2,22,P.white,Math.max(.55,fixed));
    y-=dh;
  }
  if(activeH>.1)g.data([left,y-activeH,w,activeH],P.orange,.91);
  for(let i=1;i<8;i++)line(g,left+i*w/8,cap,left+i*w/8,floor,P.white,.36,1);
  line(g,left-39,cap,right+26,cap,P.white,1,2.5);
  ink(g,'640 GB',left-53,cap,30,P.white,1,'right');
  measure(g,left,right,777,1,P.lightCyan);
  ink(g,'8 × 80 GB HBM',right,813,27,P.lightCyan,1,'right');
  const overflow=clamp((cap-top)/40);
  if(overflow>0){
    line(g,right+13,cap,right+13,top,P.coral,overflow,4);
    line(g,right+3,top,right+24,top,P.coral,overflow,2);
    g.rect([left,top,w,cap-top],P.coral,2.6,overflow,true);
  }
  g.rect([1506,116,190,65],P.coral,2.6,oom);
  ink(g,'OOM',1601,150,43,P.coral,oom,'center');
};

export const mysteries: Painter = (g,b) => {
  const all=on(b,'mysteries',29), first=on(b,'six',24), second=on(b,'bytes',24), third=on(b,'half',24);
  const A=.16, bright=(u:number)=>mix(.18+.29*all,1,u);
  line(g,977,157,977,748,P.axis,.64,1.6);
  term(g,'训练时间','Wall time',219,146,36,P.white,.6);
  term(g,'显存','HBM',1050,146,36,P.white,.6);
  ink(g,'t  =',224,417,50,P.white,A); line(g,347,417,914,417,P.white,.38,2.6);
  ink(g,'6',529,303,78,P.gold,bright(first),'center');
  ink(g,'N D',675,306,65,P.white,bright(first)*.79,'center');
  g.rect([483,248,89,107],P.gold,2.4,bright(first),true,true);
  term(g,'系数','Why 6?',343,210,25,P.gold,first);
  ink(g,'G × peak ×',361,540,42,P.white,.30);
  ink(g,'0.5',792,537,68,P.gold,bright(third),'center');
  g.rect([707,485,170,98],P.gold,2.4,bright(third),true,true);
  term(g,'利用率','Why half speed?',360,624,28,P.gold,third);
  const x=1050,unit=39;
  let pos=x;
  bytes.forEach((n,i)=>{
    g.data([pos,285,n*unit,57],colors[i],.17+.2*second);
    ink(g,fields[i],pos+n*unit/2,256,23,P.white,.25+.42*second,'center');
    pos+=unit*n;
  });
  ink(g,'12–16 B/param',1367,470,54,P.gold,bright(second),'center');
  g.rect([1094,410,548,117],P.gold,2.4,bright(second),true,true);
  term(g,'字节账单','Why 12–16 bytes?',1094,589,27,P.gold,second);
  ink(g,'143.9 days',359,731,35,P.gold,A);
  ink(g,'53.3B  /  40B',1094,731,35,P.lightCyan,A);
  // The finished spread intentionally clears the centre at y=836: story.ts
  // owns the post-voice contemplation ring and its precise 180-frame window.
};
