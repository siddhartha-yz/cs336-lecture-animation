import {Stage, Clock, P, clamp, ease, mix, on, between, swapOut, swapIn, txt, anchor, line, flow, curve, dimFrom, tail, type XY} from './ink';

interface Node {p:XY; w:number; h:number; labels:readonly [string,string]; col:string}
interface Blueprint {
  turn:number; pre:number; modern:number; signal:number; alpha:number;
}
// Route a wire to the actual sockets; neither the wire nor its travelling signal
// shines through the label of a module (including while Norm changes position).
function wire(g:Stage,p:XY,q:XY,parts:Node[],color:string,st:number,a:number){
  let spans:[number,number][]=[[0,1]];
  for(const n of parts){
    let enter=0,leave=1;
    for(const dim of [0,1] as const){
      const d=q[dim]-p[dim], s=dim===0?n.w:n.h;
      const lo=n.p[dim]-s/2-1,hi=n.p[dim]+s/2+1;
      if(Math.abs(d)<.0001){if(p[dim]<lo||p[dim]>hi){leave=-1;break;}}
      else{
        const t0=(lo-p[dim])/d,t1=(hi-p[dim])/d;
        enter=Math.max(enter,Math.min(t0,t1));leave=Math.min(leave,Math.max(t0,t1));
      }
    }
    if(leave<=enter)continue;
    spans=spans.flatMap(([s,e])=>[[s,Math.min(e,enter)],[Math.max(s,leave),e]] as [number,number][]).filter(([s,e])=>e>s);
  }
  for(const [s,e] of spans)line(g,mix(p[0],q[0],s),mix(p[1],q[1],s),mix(p[0],q[0],e),mix(p[1],q[1],e),color,st,a);
}
function blueprint(g:Stage,o:Blueprint){
  const {turn,pre,modern,alpha:a}=o;
  const theta=turn*Math.PI/2,dx=Math.sin(theta),dy=-Math.cos(theta);
  const cx=mix(438,960,turn),cy=mix(460,446,turn),len=mix(540,1400,turn),side=mix(157,162,turn);
  const p=(u:number,v:number):XY=>[cx+(u-.5)*len*dx+v*side*(-dy),cy+(u-.5)*len*dy+v*side*dx];
  const parts:Node[]=[];
  const branch=(base:number,sgn:number,labels:Node['labels'],col:string)=>{
    const post=base+.402, preU=base+.079;
    // Lift beyond the branch before moving sideways; the travelling norm never passes through the mixer.
    let u:number,v:number;
    if(pre<.31){u=post;v=mix(0,1.57,ease(pre/.31));}
    else if(pre<.77){u=mix(post,preU,ease((pre-.31)/.46));v=1.57;}
    else{u=preU;v=mix(1.57,1,ease((pre-.77)/.23));}
    parts.push({p:p(u,v*sgn),w:mix(151,172,turn),h:54,labels:['LayerNorm','RMSNorm'],col:P.cyan});
    parts.push({p:p(base+.222,sgn),w:mix(151,172,turn),h:54,labels,col});
  };
  branch(.059,-1,['Attention','GQA'],P.gold);
  branch(.529,1,['FFN','SwiGLU'],P.green);
  const branches:[[number,number],number][]=[[[.059,.365],-1],[[.529,.838],1]];
  for(const [[start,end],s] of branches){
    const pts:XY[]=[p(start,0),p(start,s),p(end,s),p(end,0)];
    for(let i=0;i<3;i++)wire(g,pts[i],pts[i+1],parts,P.lightCyan,2.6,a);
    g.dot(...p(start,0),5,P.white,a,true);
  }
  // Extend the horizontal outlet, keeping both branch taps clear of the Post-LN boxes.
  const outlet=1+.034*turn, tip=p(outlet,0);
  wire(g,p(0,0),tip,parts,P.white,4.7,a);
  const l=p(outlet-.012,-.038),r=p(outlet-.012,.038);
  g.path([l,tip,r],P.white,3.2,a,true);
  // Addition remains on the trunk whether normalization is post- or pre-residual.
  for(const u of [.365,.838]){
    const [x,y]=p(u,0);
    g.dot(x,y,13,P.white,a,true);g.dot(x,y,10.6,P.bg,a);
    line(g,x-6,y,x+6,y,P.white,1.7,a);line(g,x,y-6,x,y+6,P.white,1.7,a);
  }
  if(o.signal>=0&&o.signal<1){
    const [sx,sy]=p(o.signal,0);
    if(!parts.some(n=>Math.abs(n.p[0]-sx)<n.w/2+5&&Math.abs(n.p[1]-sy)<n.h/2+5))
      g.dot(sx,sy,6,P.gold,a,true);
  }
  for(const n of parts){
    g.glass([n.p[0]-n.w/2,n.p[1]-n.h/2,n.w,n.h],n.col,a);
    txt(g,n.labels[0],...n.p,30,P.white,a*swapOut(modern));
    txt(g,n.labels[1],...n.p,30,P.white,a*swapIn(modern));
  }
  const start=p(0,0);
  txt(g,'x',start[0]-dx*26,start[1]-dy*28,31,P.white,a,'center','formula');
  txt(g,'y',tip[0]+dx*26,tip[1]+dy*28,31,P.white,a,'center','formula');
}

