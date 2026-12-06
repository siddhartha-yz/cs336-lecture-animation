import {Clock, Stage, P, mix, ease, u, heads, anchor, mono, math, arrow, code,
  under, brace, cell, outline, elbow, type Pt, arriving, departing} from './ink';

const gx=389,gy=242,dx=75,dy=65,stripX=327,sw=72;
function headGrid(g:Stage,a:number,focus=0){
  for(let h=0;h<2;h++){
    mono(g,'h = '+h,gx-28,gy+h*dy+27,25,heads[h],a,'right');
    for(let d=0;d<4;d++){
      if(!h)mono(g,String(d),gx+(d+.5)*dx,gy-28,24,P.white,a);
      cell(g,gx+d*dx,gy+h*dy,dx-3,dy-4,heads[h],String(d),a*(1-(h?.58:0)*focus),28);
    }
  }
  mono(g,'d',gx-29,gy-28,26,P.white,a,'right');
}
function strip(g:Stage,j:number,cy:number,a:number,extent=1){
  for(let n=0;n<8;n++){
    const h=j?n%2:Math.floor(n/4),d=j?Math.floor(n/2):n%4;
    const x=stripX+n*sw+(j?5*Math.floor(n/2):12*Math.floor(n/4));
    outline(g,x,cy,sw-3,55,heads[h],a*.65);
    const lit=ease((8.65*extent-n)/.65);
    cell(g,x,cy,sw-3,55,heads[h],String(d),a*lit,26);
  }
}
const fork=(g:Stage,cy:number,a:number,dash:boolean,col:string)=>{
  const pts:Pt[]=[[gx+2*dx,gy+2*dy+7],[gx+2*dx,396],[255,396],[255,cy+27],[stripX-15,cy+27]];
  elbow(g,pts,col,a,dash);
};
const stripY=[505,693];
function costQuestion(g:Stage,py:number,parse:number,gpu:number,a=1){
  anchor(g,'字符串解析开销','Runtime overhead?',1048,119,py*a);
  mono(g,'Python',1069,261,27,P.purple,(.18+.82*py)*a,'left');
  const k=code(g,'p = rearrange(x, pattern)',1070,337,36,(.22+.78*py)*a);
  const t=k('pattern');under(g,t.l,t.r,370,P.purple,parse*a,parse);
  mono(g,'"... h d -> ... (h d)"',1074,427,29,P.white,parse*a,'left');
  arrow(g,1569,466,1569,586,P.gold,parse*a,true);
  math(g,'Δt ?',1461,538,53,P.gold,parse*a, 'center','question');
  // A single GPU execution interval with unknown duration, not a benchmark.
  anchor(g,'核函数速度','GPU kernel time?',1068,631,gpu*a,P.white,28);
  g.glass([1070,678,534,63],P.green,(.18+.82*gpu)*a);
  mono(g,'matmul',1337,709,30,P.white,(.18+.82*gpu)*a);
  brace(g,1070,1604,757,10,P.green,gpu*a);
  g.tex('t_0',1070,795,29,'formula',{color:P.white,a:gpu*a,align:'center'});
  g.tex('t_1',1604,795,29,'formula',{color:P.white,a:gpu*a,align:'center'});
}
export function ask(g:Stage,b:Clock){
  const grid=u(b,'flatten'),rows=u(b,'row',37),cols=u(b,'col',37),q=u(b,'ambiguity');
  anchor(g,'展平顺序','Row vs column major?',227,119);
  headGrid(g,.50+.50*grid);
  for(let j=0;j<2;j++){
    const a=j?cols:rows,cy=stripY[j];
    fork(g,cy,.18+.82*a,true,P.white);
    math(g,j?'Column-major?':'Row-major?',stripX,cy-40,35,P.white,.22+.78*a,'left','question');
    strip(g,j,cy,.18+.82*a,a);
  }
  math(g,'?',813,323,79,P.gold,q);
  costQuestion(g,u(b,'second'),u(b,'string'),u(b,'gpu'));
}

