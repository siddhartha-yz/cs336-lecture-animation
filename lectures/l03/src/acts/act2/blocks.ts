import {Stage,Clock,P,F,mix,term,txt,weight,credit,bar,block,tile,bracket,trace,plus,type Point} from './ink';

// Edges connect ports, never box centers. The white residual path bypasses
// the norm in both layouts; only the serial MLP sees the first addition.
export function wiring(g:Stage,b:Clock) {
  const att=F(b,'attention',75),wait=F(b,'wait',62),mlp=F(b,'add',97);
  const par=F(b,'parallel',81),same=F(b,'same',58),fork=F(b,'branch',73),sum=F(b,'sum',69);
  const sx=288, bx=482, bw=220, r=965, n=1362, px1=1190,px2=1534;
  term(g,'串行','Serial block',235,124,43);
  term(g,'并行','Parallel block',978,124,43,.32+.68*par);
  txt(g,'x',sx,194,38,P.white);
  txt(g,'x',r,194,38,P.white,.42+.58*par);
  g.line([sx,227,sx,740],P.white,3,1,true,true);
  const layer=(first:boolean,a:number,p:number)=>{
    const y=first?253:489, inpY=y-15, sumY=y+154;
    const col=first?P.cyan:P.green;
    g.path([[sx,inpY],[bx+bw/2,inpY],[bx+bw/2,y+14]],P.white,2.4,a,true);
    g.dot(sx,inpY,5,P.white,a);
    block(g,[bx+30,y+14,bw-60,39],'Norm',P.purple,a,22);
    g.line([bx+bw/2,y+54,bx+bw/2,y+74],P.white,2,a,true,true);
    block(g,[bx,y+78,bw,56],first?'Attention':'MLP',col,a,29);
    const ret:Point[]=[[bx+bw/2,y+134],[bx+bw/2,sumY],[sx+18,sumY]];
    g.path(ret,col,2.5,a,true);trace(g,ret,p,col,4.6,a,5.4);
    plus(g,sx,sumY,a);
  };
  layer(true,.72+.28*att,att);layer(false,.25+.75*mlp,mlp);
  txt(g,'x + Attn',sx-23,434,23,P.lightCyan,att,'right');
  txt(g,'y',sx,771,38);
  const pa=.23+.77*par;
  g.path([[r,227],[r,682],[n-19,682]],P.white,3,pa,true);
  g.path([[r,249],[n,249],[n,293]],P.white,2.5,pa,true);
  g.dot(r,249,5,P.white,pa);
  g.glass([n-106,293,212,65],P.purple,pa);
  txt(g,'Pre-Norm',n,325,29,P.white,pa*(1-same));
  txt(g,'RMSNorm',n,325,29,P.white,pa*same);
  g.line([n,359,n,405],P.white,2.8,pa,false,true);
  g.dot(n,405,6,P.gold,pa);
  const lanes:[number,string,string][]=[[px1,'Attention',P.cyan],[px2,'MLP',P.green]];
  lanes.forEach(([x,label,col])=>{
    const feed:Point[]=[[n,405],[x,405],[x,460]];
    g.path(feed,P.white,2.5,pa,true);trace(g,feed,same,P.gold,3.6,pa,6);
    block(g,[x-111,461,222,73],label,col,pa,32);
    const dir=x<n?-1:1;
    const back:Point[]=[[x,534],[x,617],[n+dir*44,617],[n+dir*13,665]];
    g.path(back,col,2.8,pa,true);trace(g,back,fork,col,4.3,pa,5);
  });
  plus(g,n,682,pa);g.line([n,701,n,740],P.white,3,pa,true,true);
  txt(g,'y',n,772,38,P.white,pa);
  txt(g,'GPT-J · PaLM · Cohere',1685,190,27,P.lightCyan,F(b,'pioneers')*(1-same),'right');
  // Follow the two additions on the white trunk, instead of animating unrelated pipes.
  trace(g,[[sx,426],[sx,472]],F(b,'mlp',37),P.gold,4.7,att,5);
  trace(g,[[n,703],[n,740]],sum,P.gold,4.7,pa,5);
  const wa=wait*(1-mlp);
  term(g,'等待','Wait',741,594,23,wa,'left',P.gold);
}

