import {P, beam, bracket, code, diamond, ease, emphasis, math,
  mix, on, packet, span, term, type Draw, type Point, type Stage} from './ink';

function tick(g:Stage,x:number,y:number,a:number,ink:string=P.green){
  g.path([[x-9,y],[x-2,y+7],[x+11,y-9]],ink,3,a,true);
}

export const launch: Draw = (g,b) => {
  const a=on(b,'open',24), checks=on(b,'guards'), ready=on(b,'empty'), fire=on(b,'launch'), ok=on(b,'check',10);
  term(g,'宿主','CPU',188,119,35,P.lightCyan,a);
  code(g,'torch::Tensor gelu(torch::Tensor x)',188,200,45,P.white,on(b,'host'));
  const xs=[188,595,947,1477], ws=[300,240,420,254], colors=[P.lightCyan,P.blue,P.gold,P.green];
  const progress=[checks,ready,fire,ok];
  for(let i=0;i<4;i++){
    g.glass([xs[i],328,ws[i],204],colors[i],a*emphasis(progress[i]));
    if(i<3)beam(g,xs[i]+ws[i]+22,432,xs[i+1]-23,432,colors[i],a*.8,true);
  }
  code(g,'TORCH_CHECK',213,372,29,P.white,a);
  code(g,'cuda',246,434,26,P.white,checks);
  code(g,'contiguous',246,484,26,P.white,checks);
  tick(g,220,434,on(b,'cuda')); tick(g,220,484,on(b,'contiguous'));
  code(g,'empty_like',715,372,28,P.white,a,'center');
  for(let i=0;i<4;i++)g.rect([624+i*47,421,38,42],P.lightCyan,1.8,emphasis(ready)*a,true);
  code(g,'y',715,495,25,P.white,ready,'center');
  code(g,'<<<grid, block>>>',1157,372,30,P.white,a,'center');
  for(let i=0;i<3;i++){
    const x=989+119*i;
    g.rect([x,427,90,47],P.gold,1.8,a*emphasis(on(b,'cdiv')),true);
    for(let j=0;j<4;j++)g.data([x+9+19*j,441,13,18],P.gold,fire);
  }
  code(g,'launch',1604,372,28,P.white,a,'center');
  g.dot(1604,452,13,P.green,emphasis(ok)*a);
  // Each line group is the live source for the highlighted hardware object.
  // Clear the old source before subsequent lines reuse its baseline.
  const srcX=mix(mix(338,715,ready),1157,fire);
  g.path([[srcX,552],[srcX,574],[163,574],[163,778]],P.lightCyan,1.8,checks*.76,true);
  for(const [i,from,to] of [[0,'empty','output'],[1,'cdiv','launch'],[2,'pointers','check']] as const){
    const v=span(b,from,to);
    if(v>0&&v<1)g.dot(mix(xs[i]+ws[i]+22,xs[i+1]-23,ease(v)),432,6,colors[i],1);
  }
  const page=(current:string,next:string) => on(b,current,20)*(1-on(b,next,9));
  const q=page('guards','empty');
  code(g,'TORCH_CHECK(x.device().is_cuda());',195,646,36,P.lightCyan,q);
  code(g,'TORCH_CHECK(x.is_contiguous());',195,717,36,P.white,q);
  const y=page('empty','launch');
  code(g,'torch::Tensor y = torch::empty_like(x);',195,626,33,P.white,y);
  code(g,'int num_blocks = cdiv(num_elements, block_size);',195,696,33,P.white,y*on(b,'cdiv'));
  code(g,'block_size = 1024',195,765,30,P.gold,y*on(b,'size'));
  const z=on(b,'launch',24);
  code(g,'gelu_kernel<<<num_blocks, block_size>>>(',195,626,37,P.gold,z);
  code(g,'    x.data_ptr<float>(), y.data_ptr<float>(), num_elements);',195,696,31,P.white,on(b,'pointers'));
  code(g,'C10_CUDA_KERNEL_LAUNCH_CHECK();',195,765,33,P.green,ok);
};

