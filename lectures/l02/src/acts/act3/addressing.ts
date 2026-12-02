import {Clock,Stage,P,clamp,ease,mix,type Pt,type View,slot,matrix,code,term,math,
  fader,between,at,arrive,trace,curve,brace} from './apparatus';

const left=176, pitch=98, stripY=680;
const sixteen=Array.from({length:16},(_,i)=>i);
const four:View={rows:4,cols:4,sr:4,sc:1,offset:0};
const flatX=(i:number)=>left+(i+.5)*pitch;

function plane(i:number,groups:number):Pt{
  // 4×4 → two 2×4 slices → four 2×2 slices, on the page, never in perspective.
  const cols=groups===4?2:4,rows=groups===1?4:2;
  const per=rows*cols,block=Math.floor(i/per),inside=i%per;
  const gap=36,whole=groups*cols*63+(groups-1)*gap;
  return [1222-whole/2+block*(cols*63+gap)+(inside%cols)*63,
    326-rows*60/2+Math.floor(inside/cols)*60];
}
export function anatomy(g:Stage,b:Clock){
  const titleOut=fader(b,'chapterExit',24),a=1-titleOut;
  const three=fader(b,'threeD',35),fourD=fader(b,'fourD',35),unfold=fader(b,'header',48);
  const flat=fader(b,'flat',39),head=fader(b,'header',32),ptr=fader(b,'pointer',26);
  // An embedded four-second chapter opening: no extra silence or frames.
  term(g,'第三幕 · ACT III',left,196,32,P.gold,a);
  term(g,'张量底层解剖',left,298,78,P.white,a);
  math(g,'Under the Hood of Tensors',left,389,40,P.lightCyan,a,'left');
  const intro=1-fader(b,'header',22);
  term(g,'逻辑网格 · Logical grid',left,255,43,P.lightCyan,titleOut*intro);
  const shapes=['(4, 4)','(2, 2, 4)','(2, 2, 2, 2)'];
  const treatments=[1-three,three*(1-fourD),fourD];
  shapes.forEach((s,i)=>code(g,'shape = '+s,left,329,40,P.white,titleOut*intro*treatments[i]));
  for(const i of sixteen){
    const p=plane(i,1),q=plane(i,2),r=plane(i,4);
    const x=mix(mix(mix(p[0],q[0],three),r[0],fourD),p[0],unfold);
    const y=mix(mix(mix(p[1],q[1],three),r[1],fourD),p[1],unfold);
    slot(g,[x,y,60,57],i,P.blue,1,false,32);
  }
  term(g,'逻辑视图 · Tensor view',1222,125,29,P.lightCyan,head,'center');

  // The physical strip has 64 BYTES, grouped by four; strides next shot are in ELEMENTS.
  const y=stripY,h=59;
  for(const i of sixteen){
    const alpha=i===0?1:mix(.18,1,ease((flat*1.48-i*.028)));
    g.data([left+pitch*i,y,pitch,h],P.blue,alpha);
    for(let k=1;k<4;k++)g.line([left+pitch*(i+k/4),y,left+pitch*(i+k/4),y+h],P.white,1,alpha*.76);
    if(i%4===0)math(g,String(i*4),left+pitch*i,y+h+34,25,P.white,alpha);
  }
  brace(g,left,stripY-19,pitch,P.gold,1-flat);
  math(g,'4 B',flatX(0),stripY-56,31,P.gold,1-flat);
  term(g,'字节地址 · Byte address',left,823,27,P.lightCyan,fader(b,'bytes'));
  code(g,'untyped_storage()',left+16*pitch,808,33,P.white,fader(b,'storage'), 'right');

  if(head>0){
    g.glass([left,153,484,319],P.lightCyan,head);
    const meta=fader(b,'metadata',22);
    code(g,'Tensor',left+28,193,31,P.white,head);
    const names=['shape','dtype','device','offset','stride'];
    const vals=['(4, 4)','float32','cpu','0','(4, 1)'];
    names.forEach((n,i)=>{
      const s=head*mix(.22,1,ease((meta*1.55-i*.12)));
      code(g,n,left+29,251+43*i,27,P.white,s);
      code(g,vals[i],left+450,251+43*i,27,P.white,s,'right');
    });
    g.dot(left+11,473,7,P.gold,ptr);
    trace(g,[[left+11,476],[left+11,stripY-5]],ptr,P.gold,ptr,3,7);
    code(g,'data_ptr()',left+38,554,31,P.gold,ptr);
    term(g,'首地址 · Base pointer',left+38,599,25,P.white,ptr);
  }
}

