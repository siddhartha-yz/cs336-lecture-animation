import {P, clamp, ease, mix, on, span, context, term, formula, code, grid, bracket, slab, line, wire, packet, type Stage, type Painter, type XY} from './ink';

const X=[212,553,894], top=253, cell=77, width=3*cell;
const pigments=[P.lightCyan,P.purple,P.gold];
function matrices(g:Stage,tiled:boolean,strength:number[],active:(m:number,r:number,c:number)=>number){
  for(let m=0;m<3;m++){
    const x=X[m],ink=pigments[m];
    formula(g,['A','B','C'][m],x+width/2,145,57,ink);
    formula(g,['M × K','K × N','M × N'][m],x+width/2,204,27,P.white);
    for(let r=0;r<3;r++)for(let c=0;c<3;c++){
      const hot=clamp(active(m,r,c)), a=strength[m]*context(hot),px=x+c*cell,py=top+r*cell;
      const micro=tiled && hot>.5;
      grid(g,[px+2,py+2,cell-4,cell-4],micro?(m===0?3:4):1,micro?(m===1?3:4):1,ink,a);
      if(!tiled)formula(g,['A','B','C'][m]+(r*3+c+1),px+cell/2,py+cell/2,30,
        m===1?P.white:hot>.65?P.bg:P.white,mix(.54,1,hot));
    }
  }
  formula(g,'×',499,top+width/2,39,P.white);
  formula(g,'=',840,top+width/2,39,P.white);
}
function intensity(g:Stage,op:string,c:string,a:number){
  formula(g,op,1481,420,64,c,a);
}
export const naive:Painter=(g,b)=>{
  const first=on(b,'c4',9),row=on(b,'row',12),col=on(b,'column',12),next=on(b,'c5',9);
  matrices(g,false,[1,1,1],(m,r,c)=>{
    if(m===0)return r===1?row:0;
    if(m===1)return c===0?col*(1-next):c===1?next:0;
    return r===1?(c===0?first*(1-next):c===1?next:0):0;
  });
  term(g,'算术强度','Intensity',1481,149,35,P.white,1,'center');
  const reads=on(b,'reads',12),flops=on(b,'flops',12);
  formula(g,'2MKN FLOPs',1481,250,38,P.white,flops);
  line(g,1291,293,1671,293,P.white,reads*.85);
  formula(g,'O(MKN) reads',1481,337,37,P.coral,reads);
  intensity(g,'O(1)',P.coral,on(b,'constant',8));
  // Exactly the lecture's one-based row-major example. Both receipts
  // contain A4,A5,A6; B changes column. Second HBM read is not a cache hit.
  const receipts=[{a:row,y:585,progress:span(b,'row','hbm')},
                  {a:next,y:723,progress:span(b,'reread','same')}];
  receipts.forEach(({a,y,progress},j)=>{
    code(g,'HBM',211,y+30,28,P.coral,a);
    const path:XY[]=[[303,y+30],[437,y+30]];
    line(g,...path[0],...path[1],P.coral,a,3,true);
    packet(g,path,progress,P.coral,a,15);
    for(let k=0;k<3;k++){
      slab(g,468+100*k,y,84,60,'A'+(k+4),P.coral,a,28);
      slab(g,864+100*k,y,84,60,'B'+(1+j+3*k),P.purple,a,28);
    }
    formula(g,'·',806,y+30,51,P.white,a);
    line(g,1180,y+30,1311,y+30,P.white,a,2,true);
    formula(g,'C'+(4+j),1415,y+30,52,P.gold,a);
  });
  bracket(g,X[0],X[0]+width,519,11,P.coral,row);
};

