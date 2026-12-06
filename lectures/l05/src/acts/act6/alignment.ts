import {P,clamp,mix,math,term,mesh,filledCells,bracket,on,between,phase,
  type Stage,type Painter} from './ink';

function tileFootprint(g:Stage,x:number,y:number,ragged:boolean,tileA:number,extra:number,zeros:number,split=1){
  const cell=91, gap=3*split;
  for(let r=0;r<(ragged?3:2);r++)for(let c=0;c<(ragged?3:2);c++){
    const xx=x+c*cell,yy=y+r*cell,edge=r===2||c===2;
    if(!edge){
      g.data([xx,yy,cell-gap,cell-gap],P.green,tileA*.92);
      continue;
    }
    g.rect([xx,yy,cell-gap,cell-gap],P.coral,1.7,extra,true);
    // The valid border is just one element of 128, not a fifth full tile.
    const d=cell/128;
    g.data([xx,yy,c===2?d:cell-gap,r===2?d:cell-gap],P.coral,extra);
    const w=cell-gap-8;
    for(let k=24;k<2*w;k+=18){
      const lo=Math.max(0,k-w),hi=Math.min(k,w);
      g.line([xx+4+lo,yy+4+k-lo,xx+4+hi,yy+4+k-hi],P.coral,1.5,extra*zeros*.64);
    }
  }
}
function burst(g:Stage,y:number,offset:number,hit:number,a:number) {
  const x=663,step=13.8,win=step*32,h=34;
  // A warp requests the same 32 FP32 elements on each row.
  for(let i=0;i<2;i++){
    const xx=x+i*win;
    g.rect([xx,y,win,h],i===0||hit>.5?P.lightCyan:P.axis,1.7,a,true);
    for(let j=1;j<32;j++)g.line([xx+j*step,y+1,xx+j*step,y+h-1],P.lightCyan,1,a*.34);
  }
  for(let j=0;j<32;j++)g.data([x+(offset+j)*step+1.5,y+5,step-3,h-10],
    offset+j>=32?P.coral:P.cyan,a*.90);
  g.line([x+win,y-10,x+win,y+h+9],P.gold,2,a);
}
export const ragged:Painter=(g,b)=>{
  term(g,'边缘分块','Tile edges',223,103,34);
  const four=on(b,'four',38),extra=on(b,'plus',27),nine=on(b,'nine',25),zeros=on(b,'zeros',34);
  const split=on(b,'tile',47);
  math(g,'128 × 128',223,163,35,P.lightCyan,split);
  math(g,'N = 256',287,236,37,P.white,four);
  g.text('torch.mm(M, N)',1255,252,35,'sample',{font:'mono',align:'left',a:on(b,'cublas')*(1-four)});
  math(g,'N = 257',792,236,37,P.white,extra);
  g.data([290,288,182,182],P.green,.90*(1-split));
  tileFootprint(g,290,288,false,split,0,0,split);
  g.line([523,382,724,382],P.gold,2.7,extra,true,true);
  math(g,'+1',625,327,39,P.gold,extra,'center');
  tileFootprint(g,796,288,true,extra,nine,zeros);
  math(g,'4 tiles',1255,252,55,P.green,on(b,'full'));
  math(g,'+ 5  =  9',1254,373,68,P.coral,nine);
  math(g,'> 99% padding',1258,481,37,P.coral,zeros);

  const shift=on(b,'misalign',40),load=on(b,'bursts',21),contrast=.25+.75*on(b,'stride',28);
  term(g,'行起点','Row stride',218,622,30,contrast);
  math(g,'256  ·  aligned',220,699,33,P.white,contrast);
  math(g,'257  ·  +1 FP32',220,796,33,P.white,contrast);
  burst(g,680,0,0,contrast);
  burst(g,777,shift,shift,contrast);
  math(g,'1 × 128 B',1602,699,32,P.lightCyan,contrast);
  math(g,'2 × 128 B',1602,796,32,P.coral,load);
};

export const padding:Painter=(g,b)=>{
  const base=on(b,'base',24),pad=on(b,'pad',59),speed=on(b,'speed',23),aligned=on(b,'align');
  // One true source surface; the grid to its right is the last 128 logits,
  // wrapped at 16 solely to make each of the 47 added columns countable.
  g.paper([202,173,788,551]);
  const code=(s:string,x:number,y:number,sz:number,a=1)=>
    g.text(s,x,y,sz,'sample',{font:'mono',align:'left',color:P.bg,a});
  code('nanoGPT / model.py',257,239,28);
  code('@dataclass',257,350,36);
  code('class GPTConfig:',257,425,36);
  const repl=on(b,'pad',23);
  code('vocab_size: int =',296,509,33);
  code(repl<.5?'50257':'50304',674,509,37,repl<.5?1-1.6*repl:.2+1.6*(repl-.5));
  g.line([673,550,792,550],repl<.5?P.coral:P.green,3,.85*base);
  math(g,'392 × 128 + 81',264,605,32,P.bg,base*(1-phase(b,'pad',15,-16)));
  math(g,'393 × 128 = 50304',264,605,32,P.bg,repl);
  g.text('Karpathy, 2023 · nanoGPT',940,682,20,'source',
    {font:'serif',align:'right',color:P.bg});

  const x=1091,y=221,w=593,h=274;
  term(g,'词表末块','Last 128 logits',x,144,34);
  mesh(g,[x,y,w,h],16,8,P.lightCyan,.51);
  const unpack=between(b,'author','base');
  filledCells(g,[x,y,w,h],16,8,(r,c)=>{
    const j=16*r+c;
    return j<81?[P.cyan,mix(.23,.90,clamp(unpack*81-j))]:[P.green,.92*clamp(pad*47+81-j)];
  },3.5);
  bracket(g,x,x+w,y+h+22,P.lightCyan,.55+.45*aligned);
  math(g,'81',x,576,39,P.cyan);
  math(g,'+ 47',x+98,576,39,P.green,pad);
  math(g,'= 128',x+239,576,39,P.white,pad);
  const rate=1+.25*speed,bx=x,by=718,bw=329;
  term(g,'训练速度','Training speed',bx,655,28);
  g.line([bx,by+10,bx+bw*1.28,by+10],P.axis,1.8,1,false,true);
  g.data([bx,by-5,bw*rate,16],speed>.5?P.green:P.blue,.94);
  g.line([bx+bw,by+20,bx+bw,by+32],P.white,1.5);
  math(g,'1.00×',bx+bw,by+67,25,P.white,1,'center');
  math(g,'+25%',1698,709,57,P.green,speed,'right');
};