export function answer(g:Stage,b:Clock){
  const first=u(b,'order',42),row=u(b,'row',100),head1=u(b,'head1',48),inter=u(b,'interleave',80);
  const second=u(b,'second',42),cache=u(b,'cache',30),native=u(b,'native',39),gpu=u(b,'matmul',38);
  const done=u(b,'penalty',24);
  // Start on precisely the held question. Neither memory strip is erased when
  // its answer is disclosed; the illuminated addresses walk over that strip.
  anchor(g,'展平顺序','Row vs column major?',227,119,departing(first));
  anchor(g,'字典序','Left-to-right order',227,119,arriving(first));
  headGrid(g,1-.62*second,row*(1-head1));
  math(g,'?',813,323,79,P.gold,departing(first));
  for(let j=0;j<2;j++){
    const on=j?inter:row,cy=stripY[j];
    fork(g,cy,1-first,true,P.white);
    fork(g,cy,first*(.18+.82*on),false,j?P.gold:P.green);
    math(g,j?'Column-major?':'Row-major?',stripX,cy-40,35,P.white,departing(on),'left','question');
    mono(g,j?'(hidden1 heads)':'(heads hidden1)',stripX,cy-43,32,j?P.gold:P.lightCyan,arriving(on),'left');
    strip(g,j,cy,1-.78*first);
    strip(g,j,cy,first,j?inter:(.5*row+.5*head1));
  }
  costQuestion(g,1,1,1,departing(second));
  anchor(g,'配方缓存','Recipe cache',1047,119,arriving(second));
  mono(g,'pattern',1056,259,32,P.white,arriving(second),'left');
  arrow(g,1217,259,1326,259,P.purple,arriving(second));
  g.glass([1342,224,294,69],P.purple,cache);
  mono(g,'recipe cache',1489,258,28,P.white,cache);
  elbow(g,[[1489,295],[1489,344],[1373,344]],P.purple,cache);
  mono(g,'view / permute',1350,344,31,P.white,native,'right');
  g.line([1029,437,1674,437],P.axis,1.5,arriving(second),false,true);
  math(g,'GPU',1060,492,35,P.green,native,'left','anchor');
  // These are execution routes, not measured throughput bars. Both calls reach
  // the SAME matmul on the same operands; view/permute are metadata operations.
  for(let i=0;i<2;i++){
    const y=570+i*91;
    mono(g,i?'einops.einsum':'PyTorch matmul',1056,y,26,P.white,native,'left');
    const start=1297,stop=1496;
    g.line([start,y,stop,y],P.axis,1.7,native,false,true);
    g.line([start,y,mix(start,stop,gpu),y],i?P.green:P.lightCyan,4,gpu,false,true);
  }
  g.path([[1496,570],[1510,570],[1510,661],[1496,661]],P.white,2.5,gpu,true);
  arrow(g,1510,616,1546,616,P.white,gpu);
  for(let r=0;r<3;r++)for(let c=0;c<3;c++)
    g.data([1561+c*36,562+r*36,33,33],P.green,gpu);
  mono(g,'cuBLAS matmul',1512,720,28,P.green,gpu);
  anchor(g,'同一核函数','Same GPU kernel',1158,797,done,P.white,31);
}

export function synthesis(g:Stage,b:Clock){
  const left=u(b,'left',40),right=u(b,'right',68),clean=u(b,'names',70);
  const chain=u(b,'act6',50),derive=u(b,'differentiate',50),six=u(b,'six',26);
  const xx=203-39*clean,rx=939-18*clean;
  const a=(.76+.24*left)*(1-.82*clean);
  anchor(g,'位置下标','Positional indices',xx,147,a);
  anchor(g,'命名代数','Clean tensor algebra',rx,147,.50+.5*right);
  const old=[
    'p = x.view(B, S, H, D)',
    'p = p.transpose(1, 2)',
    'p = p @ w',
    'p = p.transpose(1, 2).contiguous()',
    'y = p.view(B, S, H * D)',
  ];
  old.forEach((v,i)=>{
    const y=262+i*64,line=code(g,v,xx,y,28,a);
    if(i===1||i===3){const t=line(i===1?'1, 2':'contiguous()');under(g,t.l,t.r,y+24,P.coral,a*left);}
  });
  const neu=[
    'p = rearrange(x, "... (h i) -> ... h i", h=2)',
    'p = einsum(p, w, "... i, i j -> ... j")',
    'y = rearrange(p, "... h j -> ... (h j)")',
  ];
  const hits=['(h i)','i, i','(h j)'],inks=[P.lightCyan,P.purple,P.green];
  neu.forEach((v,i)=>{
    const y=263+i*119,line=code(g,v,rx,y,29,.35+.65*right);
    const t=line(hits[i]);under(g,t.l,t.r,y+27,inks[i],right,right);
  });
  // Both code columns produce the same eight projected features.
  for(let side=0;side<2;side++){
    const sx=side?rx:xx,sy=624,ca=side?.35+.65*right:a;
    for(let k=0;k<8;k++){
      const x=sx+k*64;
      g.data([x,sy,61,45],P.green,ca);
      g.line([x,sy-5,x+61,sy-5],heads[Math.floor(k/4)],2.4,ca);
    }
    mono(g,'(B, S, H*D)',sx+251,708,25,P.white,ca*(1-chain));
  }
  elbow(g,[[rx+8*64+13,645],[1648,645],[1648,708],[1564,708]],P.gold,chain);
  anchor(g,'链式法则','Act VI',1026,765,chain,P.gold,32);
  g.tex('\\frac{\\partial L}{\\partial h_1} \\qquad \\frac{\\partial L}{\\partial W_2}',1482,762,32,'formula',{color:P.white,a:derive,align:'center'});
  g.tex('6 N D',1482,832,44,'formula',{color:P.gold,a:six,align:'center'});
}