const matrixWidths=[128,74,74,190,190];
const matrixColors=[P.cyan,P.cyan,P.cyan,P.green,P.green] as const;
export function fusion(g:Stage,b:Clock) {
  const share=F(b,'share',50),qkv=F(b,'qkv',59),mlp=F(b,'mlp',75),
    weld=F(b,'fuse',73),run=F(b,'gemm',146),gain=F(b,'gain',45);
  term(g,'输入投影','Input projections',220,143,40);
  txt(g,'PaLM 540B',1110,145,29,P.lightCyan,F(b,'palm'),'right');
  const left=425,top=349,height=198;
  block(g,[221,407,117,79],'h',P.purple,.72+.28*share,46);
  g.line([341,446,403,446],P.gold,3,share,true,true);
  txt(g,'h = Norm(x)',218,309,32,P.white,.3+.7*share,'left');
  let x=left;
  const bg1=.46+.54*qkv,bg2=.38+.62*mlp;
  for(let i=0;i<5;i++){
    const group=i<3?0:1;
    // Two adjacent column panels *translate*, rather than stretching the type.
    const off=group*85*(1-weld),w=matrixWidths[i],xx=x+off;
    tile(g,xx,top,w,height,i<3?(i===0?4:2):6,6,matrixColors[i],group?bg2:bg1);
    if(i===4)txt(g,'V',xx+w/2,top-30,35,P.white,bg2);
    else weight(g,['Q','K','V','1'][i],xx+w/2,top-30,group?bg2:bg1);
    x+=w;
  }
  const seam=left+matrixWidths.slice(0,3).reduce((s,v)=>s+v,0);
  bracket(g,left,seam,269,12,P.lightCyan,bg1);
  bracket(g,seam+85*(1-weld),x+85*(1-weld),269,12,P.green,bg2);
  txt(g,'Attention',(left+seam)/2,230,32,P.lightCyan,bg1);
  txt(g,'Gated MLP',(seam+x)/2+85*(1-weld),230,32,P.green,bg2);
  if(weld>0)g.rect([left-3,top-3,x-left+6,height+6],P.gold,3,weld,true);
  const stripe=mix(left+1,x-3,run);
  g.line([stripe,top,stripe,top+height],P.gold,8,4*run*(1-run),false,true);
  const w=x-left;
  // A fused dispatch produces slices of a single output activation.
  g.line([left+31,top+height+5,left+31,596],P.gold,2.8,run,true,true);
  const outY=602;
  let ox=left;
  for(let i=0;i<5;i++){
    const bw=matrixWidths[i];bar(g,ox,outY,bw,33,matrixColors[i],run);ox+=bw;
  }
  term(g,'一次矩阵乘','One GEMM',left+w/2,575,28,F(b,'launch',34),'center',P.gold);
  // QKV and the FFN inputs are slices, not addends. Only the branches'
  // model-width output projections can be summed before one collective.
  const reduce=F(b,'reduce',60),xA=(left+seam)/2,xF=(seam+x)/2,join=(xA+xF)/2;
  for(const [cx,c,op] of [[xA,P.cyan,'Attn → Wₒ'],[xF,P.green,'MLP → W₂']] as const){
    g.line([cx,638,cx,656],c,2,reduce,true,true);
    txt(g,op,cx,677,25,P.white,reduce);
    g.path([[cx,697],[cx,728],[join+(cx<join?-19:19),728]],c,2.4,reduce,true);
  }
  plus(g,join,728,reduce);
  g.line([join,748,join,773],P.white,2,reduce,true,true);
  term(g,'单次归约','All-reduce',join,807,28,reduce,'center',P.white,reduce);
  const a=F(b,'palm',45);
  const x0=1296,x1=1471,base=683,oldH=249,dy=oldH*.15;
  term(g,'训练步速','Training speed',1270,211,31,.38+.62*a);
  txt(g,'U ∝ steps/s',1296,263,29,P.lightCyan,a,'left');
  txt(g,'FLOPs/step fixed',1296,302,23,P.white,a,'left');
  g.line([1255,base,1683,base],P.axis,2,.75,false,true);
  g.rect([x0,base-oldH,105,oldH],P.white,2,.18+.68*a,true);
  bar(g,x1,base-oldH,105,oldH,P.blue,.22+.66*a);
  bar(g,x1,base-oldH-dy*gain,105,dy*gain,P.gold,gain);
  g.line([x0-10,base-oldH,x1+131,base-oldH],P.white,1,.76*a,false,true,true);
  txt(g,'1.00×',x0+52,base-oldH-31,27,P.white,a);
  txt(g,'+15%',x1+52,base-oldH-dy-45,62,P.gold,F(b,'gain',16),'center','number');
  txt(g,'Serial',x0+52,base+38,26,P.white,.48+.52*a);
  txt(g,'Parallel',x1+52,base+38,26,P.white,.48+.52*a);
  credit(g,'Chowdhery et al., 2022',1683,804,a);
}

