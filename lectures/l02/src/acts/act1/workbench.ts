import {type Painter, Stage, clamp, mix, on, between, part, ink, term, mono, line, trace, P} from './marks';

const seats=[[215,388],[740,328],[1265,268]], seatW=443, seatH=262;
const seatColors=[P.cyan,P.gold,P.green];
const concepts=[['底层机制','Mechanics'],['算账本能','Mindset'],['资源直觉','Intuitions']];

// Indexed cells rather than icons: advance one row (+4), then two columns (+2).
function strideProbe(g:Stage,x:number,y:number,a:number,t:number){
  const cell=31;
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){
    const n=r*4+c,sel=n===(t<.33?0:t<.67?4:t<.86?5:6);
    if(sel)g.data([x+c*cell,y+r*cell,cell-2,cell-2],P.lightCyan,a*.91);
    else g.rect([x+c*cell,y+r*cell,cell-2,cell-2],P.cyan,1.2,a*.70);
    ink(g,''+n,x+(c+.45)*cell,y+(r+.47)*cell,20,sel?P.bg:P.white,a,'center');
  }
  mono(g,'stride',x+156,y+40,23,P.white,a);
  ink(g,'(4, 1)',x+156,y+84,38,P.lightCyan,a);
}
function roofProbe(g:Stage,x:number,y:number,a:number,t:number){
  const w=320,h=100;
  g.line([x,y,x,y-h-20],P.axis,1.6,a,true,true);
  g.line([x,y,x+w+25,y],P.axis,1.6,a,true,true);
  trace(g,[[x,y],[x+125,y-h],[x+w,y-h]],1,P.green,a,3);
  const dx=22+t*(w-44),dy=Math.min(dx/125,1)*h;
  line(g,x+dx,y,x+dx,y-dy,P.gold,a*.7,1.2,true); g.dot(x+dx,y-dy,6.5,P.gold,a,true);
  ink(g,'FLOPs/byte',x+w,y+24,22,P.white,a,'right');
}
export const mechanics: Painter = (g,b) => {
  const intro=on(b,'open',55), arch=on(b,'architecture',27), trans=on(b,'transfer',28);
  const mech=on(b,'mechanics',22), mind=on(b,'mindset',23), intu=on(b,'intuition',24);
  const levels=[mech,mind,intu];
  term(g,'跨尺度','100% scale-transferable',215,141,38,P.white,trans);
  const bookA=arch*(1-trans);
  g.rect([1259,92,448,62],P.axis,1.4,arch*mix(1,.30,trans));
  ink(g,'Lecture 3  ·  Architecture',1483,123,27,P.white,arch*mix(.94,.18,trans),'center');
  const books=['Assignment 1','J. Thickstun','The Illustrated Transformer'],keys=['assignment','notes','illustrated'];
  books.forEach((s,i)=>ink(g,s,1128,180+i*31,23,P.white,bookA*on(b,keys[i],14)));
  const run=between(b,'open','mechanics');
  for(let i=0;i<3;i++){
    const [x,y]=seats[i],u=levels[i];
    const a=mix(i===0?.80:.40,1,Math.max(u,trans*.72))*intro;
    g.glass([x,y,seatW,seatH],seatColors[i],a);
    term(g,concepts[i][0],concepts[i][1],x+26,y+39,28,P.white,a);
    if(i===0)strideProbe(g,x+28,y+83,a,clamp(run*.65+.35*between(b,'mechanics','mindset')));
    if(i===1){
      mono(g,'y = x @ w',x+29,y+98,28,P.white,a);
      ink(g,'work',x+29,y+163,24,P.white,a);
      ink(g,'2 B D K',x+135,y+163,32,P.gold,a);
      ink(g,'out',x+29,y+215,24,P.white,a);
      ink(g,'B K · sizeof(dtype)',x+135,y+215,25,P.lightCyan,a);
    }
    if(i===2)roofProbe(g,x+32,y+204,a,Math.max(.23*run,between(b,'intuition','flops')));
    if(i<2){
      const Y=y+seatH-37, next=seats[i+1];
      g.path([[x+seatW,Y],[x+seatW+41,Y],[x+seatW+41,next[1]+seatH-37],[next[0],next[1]+seatH-37]],
        seatColors[i],2.2,a*.8,true);
    }
  }
  const label=on(b,'transfer',30);
  ink(g,'(1, 2) → 1 × 4 + 2 × 1 = 6',217,713,28,P.lightCyan,mech*label);
};

