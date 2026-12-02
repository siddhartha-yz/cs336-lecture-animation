import {P, arrow, between, bits, clamp, ease, focus, label, mix, node, on, packet, span, swap, term,
  type Draw, type Point, type Stage} from './ink';

const magnitude=[0,.5,1,1.5,2,3,4,6];
const fp4=(code:number)=>(code<8?1:-1)*magnitude[code%8];
const fmt=(v:number)=>v<0?'−'+(-v):v>0?'+'+v:'0';

// A linear axis, not equally spaced category marks. The 16 bit patterns
// map to 15 positions because +0 and −0 occupy the same real point.
export const fourBit:Draw=(g,b)=>{
  const domain=on(b,'domain',45), list=on(b,'list',45), unit=118,y=312;
  const X=(v:number)=>960+unit*v;
  term(g,'四位浮点','E2M1',198,118,43);
  label(g,'MXFP4 / NVFP4',1714,119,35,P.white,focus(on(b,'mx')),'right');
  g.line([X(-6)-42,y,X(6)+42,y],P.white,2.4,1,false,true);
  const p=[...magnitude.slice(1).reverse().map(v=>-v),...magnitude];
  const vals=on(b,'four',66);
  const pick=Math.min(15,Math.floor(16*between(b,'block','frontier')));
  for(const v of p){
    const raw=domain+list, a=Math.max(.25,Math.min(1,raw)+(1-domain)*(v===0?.45:0));
    const k=Math.abs(v),edge=k===6;
    const active=edge?(v<0?on(b,'neg'):on(b,'pos')):vals;
    const h=edge?24:14;
    g.line([X(v),y-h,X(v),y+h],P.gold,2.1,a*focus(active),false,true);
    g.dot(X(v),y,edge?9:6.7,P.gold,focus(active),true);
    const half=!Number.isInteger(v);
    label(g,fmt(v),X(v),half?y+60:y-65,edge?42:31,P.gold,a);
  }
  const block=on(b,'block',42), scale=on(b,'scale',35);
  const bx=277,dx=86,w=16*dx,Y=580;
  term(g,'微块','NVFP4',bx,459,38,P.white,focus(on(b,'nv')));
  node(g,1079,420,286,75,'E4M3  ·  8 bit',P.cyan,focus(scale),31);
  g.path([[1222,515],[1222,541],[bx+w-10,541]],P.cyan,2,focus(scale),true);
  g.path([[1222,541],[bx+10,541]],P.cyan,2,focus(scale),true);
  g.line([bx+10,541,bx+10,557],P.cyan,2,focus(scale));
  g.line([bx+w-10,541,bx+w-10,557],P.cyan,2,focus(scale));
  for(let i=0;i<16;i++){
    const x=bx+i*dx, c=i.toString(2).padStart(4,'0'),f=focus(block);
    for(let j=0;j<4;j++){
      const pos=x+j*17,ink=j===0?P.lightCyan:j===3?P.cyan:P.gold;
      if(c[j]==='1')g.data([pos,Y,15,53],ink,.91*f);
      else g.rect([pos,Y,15,53],ink,1.5,f,true);
    }
    if(i===pick&&block>0){
      g.rect([x-5,Y-8,78,69],P.white,1.7,block,true);
      g.dot(X(fp4(i)),y,12,P.white,block,true);
    }
  }
  span(g,bx,666,w-20,P.white,focus(block),true);
  label(g,'16 × 4 bit',bx+w/2,708,37,P.white,focus(block));
  label(g,'OCP MXFP4: 32 × E2M1 / E8M0',bx,803,27,P.lightCyan,scale,'left');
  const code=pick.toString(2).padStart(4,'0');
  label(g,code+' → '+(pick===8?'−0':fmt(fp4(pick))),1617,800,32,P.gold,block,'right');
};