export const tiled:Painter=(g,b)=>{
  const all=on(b,'load',34)*(1-on(b,'tile',30)),tile=on(b,'tile',30);
  const step=span(b,'global','size')*3,index=Math.min(2,Math.floor(step)),frac=step-index;
  const flash=1-.35*Math.sin(Math.PI*clamp(frac));
  matrices(g,true,[1,1,1],(m,r,c)=>{
    if(m===0)return Math.max(all,tile*(r===1&&c===index?1:0));
    if(m===1)return Math.max(all,tile*(r===index&&c===1?1:0));
    return (r===1&&c===1)?tile*flash:0;
  });
  // The horizontal and vertical selection travel at the same K index.
  bracket(g,X[0]+index*cell+3,X[0]+(index+1)*cell-3,514,12,P.lightCyan,tile);
  const x=X[1]+width+13, yy=top+index*cell;
  wire(g,[[x-9,yy+3],[x,yy+3],[x,yy+cell-3],[x-9,yy+cell-3]],P.purple,tile);
  const limit=on(b,'limit',23);
  term(g,'片上容量','SRAM',1481,149,35,P.white,1-tile,'center');
  term(g,'算术强度','Intensity',1481,149,35,P.white,tile,'center');
  formula(g,'∞',1481,244,76,P.lightCyan,on(b,'infinite',18)*(1-limit));
  formula(g,'≤ 228 KB',1481,244,53,P.coral,limit*(1-tile));
  formula(g,'H100 / B200 · shared',1481,311,29,P.white,limit*(1-tile));
  const ideal=on(b,'ideal',12)*(1-tile);
  formula(g,'MK + KN reads',1481,375,32,P.white,on(b,'reads')*(1-tile));
  g.tex('\\text{AI} = O(N)',1481,449,44,'formula',{color:P.lightCyan,a:ideal,write:ideal});
  formula(g,'BM = BN = T',1481,220,32,P.white,tile);
  const growth=on(b,'size',24);
  const baseline=425,h0=33,h1=mix(h0,4*h0,growth);
  g.data([1306,baseline-h0,91,h0],P.coral,tile);
  g.data([1516,baseline-h1,91,h1],P.green,on(b,'ai',12));
  line(g,1275,baseline+4,1641,baseline+4,P.white,tile,1.5);
  formula(g,'O(1)',1352,478,39,P.coral,tile);
  formula(g,'O(T)',1561,478,46,P.green,on(b,'size',9));
  term(g,'块内复用','Shared memory',942,573,30,P.white,1,'center');
  // Pair of small SRAM tiles → a block of partial sums, not one final
  // scalar. The outer-product sweep is visualized inside the accumulator.
  const work=context(tile);
  g.rect([212,619,1018,181],P.lightCyan,2,work,true);
  grid(g,[255,650,129,117],3,4,P.lightCyan,work);
  formula(g,'×',428,710,35,P.white,work);
  grid(g,[476,650,129,117],4,3,P.purple,work);
  line(g,648,710,720,710,P.white,work,2,true);
  grid(g,[760,644,178,129],4,4,P.gold,.18+.68*tile);
  const xx=760+Math.min(3,Math.floor(clamp(frac)*4))*178/4;
  grid(g,[xx,644,178/4,129],1,4,P.gold,on(b,'local',20));
  code(g,'C_tile',1081,676,30,P.gold,work,'center');
  code(g,'BM × BN',1081,735,24,P.white,work,'center');
  const paths:XY[][]=[[[X[0]+(index+.5)*cell,535],[X[0]+(index+.5)*cell,583],[320,583],[320,626]],
    [[X[1]+width/2,511],[X[1]+width/2,568],[544,568],[544,626]]];
  paths.forEach((p,i)=>{wire(g,p,pigments[i],tile*.7);packet(g,p,frac,pigments[i],tile);});
  code(g,'for k in K_tiles',1481,638,28,P.white,tile,'center');
  for(let k=0;k<3;k++)g.data([1334+100*k,690,91,34],P.gold,tile*context(k===index?1:0));
  formula(g,'k = '+index,1481,775,31,P.gold,tile);
};

