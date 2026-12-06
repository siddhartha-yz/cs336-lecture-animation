import cut from './cut.json';
import {P, clamp, ease, mix, on, span, context, term, formula, code, grid, slab, line, wire, bracket, packet, type Stage, type XY, type Painter, type Bounds} from './ink';

export const spectrum:Painter=(g,b)=>{
  const tr=on(b,'triton',20),expert=on(b,'peak',12),low=on(b,'limit',36);
  term(g,'语言归纳偏置','DSL inductive bias',229,114,41);
  // One diagonal is the level of explicit hardware control, not a speed
  // ranking. The three alternative DSLs are siblings on the same branch.
  slab(g,236,198,330,76,'torch.compile',P.lightCyan,1,32);
  term(g,'生产力','Productivity',240,321,27,P.white);
  wire(g,[[584,237],[622,237],[679,330],[703,330]],P.lightCyan,.83);
  slab(g,726,285,319,90,'OpenAI Triton',P.gold,context(tr),32);
  const branches=[[1254,386],[1254,486],[1254,586]];
  const calls=[['ThunderKittens','Stanford','kittens'],['CuTe / CUTLASS','NVIDIA','cute'],['Pallas','JAX','pallas']];
  wire(g,[[1067,330],[1117,330],[1206,422],[1206,627]],P.white,context(low));
  calls.forEach(([name,org,cue],i)=>{
    const [x,y]=branches[i],hot=on(b,cue,10),a=mix(.22,1,hot);
    line(g,1206,y+23,x-21,y+23,P.purple,context(low));
    g.rect([x,y-7,421,65],P.purple,1.5,a,true);
    formula(g,name,x+23,y+24,32,P.white,a,'left');
    code(g,org,x+399,y+24,22,P.lightCyan,a,'right');
  });
  wire(g,[[1206,627],[1268,700],[1305,700]],P.purple,context(low));
  slab(g,1330,665,345,73,'CUDA C++ / PTX',P.purple,context(on(b,'cuda',10)),30);
  term(g,'硬件操控','Hardware control',1675,795,27,P.white,context(low),'right');
  // The locked voice names an expert implementation, not hardware peak.
  // The source contains no measured speed series for this range.
  term(g,'分块运算','Transformer GEMM / Attention',234,465,32,P.white,on(b,'transformer'));
  grid(g,[236,536,125,105],4,4,P.lightCyan,context(on(b,'tiled')));
  formula(g,'×',399,589,39,P.white,context(on(b,'gemm')));
  grid(g,[434,536,125,105],4,4,P.purple,context(on(b,'gemm')));
  formula(g,'85–95%?',756,576,62,P.gold,expert);
  formula(g,'v(Triton) / v(expert)',756,639,29,P.white,expert);
  const x=236,y=742,w=682;
  line(g,x,y,x+w,y,P.white,expert,1.6);
  g.data([x+w*.85,y-9,w*.10,18],P.gold,expert);
  line(g,x+w,y-12,x+w,y+12,P.white,expert,1.5);
  formula(g,'0',x,y+44,25,P.white,expert);
  formula(g,'100%',x+w,y+44,25,P.white,expert);
};