function expert(g:Stage,x:number,y:number,w:number,ink:string,active:number){
  const n=7,m=3,h=71;
  for(let r=0;r<m;r++)for(let c=0;c<n;c++){
    const a=active*(.80+.18*((r*11+c*3)%7)/6);
    g.data([x+c*w/n,y+r*h/m,w/n-2,h/m-2],ink,a);
  }
}
export const sparsity:Draw=(g,b)=>{
  const sparse=on(b,'two',64), wash=on(b,'quality',62);
  const moe=on(b,'experts',50),routed=on(b,'route',50),dense=on(b,'dense',40);
  term(g,'权重稀疏','2:4 weights',205,139,38);
  const x=214,y=254,dx=39,dy=62;
  for(let r=0;r<5;r++)for(let j=0;j<3;j++){
    const bx=x+j*(4*dx+20), survivor=[0,1,3,2][(r+j)%4];
    for(let c=0;c<4;c++){
      const keep=c===survivor||c===(survivor+1+(r%2))%4,Y=y+r*dy,X=bx+c*dx;
      const alpha=(.83+.12*((r+c)%3)/2)*(1-.78*wash);
      g.rect([X,Y,dx-4,dy-10],P.axis,1.2,.72,true);
      g.data([X,Y,dx-4,dy-10],P.lightCyan,alpha*(keep?1:1-sparse));
    }
  }
  span(g,x,y+5*dy+14,4*dx-4,P.white,focus(sparse),true);
  label(g,'2 / 4',x+2*dx,y+5*dy+56,32,P.white,focus(sparse));
  label(g,'2× Peak',x+352,622,34,P.lightCyan,on(b,'peak')*(1-.78*wash));
  term(g,'专家路由','MoE routing',895,139,38,P.white,focus(moe));
  const lanesY=[279,433,587],inks=[P.cyan,P.purple,P.green],inputX=918,expertX=1465;
  // Routing changes order, not the arithmetic inside an expert: the very
  // same colored tokens leave the gate in contiguous, per-expert batches.
  const dest=[0,2,0,1,2,1,0,2],pos=(i:number)=>236+i*47;
  for(let k=0;k<3;k++){
    const Y=lanesY[k], c=inks[k];
    g.path([[1208,433],[1232,433],[1298,Y],[expertX-23,Y]],c,2,focus(moe),true);
    arrow(g,expertX-81,Y,expertX-23,Y,c,focus(moe));
    expert(g,expertX,Y-35,202,P.green,focus(dense));
    label(g,'E'+(k+1),expertX+239,Y,30,c,focus(moe));
  }
  node(g,1054,387,131,92,'gate',P.purple,focus(moe),34);
  const phase=between(b,'route','train');
  for(let i=0;i<dest.length;i++){
    const k=dest[i],Y=lanesY[k],t=clamp(phase*1.65-i*.082),c=inks[k], yy=pos(i);
    const parked=1323+29*dest.slice(0,i).filter(v=>v===k).length, a=focus(moe);
    if(t===0)g.dot(inputX,yy,7.5,c,a,true);
    else if(t<.40)packet(g,[[inputX,yy],[1026,433]],t/.40,c,a,7.5);
    else if(t>.48&&t<1)packet(g,[[1214,433],[1232,433],[1298,Y],[parked,Y]],(t-.48)/.52,c,a,7.5);
    else if(t===1)g.dot(parked,Y,7.5,c,a,true);
  }
  const edge=on(b,'edge'),train=on(b,'train'),ptq=on(b,'ptq');
  term(g,'部署','Deployment',212,775,30,P.white,edge);
  label(g,'BF16 train',665,775,36,P.white,edge);
  arrow(g,797,775,914,775,P.green,focus(train)*edge);
  label(g,'PTQ',1009,775,38,P.gold,focus(ptq)*edge);
  arrow(g,1100,775,1264,775,P.green,ptq);
  label(g,'Inference',1419,775,37,P.green,ptq);
};

