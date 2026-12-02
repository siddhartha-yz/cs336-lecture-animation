import {P, beam, bracket, code, ease, emphasis, math, matrix, mix, on, span,
  term, type Draw, type Stage} from './ink';

export const benchmark: Draw = (g,b) => {
  const a=on(b,'open',24), one=on(b,'single'), compare=on(b,'compare',30);
  const floor=675, px=51;
  const bars=[
    {id:'manual',name:'manual_gelu',ms:8.1,ink:P.coral},
    {id:'cuda',name:'cuda_gelu',ms:1.8,ink:P.lightCyan},
    {id:'builtin',name:'pytorch_gelu',ms:1.1,ink:P.green},
  ];
  code(g,'A100  /  16,384²  /  FP32',185,145,35,P.white,on(b,'shape'));
  beam(g,223,floor,1111,floor,P.axis,a,true);
  beam(g,223,floor,223,208,P.axis,a,true);
  math(g,'ms',192,200,29,P.white,a,'right');
  for(const n of [0,2,4,6,8]){
    const y=floor-n*px;
    beam(g,212,y,223,y,P.axis,a);
    math(g,String(n),186,y,26,P.white,a,'right');
  }
  bars.forEach(({id,name,ms,ink},i)=>{
    const x=285+i*279, w=169, v=on(b,id,12), h=ms*px*v;
    code(g,name,x+w/2,728,28,ink,a,'center');
    if(h>0)g.data([x,floor-h,w,h],ink);
    math(g,ms.toFixed(1)+' ms',x+w/2,floor-h-45,43,ink,v);
  });
  bracket(g,647,928,781,P.gold,on(b,'builtin'),12);
  math(g,'0.7 ms',786,830,28,P.gold,on(b,'builtin'));
  const rx=1227,rr=1717;
  term(g,'核函数','CUDA',rx,226,34,P.lightCyan,a*(1-compare));
  g.glass([rx,287,rr-rx,106],P.gold,one*(1-compare));
  code(g,'gelu_kernel  × 1',rx+30,340,32,P.white,one*(1-compare));
  math(g,'8.1 / 1.8 = 4.5×',rx,150,47,P.gold,on(b,'cuda',12),'left');
  const gap=on(b,'builtin',12);
  beam(g,rx,243,rr,243,P.gold,gap);
  g.dot(rx,243,7,P.green,gap,true); g.dot(rr,243,7,P.lightCyan,gap,true);
  math(g,'1.1 ms',rx,205,29,P.green,gap,'left');
  math(g,'1.8 ms',rr,205,29,P.lightCyan,gap,'right');
  const dbl=on(b,'double'), fp=on(b,'fp32'), vec=on(b,'vector',10);
  term(g,'字面量','Literal',rx,293,32,P.white,on(b,'constants'));
  code(g,'0.5',rx,369,40,P.coral,on(b,'constants'));
  beam(g,rx+115,369,rx+190,369,P.coral,dbl,true);
  code(g,'double / tanh',rx+215,369,28,P.white,dbl);
  code(g,'0.5f',rx,461,40,P.lightCyan,fp);
  beam(g,rx+115,461,rx+190,461,P.lightCyan,fp,true);
  code(g,'float / tanhf',rx+215,461,28,P.white,on(b,'tanhf'));
  code(g,'float4',rx,559,36,P.green,vec);
  for(let j=0;j<4;j++){
    g.data([rx+119*j,606,111,62],P.lightCyan,vec);
    math(g,'32',rx+119*j+55.5,637,30,P.bg,vec);
  }
  bracket(g,rx,rx+468,708,P.green,vec);
  math(g,'128 bit',rx+234,753,35,P.green,vec);
};

