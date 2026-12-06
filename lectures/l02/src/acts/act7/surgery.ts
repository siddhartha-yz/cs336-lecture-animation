import type {Bounds} from '../../stage';
import {P,type Painter,type Pt,Stage,at,interval,part,clamp,ease,mix,trace,bezier,brace,label,formula,code,line} from './instruments';

export const macroSlot:Bounds=[691,356,206,268];
export const accumulation: Painter=(g,b)=>{
  const split=at(b,'k',42),named=at(b,'name'),feed=at(b,'forward',27),
    averaged=at(b,'scale'),hold=at(b,'skip'),add=at(b,'sum',14);
  label(g,'梯度累积 · Gradient accumulation',208,128,43,P.white,.23+.77*named);
  const f=b.frame,c=b.row.cues;
  // The first micro-batch is inspected in slow motion. Only after its memory
  // is freed do three more jobs use the SAME activation slot and grad buffer.
  const start=[c.forward,c.freed+30,c.sum+25,c.fixed+41];
  const release=[c.freed,c.sum+8,c.fixed+25,c.step-24];
  const load=start.map((t,i)=>ease((f-t)/(i?10:26)));
  const flush=release.map((t,i)=>ease((f-t)/(i?10:22)));
  const live=load.map((v,i)=>v*(1-flush[i]));
  const total=flush.reduce((s,n)=>s+n,0);
  const done=at(b,'step',17),clear=at(b,'zero',20),peak=at(b,'peak');
  formula(g,'B',215,244,58,P.orange,1-split);
  formula(g,'B = 4b',215,243,58,P.orange,split);
  label(g,'微批 · Micro-batch',213,738,31,P.white,split);
  const sx=218,sy=330,sw=285,sh=62;
  for(let i=0;i<4;i++){
    const yy=sy+i*(sh+14*split),a=.88*(1-.81*load[i]);
    g.data([sx,yy,sw,sh-1],P.orange,a);
    formula(g,'b',sx+sw/2,yy+sh/2,34,P.white,split*(1-load[i]),'center');
    const u=load[i];
    if(u>0&&u<1){
      const px=mix(sx+sw+4,678,u),py=mix(yy+sh/2,508,u);
      g.data([px-11,py-9,22,18],P.orange,.88*Math.sin(Math.PI*u));
    }
  }
  line(g,518,490,652,490,P.orange,split*.8,2,true);
  // Peak comparison is activation memory only, not total GPU memory.
  const [xx,topOfMacro,aw,full]=macroSlot,base=topOfMacro+full;
  g.rect([xx,base-full,aw,full],P.orange,1.6,.75,true,true);
  const mass=full*((1-split)+split*(live.reduce((s,n)=>s+n,0)/4));
  if(mass>.1)g.data([xx,base-mass,aw,mass],P.orange,.88);
  const top=base-full/4;
  line(g,xx-12,top,xx+aw+12,top,P.gold,split*.9,1.6,false,true);
  formula(g,'A(B)',xx+aw/2,304,38,P.orange,1,'center');
  formula(g,'A(B) / 4',xx+aw/2,669,39,P.gold,peak,'center');
  code(g,'loss / 4',xx+aw/2,751,28,P.lightCyan,averaged,'center');
  label(g,'激活峰值 · Peak',1002,228,29,P.orange,split);
  // The oscilloscope records all four forward/backward lifetimes.
  const x0=1010,dx=164,y0=379,amp=86;
  line(g,x0,y0,x0+4*dx+7,y0,P.axis,1,1.5,true);
  for(let i=0;i<4;i++){
    const x=x0+i*dx,reach=clamp((f-start[i])/(release[i]+20-start[i]));
    const wave:Pt[]=[[x,y0],[x+13,y0],[x+30,y0-amp],[x+106,y0-amp],[x+109,y0],[x+dx,y0]];
    trace(g,wave,reach,P.orange,split,3,5);
    label(g,String(i+1),x+dx/2,y0+26,24,P.white,split,'center');
  }
  label(g,'反向 · Backward',1005,477,28,P.lightCyan,feed);
  const left=1024,gy=560,gw=620;
  g.glass([left,gy,gw,72],P.green,.27+.73*hold);
  // These are parameter coordinates, not four concatenated micro-gradients.
  // All coordinates change together; the allocation's extent never changes.
  for(let j=0;j<8;j++){
    const cx=left+15+j*74;
    for(let z=0;z<4;z++){
      const a=.88*flush[z]*(1-clear)*(.65+.35*add);
      if(a>0)g.data([cx,gy+51-z*11,61,8],P.green,a);
    }
  }
  code(g,'.grad',left,523,35,P.green,hold);
  formula(g,'2P bytes',left+gw,521,32,P.green,at(b,'fixed'),'right');
  brace(g,left,left+gw,gy+96,P.green,hold,11);
  g.tex('\\frac{1}{4} \\sum_i \\nabla L_i',left,703,38,'formula',{color:P.white,a:averaged*(1-done),align:'left'});
  formula(g,Math.floor(total+1e-6)+' / 4',left+gw,703,44,P.green,hold*(1-done),'right');
  code(g,'step()',left,708,39,P.gold,done);
  code(g,'zero_grad()',left+gw,708,33,P.green,clear,'right');
  label(g,'等效整批 · One update',left,788,32,P.gold,at(b,'exact'));
};

