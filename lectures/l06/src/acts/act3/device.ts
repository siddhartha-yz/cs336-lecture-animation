import {P, beam, bracket, capsule, capsuleBox, code, ease, emphasis,
  math, matrix, mix, on, span, tanhGelu, term, type Bounds, type Draw} from './ink';

export const grid: Draw = (g,b) => {
  const open=on(b,'unpack',65), shell=1-open;
  if(shell>0){
    const y=mix(capsuleBox[1],375,ease(span(b,'open','unpack')));
    capsule(g,[capsuleBox[0],y,capsuleBox[2],capsuleBox[3]],shell,8);
    const io=on(b,'symbol')*shell;
    for(const [x,ink,label] of [[245,P.lightCyan,'in[i]'],[1554,P.green,'out[i]']] as const){
      matrix(g,x,y+36,100,48,io,4,1,ink);
      code(g,label,x+50,y+133,29,ink,io,'center');
    }
    beam(g,365,y+60,435,y+60,P.lightCyan,io,true);
    beam(g,1420,y+60,1534,y+60,P.green,io,true);
    code(g,'__global__ void gelu_kernel(...)',927,y-79,37,P.gold,on(b,'cpp')*shell,'center');
  }
  const a=open, thread=on(b,'thread'), part=on(b,'partition'),size=on(b,'size',10);
  const one=on(b,'own',20);
  term(g,'输入张量','in[0:N]',193,155,35,P.lightCyan,a);
  code(g,'num_blocks = cdiv(N, 1024)',1694,155,31,P.white,size,'right');
  bracket(g,195,1695,214,P.lightCyan,a,-11);
  // The ellipsis is a real break in the ruler, never a thread/element.
  const locals=[0,1,2,null,1022,1023];
  for(let k=0;k<2;k++){
    const left=195+k*775, width=719;
    const blkA=a*emphasis(part);
    g.glass([left,450,width,178],P.cyan,blkA);
    const head=left+23, cw=112;
    for(let j=0;j<locals.length;j++){
      const lane=locals[j], x=head+j*cw, mid=x+cw/2;
      if(lane===null){
        math(g,'…',mid,286,34,P.lightCyan,a);
        math(g,'…',mid,548,34,P.gold,blkA);
        continue;
      }
      const chosen=k===1&&lane===2, lit=chosen?one:0;
      g.data([x+1,255,cw-6,63],lit>.5?P.gold:P.blue,a);
      code(g,String(k*1024+lane),mid,286,26,lit>.5?P.bg:P.white,a*on(b,'array'),'center');
      const ink=chosen?P.gold:P.lightCyan;
      beam(g,mid,429,mid,342,ink,thread*(chosen?1:mix(.7,.2,one)),true,chosen?3:2);
      g.data([mid-22,481,44,25],P.gold,blkA*emphasis(chosen?1:1-one));
      code(g,String(lane),mid,568,28,P.white,part,'center');
      if(chosen)g.dot(mid,mix(422,349,span(b,'own','scalar')),7,P.gold,one);
    }
    code(g,'blockIdx.x = '+k,left+width/2,681,31,P.cyan,part,'center');
  }
  math(g,'…',1751,286,38,P.lightCyan,a);
  code(g,'threadIdx.x = 0…1023',194,771,32,P.gold,size);
  code(g,'block_size = 1024',949,771,28,P.cyan,size,'center');
  code(g,'in[i]  →  f(i)  →  out[i]',1692,771,31,P.white,on(b,'scalar'),'right');
};