export const debugging: Draw = (g,b) => {
  const a=on(b,'open',25),async=on(b,'async'), fault=on(b,'fault',10);
  const report=on(b,'print',10), block=on(b,'blocking'),sync=on(b,'sync',12);
  const L=227,A=605,B=1470,R=1695;
  code(g,'os.environ["CUDA_LAUNCH_BLOCKING"] = "1"',L,120,38,P.gold,on(b,'env'));
  for(let j=0;j<2;j++){
    const y=j===0?371:682,ink=j===0?P.lightCyan:P.gold;
    const active=j===0?async:block;
    term(g,j===0?'异步':'同步',j===0?'Async':'Blocking',L,y-144,36,ink,a);
    code(g,'CUDA_LAUNCH_BLOCKING = '+j,R,y-144,30,P.white,a,'right');
    code(g,'L3   gelu_kernel<<<…>>>',A,y-62,28,P.white,a,'center');
    code(g,'L15   print(y)',B,y-62,28,P.white,j===0?a:a*.22,'center');
    beam(g,L,y,A-21,y,ink,emphasis(active)*a,true);
    beam(g,A+21,y,R,y,ink,(j===0?emphasis(active):.18)*a,true);
    for(let k=0;k<12;k++){
      const X=mix(A,B,k/12);
      g.line([X,y-7,X,y+7],ink,1.6,(j===0?1:.3)*a);
    }
    for(const x of [A,B])beam(g,x,y-39,x,y-15,ink,(j===1&&x===B?.18:1)*a);
    g.dot(A,y,8,ink,a,true);g.dot(B,y,8,ink,j===0?a:a*.22,true);
  }
  // An upper CPU head keeps issuing instructions after the device fault.
  const t=ease(span(b,'fault','print'));
  g.dot(mix(A,B,t),371,10,P.white,fault,true);
  const breakMark=(x:number,y:number,alpha:number)=>{
    diamond(g,x,y,20,P.coral,alpha);
    beam(g,x-6,y-6,x+6,y+6,P.coral,alpha);
    beam(g,x-6,y+6,x+6,y-6,P.coral,alpha);
  };
  breakMark(A,371,fault);
  code(g,'GPU fault',A,443,27,P.coral,fault,'center');
  g.line([A+130,443,B-157,443],P.coral,2.4,on(b,'delayed'),true,true,true);
  g.glass([B-131,414,262,57],P.coral,report);
  code(g,'RuntimeError',B,442,27,P.white,report,'center');
  // Mark the wrong *location*, without obscuring print(y).
  beam(g,B+153,302,B+167,316,P.coral,report);
  beam(g,B+167,302,B+153,316,P.coral,report);
  const stop=ease(span(b,'blocking','sync'));
  g.dot(mix(L,A,stop),682,10,P.gold,block,true);
  breakMark(A,682,sync);
  beam(g,A,719,A,749,P.coral,sync,true);
  code(g,'RuntimeError',A,794,32,P.coral,sync,'center');
  code(g,'CPU sync',A+163,741,26,P.gold,sync);
};

export const inlineBuild: Draw = (g,b) => {
  const a=on(b,'open',26), call=on(b,'inline'),cu=on(b,'cuda'),cpp=on(b,'cpp');
  const so=on(b,'link'), py=on(b,'callable'), equal=on(b,'equal',9);
  // Two different translation units: CUDA implementation and C++ declaration.
  const left=190;
  beam(g,left,215,left,362,P.orange,a,false,4);
  beam(g,left,493,left,640,P.cyan,a,false,4);
  code(g,'cuda_sources',left+25,239,34,P.orange,a);
  code(g,'gelu.cu',left+25,298,35,P.white,a);
  code(g,'__global__ void gelu_kernel(…)',left+25,348,23,P.white,cu);
  code(g,'cpp_sources',left+25,517,34,P.cyan,a);
  code(g,'torch::Tensor gelu(',left+25,574,26,P.white,cpp);
  code(g,'    torch::Tensor x);',left+25,620,26,P.white,cpp);
  const X=789,Y=306,W=468,H=210;
  const sources: [Point[],string,number][]=[
    [[[644,281],[696,281],[744,359],[X-19,359]],P.orange,span(b,'cuda','cpp')],
    [[[614,558],[696,558],[744,469],[X-19,469]],P.cyan,span(b,'cpp','flags')],
  ];
  for(const [route,color,progress] of sources){
    g.path(route.slice(0,-1),color,2.8,a,true);
    beam(g,...route[2],...route[3],color,a,true);
    packet(g,route,progress,color);
  }
  code(g,'nvcc',713,240,27,P.orange,on(b,'nvcc'),'center');
  g.glass([X,Y,W,H],P.blue,a*emphasis(call));
  code(g,'load_inline(',X+30,354,43,P.white,call);
  code(g,'…, functions=["gelu"],',X+43,421,28,P.white,cpp);
  code(g,'extra_cflags=["-O2"])',X+43,475,28,P.white,on(b,'flags'));
  code(g,'cpp_extension',X,250,29,P.lightCyan,call);
  // -O2 is shown on extra_cflags exactly as in the source, not on the nvcc edge.
  const rx=1380,rw=348;
  beam(g,X+W+20,400,rx-20,400,P.green,so,true,3);
  packet(g,[[X+W+20,400],[rx-20,400]],span(b,'link','module'),P.green);
  code(g,'var/cuda_gelu/',rx,315,28,P.lightCyan,on(b,'folder'));
  g.glass([rx,352,rw,96],P.green,a*emphasis(so));
  code(g,'inline_gelu.so',rx+rw/2,399,30,P.white,so,'center');
  beam(g,rx+rw/2,468,rx+rw/2,538,P.green,py,true,3);
  code(g,'module.gelu',rx+rw/2,582,30,P.white,py,'center');
  code(g,'cuda_gelu(x)',rx+rw/2,649,38,P.green,py,'center');
  bracket(g,794,1728,707,P.green,py);
  tick(g,797,769,equal);
  code(g,'check_equal(cuda_gelu, manual_gelu)',832,769,31,P.green,equal);
};