const tips:XY[]=[[1384,220],[1562,460],[1384,703]];
const hues=[P.cyan,P.gold,P.green];
const names=[['泛化','Generalization'],['速度','GPU speed'],['稳定','Stability']];
const edits=[
  ['swiglu','⅔ SwiGLU',0,201],['rope','RoPE',0,260],['wd','WD × Cooldown',0,319],
  ['speed','RMSNorm',1,386],['bias','No bias',1,437],['gqa','GQA',1,488],['hybrid','3 : 1 Hybrid',1,539],
  ['norms','Outer norms',2,611],['zloss','Z-Loss',2,665],['qknorm','QK-Norm',2,719],
] as const;
function triad(g:Stage,weights:number[],a:number){
  for(let i=0;i<3;i++){
    const t=tips[i],v=tips[(i+1)%3],ink=hues[i],hot=weights[i];
    line(g,...t,...v,P.white,1.8,.34*a);
    g.dot(...t,12,ink,a*(.4+.6*hot),true);
    txt(g,names[i][1],t[0]+27,t[1]-10,32,ink,a*(.5+.5*hot),'left');
    txt(g,names[i][0],t[0]+28,t[1]+30,25,P.white,a*(.4+.6*hot),'left');
  }
}
export function synthesis(g:Stage,b:Clock){
  const yr=on(b,'year',40), modern=on(b,'modern',45), reveal=on(b,'pillars',35);
  const a=[on(b,'swiglu'),on(b,'speed'),on(b,'norms')];
  txt(g,'2017',245,113,46,P.white,1,'left');
  txt(g,'→  2026',364,113,46,P.lightCyan,modern,'left');
  dimFrom(g,0,tail(b));
  blueprint(g,{turn:0,pre:between(b,'trunk','pillars'),modern:reveal,signal:between(b,'year','trunk'),alpha:1});
  triad(g,a,.56+.44*yr);
  const extras=g.items.length;
  const compare=1-on(b,'swiglu',28);
  txt(g,'LN(x + F(x))',935,462,42,P.white,compare*swapOut(reveal),'center','formula');
  txt(g,'x + F(N(x))',935,462,42,P.lightCyan,compare*swapIn(reveal),'center','formula');
  for(const [cue,s,group,y] of edits){
    const active=on(b,cue,23), col=hues[group],p:XY=[1090,y],v=tips[group];
    const pts=curve(p,v);
    g.path(pts,col,1.8,active*.72,true);
    g.dot(...p,3.5,col,active,true);
    txt(g,s,1064,y,32,P.white,active,'right');
    const t=clamp((b.frame-b.row.cues[cue])/44);
    if(t>0&&t<1)flow(g,pts,t,col,1,5);
  }
  dimFrom(g,extras,tail(b));
}

// Three operating constraints recalled by the narrator, drawn as mechanisms rather than headline copy.
function signatures(g:Stage,b:Clock,a:number){
  const x=[496,960,1424], y=742;
  for(let k=0;k<3;k++){
    const c=[P.gold,P.green,P.lightCyan][k],hot=on(b,['roof','spike','cache'][k],16);
    const u=(.22+.78*hot)*a,xx=x[k];
    if(k===0){
      g.path([[xx-92,y+21],[xx-25,y-34],[xx+92,y-34]],c,3,u,true);
      g.dot(xx+33,y-34,6,c,u,true);
    }else if(k===1){
      g.path([[xx-93,y+17],[xx-59,y+8],[xx-30,y+16],[xx-9,y+12],[xx+4,y-45],[xx+17,y+13],[xx+48,y+8],[xx+88,y+15]],c,3,u,true);
    }else for(let i=0;i<8;i++){
      g.data([xx-85+i*22,y-21,19,15],P.blue,u);
      g.data([xx-85+i*22,y-1,19,15],c,u);
    }
    txt(g,['Roofline','Gradient spike','KV cache'][k],xx,y+56,28,c,u);
  }
}
export function closing(g:Stage,b:Clock){
  const turn=on(b,'focus',164), historical=on(b,'craft',54);
  const shift=between(b,'slide','settled'), settled=on(b,'settled',37);
  const breathe=between(b,'breathe','black');
  // story.ts freezes this pose in the final 90f window. Finish the dissolve on the narration clock.
  const a=1-between(b,'intuition','black');
  if(breathe>0)g.camera(1+.03*breathe,0,0,[960,444]);
  triad(g,[1,1,1],(1-turn)*a);
  blueprint(g,{turn,pre:1-historical+historical*shift,modern:1-historical+historical*settled,
    signal:between(b,'settled','build'),alpha:a});
  signatures(g,b,on(b,'roof',24)*(1-on(b,'decade',45))*a);
  txt(g,'2017  /  Post-LN',960,128,38,P.white,historical*(1-on(b,'slide'))*a);
  anchor(g,'一步移位','Pre-norm',960,128,42,settled*(1-on(b,'build',45))*a,'center',P.cyan);
  txt(g,'CS336 Assignment 1',960,740,38,P.white,on(b,'assignment',24)*a);
  anchor(g,'从零构建','Build from scratch',960,804,32,on(b,'build',26)*a,'center',P.lightCyan);
}