export const address: Draw = (g,b) => {
  const a=on(b,'open',26), eq=on(b,'index',32);
  const block=on(b,'block',10), width=on(b,'width',10), lane=on(b,'lane',10);
  const tail=on(b,'guard',52), old=1-tail;
  code(g,'gelu.cu',194,116,30,P.lightCyan,a);
  code(g,'__global__ void gelu_kernel(float* in, float* out, int num_elements)',
    194,183,31,P.white,on(b,'entry')*(1-eq));
  term(g,'全局下标','Global index',1720,116,31,P.lightCyan,eq*old,'right');
  const equation='int i = blockIdx.x * blockDim.x + threadIdx.x;';
  code(g,equation,194,196,39,P.white,eq*old);
  for(const [token,v] of [['blockIdx.x',block*(1-width)],['blockDim.x',width*(1-lane)],
    ['threadIdx.x',lane]] as const){
    const x=194+equation.indexOf(token)*39*.602;
    beam(g,x,239,x+token.length*39*.602,239,P.gold,v*old);
  }
  code(g,'if (i < num_elements)',194,196,43,P.coral,tail);
  const L=204, W=500;
  const tags=['block 0','block 1','blockIdx.x = 2'];
  for(let k=0;k<3;k++){
    const x=L+k*W;
    g.glass([x,358,W-15,70],k===2?P.gold:P.blue,a);
    // Address starts land at physical block boundaries, not block midpoints.
    for(let j=1;j<16;j++)g.line([x+j*(W-15)/16,361,x+j*(W-15)/16,425],P.bg,1.4,a);
    code(g,tags[k],x+18,315,28,k===2?P.gold:P.lightCyan,eq*old);
  }
  code(g,'blockIdx.x = num_blocks - 1',1700,313,33,P.gold,tail,'right');
  const blocks=ease(span(b,'block','width'));
  bracket(g,L,mix(L,L+2*W-15,blocks),460,P.lightCyan,block*old);
  g.dot(mix(L,L+2*W-15,blocks),460,6,P.gold,block*old);
  math(g,'2 × 1024',L+W-8,510,35,P.lightCyan,width*old);
  code(g,'in',L-27,392,28,P.lightCyan,on(b,'args')*(1-eq),'right');
  code(g,'out',L-27,620,28,P.green,on(b,'args')*(1-eq),'right');
  // The magnifier starts at the first addresses of block 2 and pans to
  // the end of the final block. Both ends land on the actual enlarged strip.
  const lens=mix(L+2*W+2,L+3*W-29,tail);
  g.rect([lens,357,11,72],P.gold,2.4,eq,true);
  const bx=218, cell=187;
  const far=bx+8*cell-7;
  g.path([[lens,447],[lens,525],[bx,549],[bx,556]],P.gold,1.8,eq*.8,true);
  g.path([[lens+11,447],[lens+11,476],[far,549],[far,556]],P.gold,1.8,eq*.8,true);
  for(let j=0;j<8;j++){
    const x=bx+cell*j, chosen=j===5, valid=j<4;
    const baseA=a*old;
    g.glass([x,576,cell-7,88],chosen&&lane>.5?P.gold:P.blue,baseA);
    code(g,String(2048+j),x+(cell-7)/2,619,32,P.white,baseA*eq,'center');
    const pointers=on(b,'args')*(1-eq);
    beam(g,x+(cell-7)/2,449,x+(cell-7)/2,553,P.lightCyan,pointers,true);
    g.glass([x,576,cell-7,88],valid?P.green:P.coral,tail*(valid?1:.18));
    const label=j<4?'N−'+(4-j):j===4?'N':'N+'+(j-4);
    math(g,label,x+(cell-7)/2,619,35,valid?P.white:P.coral,tail);
    if(!valid){
      // A rejected lane never receives a store path.
      beam(g,x+55,729,x+73,747,P.coral,tail);
      beam(g,x+73,729,x+55,747,P.coral,tail);
    }else{
      beam(g,x+64,716,x+64,754,P.green,tail,true);
    }
  }
  const hi=bx+5*cell+(cell-7)/2;
  const walk=ease(span(b,'width','lane'));
  g.dot(mix(bx+(cell-7)/2,hi,walk),689,6,P.gold,width*(1-lane));
  beam(g,hi,716,hi,684,P.gold,lane*old,true,3);
  code(g,'threadIdx.x = 5',bx,771,30,P.gold,lane*old);
  math(g,'2 × 1024 + 5 = 2053',hi,771,42,P.gold,lane*old);
  const fence=bx+4*cell-4;
  beam(g,fence,559,fence,779,P.coral,tail,false,4);
  code(g,'num_elements',fence-27,783,26,P.coral,tail,'right');
  term(g,'尾块','Padded block',1705,796,29,P.coral,on(b,'tail'),'right');
};