const excerpt=[
  [72,'total_flops = 6 * 70e9 * 15e12'], [72,'    # @inspect total_flops'],
  [116,'x = torch.zeros(4, 8)'], [118,'assert x.numel() == 4 * 8'],
  [119,'assert x.element_size() == 4'], [120,'assert get_memory_usage(x) == 4 * 8 * 4'],
  [237,'y = x[0]'], [239,'assert same_storage(x, y)'],
  [497,'loss.backward()'], [501,'assert torch.equal(w.grad, torch.tensor([1, 2, 3]))'],
  [770,'g2 += torch.square(grad)']
] as const;
function check(g:Stage,x:number,y:number,a:number){
  trace(g,[[x,y],[x+9,y+10],[x+27,y-13]],a,P.green,a,3.7);
}
export const executable: Painter = (g,b) => {
  const zoom=part(on(b,'open',101),.17,1), inkIn=part(zoom,.52,1), a=inkIn;
  const x=mix(seats[1][0],249,zoom),y=mix(seats[1][1],195,zoom);
  const w=mix(seatW,1422,zoom),h=mix(seatH,514,zoom);
  g.glass([x,y,w,h],P.gold,1-zoom);
  g.glass([x,y,w,h],P.blue,zoom);
  term(g,'算账本能','Mindset',x+26,y+39,28,P.white,1-part(zoom,0,.27));
  mono(g,'lecture_02.py',289,248,36,P.white,inkIn);
  term(g,'可执行代码课','Executable lecture',1625,249,25,P.lightCyan,a,'right');
  line(g,250,298,1669,298,P.blue,a,1.4);
  const view=1205;
  line(g,view,322,view,680,P.blue,a,1.4);
  const bytes=on(b,'tensor',35), ptr=on(b,'pointer',29), grad=on(b,'gradient',29),
    opt=on(b,'adagrad',30), checks=on(b,'assertions',25), probe=on(b,'probe',24);
  // Line numbers keep the excerpts honest when the execution cursor skips a function.
  const center=1+4*bytes+2*ptr+2*grad+opt;
  const cursorY=475;
  excerpt.forEach(([ln,s],i)=>{
    const py=cursorY+(i-center)*57;
    const mask=clamp((py-320)/36)*clamp((678-py)/36);
    const near=clamp(1-Math.abs(i-center));
    if(mask<=0)return;
    const alpha=a*mask*(1-checks);
    if(near>0)line(g,274,py-18,274,py+18,P.gold,near*alpha,4,false,false);
    if(ln!==excerpt[i-1]?.[0])mono(g,String(ln),334,py,22,P.lightCyan,alpha*.8,'right');
    mono(g,s,355,py,25,i===1?P.gold:P.white,alpha*(.56+.44*near));
  });
  const work=on(b,'file',24);
  ink(g,'total_flops',1234,356,25,P.white,a*work);
  ink(g,'6.30 × 10²⁴',1234,407,46,P.gold,a*work);
  ink(g,'FLOPs',1493,414,24,P.gold,a*work);
  line(g,1235,454,1625,454,P.axis,work*a,1);
  ink(g,'get_memory_usage(x)',1234,500,24,P.white,bytes*a);
  ink(g,'128 B',1234,557,51,P.green,bytes*a);
  check(g,1478,552,bytes*a);
  const aliases=ptr*(1-grad);
  mono(g,'same_storage(x, y)',1234,625,23,P.white,aliases*a);
  check(g,1576,625,aliases*a);
  mono(g,'w.grad = [1, 2, 3]',1234,625,23,P.white,grad*(1-opt)*a);
  mono(g,'state["g2"]',1234,625,24,P.white,opt*(1-checks)*a);
  // Keep both executed source locations aligned with their witnesses as a
  // debugger would. These are source lines, not a second pass through Python.
  const pin=checks*a;
  mono(g,'72',334,391,22,P.lightCyan,pin,'right');
  mono(g,'total_flops = 6 * 70e9 * 15e12',355,391,28,P.white,pin);
  mono(g,'# @inspect total_flops',355,435,23,P.gold,probe*pin);
  mono(g,'120',334,550,22,P.lightCyan,pin,'right');
  mono(g,'assert get_memory_usage(x) == 4 * 8 * 4',355,550,26,P.white,pin);
  const counted=on(b,'arithmetic',52);
  for(let j=0;j<32;j++){
    const bx=356+(j%8)*21, by=593+Math.floor(j/8)*15;
    g.rect([bx,by,20,14],P.green,1,pin*.70);
    const lit=clamp(counted*32-j);
    if(lit>0)g.data([bx,by,20,14],P.green,.87*pin*lit);
  }
  ink(g,'32 × 4 B',563,624,29,P.white,counted*pin);
  // The two retained witnesses are a measured byte count and an inspected FLOP value.
  term(g,'实时断言','Live assertions',249,770,28,P.green,checks);
  ink(g,'@inspect',1668,770,32,P.gold,probe,'right');
};
