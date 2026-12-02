import {Clock,Stage,P,at,until,between,clamp,ease,mix,label,code,glass,block,brace,trace,samples,type Point} from './ink';

// deepseek-ai/DeepSeek-V3.2, model-00001-of-000163.safetensors, header only.
// All six names share the prefix printed above the table. Storage dtype, not compute dtype.
const tensors=[
  ['q_a_proj.weight',          '[1536, 7168]',  'F8_E4M3'],
  ['q_a_layernorm.weight',     '[1536]',        'F32'],
  ['q_b_proj.weight',          '[24576, 1536]', 'F8_E4M3'],
  ['kv_a_proj_with_mqa.weight','[576, 7168]',   'F8_E4M3'],
  ['kv_a_layernorm.weight',    '[512]',         'F32'],
  ['indexer.weights_proj.weight','[64, 7168]',  'BF16'],
] as const;
const families=[
  ['Params','params',P.cyan],['Grads','grads',P.lightCyan],['Opt States','moments',P.gold],
  ['Data','batches',P.purple],['Activations','hidden',P.green],
] as const;

export function ledger(g:Stage,b:Clock) {
  // The four-second chapter inscription rides over the first spoken sentence, never over added silence.
  const chapter=until(b,'chapterOut',22), head=at(b,'chapterOut',22,4);
  if(chapter>0){
    label(g,'浮点表示 · Floating-Point Physics',234,170,57,P.white,chapter);
    // Two words at the same physical bit pitch: the chapter names its endpoints with data.
    const x=238,pitch=44;
    for(const [y,n,e,m,name] of [[328,32,8,23,'FP32'],[585,4,2,1,'NVFP4']] as const){
      const enter=name==='FP32'?1:ease((b.frame-36)/43);
      const a=chapter*enter;
      label(g,name,x,y-56,39,P.white,a);
      for(let i=0;i<n;i++){
        const c=i===0?P.white:i<=e?P.gold:P.lightCyan;
        block(g,[x+pitch*i,y,pitch-2,54],c,a*ease((b.frame-i*1.5)/26));
      }
      brace(g,x,x+pitch*n-2,y+68,12,P.lightCyan,a);
      label(g,`${1+e+m} bits`,x,y+122,31,P.white,a,'left','number');
    }
  }
  label(g,'万物皆张量 · Everything Is a Tensor',194,135,42,P.white,head);
  const manifest=at(b,'manifest',36),shape=at(b,'shape',15),dtype=at(b,'dtype',15);
  code(g,'model.layers.0.self_attn.',210,232,29,head);
  label(g,'Shape',842,232,28,shape?P.lightCyan:P.white,head*(.7+.3*shape));
  label(g,'Dtype',1132,232,28,dtype?P.gold:P.white,head*(.7+.3*dtype));
  for(let i=0;i<tensors.length;i++){
    const [name,dims,dt]=tensors[i], y=273+64*i;
    const on=at(b,'chapterOut',33,4+i*5), focus=i===0||i===3;
    const a=on*(focus?1:mix(.76,.18,manifest));
    glass(g,[194,y,1082,53],i===3?P.blue:P.cyan,a);
    code(g,name,213,y+27,26,a);
    code(g,dims,842,y+27,25,a);
    code(g,dt,1132,y+27,24,a);
    if(focus){
      g.line([835,y+45,835+170*shape,y+45],P.lightCyan,2,a*shape);
      g.line([1127,y+45,1127+119*dtype,y+45],P.gold,2,a*dtype);
    }
  }
  label(g,'DeepSeek-V3.2',197,704,38,P.lightCyan,manifest);
  label(g,'权重表 · Weight Ledger',197,752,29,P.white,manifest);
  // Only parameter tensors reside in the checkpoint. The rail groups five uses of tensors,
  // not five alleged contents of the file.
  label(g,'张量 · Tensor',1432,231,35,P.white,at(b,'tensor',19));
  for(let i=0;i<families.length;i++){
    const [name,key,c]=families[i],a=at(b,key,14),y=299+72*i;
    const branch=(1-manifest)*.40+.60;
    g.line([1386,259,1386,y],P.axis,1.6,a);
    trace(g,[[1386,y],[1422,y]],at(b,key,22),c,a,2.3);
    glass(g,[1432,y-24,270,49],c,a*branch);
    label(g,name,1451,y,32,P.white,a);
  }
  trace(g,[[1276,299],[1356,299],[1356,299],[1422,299]],manifest,P.cyan,.9,2.4);
}

