import {type Painter,Stage,at,block,bracket,during,ease,exchange,mix,P,pulse,source,term,txt} from './ink';
import {zbH2} from './schedule';

const left=755,right=1655,mid=(left+right)/2;
// An upstream gate and the two candidate ops have the same coordinates across the question/reveal join.
function upstream(g:Stage,cy:number,blocked:number,lit:number) {
  const x=258,w=295;
  g.glass([x,cy-65,w,130],P.cyan,mix(.42,1,lit));
  txt(g,'Stage p − 1',x+w/2,cy,39);
  term(g,'上游','Upstream',x+w/2,cy-105,27,1,'center');
  g.line([left-16,cy,x+w+24,cy],P.coral,2.3,blocked,false,true,true);
  for(const dx of [-6,6])g.line([637+dx,cy-25,637+dx,cy+25],P.coral,4,blocked);
}
function relativeWork(g:Stage,a:number,ratio:number) {
  const x=758,w=278,Y=237,h=60,X=x+w+52;
  block(g,[x,Y,w,h],'Forward',P.cyan,a,31);
  block(g,[X,Y,2*w,h],'Backward',P.orange,a,31);
  bracket(g,X,X+2*w,Y+h+23,P.orange,ratio*a,-8);
  txt(g,'2× FLOPs',X+w,Y+h+55,24,P.orange,a*ratio);
}
function unknowns(g:Stage,Y:number,a:number,open:number,settled=1) {
  const [solid,halves]=exchange(open);
  g.glass([left,Y,right-left,147],P.orange,a);
  txt(g,'Backward',mid,Y+73,47,P.white,a*solid*settled);
  for(let k=0;k<2;k++){
    const x=left+26+k*443;
    g.rect([x,Y+22,405,103],P.gold,2.2,a*open,true,true);
    txt(g,'Op '+(k+1)+' = ?',x+202.5,Y+73,41,P.gold,a*halves*settled);
  }
}
export const question:Painter=(g,b)=>{
  const two=at(b,'twice',42),inspect=during(b,'inspect','focus'),open=at(b,'two',54);
  term(g,'反向传播','Backward pass',255,112,39);
  txt(g,'Y = X W',1654,112,45,P.gold,inspect,'right');
  const flight=Math.sin(Math.PI*inspect)**2;
  relativeWork(g,1,two*(1-flight));
  const measure=during(b,'backward','inspect'),edge=758+278+52;
  g.line([edge,216,edge+556*measure,216],P.orange,2.5,ease(measure/.06)*(1-inspect),false,true);
  const Y=450;
  upstream(g,Y+73,.7+.3*at(b,'critical',34),0);
  // Optical expansion of the long brick into a cutaway, not a second guessed answer.
  g.rect([mix(edge,left,inspect),mix(237,Y,inspect),mix(556,right-left,inspect),mix(60,147,inspect)],
    P.orange,2.5,flight,true);
  g.path([[1090,321],[1090,385],[left+12,Y-15]],P.orange,1.6,.68*inspect);
  g.path([[1643,321],[1643,385],[right-12,Y-15]],P.orange,1.6,.68*inspect);
  unknowns(g,Y,inspect,open,ease((inspect-.93)/.07));
  term(g,'关键路径','Critical path?',mid,701,34,at(b,'critical',38),'center',P.gold);
  // The shared compositor exclusively owns the post-speech timer.
};

