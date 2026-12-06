import {type Scene, type Bounds, P, ranks, mix, ease, on, span, arrive, depart,
  math, code, term, heading, matrix, widthBrace, wire, packet, geluPlot} from './matrices';

export const hiddenWidth: Scene = (g,b) => {
  heading(g,b,'切分隐藏宽度','Tensor parallelism');
  const turn = span(b,'rotate','width'), copy = span(b,'share','size');
  const cut = span(b,'slice','weight'), work = on(b,'cooperate',80);

  // The three axes stay fixed while the blade turns from batch rows to width.
  const cx=873, cy=371;
  wire(g,cx-92,cy,cx+102,cy,P.lightCyan);
  wire(g,cx,cy+88,cx,cy-104,P.green);
  wire(g,cx,cy,cx-75,cy+72,P.purple);
  math(g,'width',cx+95,cy+36,26,P.lightCyan,.46+.54*on(b,'width'));
  math(g,'batch',cx,cy-140,26,P.green);
  math(g,'depth',cx-92,cy+103,26,P.purple);
  const angle = turn * Math.PI/2;
  const dx=57*Math.cos(angle), dy=57*Math.sin(angle);
  g.line([cx-dx,cy-dy,cx+dx,cy+dy],P.orange,5,1);
  wire(g,cx+8,cy,cx+102,cy,P.lightCyan,on(b,'width',24));
  g.dot(cx,cy,5,P.white);

  math(g,'X',422,259,49);
  matrix(g,[222,339,400,60],P.blue,8,4);
  widthBrace(g,222,622,424,P.lightCyan);
  math(g,'128 × 1024',422,464,36,P.lightCyan);
  term(g,'共享输入','Shared input',422,526,30,on(b,'share'));
  g.rect([215,333,414,72],P.gold,2,on(b,'batch')*(1-on(b,'rotate')));

  const x=1194, y=220, side=304;
  math(g,'W',x+side/2,170,46);
  matrix(g,[x,y,side,side],P.blue,8,8,.46+.38*on(b,'large',48));
  ranks.forEach((ink,r)=>{
    matrix(g,[x+r*side/4,y,side/4,side],ink,2,8,cut);
    if (r>0) g.line([x+r*side/4,y-9,x+r*side/4,y-9+(side+9)*cut],P.orange,3.5,cut);
  });
  math(g,'1024 × 1024',x+side/2,557,32,P.lightCyan);

  // Each device receives an identical X. Only its weight slice changes colour.
  const bus=on(b,'share',36)*(1-.64*work), busY=595;
  g.path([[199,369],[159,369],[159,busY],[1456,busY]],P.lightCyan,2,bus,true);
  ranks.forEach((ink,r)=>{
    const left=189+397*r, mid=left+165, top=662, inputX=mid-89;
    wire(g,inputX,busY,inputX,top-18,P.lightCyan,bus);
    packet(g,159,busY,inputX,busY,span(b,'share','copies'),P.lightCyan);
    packet(g,inputX,busY,inputX,top-18,span(b,'copies','size'),P.lightCyan);
    g.glass([left,top,330,126],ink,mix(.22,.9,work));
    math(g,'GPU '+r,mid,632,29,P.white,.85);
    const h=mix(6,24,copy);
    matrix(g,[inputX-44,top+62-h/2,88,h],P.blue,4,2,on(b,'examples'));
    math(g,'×',mid-15,top+62,30,P.white,cut);
    matrix(g,[mid+16,top+24,20,76],ink,1,4,cut);
    wire(g,mid+55,top+62,mid+81,top+62,ink,work);
    matrix(g,[mid+102,top+51,41,22],ink,2,1,on(b,'product',25));
  });
};