function writeGrid(g:Stage,x:number,y:number,zero:number,random:number,allocated:number) {
  const w=64,h=38;
  for(let i=0;i<32;i++){
    const lx=x+(i%8)*w,ly=y+Math.floor(i/8)*h;
    const z=clamp(zero*32-i),r=clamp(random*32-i);
    g.rect([lx,ly,w,h],P.axis,1.1,.66*allocated,true);
    const za=z*(1-r);
    if(za>0)block(g,[lx,ly,w,h],P.cyan,za);
    if(r>0){
      block(g,[lx,ly,w,h],P.green,r);
    }
    // Commit the numeric label on the same completed write counted by the byte meter.
    if(r===1)code(g,samples[i].toFixed(2),lx+w/2,ly+h/2,20,1,'center');
    else if(za>0)code(g,'0',lx+w/2,ly+h/2,22,za,'center');
  }
}
function meter(g:Stage,y:number,z:number,r:number,top:boolean) {
  const x=1330,part=149;
  g.line([x,y+36,x+part*2,y+36],P.axis,2,1,false,true);
  if(z>0)block(g,[x,y+5,part*z,26],P.cyan);
  if(r>0)block(g,[x+(top?part:0),y+5,part*r,26],top?P.coral:P.green);
  const bytes=4*Math.min(32,Math.floor(z*32))+4*Math.min(32,Math.floor(r*32));
  label(g,bytes+' B',x,y-36,47,top&&r>0?P.coral:top?P.white:P.green,1,'left','number');
}
export function initialize(g:Stage,b:Clock) {
  const intro=at(b,'methods',24),z=at(b,'zeros',57),empty=at(b,'empty',16),fill=at(b,'normal',60);
  const finite=at(b,'saved',24);
  label(g,'初始化 · Initialization',204,115,45);
  // Examples are alternatives; only the two memory traces below are counted.
  const choices=[['tensor([[1., 2, 3], [4, 5, 6]])','list'],['zeros','zeros'],['ones','ones'],['randn','randn']] as const;
  for(let i=0;i<4;i++)code(g,choices[i][0],[209,745,940,1121][i],183,25,at(b,choices[i][1],10)*until(b,'idiom',26));
  label(g,'写入字节 · HBM writes',1330,218,28);
  label(g,'预写零 · Zero-fill',206,294,34,P.lightCyan);
  code(g,'x = torch.zeros(4, 8)',207,346,26);
  code(g,'nn.init.trunc_normal_(x)',207,390,25,fill);
  writeGrid(g,691,244,z,fill,Math.max(.24,intro));
  meter(g,319,z,fill,true);
  g.line([205,459,1673,459],P.axis,1.4,.75);
  label(g,'原地写入 · In-place',206,537,34,P.green,Math.max(.18,empty));
  code(g,'x = torch.empty(4, 8)',207,591,26,empty);
  code(g,'nn.init.trunc_normal_(',207,646,25,fill);
  code(g,'    x, a=-2, b=2)',207,685,25,fill);
  writeGrid(g,691,526,0,fill,.26+.74*empty);
  meter(g,599,0,fill,false);
  brace(g,691,1203,696,13,P.green,empty);
  label(g,'4 × 8',947,748,30,P.white,empty,'center','formula');
  label(g,'−128 B',1330,752,47,P.green,finite,'left','number');
  // The same samples that fill the cells sit below their truncated density.
  const cx=414,axis=808,stretch=76,curve:Point[]=[];
  for(let i=0;i<=48;i++){const u=-2+i/12;curve.push([cx+u*stretch,axis-62*Math.exp(-u*u/2)]);}
  g.line([218,axis,611,axis],P.axis,1.4,fill);
  trace(g,curve,fill,P.green,fill,2.8);
  for(const v of [-2,2]){
    const xx=cx+v*stretch;
    g.line([xx,axis-23,xx,axis+5],P.green,1.5,fill);
    label(g,String(v).replace('-','−'),xx,839,22,P.white,fill,'center','number');
  }
  for(const v of samples)g.line([cx+v*stretch,axis+1,cx+v*stretch,axis+7],P.green,1.3,fill*.7);
}

export function bytes(g:Stage,b:Clock) {
  const count=at(b,'count',18),unit=at(b,'unit',15),small=at(b,'total',14),
    right=at(b,'gpt',23),z=between(b,'gpt','dimsDone'),amt=at(b,'bill',16),gb=at(b,'units',16);
  label(g,'字节数 · Memory footprint',203,120,45);
  code(g,'numel()',203,204,32,count);
  label(g,'×',375,204,36,P.white,count);
  code(g,'element_size()',423,204,32,unit);
  // Both viewports use square elements. The right one pulls back from the same 44 px cell
  // to 49,152 cells across; below one pixel the individual cell lines disappear.
  const x=236,y=353,d=44;
  for(let r=0;r<4;r++)for(let c=0;c<8;c++){
    block(g,[x+c*d,y+r*d,d,d],P.lightCyan,.48+.52*count);
    code(g,'0',x+c*d+d/2,y+r*d+d/2,23,count,'center',P.bg);
  }
  brace(g,x,x+8*d,y-7,-11,P.lightCyan);label(g,'8',x+4*d,y-44,29,P.lightCyan,1,'center','number');
  g.path([[x-8,y],[x-19,y],[x-19,y+4*d],[x-8,y+4*d]],P.lightCyan,1.8,1,true);
  label(g,'4',x-37,y+2*d,29,P.lightCyan,1,'center','number');
  code(g,'torch.zeros(4, 8)',x,579,27,at(b,'zeros',14));
  label(g,'32 × 4 B',x,649,43,P.white,at(b,'four',13),'left','formula');
  label(g,'128 B',x,742,65,P.lightCyan,small,'left','number');
  const rx=776,ry=332,rw=914,maxh=292,step=d*Math.pow((rw/49152)/d,z);
  const rh=Math.min(maxh,12288*step);
  if(right>0){
    block(g,[rx,ry,rw,rh],P.orange,right);
    const ink=right*ease((step-11)/16);
    if(ink>.002){
      for(let u=step;u<rw;u+=step)g.line([rx+u,ry,rx+u,ry+rh],P.white,1,ink);
      for(let u=step;u<rh;u+=step)g.line([rx,ry+u,rx+rw,ry+u],P.white,1,ink);
    }
    label(g,'GPT-3 · FFN projection',rx,208,41,P.white,right);
    brace(g,rx,rx+rw,ry-7,-12,P.orange,right);
    label(g,'49,152',rx+rw/2,ry-46,35,P.white,at(b,'dims',12),'center','number');
    label(g,'12,288',rx+rw-16,ry+rh-31,30,P.white,at(b,'dimsDone',12),'right','number');
    label(g,'2,415,919,104 B',rx+rw/2,ry+rh/2,61,P.white,amt,'center','number');
    trace(g,[[rx+12,ry+rh+5],[rx+12,743],[rx+35,743]],right,P.orange,right,1.8);
    label(g,'2,304 MiB  =  2.25 GiB',rx+53,672,44,P.white,amt,'left','formula');
    label(g,'≈ 2.42 GB',rx+53,743,47,P.gold,gb,'left','number');
  }
}