export const reveal:Painter=(g,b)=>{
  const split=at(b,'split',106),yc=mix(523,427,split),Y=yc-73;
  const blue=at(b,'B',44),gold=at(b,'W',44),input=at(b,'focus',34),leaf=at(b,'leaf',42);
  const turn=at(b,'insight',58),[was,now]=exchange(turn);
  const [oldStencil,newStencil]=exchange(split);
  term(g,'反向传播','Backward pass',255,112,39,was);
  term(g,'反向拆解','Split backward',255,112,39,now);
  txt(g,'Y = X W',1654,112,45,P.gold,1,'right');
  relativeWork(g,oldStencil,1);
  upstream(g,yc,1-input,input);
  // On receipt of dX the previous rank can start its own B immediately.
  // Its dependency continues downward; the local dW branch instead ends at the optimizer.
  const prevX=405;
  g.line([prevX,yc+82,prevX,624],P.cyan,3,input,true,true);
  block(g,[prevX-139,646,278,83],'B(p − 1)',P.cyan,input,34);
  unknowns(g,Y,1-split,1,oldStencil);
  g.line([mid,Y+9,mid,Y+9+129*turn],P.gold,2.6,turn*(1-split));
  const branches=[{x:left,c:P.cyan,t:'B',f:'dX = dY · Wᵀ',on:blue},
    {x:mid+30*split,c:P.gold,t:'W',f:'dW = Xᵀ · dY',on:gold}];
  for(const [j,n] of branches.entries()){
    const w=mix(450,420,split),x=n.x,alpha=split*(.30+.70*n.on);
    const [ask,answer]=exchange(n.on);
    g.glass([x,Y,w,146],n.c,alpha);
    txt(g,n.t,x+w/2,Y+32,31,n.c,split*answer);
    txt(g,n.f,x+w/2,Y+98,39,P.white,split*answer);
    txt(g,'?',x+w/2,yc,43,P.gold,newStencil*ask);
    const X=x+w/2;
    g.path([[mid,246],[X,246],[X,Y-24]],P.lightCyan,2,newStencil*(.45+.45*n.on),true);
    g.line([X,Y-43,X,Y-19],P.lightCyan,2,newStencil,true);
    if(j===0){
      g.line([x-16,yc,578,yc],P.cyan,4,input,true,true);
      pulse(g,[[x-16,yc],[578,yc]],during(b,'focus','W'),P.cyan,1,9);
      term(g,'关键路径','Critical path',x+w/2,Y+206,27,input,'center',P.lightCyan);
    }else{
      g.line([X,Y+158,X,626],P.gold,3,at(b,'weight',46),true,true);
      g.glass([X-167,646,334,83],P.gold,.88*leaf);
      term(g,'叶子节点','Local leaf',X,687,27,leaf,'center');
      txt(g,'Optimizer step',X,773,26,P.gold,at(b,'update',30));
    }
  }
  txt(g,'dY',mid,207,42,P.lightCyan,newStencil);
  source(g,'Qi et al., 2024',1655,831,at(b,'insight',46));
};

export const gapFilling:Painter=(g,b)=>{
  const x0=335,dx=41.4,Y=(r:number)=>253+109*r,h=48;
  const next=during(b,'urgent','returns'),pool=at(b,'defer',60),placement=during(b,'place','filled');
  term(g,'零气泡调度','Zero-bubble schedule',254,112,39);
  txt(g,'ZB-H2',1663,112,37,P.lightCyan,1,'right');
  for(let r=0;r<4;r++){
    txt(g,'GPU '+r,x0-29,Y(r)+h/2,25,P.white,1,'right');
    g.line([x0,Y(r)+h+13,x0+27*dx,Y(r)+h+13],P.axis,1,1,false,true);
  }
  let inReserve=0;
  for(const e of zbH2){
    const x=x0+e.t*dx+1.5,y=Y(e.r),ww=dx-3;
    if(e.op==='W'){
      g.rect([x,y,ww,h],P.gold,1,.27);
      const delay=.47*e.t/26+.13*e.r/3;
      const fall=ease((placement-delay)/.36),offset=40*(1-fall);
      inReserve+=1-fall;
      // Each unplaced tile hovers only above its own slot. Its rank and microbatch never change.
      g.data([x,y-offset,ww,h],P.gold,pool*(.82+.18*fall));
      txt(g,String(e.i+1),x+ww/2,y-offset+h/2,21,P.bg,pool);
    }else {
      const urgent=ease(4*next-(3-e.r));
      const a=e.op==='F'?.54:e.i===0?.24+.76*urgent:.26+.61*at(b,'returns',80);
      g.data([x,y,ww,h],e.op==='F'?P.blue:P.cyan,a);
      txt(g,String(e.i+1),x+ww/2,y+h/2,21,P.white,a);
    }
  }
  // A stage's useful window is staggered: the first diagonal cannot execute W before any F.
  // Show its cold-start fringe unchanged. The gauge counts the 32 legal W slots inside the schedule.
  const done=at(b,'filled',50);
  const gx=1584,base=633,gh=297;
  g.rect([gx-21,base-gh,42,gh],P.gold,1.5,.75,true);
  if(inReserve>0)g.data([gx-17,base-gh*inReserve/32,34,gh*inReserve/32],P.gold,.90);
  txt(g,'W',gx,278,41,P.gold);
  const [queue,bubble]=exchange(done);
  txt(g,inReserve.toFixed(0),gx,710,48,P.gold,queue);
  txt(g,'≈ 0%',gx,710,48,P.green,bubble);
  term(g,'稳态气泡','Steady bubble',gx,769,22,done,'center',P.green);
  const items=[['F',P.blue],['B',P.cyan],['W',P.gold]] as const;
  items.forEach(([s,c],i)=>{
    const x=x0+i*124;
    g.data([x,738,27,21],c,.9);
    txt(g,s,x+52,748,27,c,1,'left');
  });
  txt(g,'t(F) = t(B) = t(W)',1081,749,29,P.white);
  source(g,'Qi et al., 2024',1655,832);
};