// Identical hardware in the synthesis and the last camera move. The right-
// hand bank array is the enlargement of ONE SM, not 256 KB for the chip.
function silicon(g:Stage,box:Bounds,sm:number,banks:number,hbm:number,a:number,detail:number){
  const [x,y,w,h]=box, dieW=.749*w, chipY=y+h*.12;
  g.rect([x,y,dieW,h],P.lightCyan,2.2,a,true);
  const sx=x+w*.025, sw=w*.438, sy=chipY, sh=h*.74;
  grid(g,[sx,sy,sw,sh],37,4,P.lightCyan,a*context(sm));
  const xx=sx+33*sw/37;
  g.data([xx,sy+sh*.5,sw/37,sh*.25],P.gold,a*sm);
  const mx=x+.524*w,mw=.19*w,my=y+.245*h,mh=h*.48;
  grid(g,[mx,my,mw,mh],8,4,P.gold,a*context(banks));
  wire(g,[[sx+sw+5,sy+sh*.62],[mx-11,my+mh*.62]],P.gold,a*banks);
  // The bus crosses the die edge before it reaches external HBM.
  line(g,x+dieW+6,y+h*.50,x+w*.823-8,y+h*.50,P.green,a*context(hbm),2,true);
  for(let r=0;r<4;r++)grid(g,[x+w*.829,y+h*(.12+r*.198),w*.171,h*.151],4,1,P.green,a*context(hbm));
  if(detail>0){
    formula(g,'148 SMs',sx+sw/2,y+h+40,28,P.lightCyan,a*sm*detail);
    formula(g,'32 banks',mx+mw/2,y+h+40,27,P.gold,a*banks*detail);
    formula(g,'HBM',x+w*.916,y+h+40,29,P.green,a*hbm*detail);
    formula(g,'256 KB L1 + shared / SM',mx+mw/2,y+h+89,26,P.white,a*banks*detail);
  }
}

function lens(g:Stage,x:number,y:number,a:number){
  const edge=(s:number):XY[]=>Array.from({length:25},(_,i)=>{
    const u=i/24;return [x+(u-.5)*256,y+s*Math.sin(Math.PI*u)*25];
  });
  wire(g,edge(-1),P.gold,a,2.5);wire(g,edge(1),P.gold,a,2.5);
}

export const synthesis:Painter=(g,b)=>{
  const logic=on(b,'model'),sil=on(b,'silicon'),sm=on(b,'sms',14),banks=on(b,'banks',20),hbm=on(b,'hbm',20);
  const prism=on(b,'profiler',43),fusion=on(b,'fusion',30),tiling=on(b,'tiling',30);
  term(g,'编程模型','PyTorch / Triton',960,118,40,P.white,1,'center');
  for(let r=0;r<2;r++)for(let c=0;c<12;c++)
    g.data([633+c*54.5,181+r*36.5,51,33],P.white,mix(.36,.85,logic));
  code(g,'A @ B',583,217,29,P.white,on(b,'torch')*(1-prism),'right');
  code(g,'tl.dot(a,b)',1337,217,25,P.white,on(b,'triton')*(1-prism));
  lens(g,960,378,context(prism));
  const ray=.28+.6*prism;
  for(let k=0;k<3;k++){
    const topX=712+248*k,mid=869+k*91,bottomX=714+k*242;
    wire(g,[[topX,274],[mid,341]],P.white,ray,1.6);
    wire(g,[[mid,413],[bottomX,492]],k===1?P.gold:P.lightCyan,ray,2);
  }
  formula(g,'Profiler & PTX',1145,378,28,P.gold,context(prism),'left');
  silicon(g,[576,518,771,174],context(sm),context(banks),context(hbm),1,1);
  const perf=on(b,'bench')*(1-prism);
  code(g,'benchmark()',753,440,25,P.white,perf,'right');
  // On the left two off-chip visits collapse to one fused local computation.
  // On the right one loaded tile fans out to several products.
  const left=229,right=1430, cy=594;
  term(g,'算子融合','Fusion',left,430,33,P.green,context(fusion));
  grid(g,[left,cy-43,57,86],1,4,P.green,context(sil));
  g.glass([left+195,cy-47,80,94],P.green,context(fusion));
  const loop1:XY[]=[[left+76,cy-35],[left+173,cy-35]];
  const loop2:XY[]=[[left+173,cy-12],[left+76,cy-12]];
  const loop3:XY[]=[[left+76,cy+12],[left+173,cy+12]];
  const loop4:XY[]=[[left+173,cy+35],[left+76,cy+35]];
  [loop1,loop2,loop3,loop4].forEach((p,i)=>{
    const intermediate=i===1||i===2;
    line(g,...p[0],...p[1],intermediate?P.coral:P.green,
      context(sil)*(intermediate?1-fusion:1),2,true);
  });
  packet(g,loop1,on(b,'fusion',62),P.green,1,12);
  formula(g,'HBM',left+28,684,25,P.white,context(fusion));
  code(g,'f(g(x))',left+234,684,23,P.white,context(fusion),'center');
  term(g,'片上分块','Tiling',right,430,33,P.green,context(tiling));
  grid(g,[right,cy-34,64,68],3,3,P.lightCyan,context(sil));
  for(let i=0;i<3;i++){
    const yy=cy-75+i*74;
    wire(g,[[right+84,cy],[right+110,cy],[right+151,yy],[right+175,yy]],P.green,context(tiling));
    grid(g,[right+194,yy-24,68,48],3,2,P.gold,context(tiling));
  }
  formula(g,'SRAM / L2',right+122,736,27,P.white,context(tiling));
};

