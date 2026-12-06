import type {Shot} from '../../timeline';
import {Clock, Stage, P, beat, clamp, ease, mix, phase, spot, label, math, code, wire, arrow,
        trace, sample, packet, type Point} from './marks';

export function computeLedger(g:Stage,b:Clock) {
  const silicon=beat(b,'systems'), account=beat(b,'accounting'), six=beat(b,'six'),forward=beat(b,'forward'),
        dx=beat(b,'dx'),dw=beat(b,'dw'),params=beat(b,'params'),tokens=beat(b,'tokens'),
        total=beat(b,'total'),wait=beat(b,'wait',55),ask=beat(b,'question');
  const x=253,w=467,y=271;
  label(g,'系统 · Systems',x,146,46,1,P.green,'left');
  g.tex('\\text{FLOPs} \\approx 6 N D',x+w*3,143,50,'formula',{color:P.gold,a:six,align:'right'});
  for(const [i,[name,ink,on]] of ([
    ['Forward',P.cyan,forward],['Backward · dX',P.gold,dx],['Backward · dW',P.green,dw]
  ] as const).entries()){
    const xx=x+w*i;
    g.rect([xx,y,w-3,91],ink,1.5,.38+.62*account,true);
    g.data([xx,y,(w-3)*(.02+.98*on),91],ink,spot(silicon));
    label(g,name,xx+w/2,y-39,32,spot(account));
    g.tex('2 N D',xx+w/2,y+139,36,'formula',{color:ink,a:spot(on),align:'center'});
  }
  // Before substituting the numbers, identity matters: D counts tokens, N counts weights.
  const before=1-six;
  if(before){
    const xx=384,yy=515;
    for(let i=0;i<8;i++){
      g.glass([xx+i*57,yy,51,70],P.lightCyan,before);
      g.tex(['x_1','x_2','x_3','x_4','\\dots','\\dots','\\dots','x_D'][i],xx+i*57+25,yy+34,28,'formula',{color:P.white,a:before,align:'center'});
    }
    math(g,'D tokens',xx+221,631,39,before);
    math(g,'×',925,551,47,before,P.white);
    for(let r=0;r<3;r++)for(let c=0;c<12;c++)
      g.data([1039+c*39,496+r*34,33,26],P.green,before*(c===Math.floor(phase(b.frame,137)*12)?1:.68));
    math(g,'N parameters',1275,631,39,before);
  }
  // Brace over all three equal products: backwards costs two multiplies, not one.
  wire(g,[[x,444],[x,459],[x+1.5*w-16,459],[x+1.5*w,475],[x+1.5*w+16,459],[x+3*w,459],[x+3*w,444]],P.white,six,2);
  g.tex('N = 7\\text{B}',x+15,539,43,'formula',{color:P.cyan,a:params,align:'left'});
  g.tex('D = 1\\text{T}',x+285,539,43,'formula',{color:P.green,a:tokens,align:'left'});
  g.tex('4.2 \\times 10^{22}\\text{ FLOPs}',x+3*w,536,60,'formula',{color:P.gold,a:total,align:'right'});
  const sy=707,run=180;
  label(g,'耗时 · Wall time',x,648,34,spot(wait),P.white,'left');
  wire(g,[[x,sy+64],[x+3*w,sy+64]],P.axis,spot(account),2);
  g.data([x,sy,run,39],P.cyan,spot(wait));
  if(wait>0)g.glass([x+run+5,sy,(3*w-run-5)*wait,39],P.coral,wait);
  label(g,'Compute',x+run/2,817,27,wait,P.cyan);
  label(g,'等待 · Waiting',x+3*w-18,817,30,wait,P.coral,'right');
  math(g,'?',x+3*w-22,645,72,ask,P.gold,'right');
}

// Left half of the Roofline bench. It survives the cut to the kernel so memory stays on the same side.
function chip(g:Stage, f:number, warehouse:number, factory:number, rate:number, bw:number, a=1){
  const x=230,y=282;
  label(g,'B200',x,150,50,a,P.white,'left');
  label(g,'HBM · Warehouse',x,224,30,a*warehouse,P.lightCyan,'left');
  g.glass([x,y,247,319],P.blue,a*spot(warehouse));
  for(let i=0;i<9;i++)for(let j=0;j<4;j++)
    g.data([x+18+j*54,y+20+i*32,47,20],P.blue,a*warehouse*(j===(i+2)%4?.95:.69));
  const tx=706;
  label(g,'片上 · On-chip',tx+99,224,29,a*factory,P.gold);
  g.glass([tx,y,199,319],P.gold,a*spot(factory));
  for(let i=0;i<7;i++)g.data([tx+14+i*25,y+24,21,33],P.gold,a*factory);
  label(g,'SRAM',tx+99,y+93,34,a*factory);
  for(let i=0;i<3;i++)for(let j=0;j<5;j++)g.data([tx+20+33*j,y+141+32*i,25,23],P.gold,a*factory);
  label(g,'Tensor Cores',tx+99,y+270,27,a*factory);
  for(const off of [-8,8])wire(g,[[477,442+off],[tx,442+off]],P.lightCyan,a*spot(warehouse),2.3);
  packet(g,[484,442],[698,442],phase(f,118),P.cyan,a*warehouse,14);
  label(g,'8 TB/s',594,397,37,a*bw,P.cyan);
  math(g,'2.25 PFLOP/s',tx+98,667,37,a*rate,P.gold);
  label(g,'BF16',tx+98,719,27,a*rate);
}