export function strides(g:Stage,b:Clock){
  const row=fader(b,'down',24),col=fader(b,'right',22);
  const target=fader(b,'target',22),sum=fader(b,'sum',22),hit=fader(b,'indexSix',18);
  const showRow=at(b,'fourElements'),showCol=at(b,'oneElement'),lookup=at(b,'target');
  const active=at(b,'indexSix')?6:lookup?4:showCol?5:showRow?4:0;
  const focus=at(b,'down');
  term(g,'步长寻址 · Stride arithmetic',750,145,42,P.lightCyan);
  math(g,'r · stride(0) + c · stride(1)',750,253,54,P.white,1-sum,'left');
  math(g,'1 × 4 + 2 × 1',750,253,61,P.white,sum,'left');
  math(g,'= 6',1193,253,69,P.gold,hit,'left');
  code(g,'stride(0) = 4',750,356,36,P.gold,fader(b,'rowStride',18));
  code(g,'stride(1) = 1',750,419,36,P.green,fader(b,'colStride',18));
  code(g,'x[1, 2]',1450,383,37,P.white,target);

  matrix(g,four,sixteen,435,314,78,69,1,(k)=>({
    color:k===active&&focus?(active===0||active===4?P.gold:P.green):P.blue,
    solid:k===active&&focus,alpha:!focus||k===active?1:.20,
  }),37);
  const gx=435-2*78,gy=314-2*69;
  trace(g,[[gx-17,gy+34],[gx-44,gy+34],[gx-44,gy+103],[gx-17,gy+103]],row,P.gold,row,3);
  trace(g,[[gx+39,gy-9],[gx+39,gy-32],[gx+(lookup?195:117),gy-32],[gx+(lookup?195:117),gy-9]],col,P.green,col,3);
  g.rect([gx+156,gy+69,78,69],P.green,3,fader(b,'targetColumn',16));
  code(g,'x',gx,125,32);
  math(g,'(4, 4)',gx+58,125,30,P.lightCyan,1,'left');

  const rail=fader(b,'flatOrder',32);
  sixteen.forEach(i=>{
    const lit=focus&&i===active;
    const rowBase=(lookup&&i===4)||lit&&(i===0||i===4);
    slot(g,[left+i*pitch,stripY,pitch,62],i,rowBase?P.gold:lit?P.green:P.blue,
      mix(.20,1,rail)*(!focus||lit||rowBase||i===0?1:.20),true,36);
  });
  const arc=(start:number,end:number,height:number,u:number,color:string,a:number)=>{
    const p:Pt=[flatX(start),stripY-7],q:Pt=[flatX(end),stripY-7];
    trace(g,curve(p,[(p[0]+q[0])/2,stripY-2*height],q),u,color,a,4,6);
  };
  // First demonstrate one column stride; the final lookup takes two such strides.
  arc(0,4,103,arrive(b,'fourElements',40),P.gold,row);
  arc(4,5,55,arrive(b,'oneElement',28),P.green,col*(1-target));
  arc(4,6,83,ease(between(b,'plusTwo','indexSix')),P.green,target);
  term(g,'元素下标 · Element index',left,807,29,P.lightCyan,rail);
  math(g,'0 → 4',flatX(2),533,34,P.gold,row);
  math(g,'4 → 6',flatX(5),556,32,P.green,hit);
}
