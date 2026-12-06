import {Clock,Stage,P,clamp,ease,mix,type Pt,slot,term,code,math,lattice,trace,brace,
  cross,fader,arrive,between,at} from './apparatus';

const input=[1,4,9];
const ops=[
  {call:'x.pow(2)',op:'square',values:input.map(x=>String(x*x)),outs:['p1','p16','p81'],ink:P.cyan},
  {call:'x.sqrt()',op:'root',values:input.map(x=>String(Math.sqrt(x))),outs:['s1','s2','s3'],ink:P.green},
  {call:'x.rsqrt()',op:'reciprocal',values:['1','1/2','1/3'],outs:['r1','rHalf','rThird'],ink:P.gold},
];
export function elementwise(g:Stage,b:Clock){
  const allocator=fader(b,'allocator',24),paid=fader(b,'newTensor',25);
  term(g,'输入 · Input',190,319,33,P.lightCyan);
  code(g,'x',190,362,32);
  const read=['vec1','vec4','vec9'];
  input.forEach((v,i)=>{
    const lit=at(b,read[i])&&(i<2?!at(b,read[i+1]):!at(b,'square'));
    slot(g,[190+i*112,394,112,72],v,lit?P.lightCyan:P.cyan,1,lit,43);
  });
  term(g,'独立输出 · New storage',1205,120,35,P.lightCyan,allocator);
  for(const [j,op] of ops.entries()){
    const y=236+194*j,opened=fader(b,op.op,22);
    const path:Pt[]=[[537,430],[627,430],[684,y],[785,y]];
    g.path(path,P.axis,1.5,allocator);
    trace(g,path,opened,op.ink,opened,3);
    // A pair of lens surfaces, separated from the letters by a real gutter.
    for(const [x,sign] of [[806,1],[1031,-1]])g.path([
      [x+9*sign,y-38],[x,y-20],[x-3*sign,y],[x,y+20],[x+9*sign,y+38],
    ],op.ink,2,opened);
    code(g,op.call,918,y,30,P.white,opened,'center');
    trace(g,[[1040,y],[1186,y]],opened,op.ink,opened,3,4);
    for(let i=0;i<3;i++){
      const box:[number,number,number,number]=[1205+151*i,y-38,151,76];
      g.rect(box,op.ink,1.5,allocator*.45,true);
      const u=fader(b,op.outs[i],10);
      slot(g,box,op.values[i],op.ink,u,true,42);
    }
  }
  const norm=fader(b,'rms',24);
  g.tex('\\frac{1}{\\sqrt{x}}',913,709,38,'formula',{color:P.gold,a:norm,align:'center'});
  g.text('RMSNorm · 倒数平方根',1205,714,27,'gloss',{color:P.gloss,font:'math',align:'left',a:norm,rise:norm});
  code(g,'out.shape == x.shape',190,802,31,P.green,paid);
}

const tokens=['t₀','t₁','t₂'];
export function mask(g:Stage,b:Clock){
  const x=252,y=248,s=115;
  const cut=fader(b,'zeroBelow',48),right=fader(b,'causal',28);
  const scaffold=.20+.80*right;
  const route=fader(b,'contributes',35),block=fader(b,'blocks',25),back=fader(b,'backward',25);
  term(g,'上三角 · Upper triangle',x,139,39,P.lightCyan);
  code(g,'torch.ones(3, 3).triu()',x,193,29,P.white,fader(b,'triu',20));
  for(let r=0;r<3;r++)for(let c=0;c<3;c++){
    const box:[number,number,number,number]=[x+c*s,y+r*s,s,s];
    const off=r>c?ease((cut-(r-c===2?.14:.50))/.24):0;
    const kept=fader(b,'keep',26);
    if(off<1)slot(g,box,1,r<=c&&kept>.35?P.green:P.blue,1-off,true,47);
    if(off>0)slot(g,box,0,P.blue,.16*off,true,47);
  }
  // Sweep a diagonal parallel to the boundary; it only ever visits the lower half.
  if(cut>0&&cut<1){
    const d=3*s*(1-cut);
    g.line([x,y+d,x+3*s-d,y+3*s],P.gold,4,1);
  }
  g.tex('M[i, j] = 1 \\quad (i \\le j)',x,685,36,'formula',{color:P.white,a:fader(b,'keep'),align:'left'});
  const X=[1188,1419,1650],Y=[312,451,590];
  term(g,'因果掩码 · Causal mask',1046,138,38,P.lightCyan,right);
  term(g,'去向 j · To',1678,207,27,P.lightCyan,right,'right');
  term(g,'来源 i · From',979,237,26,P.lightCyan,right,'right');
  // A crossbar: rows are SOURCES, columns are DESTINATIONS (the lecture convention).
  for(let i=0;i<3;i++){
    g.tex(`t_${i}`,966,Y[i],37,'formula',{color:P.white,a:right,align:'center'});
    g.line([1003,Y[i],1690,Y[i]],P.axis,2,scaffold,false,true);
    g.tex(`t_${i}`,X[i],245,36,'formula',{color:P.white,a:right,align:'center'});
    g.line([X[i],Y[2]+29,X[i],277],P.axis,2,scaffold,true,true);
    for(let j=0;j<3;j++){
      if(i<=j)g.dot(X[j],Y[i],8,P.green,scaffold*cut,true);
      else g.rect([X[j]-7,Y[i]-7,14,14],P.coral,1.5,right*.70);
    }
  }
  trace(g,[[1004,Y[0]],[X[2],Y[0]],[X[2],278]],route,P.green,route*(1-.8*block),4,7);
  if(block>0){
    g.line([1003,Y[2],X[0]-15,Y[2]],P.coral,3,block,false,false,true);
    // Past output is on the TOP rail; the rejected signal stops at the open contact.
    g.line([X[0],Y[2]-15,X[0],278],P.coral,2,back*.46,false,false,true);
    cross(g,X[0],Y[2],12,block);
  }
  math(g,'M[2, 0] = 0',1130,685,42,P.coral,block,'left');
  term(g,'阻断未来 · Block future tokens',1130,756,28,P.white,back);
}