const originX=1041, baseY=677, graphW=590;
const logX=(I:number)=>originX+graphW*Math.log2(I)/12;
const logY=(p:number)=>baseY-402*Math.log2(p/.004)/10;
const peak=2.25,bus=.008,ridge=peak/bus;
const point=(I:number):Point=>[logX(I),logY(Math.min(peak,bus*I))];
function roof(g:Stage, roofline:number, knee:number, idle:number,a=1){
  const on=a*spot(roofline), [kx,ky]=point(ridge);
  label(g,'屋顶线 · Roofline',originX,150,44,on,P.white,'left');
  label(g,'PFLOP/s',originX,229,26,on,P.white,'left');
  wire(g,[[originX,266],[originX,baseY],[originX+graphW+23,baseY]],P.axis,on,2.5);
  for(const i of [1,16,256,4096]){
    const x=logX(i);
    g.line([x,baseY,x,baseY+9],P.axis,2,on,false,true);
    math(g,String(i),x,baseY+37,24,on);
  }
  for(const p of [.008,.128,2.048]){
    const y=logY(p);
    g.line([originX-9,y,originX,y],P.axis,2,on,false,true);
  }
  trace(g,[point(1),point(ridge)],roofline,P.coral,a,5.3);
  trace(g,[point(ridge),point(4096)],roofline,P.green,a,5.3);
  math(g,'2.25',originX+graphW,ky-38,32,a*roofline,P.green,'right');
  wire(g,[[kx,ky+3],[kx,baseY]],P.gold,a*knee,2,true);
  g.dot(kx,ky,8,P.gold,a*knee,true);
  math(g,'281.25 FLOPs/B',kx+21,ky+62,28,a*knee,P.gold,'left');
  const [xx,yy]=point(8);
  // A low-intensity kernel sits below its bandwidth ceiling, not above the roof.
  g.line([xx,yy,xx,yy+53],P.coral,2,a*idle,false,true,true);
  g.dot(xx,yy+53,7,P.coral,a*idle,true);
  label(g,'内存墙 · Memory Wall',originX+48,yy+97,26,a*idle,P.coral,'left');
  label(g,'算术强度 · FLOPs / byte',originX+graphW,793,29,on,P.white,'right');
}

export function memoryWall(g:Stage,b:Clock){
  const h=beat(b,'hbm'),s=beat(b,'sram'),p=beat(b,'peak'),w=beat(b,'bandwidth');
  chip(g,b.frame,.68+.32*h,.52+.48*s,p,w);
  roof(g,beat(b,'roof',42),beat(b,'knee'),beat(b,'idle'));
}