function bitStack(g:Stage,cx:number,y:number,n:number,ink:string,a:number) {
  const w=8*n;
  block(g,[cx-w/2,y,w,28],ink,a);
  for(let i=4;i<n;i+=4)g.line([cx-w/2+i*8,y,cx-w/2+i*8,y+28],P.white,1,a*.75);
}
export function directions(g:Stage,b:Clock) {
  const sci=at(b,'science',34),dbl=at(b,'double',21),dl=at(b,'noise',27),down=at(b,'narrow',60),
    hbm=at(b,'hbm',25),core=at(b,'cores',28);
  label(g,'位宽 · Bit width',187,120,45);
  bitStack(g,952,258,32,P.lightCyan,1);
  label(g,'FP32',952,197,48,P.white,1,'center');
  label(g,'32 bits',952,313,30,P.white,1,'center','number');
  const r:Point[]=[[1094,273],[1173,273],[1235,204],[1451,204],[1451,246]];
  trace(g,r,sci,P.axis,.74,2.5);
  label(g,'科学计算 · Scientific computing',1708,123,33,P.white,sci,'right');
  bitStack(g,1451,255,64,P.lightCyan,dbl*mix(.86,.18,dl));
  label(g,'FP64  ·  8 B',1451,325,38,P.white,dbl,'center');
  const leftHop:Point[]=[[811,273],[742,273],[704,348],[570,348],[531,419],[431,419],[384,477],[259,477]];
  g.path(leftHop,P.axis,2,.58,true);
  trace(g,leftHop,Math.max(dl*.33,down),P.green,1,3.5,5);
  label(g,'深度学习 · Deep learning',190,213,33,P.green,dl);
  for(const [i,[x,y,n]] of ([[590,364,16],[452,436,8],[281,492,4]] as const).entries()){
    const a=clamp((Math.max(dl*.33,down)*3-i));
    bitStack(g,x,y,n,i===2?P.gold:P.green,a);
    label(g,n+' bit',x,y+54,28,P.white,a,'center','number');
  }
  // Distinct minibatches give different directions at the same parameter value.
  const noisy=dl*until(b,'narrow',27);
  if(noisy>0){
    const x=842,y=502;
    for(const [i,dy] of [-86,-42,-7].entries()){
      const t=at(b,'noise',46,i*13);
      g.line([x,y,x+162*t,y+dy*t],i===1?P.green:P.lightCyan,2.6,noisy,true,true);
    }
    label(g,'∇',x-22,y,32,P.white,noisy,'right','formula');
    label(g,'随机噪声容忍 · Stochastic tolerance',1044,466,30,P.white,noisy);
  }
  // Fixed work: bytes per element halve. Throughput is peak BF16→FP8 on the H100,
  // not a universal twofold training speedup for every halving of bit width.
  const by=671,w=413;
  label(g,'HBM · B / element',498,601,31,P.white,Math.max(.25,hbm));
  g.rect([498,by,w,41],P.axis,1.2,.66,true);
  block(g,[498,by,w*(1-.5*hbm),41],P.green,Math.max(.24,hbm));
  label(g,'2 B  →  1 B',498,761,34,P.green,hbm,'left','formula');
  label(g,'H100 · Tensor Core peak',1064,601,31,P.white,Math.max(.25,core));
  g.rect([1064,by,w,41],P.axis,1.2,.66,true);
  block(g,[1064,by,w*(.5+.5*core),41],P.gold,Math.max(.24,core));
  label(g,'BF16  →  FP8',1064,761,34,P.white,core);
  label(g,'2×',1477,760,44,P.gold,core,'right','number');
}