// Both depth shots use one strip: inference changes which slot is live;
// checkpointing changes what each group of slots must keep.
const cells=8, left=505, pitch=150, wid=109;
function cellFrame(g:Stage,i:number,y:number,h:number,c:string,a:number){
  g.rect([left+i*pitch,y,wid,h],c,1.5,a,true);
}
export const lifetimes: Painter=(g,b)=>{
  const deep=at(b,'deep'),infer=at(b,'infer'),drop=at(b,'free'),train=at(b,'train'),keep=at(b,'hoard');
  label(g,'激活寿命 · Activation lifetime',211,119,43);
  label(g,'层 · Layer',left-36,193,27,P.white,1,'right');
  for(let i=0;i<cells;i++){
    const x=left+i*pitch;
    label(g,i===0?'1':i===1?'2':i===cells-1?'L':'',x+wid/2,193,29,P.white,1,'center');
    cellFrame(g,i,260,96,P.cyan,.32+.23*deep);
    cellFrame(g,i,497,129,P.orange,.32+.23*deep);
    if(i<cells-1){
      line(g,x+wid+5,308,x+pitch-6,308,P.axis,.82,1.5,true);
      line(g,x+wid+5,563,x+pitch-6,563,P.axis,.82,1.5,true);
    }
  }
  label(g,'推理 · Inference',211,281,35,P.lightCyan);
  label(g,'训练 · Training',211,521,35,P.orange);
  // Exactly one live cyan tensor, including the instant of hand-off.
  const first=interval(b,'two','free'),rest=interval(b,'free','constant');
  const pos=ease(first)+(cells-2)*ease(rest);
  g.data([left+pitch*pos+9,270,wid-18,75],P.lightCyan,.88*(.47+.53*infer));
  g.tex('O(1)',211,361,60,'formula',{color:P.lightCyan,a:at(b,'constant'),align:'left'});
  brace(g,left+pitch*pos,left+pitch*pos+wid,384,P.lightCyan,drop);
  // Training retains BOTH the affine output z and the nonlinear activation h.
  const n=cells*interval(b,'train','layers');
  for(let i=0;i<cells;i++){
    const a=ease(n-i);
    g.data([left+i*pitch+8,507,wid-16,47],P.coral,.88*a);
    g.data([left+i*pitch+8,567,wid-16,47],P.orange,.88*a);
  }
  formula(g,'z',left+wid/2,529,29,P.white,train,'center');
  formula(g,'h',left+wid/2,590,29,P.white,train,'center');
  g.tex('O(L)',211,606,60,'formula',{color:P.orange,a:at(b,'layers'),align:'left'});
  brace(g,left,left+pitch*7+wid,656,P.orange,train);
  const w=at(b,'weight'),x=at(b,'transpose');
  g.tex('\\nabla W_l =',665,767,52,'formula',{color:P.white,a:w,align:'right'});
  g.tex('h_{l-1}^\\top',781,767,54,'formula',{color:P.orange,a:x,align:'center'});
  g.tex('\\cdot\\; \\nabla z_l',865,767,52,'formula',{color:P.lightCyan,a:w,align:'left'});
  line(g,781,686,781,715,P.orange,x,2.4,true);
  label(g,'前向输入 · Saved input',1170,766,30,P.white,Math.max(x,keep));
};