type Op={x:number;y:number;name:string;c:string};
const leftOps:Op[]=[
  {x:419,y:273,name:'Attn₁',c:P.cyan},{x:684,y:273,name:'MLP₁',c:P.green},
  {x:949,y:273,name:'Attn₂',c:P.cyan},{x:1214,y:273,name:'MLP₂',c:P.green},
];
export function depth(g:Stage,b:Clock) {
  const serial=F(b,'serial',65),fresh=F(b,'fresh',68),both=F(b,'unseen',64),half=F(b,'half',45),
    fast=F(b,'kernels',83),back=F(b,'google',80);
  term(g,'串行复合','Serial composition',219,155,38);
  const xx=243,w=141,h=61;
  g.line([xx,273,leftOps[0].x-w/2-4,273],P.white,2.7,1,true,true);
  leftOps.forEach((op,i)=>{
    const a=.46+.54*F(b,'serial',45,i*44);
    block(g,[op.x-w/2,op.y-h/2,w,h],op.name,op.c,a,30);
    // A quicker wave along the *same four edges*: kernel improvements do
    // not throw away the ordering that made the serial block attractive.
    if(fast>0){
      const period=174,phase=((b.frame-b.row.cues.kernels)/period-i/4)%1;
      const light=phase>=0&&phase<.36?Math.sin(Math.PI*phase/.36)**2*fast:0;
      g.rect([op.x-w/2-6,op.y-h/2-6,w+12,h+12],P.gold,3,light,true);
      if(i<3&&phase>.16&&phase<.34){
        const t=(phase-.16)/.18;
        g.dot(mix(op.x+w/2+3,leftOps[i+1].x-w/2-7,t),op.y,6,P.gold,Math.sin(Math.PI*t)*fast,true);
      }
    }
    if(i<3){
      const x=op.x+w/2+3,z=leftOps[i+1].x-w/2-6;
      g.line([x,op.y,z,op.y],P.white,2.5,.7,true,true);
      trace(g,[[x,op.y],[z,op.y]],F(b,'serial',63,i*60),P.gold,4.2,a,5);
    }
  });
  // Full sequential path, with an actual break between layer 1 and layer 2.
  bracket(g,leftOps[0].x-w/2,leftOps[3].x+w/2,340,-13,P.green,.55+.45*fresh);
  txt(g,'2L',1493,275,77,P.green,serial);
  term(g,'并行分叉','Parallel branches',219,442,37);
  const xStart=xx,cents=[419,684],ys=[530,637];
  cents.forEach((x,i)=>{
    const a=.52+.48*both, input=i===0?xStart:cents[i-1]+113;
    g.line([input,583,x-108,583],P.white,2.3,a,true,true);
    ys.forEach((y,j)=>{
      const col=j?P.green:P.cyan;
      const inp:Point[]=[[x-107,583],[x-107,y],[x-w/2-3,y]];
      const out:Point[]=[[x+w/2+3,y],[x+106,y],[x+106,583]];
      g.path(inp,P.white,2,a,true);g.path(out,col,2.3,a,true);
      trace(g,inp,F(b,'unseen',43,i*58),P.gold,3.4,a,4.8);
      block(g,[x-w/2,y-25,w,50],j?(i?'MLP₂':'MLP₁'):(i?'Attn₂':'Attn₁'),col,a,27);
    });
    g.dot(x+106,583,5.5,P.white,a,true);
  });
  const xEnd=cents[1]+106, xFull=leftOps[3].x+w/2;
  g.line([xEnd+7,583,xFull,583],P.white,1.6,.23*half,false,true,true);
  g.line([xEnd+12,499,xEnd+12,670],P.coral,3.5,half,false,true);
  txt(g,'L',xEnd+93,537,67,P.coral,half);
  txt(g,'2L → L',1493,574,51,P.coral,half);
  term(g,'顺序深度','Sequential depth',1493,641,26,half,'center');
  const y=766;
  g.line([268,y,1621,y],P.axis,1.6,fast,true,true);
  txt(g,'PaLM',300,y-30,30,P.lightCyan,fast);
  g.dot(300,y,6,P.lightCyan,fast);
  txt(g,'Parallel',300,811,22,P.lightCyan,fast);
  trace(g,[[307,y],[1557,y]],back,P.green,2.1,.8,4);
  const next:[number,string][]=[[1007,'Gemma 2'],[1282,'Gemma 3'],[1557,'Gemma 4']];
  next.forEach(([x,name],i)=>{
    const a=F(b,'google',31,i*15);
    g.dot(x,y,7,P.green,a);txt(g,name,x,y-30,28,P.green,a);
  });
  term(g,'串行核','Fast serial kernels',621,811,27,fast,'center',P.gold);
  txt(g,'2024–2026',1282,811,25,P.white,back);
}