// Two paths consume the same narrow operand. On the scalar path conversion
// remains explicit; on the matrix path the hardware consumes packed values.
function costs(g:Stage,b:Parameters<Draw>[1],a:number){
  const scalar=on(b,'scalar'),quant=on(b,'quant'),deq=on(b,'dequant'),cost=on(b,'cost');
  const mat=on(b,'heavy',40), tc=on(b,'tensor',40), narrow=on(b,'narrow',40);
  term(g,'标量','Scalar',207,135,39,P.white,a);
  term(g,'矩阵乘','Matmul',960,135,39,P.white,a);
  const gx=340,gy=395;
  g.line([gx-115,gy,gx+161,gy],P.axis,1.8,a,true,true);
  g.line([gx,gy+73,gx,gy-132],P.axis,1.8,a,true,true);
  g.path([[gx-111,gy],[gx,gy],[gx+124,gy-111]],P.lightCyan,4,a,true);
  label(g,'ReLU(x)',gx+20,510,38,P.lightCyan,a);
  g.dot(gx+88,gy-79,7,P.gold,focus(scalar)*a,true);
  node(g,571,233,202,88,'Quant',P.coral,focus(quant)*a,36);
  node(g,571,535,202,88,'Dequant',P.coral,focus(deq)*a,36);
  g.path([[456,311],[503,277],[548,277]],P.coral,2,quant*a,true);
  arrow(g,513,277,548,277,P.coral,quant*a);
  arrow(g,672,345,672,510,P.coral,deq*a);
  label(g,'Cast + cast back',467,716,33,P.coral,cost*a);
  term(g,'净减速','Net slowdown',468,787,27,P.white,cost*a,'center');
  const X=981,Y=276,n=6,d=31;
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){
    g.data([X+c*d,Y+r*d,d-3,d-3],r===2?P.gold:P.cyan,focus(mat)*a*(r===2?.96:.60));
    g.data([X+281+c*d,Y+r*d,d-3,d-3],c===3?P.gold:P.green,focus(mat)*a*(c===3?.96:.60));
  }
  label(g,'×',X+231,Y+n*d/2,55,P.white,a);
  label(g,'A',X+n*d/2,506,36,P.cyan,a);
  label(g,'B',X+281+n*d/2,506,36,P.green,a);
  node(g,1514,293,175,151,'Σ',P.gold,focus(tc)*a,65);
  arrow(g,1467,368,1490,368,P.gold,focus(tc)*a);
  label(g,'Tensor Core',1601,505,27,P.gold,focus(tc)*a);
  label(g,'BF16',977,623,29,P.white,narrow*a,'left');
  label(g,'FP8',977,705,29,P.white,narrow*a,'left');
  bits(g,1075,606,240,32,2,P.cyan,narrow*a);
  bits(g,1075,688,120,32,1,P.cyan,narrow*a);
  label(g,'Peak ×2',1510,621,37,P.gold,narrow*a);
  label(g,'HBM bytes / 2',1510,703,35,P.cyan,narrow*a);
}
function wall(g:Stage,b:Parameters<Draw>[1],a:number){
  const wall=on(b,'wall',38), burst=on(b,'burst',38);
  term(g,'访存','HBM',245,186,44,P.lightCyan,a);
  term(g,'内存墙','Memory wall',984,142,42,P.white,a,'center');
  term(g,'张量核','Tensor Core',1462,186,39,P.gold,a,'center');
  const wx=951,bar=64,cy=458,slit=59;
  for(let j=0;j<8;j++){
    const yy=j<4?211+j*47:cy+slit+(j-4)*47;
    g.data([wx,yy,bar,42],P.blue,(.78+.20*wall)*a);
  }
  const x=257,n=8,dx=63;
  for(let r=0;r<5;r++){
    const Y=271+r*93;
    for(let c=0;c<n;c++){
      const push=ease(between(b,'feed','wall'))*(112+r%2*10);
      g.data([x+c*dx+push,Y,43,39],P.cyan,(r===2?.98:.56)*a);
    }
  }
  const path:Point[]=[[866,cy+18],[1090,cy+18],[1249,cy+18]];
  arrow(g,1055,cy+18,1249,cy+18,P.lightCyan,a);
  packet(g,path,between(b,'memory','wall'),P.lightCyan,a,8);
  packet(g,path,between(b,'wall','burst'),P.lightCyan,a,8);
  for(let r=0;r<5;r++)for(let c=0;c<8;c++){
    const lit=(c<2&&r<2)||(c===2&&r===0&&burst>.55);
    const xx=1291+c*46,yy=321+r*59;
    if(lit)g.data([xx,yy,41,50],P.gold,.93*a);
    else g.rect([xx,yy,41,50],P.gold,1.8,.49*a,true);
  }
  span(g,1291,668,8*46-5,P.gold,a,true);
  label(g,'A @ B',1472,732,39,P.gold,a);
  label(g,'DRAM bursts',542,730,34,P.lightCyan,burst*a);
}
export const codesign:Draw=(g,b)=>{
  const t=on(b,'feed',75),[old,fresh]=swap(t);
  if(old>0)costs(g,b,old);
  if(fresh>0)wall(g,b,fresh);
};