const bx=[260,590,920],bw=256;
export const checkpoint: Painter=(g,b)=>{
  const wrap=at(b,'wrap'),edge=at(b,'edge'),drop=at(b,'drop',29),save=at(b,'save'),back=at(b,'back');
  label(g,'激活检查点 · Checkpointing',213,125,42);
  code(g,'torch.utils.checkpoint',216,212,35,P.lightCyan,wrap);
  const fill=interval(b,'fwd','edge'),clear=interval(b,'drop','attention');
  // The backward sweep visits blocks right-to-left. Inside the current one
  // the replay always goes left-to-right, starting at its own saved input.
  const reverse=interval(b,'replay','six')*3;
  bx.forEach((x,i)=>{
    const y=324, ix=x+47,iy=y+58;
    const progress=clamp(reverse-(2-i)),q=clamp((progress-.12)/.46);
    const active=part(progress,0,.14)*(1-part(progress,.72,1));
    g.rect([x,y,bw,188],P.lightCyan,2,.38+.62*wrap,true);
    g.tex(`F_${i+1}`,x+bw/2,y-27,36,'formula',{color:P.white,a:1,align:'center'});
    if(i<2)line(g,x+bw+5,y+92,bx[i+1]-8,y+92,P.lightCyan,.8,2,true);
    const lit=part(fill,i/5,(i+2.1)/5),lost=part(clear,i/6,(i+2)/6);
    const baseline=1-at(b,'fwd',24);
    const old=Math.max(baseline,lit)*(1-lost);
    for(let j=0;j<3;j++){
      const gx=ix+55*j,hh=[66,100,78][j];
      g.rect([gx,iy+82-hh,46,hh],P.orange,1.4,.22+.45*drop,true,true);
      g.data([gx,iy+82-hh,46,hh],P.orange,.88*Math.max(old,active*part(q,j/5,(j+2)/5)));
    }
    // A checkpoint occupies a narrow boundary, not every internal activation.
    g.data([x-7,y+13,16,164],P.gold,.88*edge);
    g.tex(`h_${i}`,x,y+232,34,'formula',{color:P.gold,a:save,align:'center'});
    const arc=bezier([x+3,y-4],[x+40,y-125],[x+210,y-125],[x+bw-10,y-4]);
    trace(g,arc,q,P.cyan,active,3.5,7);
  });
  line(g,1182,643,252,643,P.coral,.2+.6*back,2,true);
  if(back>0){
    const x=mix(1180,278,clamp(reverse/3));
    g.dot(x,643,8,P.coral,back,true);
  }
  label(g,'反向 · Backward',265,702,29,P.coral,back);
  label(g,'只存边界 · Boundaries',1169,701,31,P.gold,edge,'right');
  // A common scale makes the +2ND forward replay visibly 1/3 of 6ND.
  const xx=1326,bottom=676,unit=50;
  label(g,'算力 · FLOPs',xx,172,32,P.white);
  line(g,1292,bottom,1697,bottom,P.axis,1,1.7);
  g.data([xx,bottom-2*unit,118,2*unit],P.cyan,.88);
  g.data([xx,bottom-6*unit,118,4*unit],P.purple,.88);
  g.tex('6 N D',xx+59,bottom+55,38,'formula',{color:P.white,a:1,align:'center'});
  const comp=at(b,'six'),extra=at(b,'eight',28),xx2=1518;
  g.data([xx2,bottom-2*unit,118,2*unit],P.cyan,.88*comp);
  g.data([xx2,bottom-6*unit,118,4*unit],P.purple,.88*comp);
  if(extra>0)g.data([xx2,bottom-(6+2*extra)*unit,118,2*extra*unit],P.gold,.88*extra);
  g.tex('8 N D',xx2+59,bottom+55,38,'formula',{color:P.gold,a:extra,align:'center'});
  formula(g,'+33%',xx2+59,245,42,P.gold,at(b,'third'),'center');
  g.tex('A(\\text{ckpt}) \\le \\tfrac{1}{2} A(\\text{all})',263,787,37,'formula',{color:P.gold,a:at(b,'half'),align:'left'});
};