// Each row is a real architecture. The 2017 row stays different; RMSNorm,
// no bias and gating are not retroactively attributed to the original model.
const inventory=[
  ['2017','Transformer','LayerNorm','Serial','+ b','ReLU'],
  ['2023','LLaMA','RMSNorm','Serial','∅','SwiGLU'],
  ['2023','LLaMA 2','RMSNorm','Serial','∅','SwiGLU'],
  ['2023','Mistral 7B','RMSNorm','Serial','∅','SwiGLU'],
  ['2024','Llama 3','RMSNorm','Serial','∅','SwiGLU'],
  ['2024','Gemma 2','RMSNorm','Serial','∅','GeGLU'],
];
export function backbone(g:Stage,b:Clock) {
  const sweep=F(b,'matrix',92),gold=F(b,'ffn',109),gate=F(b,'gate',62),next=F(b,'next',70);
  g.camera(1+.065*F(b,'next',136),0,0,[1500,610]);
  const xs=[625,913,1168,1432],ws=[239,204,202,255],ys=263,pitch=72,h=54;
  const colors=[P.cyan,P.green,P.lightCyan,P.gold], cues=['norm','serial','bias','ffn'];
  const names=['Norm','Block','Linear bias','FFN'];
  term(g,'稠密架构','Dense architectures',220,125,39,1-.82*gold);
  for(let k=0;k<4;k++){
    const focus=F(b,cues[k],52);
    const a=(k===3?1:1-.82*gold);
    txt(g,names[k],xs[k]+ws[k]/2,204,33,colors[k],a*(.56+.44*focus));
  }
  inventory.forEach((row,j)=>{
    const y=ys+j*pitch, entered=.52+.48*sweep, dim=1-.8*gold;
    txt(g,row[0],220,y+h/2,22,P.white,entered*dim,'left');
    txt(g,row[1],303,y+h/2,27,P.white,entered*dim,'left');
    for(let k=0;k<4;k++){
      const c=colors[k], focus=F(b,cues[k],44,j*4), isOld=j===0&&k!==1;
      const a=(isOld?.38:1)*(k===3?mix(.28,1,gold):mix(.39,1,focus)*(1-.82*gold));
      block(g,[xs[k],y,ws[k],h],row[k+2],isOld?P.blue:c,a,26);
    }
  });
  const base=ys+5*pitch+h;
  bracket(g,xs[1],xs[1]+ws[1],base+33,-16,P.green,F(b,'backbone')*(1-gold));
  term(g,'残差骨架','2017 residual backbone',xs[1]+ws[1]/2,base+88,31,F(b,'backbone')*(1-gold),'center',P.green);
  // Bracket only the gated rows, not the 2017 ReLU. Both nonlinearities
  // share this product; the Gemma row must not be connected to SiLU alone.
  const x=xs[3]+ws[3]/2,edge=xs[3]+ws[3]+10,mid=(ys+pitch+base)/2;
  g.path([[edge,ys+pitch],[edge+16,ys+pitch],[edge+16,base],[edge,base]],P.gold,2.4,gate,true);
  g.path([[edge+16,mid],[edge+42,mid],[edge+42,751],[1200,751]],P.gold,2.5,gate,true);
  g.tex('\\varphi(x W_1) \\odot (x V)',1175,751,38,'formula',{color:P.gold,a:gate,align:'right'});
  g.tex('\\varphi \\in \\{\\operatorname{SiLU}, \\operatorname{GELU}\\}',712,812,28,'formula',{color:P.lightCyan,a:gate});
  term(g,'门控前馈','Gated FFN',x,813,30,next,'center',P.gold);
  const d=F(b,'glu',35);
  g.tex("d'_{\\text{ff}} = \\tfrac{2}{3}\\, d_{\\text{ff}}",1050,812,30,'formula',{color:P.white,a:d});
}
