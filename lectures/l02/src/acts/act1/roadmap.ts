import {type Painter, Stage, mix, clamp, on, part, ink, term, line, trace, P} from './marks';

const treadColors=[P.cyan,P.lightCyan,P.green,P.gold,P.orange,P.purple];
const titles=[
  ['浮点','FP32 → NVFP4'],['存储','Storage & strides'],['轴','jaxtyping & einops'],
  ['算力','FLOPs & roofline'],['求导','Autograd & 6ND'],['显存手术','AdamW memory surgery']
];
function bits(g: Stage,x:number,y:number,w:number,n:number,a:number) {
  for(let i=0;i<n;i++){
    const cell=w/n;
    g.data([x+i*cell,y,cell-1.3,24],i===0?P.white:i<(n===32?9:3)?P.gold:P.cyan,.88*a);
  }
}
function inlay(g:Stage,i:number,y:number,a:number,detail:number){
  const x=i===5?1353:1195;
  if(i===0){
    bits(g,x,y-12,239,32,a);
    ink(g,'→',1455,y,29,P.white,a,'center');
    bits(g,1480,y-12,96,4,a*detail);
  } else if(i===1){
    for(let j=0;j<8;j++){
      g.rect([x+j*31,y-15,30,30],P.lightCyan,1.3,a,true);
      if(j===6)g.data([x+j*31,y-15,30,30],P.lightCyan,a*.88);
      ink(g,''+j,x+j*31+15,y,20,j===6?P.bg:P.white,a,'center');
    }
    ink(g,'(4, 1)',1490,y,26,P.white,a);
  } else if(i===2){
    ink(g,'s (h d)  →  h s d',x,y,32,P.white,a);
  } else if(i===3){
    trace(g,[[x,y+22],[x+56,y-20],[x+174,y-20]],1,P.gold,a,3);
    line(g,x,y+22,x+180,y+22,P.axis,a,1.4);
    ink(g,'MFU',x+211,y,29,P.gold,a);
  } else if(i===4){
    ink(g,'2ND + 4ND',x,y,32,P.white,a);
  } else {
    let pos=x;
    [P.cyan,P.green,P.purple,P.magenta].forEach((c,j)=>{
      const w=j<2?33:66;
      g.data([pos,y-14,w,28],c,.87*a);pos+=w;
    });
    ink(g,'+ A',pos+18,y,28,P.orange,a);
  }
}
export const roadmap: Painter = (g,b) => {
  const fold=part(on(b,'open',95),.22,1), labelIn=part(fold,.72,1);
  // The bottom edge of the code viewport becomes the first physical tread.
  const x0=226,r=1694,yBottom=791,h=75,pitch=98;
  if(fold<1){
    const x=mix(249,x0,fold),y=mix(195,yBottom-h,fold);
    g.glass([x,y,mix(1422,r-x0,fold),mix(514,h,fold)],P.blue,1-part(fold,.75,1));
    // Fade letters out before the nonuniform fold moves their container.
    monoFile(g,1-part(fold,0,.14));
  }
  term(g,'自底向上','Bottom-up stack',x0,120,37,P.white,labelIn);
  const keys=['bits','storage','axes','roofline','autograd','adamw'];
  const land=on(b,'base',43);
  if(land>0)g.camera(1+.10*land,0,-8*land,[960,755]);
  const levels=keys.map((k,i)=>on(b,k,i===5?26:43));
  for(let i=0;i<6;i++){
    const x=x0+105*i, y=yBottom-h-i*pitch, c=treadColors[i];
    const p=levels[i],s=i===0?labelIn:p;
    const a=i===0?1:mix(1,.24,land);
    // Outline of the load-bearing stair. Unreached treads have no future labels.
    const faint=.19*labelIn*(1-p);
    line(g,x,y+h,r,y+h,c,faint,1.5);
    if(i<5)line(g,x+105,y,x+105,y-pitch+h,c,labelIn*.42,2);
    if(s<=0)continue;
    const width=(r-x)*s;
    g.glass([x,y,width,h],c,a*s);
    const labelA=a*part(s,.59,1);
    term(g,titles[i][0],titles[i][1],x+25,y+h/2,30,P.white,labelA);
    const detail=i===0?on(b,'nvfp4',25):1;
    inlay(g,i,y+h/2,labelA,detail);
  }
  // A short downward return fixes attention on the bit field that opens Act 2.
  const follow=levels.reduce((s,p)=>s+p,0)-levels[0];
  const position=mix(follow,0,land);
  const px=x0+105*position-25,py=yBottom-h/2-pitch*position;
  g.path([[px-23,py-9],[px-11,py],[px-23,py+9]],P.gold,3,labelIn,true);
};
function monoFile(g: Stage, a: number) {
  g.text('lecture_02.py',289,248,36,'sample',{color:P.white,font:'mono',align:'left',a});
}