export const columnShards: Scene = (g,b) => {
  heading(g,b,'列分片','Column-wise TP');
  const x=250, y=278, side=360;
  const divide=span(b,'divide','world'), send=span(b,'cut','ribbons');
  const allocated=on(b,'allocate',55), whole=depart(on(b,'divide',52));
  code(g,'tensor_parallelism_main',1715,109,26,.8,'right',P.lightCyan);
  code(g,'params[i]    i = 0, 1, 2, 3',1235,174,24,on(b,'layers'));
  math(g,'W',x+side/2,203,48);
  g.rect([x,y,side,side],P.lightCyan,2,1,true);
  for (let i=1; i<8; i++) {
    const d=i*side/8;
    g.line([x+d,y,x+d,y+side],P.axis,1.5,.75);
    g.line([x,y+d,x+side,y+d],P.axis,1.5,.75);
  }
  g.path([[x-15,y],[x-28,y],[x-28,y+side],[x-15,y+side]],P.lightCyan,2,1,true);
  math(g,'1024',x-49,y+side/2,29,P.lightCyan,1,'right');
  widthBrace(g,x,x+side,y+26+side,P.lightCyan);
  math(g,'1024',x+side/2,y+side+65,31,P.lightCyan);
  ranks.forEach((ink,r)=>{
    const dst=781+240*r;
    g.glass([dst,276,188,368],ink,.28+.48*allocated);
    math(g,'GPU '+r,dst+94,229,32);
    const a=mix(.68,1,divide);
    const block:Bounds=[mix(x+side*r/4,dst+65,send),mix(y,316,send),
      mix(side/4,58,send),mix(side,232,send)];
    matrix(g,block,ink,2,8,a);
    math(g,'W['+r+']',dst+94,594,32,P.white,on(b,'ribbons'));
    math(g,'1024 × 256',dst+94,686,27,ink,on(b,'width')*on(b,'ribbons'));
    if (r>0) g.line([x+r*side/4,y-5,x+r*side/4,y-5+(side+10)*divide],P.orange,3,divide);
  });
  math(g,'X : 128 × 1024',960,800,44,P.lightCyan,on(b,'inputSize')*whole);
  const formula=arrive(on(b,'divide',52)),value=on(b,'localDim',18);
  code(g,'local_num_dim',533,799,33,formula);
  math(g,'= 1024 / 4',835,800,44,P.white,formula);
  math(g,'= 256',1057,800,44,P.gold,value);
  math(g,'|W[r]| / |W| = 1/4',1490,800,36,P.green,on(b,'quarter'));
};

export const localGelu: Scene = (g,b) => {
  heading(g,b,'局部矩阵乘法','Local matmul');
  const rank=on(b,'rank'), result=on(b,'output',64), activation=on(b,'gelu',72);
  code(g,'lecture_08.py  328–329',1727,112,25,.87,'right',P.lightCyan);
  math(g,'X',390,211,44);
  matrix(g,[198,341,384,48],P.blue,8,2);
  math(g,'128 × 1024',390,450,32,P.lightCyan,on(b,'data'));
  math(g,'×',672,366,55);
  // Context columns stay in place as rank zero's local matrix is selected.
  ranks.forEach((ink,r)=>matrix(g,[805+54*r,257,51,216],ink,1,6,r===0?1:mix(.66,.18,rank)));
  math(g,'W[0]',912,211,44);
  math(g,'1024 × 256',912,525,32,P.cyan,on(b,'weights'));
  const contract=span(b,'inner','output'), focus=on(b,'inner')*(1-result);
  const kx=mix(198,582,contract), ky=mix(257,473,contract);
  g.line([kx,331,kx,399],P.gold,3.2,focus);
  g.line([798,ky,863,ky],P.gold,3.2,focus);
  math(g,'=',1126,366,55);
  g.rect([1243,309,224,112],P.cyan,1.8,.58,true,true);
  matrix(g,[1243,309,224*result,112],P.cyan,4,2,result);
  math(g,'Z[0]',1355,211,44);
  math(g,'128 × 256',1355,466,32,P.cyan,on(b,'narrow'));
  code(g,'x = x @ params[i]',387,539,26,on(b,'multiply'));
  code(g,'x = F.gelu(x)',1355,539,26,activation);
  term(g,'逐元素','Elementwise GELU',206,624,32,activation,'left');
  math(g,'0 B',1650,629,51,P.green,on(b,'zero',18));
  const transfer=span(b,'element','independent');
  ranks.forEach((ink,r)=>{
    const left=207+394*r, a=.26+.74*activation;
    g.glass([left,674,310,122],ink,a);
    math(g,'GPU '+r,left+66,734,28,P.white,a);
    geluPlot(g,left+135,765,137,63,ease(transfer*1.25-r*.08),ink,a);
  });
};