// Verbatim tokens of the Stanford kernel, comments omitted and the expression
// line-wrapped. In particular, the original has repeated in[i] and unsuffixed
// constants; displaying a cleaned-up float kernel here would spoil shot 35.
const deviceSource=[
  '__global__ void gelu_kernel(',
  '    float* in, float* out, int num_elements) {',
  '    int i = blockIdx.x * blockDim.x + threadIdx.x;',
  '    if (i < num_elements) {',
  '        out[i] = 0.5 * in[i] * (1.0 +',
  '            tanh(0.79788456 * (in[i] +',
  '                 0.044715 * in[i] * in[i] * in[i])));',
  '    }',
  '}',
];

export const registerTrace: Draw = (g,b) => {
  const a=on(b,'open',26), rd=on(b,'read',12), reg=on(b,'reg',12), wr=on(b,'write',12);
  const paper:Bounds=[156,133,1039,616];
  g.paper(paper,a);
  code(g,'gelu.cu',199,196,38,P.bg,a);
  const lineY=(i:number)=>256+i*48;
  deviceSource.forEach((s,i)=>code(g,s,198,lineY(i),29,P.bg,a));
  const assign=on(b,'assign',17);
  beam(g,175,lineY(3)-13,175,lineY(3)+13,P.blue,on(b,'guard')*(1-assign),false,5);
  beam(g,175,lineY(4)-14,175,lineY(6)+14,P.orange,assign,false,5);
  g.text('CS336 Official gelu.cu',1156,710,20,'source',{font:'serif',color:P.bg,align:'right',a});
  const x=1, cube=x*x*x, scaled=cube*.044715, add=scaled+x, poly=add*.79788456, th=Math.tanh(poly);
  const ops: [string,string,number][]=[
    ['cube','x³',cube],['coeff','× 0.044715',scaled],['add','+ x',add],
    ['scale','× 0.79788456',poly],['tanh','tanh',th],['one','+ 1',1+th],
    ['half','× (0.5x)',tanhGelu(x)],
  ];
  const L=1251,R=1749;
  term(g,'寄存器','Registers',L,117,30,P.gold,a);
  g.glass([L,168,R-L,65],P.blue,a);
  code(g,'in[i]',L+25,200,29,P.white,a);
  math(g,'1.0000',R-25,200,32,P.lightCyan,rd,'right');
  beam(g,L+40,250,L+40,273,P.lightCyan,rd,true);
  g.glass([L,288,R-L,371],P.gold,a);
  code(g,'%f',L+26,319,24,P.gold,reg);
  for(const [j,[key,expr,value]] of ops.entries()){
    const y=359+j*46, active=on(b,key,8);
    const next=j+1<ops.length?on(b,ops[j+1][0],12):wr;
    g.dot(L+39,y,5.4,P.gold,Math.max(.18*a,active*(1-next*.5)));
    math(g,expr,L+70,y,30,P.white,emphasis(active)*a,'left');
    code(g,value.toFixed(4),R-26,y,26,P.gold,active,'right');
  }
  beam(g,L+40,677,L+40,701,P.green,wr,true);
  g.glass([L,716,R-L,63],P.green,a);
  code(g,'out[i]',L+25,748,29,P.white,a);
  math(g,tanhGelu(x).toFixed(4),R-25,748,32,P.white,wr,'right');
};