export const epilogue:Painter=(g,b)=>{
  const tr=on(b,'triton',24),init=on(b,'zeros',16),dot=on(b,'dot',12);
  const adv=on(b,'stride',76),store=on(b,'before',40),act=on(b,'relu',14),fused=on(b,'fused',12);
  const cx=228;
  term(g,'分块乘法','Triton GEMM',cx,123,42);
  // The first view shows how an (m,n) tile becomes two *arrays* of
  // addresses. The loop then advances those same arrays, not scalar pointers.
  const swap=on(b,'loop',32),ptr=1-ease(swap*2),body=ease(swap*2-1);
  const addressLines=[
    'rm = pid_m * BM + tl.arange(0, BM)',
    'rn = pid_n * BN + tl.arange(0, BN)',
    'rk = tl.arange(0, BK)',
    'a_ptrs = (A + rm[:, None] * stride_am',
    '            + rk[None, :] * stride_ak)',
    'b_ptrs = (B + rk[:, None] * stride_bk',
    '            + rn[None, :] * stride_bn)',
  ];
  addressLines.forEach((s,i)=>{
    const y=307+i*42+(i>=3?25:0);
    const c=i<3?P.white:i<5?P.lightCyan:P.purple;
    code(g,s,cx,y,26,c,ptr*mix(.46,.92,on(b,i<3?'block':'mn')));
  });
  const lines=[
    ['acc = tl.zeros((BM, BN), tl.float32)','zeros'],
    ['for k in range(K_tiles):','loop'],
    ['    a = tl.load(a_ptrs)','a'],
    ['    b = tl.load(b_ptrs)','b'],
    ['    acc += tl.dot(a, b)','dot'],
    ['    a_ptrs += BK * stride_ak','stride'],
    ['    b_ptrs += BK * stride_bk','stride'],
    ['c = activation(acc)','relu'],
    ['tl.store(c_ptrs, c)','fused'],
  ];
  lines.forEach(([s,key],i)=>{
    const y=233+i*53,active=on(b,key,9),next=i===8?0:on(b,lines[i+1][1],15);
    const color=i===4?P.gold:i===2?P.lightCyan:i===3?P.purple:i>=7?P.green:P.white;
    const page=i===0?1:body;
    code(g,s,cx,y,28,color,tr*page*mix(.26,.76+.24*(1-next),active));
    if(active>next)g.data([cx-26,y-13,6,26],color,page*(active-next));
  });
  const off=on(b,'block'),a=on(b,'a',20),bb=on(b,'b',20);
  // Two moving pointer windows address orthogonal strides; the square
  // register accumulator stays at a fixed address through both loads.
  const bx=1007, by=232, d=68;
  code(g,'a_ptrs',bx,168,26,P.lightCyan);
  grid(g,[bx,by,4*d,d],4,1,P.lightCyan,.2);
  grid(g,[bx+d*adv,by,d,d],3,4,P.lightCyan,context(a));
  code(g,'b_ptrs',1504,168,26,P.purple);
  grid(g,[1516,by,d,3*d],1,3,P.purple,.2);
  grid(g,[1516,by+d*adv,d,d],4,3,P.purple,context(bb));
  const centerX=1212,centerY=410,cw=183,ch=143;
  const ap:XY[]=[[1084,318],[1084,450],[centerX-23,450]];
  const bp:XY[]=[[1495,355],[1436,355],[1436,469],[centerX+cw+23,469]];
  wire(g,ap,P.lightCyan,context(a)); wire(g,bp,P.purple,context(bb));
  packet(g,ap,on(b,'a',63),P.lightCyan,1,18); packet(g,bp,on(b,'b',72),P.purple,1,18);
  grid(g,[centerX,centerY,cw,ch],4,4,P.gold,context(init));
  if(init && !dot)for(let r=0;r<4;r++)for(let c=0;c<4;c++)
    code(g,'0',centerX+(c+.5)*cw/4,centerY+(r+.5)*ch/4,22,P.bg,init,'center');
  formula(g,'acc',1303,594,38,P.gold,off*(1-store));
  term(g,'寄存器','Registers',1303,594,29,P.gold,store,'center');
  const tensor=on(b,'tensor',18);
  code(g,'(m, n)',1303,367,24,P.white,off*(1-tensor),'center');
  formula(g,'Tensor Cores',1303,367,30,P.gold,tensor);
  // A pointwise epilogue acts before the only HBM store. Draw the actual
  // transfer function on its gate, with no intermediate off-chip tensor.
  const ay=739;
  term(g,'尾声融合','Fused epilogue',cx,ay,31,P.green,act);
  const p:XY[]=[[1303,628],[1303,663],[952,663],[952,ay],[1006,ay]];
  wire(g,p,P.gold,store);packet(g,p,on(b,'regs',36),P.gold,store,15);
  g.glass([1030,ay-48,300,96],P.green,act);
  const gelu=on(b,'gelu',15);
  const curve:XY[]=Array.from({length:33},(_,i)=>{
    const x=(i-16)/6, y0=Math.max(0,x),y1=.5*x*(1+Math.tanh(.79788456*(x+.044715*x**3)));
    return [1056+i*2.45,ay+18-mix(y0,y1,gelu)*15];
  });
  wire(g,curve,P.white,act,2.8);
  formula(g,gelu>.5?'GELU':'ReLU',1234,ay,32,P.white,act);
  line(g,1355,ay,1477,ay,P.green,fused,2.7,true);
  slab(g,1503,ay-44,181,88,'HBM',P.lightCyan,context(store),29);
};