export function fusionTiling(g:Stage,b:Clock,table:Record<string,Shot>){
  const enter=beat(b,'pytorch',45), read=beat(b,'read',28),again=beat(b,'again'),
        fusion=beat(b,'triton'),load=beat(b,'once',42), ops=beat(b,'fuse'),store=beat(b,'write',42),
        tile=beat(b,'tiling',54),flash=beat(b,'flash'),omit=beat(b,'omit');
  // Same silicon, then the camera opens up the bus to show the actual transfers.
  const carry=1-ease(enter/.62);
  if(carry){chip(g,table.systems_b200_memory_wall.frames+b.frame,1,1,1,1,carry);roof(g,1,1,1,carry);}
  const a=ease((enter-.65)/.35), L=228, R=967;
  label(g,'Naive PyTorch',L,154,38,a,P.coral,'left');
  label(g,'HBM',L+90,219,30,a,P.lightCyan);
  label(g,'SRAM',R-46,219,30,a,P.gold);
  g.glass([L,259,179,148],P.blue,a);
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)g.data([L+13+j*40,276+i*41,32,28],P.blue,a);
  g.glass([R-117,259,141,148],P.gold,a);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)g.data([R-101+j*40,276+i*41,31,28],P.gold,a);
  const x0=L+181,x1=R-120;
  // Four transfers for two eager kernels, two for the fused kernel.
  const strokes=[{y:278,to:true,on:read},{y:302,to:false,on:beat(b,'intermediate')},
                 {y:326,to:true,on:again},{y:350,to:false,on:again}];
  strokes.forEach(({y,to,on},i)=>{
    const [from,dest]=to?[x0,x1]:[x1,x0];
    arrow(g,from,y,dest,y,P.coral,a*spot(on),2);
    const u=phase(b.frame-b.row.cues.read,160)*4-i;
    if(u>=0&&u<1)packet(g,[from,y],[dest,y],u,P.coral,a*on,12);
  });
  for(const [y,to,on] of [[378,true,load],[401,false,store]] as const){
    const [from,dest]=to?[x0,x1]:[x1,x0];
    arrow(g,from,y,dest,y,P.green,a*on,3.1);
    const u=phase(b.frame-b.row.cues.once,138)*2-(to?0:1);
    if(u>=0&&u<1)packet(g,[from,y],[dest,y],u,P.green,a*on,13);
  }
  label(g,'算子融合 · Triton',L,465,34,fusion,P.green,'left');
  const paper:[number,number,number,number]=[L,510,806,276];
  g.paper(paper,fusion);
  // Single contiguous power-of-two row; these are the four core kernel statements.
  const snippet=['@triton.jit','def rms(X, W, Y, N: tl.constexpr, eps: tl.constexpr):',
                 '    k = tl.arange(0, N)','    x = tl.load(X + k).to(tl.float32)',
                 '    r = tl.rsqrt(tl.sum(x*x, 0) / N + eps)','    tl.store(Y + k, x*r*tl.load(W + k))'];
  snippet.forEach((s,i)=>code(g,s,L+25,538+i*38,23,fusion,P.bg));
  if(ops)g.line([L+9,676,L+9,708],P.green,4,ops,false,true);
  g.text('Triton · Tillet et al., 2019',L+780,761,20,'source',{color:P.bg,align:'right',font:'math',a:fusion});

  const x=1186,y=244,n=8,cell=43;
  // Follow one resident row: a reduction broadcasts one inverse RMS to every lane.
  // The score footprint takes this space only once the narrator moves on to tiling.
  const reg=a*(1-ease(tile/.47)), rr=spot(load)*reg;
  if(reg){
    label(g,'RMSNorm',x+n*cell/2,149,42,reg,P.white);
    const cx=x+n*cell/2, cols=[x+3,x+112,x+221,x+330], subs=['₁','₂','₃','₄'];
    cols.forEach((xx,i)=>{
      g.glass([xx-39,245,78,68],P.lightCyan,rr);
      g.tex(`x_${i+1}`,xx,279,32,'formula',{color:P.white,a:rr,align:'center'});
      wire(g,[[xx,313],[xx,348],[cx,405]],P.lightCyan,rr,2.6);
      wire(g,[[cx,539],[xx,596],[xx,625]],P.green,reg*ops,2.6);
      g.glass([xx-42,627,84,62],P.green,reg*ops);
      g.tex(`r x_${i+1}`,xx,658,28,'formula',{color:P.white,a:reg*ops,align:'center'});
    });
    g.glass([cx-137,407,274,128],P.gold,reg*spot(ops));
    g.tex('r',cx,438,32,'formula',{color:P.gold,a:reg*spot(ops),align:'center'});
    g.tex('\\frac{1}{\\sqrt{\\operatorname{mean}(x^2) + \\varepsilon}}',cx,492,24,'formula',{color:P.white,a:reg*spot(ops),align:'center'});
    label(g,'片上归约 · Reduction',cx,754,29,reg*ops,P.green);
  }
  const field=ease((tile-.46)/.54);
  label(g,'FlashAttention',x+n*cell/2,149,46,field*(.64+.36*flash),P.gold);
  g.tex('Q K^\\top \\;\\cdot\\; N \\times N',x+n*cell/2,y-34,30,'formula',{color:P.lightCyan,a:field,align:'center'});
  g.rect([x,y,n*cell,n*cell],P.lightCyan,2,field*(.70+.30*omit),true,true);
  // Its empty interior is the memory saving.
  // The dashed footprint is never allocated. Only the tile in SRAM is solid.
  const age=Math.max(0,b.frame-b.row.cues.tiling), k=Math.floor(age/52)%16, row=Math.floor(k/4),
        col=row%2?3-k%4:k%4, prev=k?(row%2?Math.min(3,col+1):Math.max(0,col-1)):0,
        pos=mix(prev,col,ease((age%52)/13)), xx=x+pos*cell*2,yy=y+row*cell*2;
  g.rect([xx+3,yy+3,cell*2-6,cell*2-6],P.gold,3,field,true,true);
  label(g,'HBM',x+n*cell/2,y+n*cell+33,28,field,P.lightCyan);
  const sx=x+18,sy=682;
  g.glass([sx,sy,n*cell-36,85],P.gold,field);
  for(let j=0;j<4;j++)g.rect([sx+12+j*71,sy+12,61,61],P.gold,1.3,field*.50,true);
  for(let i=0;i<4;i++)g.data([sx+17+pos*71+(i%2)*25,sy+17+Math.floor(i/2)*25,23,23],P.gold,field);
  label(g,'SRAM · 片上分块',sx+152,822,29,field,P.gold);
}