function burden(g: Stage, x: number, y: number, kind: number, a: number) {
  // Actual access patterns in miniature: contiguous addresses, shared tile,
  // a bank permutation, and lanes meeting a barrier.
  if(kind===0){
    for(let j=0;j<4;j++){
      g.data([x+34*j,y-24,30,18],P.lightCyan,a);
      beam(g,x+34*j+15,y+22,x+34*j+15,y+4,P.coral,a,true);
    }
  }else if(kind===1){
    matrix(g,x,y-23,133,47,a,6,3,P.blue);
  }else if(kind===2){
    for(let j=0;j<4;j++){
      const X=x+17+34*j,D=x+17+34*(j^1);
      g.dot(X,y-21,4.5,P.gold,a);
      beam(g,X,y-13,D,y+15,j%2?P.lightCyan:P.coral,a);
      g.dot(D,y+22,4.5,P.gold,a);
    }
  }else{
    for(let j=0;j<4;j++)beam(g,x+8+36*j,y-23+(j%3)*5,x+8+36*j,y+9,P.coral,a,true);
    beam(g,x-4,y+18,x+132,y+18,P.gold,a,false,3);
  }
}

export const cooperation: Draw = (g,b) => {
  const a=on(b,'open',26), own=on(b,'independent'),coupled=on(b,'coupled',30);
  const change=on(b,'next',75), prev=1-change;
  // As the neighboring workload arrives, make room without scaling any text.
  const lx=mix(585,183,ease(span(b,'elementwise','coupled')));
  const W=578, cy=453;
  code(g,'gelu.cu',lx,189,39,P.lightCyan,a);
  math(g,'≈ 30 lines',lx+W,189,38,P.white,on(b,'thirty'),'right');
  g.glass([lx,259,W,393],P.blue,a);
  code(g,'if (i < num_elements) {',lx+29,310,31,P.white,a);
  code(g,'    out[i] = 0.5 * in[i] * …',lx+29,366,28,P.white,a);
  code(g,'}',lx+29,411,28,P.white,a);
  for(let i=0;i<4;i++){
    const x=lx+51+i*133;
    g.data([x,cy,78,39],P.lightCyan,a);
    beam(g,x+39,cy+59,x+39,cy+101,P.gold,a,true);
    g.data([x,cy+121,78,39],P.green,a);
    const t=span(b,'independent','coupled');
    g.dot(x+39,mix(cy+60,cy+100,ease(t)),5,P.gold,own*(1-coupled));
  }
  term(g,'逐元素','Elementwise',lx,727,35,P.lightCyan,a);
  const rows=[
    ['Manual coalescing','lanes'],
    ['__shared__ memory','stage'],
    ['Bank swizzle / 32 banks','shared'],
    ['__syncthreads() / warp MMA','sync'],
  ];
  const right=901;
  code(g,'Softmax  /  RMSNorm  /  MatMul',right,190,33,P.white,on(b,'softmax')*prev);
  for(let j=0;j<4;j++){
    const y=285+j*104, v=on(b,rows[j][1]), alpha=coupled*prev*emphasis(v);
    burden(g,right+622,y,j,alpha);
    code(g,rows[j][0],right+22,y,31,P.white,alpha);
  }
  // A brace groups the engineering requirements without four identical cards.
  g.path([[861,255],[841,255],[841,628],[861,628]],P.coral,2.6,coupled*prev,true);
  math(g,'500+ lines C++',right,715,46,P.coral,on(b,'hundreds')*prev,'left');
  if(change>0){
    const X=1100,Y=316,w=53,h=49;
    g.path([[1035,267],[1001,267],[1001,625],[1035,625]],P.green,3,change,true);
    g.path([[1614,267],[1648,267],[1648,625],[1614,625]],P.green,3,change,true);
    for(let i=0;i<4;i++)for(let j=0;j<8;j++){
      const x=mix(right+622+(j%4)*34,X+j*w,change);
      const y=mix(270+i*104,Y+i*h,change);
      g.data([x,y,mix(20,w-5,change),mix(16,h-5,change)],i===2?P.lightCyan:P.green,change);
    }
    code(g,'tl.arange(0, BLOCK_SIZE)',1325,572,32,P.white,change,'center');
    term(g,'块级','OpenAI Triton',1324,722,47,P.green,on(b,'triton',12),'center');
  }
};