export function matmul(g:Stage,b:Clock){
  const inner=fader(b,'contract',25),out=fader(b,'out2d',22),batch=fader(b,'batch',35);
  const tiles=fader(b,'fourD',30),sweep=ease(between(b,'broadcast','out4d')),result=fader(b,'out4d',22);
  const a:[number,number,number,number]=[153,276,384,192];
  const w:[number,number,number,number]=[637,204,29,352];
  const o:[number,number,number,number]=[858,276,44,192];
  term(g,'矩阵乘 · Matrix product',153,151,38,P.white);
  math(g,'x',344,222,39,P.lightCyan);math(g,'w',652,153,39,P.lightCyan);
  lattice(g,a,16,32,P.blue);
  lattice(g,w,32,2,P.blue);
  math(g,'@',582,373,51,P.white);
  math(g,'=',764,373,51,P.white);
  lattice(g,o,16,2,P.green,out);
  math(g,'16 × 32',345,601,38);math(g,'32 × 2',652,601,38);
  math(g,'16 × 2',880,601,38,P.green,out);
  // Same k traverses the selected row of x and column of w.
  const k=Math.min(31,Math.floor(between(b,'contract','out2d')*32)),r=6,c=0;
  g.rect([a[0],a[1]+r*12,a[2],12],P.gold,2,inner);
  g.rect([w[0]+c*w[2]/2,w[1],w[2]/2,w[3]],P.gold,2,inner);
  g.data([a[0]+12*k,a[1]+12*r,12,12],P.gold,inner);
  g.data([w[0],w[1]+11*k,w[2]/2,11],P.gold,inner);
  g.data([o[0],o[1]+12*r,22,12],P.gold,out);
  brace(g,315,649,329,P.gold,inner);
  term(g,'内维 · K = 32',480,700,34,P.gold,inner,'center');

  // Magnifying the two streams of 32 numbers makes a contraction visible
  // before the same instrument is replicated on a 4×8 field of slices.
  const detail=1-batch;
  g.tex('y[r, c] = \\sum_k x[r, k]\\, w[k, c]',1115,247,40,'formula',{color:P.white,a:detail,align:'left'});
  ['x[r, :]','w[:, c]'].forEach((name,j)=>{
    const yy=350+94*j;code(g,name,1090,yy-32,24,P.lightCyan,detail);
    lattice(g,[1090,yy,600,38],1,32,P.blue,detail);
    g.data([1090+k*600/32,yy,600/32,38],P.gold,inner*detail);
  });
  term(g,'批次切片 · Batched slices',1080,151,38,P.purple,batch);
  code(g,'x[b, h] @ w',1080,220,31,P.white,batch);
  const sx=1105,sy=288,dx=76,dy=68;
  for(let i=0;i<32;i++){
    const xx=sx+i%8*dx,yy=sy+Math.floor(i/8)*dy;
    g.rect([xx,yy,56,47],P.purple,1.8,batch,true);
    const lit=ease((sweep*33-i)/1.7);
    if(lit>0){
      g.data([xx+8,yy+4,40,39],P.green,lit);
      g.line([xx+28,yy+4,xx+28,yy+43],P.white,1,lit);
      for(let k=1;k<16;k++)g.line([xx+8,yy+4+39*k/16,xx+48,yy+4+39*k/16],P.white,1,lit*.5);
    }
  }
  math(g,'4',1064,405,32,P.purple,tiles);
  brace(g,sx,570,7*dx+56,P.purple,tiles);
  math(g,'8',sx+(7*dx+56)/2,610,35,P.purple,tiles);
  code(g,'(4, 8, 16, 32) @ (32, 2)',1080,687,30,P.white,tiles);
  math(g,'→  (4, 8, 16, 2)',1080,763,48,P.green,result,'left');
}