function rack(g:Stage,x:number,y:number,n:number,a:number){
  if(a<=0)return;
  if(n===8){
    for(let row=0;row<2;row++)for(let col=0;col<4;col++){
      const X=x+col*48,Y=y+58+row*54;
      if(col<3)line(g,X+30,Y+13,X+47,Y+13,P.lightCyan,a,2.3);
      if(row===0)line(g,X+15,Y+27,X+15,Y+54,P.lightCyan,a,2.3);
      g.data([X,Y,30,27],P.lightCyan,a);
    }
  }else if(n===64)grid(g,[x,y,186,186],8,8,P.blue,a);
  else{
    // 100 × 100 chips, drawn as shared grid lines rather than 10,000
    // individual rectangles per frame. Thicker ten-chip divisions survive a pullback.
    const s=240,xx=x-27,yy=y-27;
    g.data([xx,yy,s,s],P.lightCyan,a);
    for(let k=1;k<100;k++){
      const t=s*k/100;
      line(g,xx+t,yy,xx+t,yy+s,P.bg,a,k%10?.70:2.0);
      line(g,xx,yy+t,xx+s,yy+t,P.bg,a,k%10?.70:2.0);
    }
  }
}

export const closing:Painter=(g,b)=>{
  const open=on(b,'single',94),shrink=ease(span(b,'limit','frontier')),beyond=on(b,'beyond',76);
  const last=on(b,'next',64),a=1-last;
  const x=mix(mix(576,404,open),222,shrink),y=mix(mix(518,318,open),359,shrink);
  const w=mix(mix(771,1114,open),478,shrink),h=mix(mix(174,272,open),184,shrink);
  term(g,'单卡','Single GPU · B200',960,123,43,P.white,a*(1-shrink),'center');
  formula(g,'B200 / H100',226,242,39,P.lightCyan,a*shrink,'left');
  // The 148-SM B200 from the preceding shot keeps moving after its labels and trace fade.
  const lower=1-on(b,'limit',30);
  silicon(g,[x,y,w,h],1,1,1,a,lower);
  code(g,'A @ B',473,752,35,P.white,a*open*lower,'center');
  line(g,576,752,716,752,P.white,a*open*lower,1.7,true);
  code(g,'tl.dot(a, b)',930,752,32,P.gold,a*open*lower,'center');
  line(g,1115,752,1249,752,P.white,a*open*lower,1.7,true);
  code(g,'%f1',1341,752,32,P.lightCyan,a*on(b,'regs')*lower,'center');
  const memory=a*on(b,'hbm',35)*(1-beyond);
  if(memory>0){
    // Keep the grid and its lead to the right of the moving HBM stack.
    const edge=x+w,bx=Math.max(948,edge+96),by=306,wall=bx+468;
    const pressure=on(b,'model',61);
    formula(g,'100B parameters',bx,229,46,P.white,memory*pressure,'left');
    // The model does not shrink to fit. Project its prefix into the
    // finite store and leave the excess outside the same vertical limit.
    for(let i=0;i<15;i++){
      const xx=bx+i*47,hot=xx>wall,alpha=memory*(hot?pressure:.88);
      if(alpha>0)grid(g,[xx,by,39,80],1,3,hot?P.coral:P.lightCyan,alpha);
      if(!hot){
        grid(g,[xx,569,39,68],1,3,P.green,memory*context(pressure));
        if(i===0||i===9)wire(g,[[xx+19,by+102],[xx+19,546]],P.lightCyan,memory*.52,1.4,true);
        const t=clamp((b.frame-b.row.cues.model-i*3)/34);
        packet(g,[[xx+19,by+102],[xx+19,546]],t,P.lightCyan,memory,11);
      }
    }
    bracket(g,bx-4,wall-6,669,12,P.green,memory);
    line(g,wall,by-40,wall,642,P.coral,memory,2.5);
    term(g,'显存容量','HBM capacity',bx,727,35,P.white,memory);
    const bend=Math.max(809,edge+52);
    wire(g,[[edge+21,456],[bend,456],[bend,603],[bx-26,603]],P.green,memory*.78);
  }
  const a8=a*on(b,'eight',15),a64=a*on(b,'sixtyFour',18),a10=a*on(b,'tenK',23);
  term(g,'多卡并行','Parallelism',960,129,44,P.white,a*beyond,'center');
  const XX=[809,1136,1470],yy=355, counts=[8,64,10000],powers=[a8,a64,a10];
  for(let i=0;i<3;i++){
    rack(g,XX[i],yy,counts[i],powers[i]);
    formula(g,['8','64','10,000'][i],XX[i]+90,261,51,i===2?P.gold:P.white,powers[i]);
  }
  const linkY=yy+92;
  line(g,718,linkY,781,linkY,P.lightCyan,a8,2.2,true);
  line(g,1011,linkY,1107,linkY,P.gold,a64,2.2,true);
  line(g,1347,linkY,1415,linkY,P.gold,a10,2.2,true);
  const nv=a*on(b,'nvlink',12),ib=a*on(b,'ib',12);
  // An intra-node link joins chips; an inter-node link joins two nodes.
  // The micrographs below are magnifications, not links between scales.
  bracket(g,808,982,584,15,P.lightCyan,nv);
  bracket(g,1136,1682,584,15,P.gold,ib);
  for(let i=0;i<2;i++){
    g.data([803+i*144,671,40,35],P.lightCyan,nv);
    grid(g,[1166+i*350,656,106,60],4,2,P.lightCyan,ib);
  }
  const local:XY[]=[[850,688],[940,688]],remote:XY[]=[[1287,686],[1501,686]];
  wire(g,local,P.lightCyan,nv,3);packet(g,local,on(b,'nvlink',42),P.white,nv,10);
  wire(g,remote,P.gold,ib,3);packet(g,remote,on(b,'ib',40),P.gold,ib,14);
  formula(g,'NVLink',896,764,33,P.lightCyan,nv);
  formula(g,'InfiniBand',1408,764,33,P.gold,ib);
  // The shared story clock freezes non-question holds. Resolve the end
  // title on the last spoken sentence; the locked 90-frame tail holds black.
  const title=on(b,'next',34,50)*(1-ease((b.frame-(b.row.frames-37))/36));
  const push=ease((b.frame-b.row.cues.lecture)/108);
  if(title>0){
    g.camera(1+.03*push,0,0,[960,456]);
    g.text(cut.title,960,419,64,'format',{font:'serif',color:P.gold,a:title,rise:on(b,'next',34,50)});
    g.text('CS336 · L06 → Next: Lecture 7 Parallelism',960,544,42,'format',{font:'math',color:P.white,a:title});
  }
};
