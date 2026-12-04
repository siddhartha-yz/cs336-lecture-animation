import {P,Stage,type Scene,type Pt,type Bounds,beat,clamp,ease,mix,term,txt,line,path,solid,signal,phase,blendBox,tau} from './ink';

// The routing bank in the right tower opens into the *same* 64 cells in the next shot.
const tower=[1029,246,617,354] as const;
function ribbon(i:number):Bounds{
  const col=i%16,row=Math.floor(i/16);
  return [1063+col*12.7,296+row*14.8,9.7,10.6];
}
function sparseStack(g:Stage,a:number,fine:number,shared:number,gate:number,bank=true){
  g.glass([...tower],P.gold,a);
  for(let i=0;bank&&i<64;i++){
    const [x,y,w,h]=ribbon(i);
    solid(g,x,y,w,h,[2,9,17,25,35,45,52,61].includes(i)?P.gold:P.blue,a*(.44+.56*fine));
  }
  const sx=1067,sy=397;
  for(let i=0;i<2;i++)solid(g,sx+37*i,sy,25,50,P.green,a*(.46+.54*shared));
  const bp:Pt[]=[[sx+170,sy+25],[sx+73,sy+25]];
  path(g,bp,P.white,2,a*shared);g.dot(sx+170,sy+25,5,P.white,a*shared,true);
  for(let j=0;j<8;j++)solid(g,sx+j*23,538-[12,22,11,31,45,18,38,12][j],13,[12,22,11,31,45,18,38,12][j],j===4||j===6?P.gold:P.cyan,a*(.5+.5*gate));
  txt(g,'Fine-grained',1449,324,35,P.white,a);
  txt(g,'Shared experts',1449,422,35,P.white,a);
  txt(g,'Top-K gate',1449,516,35,P.white,a);
}
export const blueprint:Scene=(g,b)=>{
  const left=beat(b,'llama',38),right=beat(b,'deep',38);
  const a=.45+.55*left,d=.22+.78*right;
  term(g,'稠密标杆','Dense standard',233,151,41,P.lightCyan);
  txt(g,'Llama',233,213,44,P.white,a,'left','anchor');
  term(g,'稀疏母版','MoE standard',1029,151,41,P.gold);
  txt(g,'DeepSeekMoE / V3',1029,213,44,P.white,d,'left','anchor');
  g.glass([233,246,617,354],P.blue,a);
  const x=277;
  // RMS scaling preserves the component ratios; the adjacent small bank has unit RMS.
  for(let j=0;j<4;j++){
    const v=[18,36,23,51][j];
    solid(g,x+j*17,347-v,11,v,P.blue,a);
    solid(g,x+103+j*17,347-v*.62,11,v*.62,P.lightCyan,a);
  }
  txt(g,'/',x+83,328,29,P.white,a);
  // Two gated factors meet at a product, rather than at a decorative tower layer.
  path(g,[[x,403],[x+39,403],[x+66,426],[x+88,426]],P.lightCyan,2.4,a);
  path(g,[[x,447],[x+39,447],[x+66,426]],P.cyan,2.4,a);
  txt(g,'×',x+109,426,34,P.white,a);
  line(g,x+134,426,x+167,426,P.lightCyan,2.7,a);
  // A rotated query vector gives RoPE its actual geometric operation.
  const cx=x+83,cy=543,r=43,theta=mix(.3,1.04,beat(b,'rope',46));
  path(g,Array.from({length:25},(_,j)=>[cx+r*Math.cos(theta*j/24),cy-r*Math.sin(theta*j/24)] as Pt),P.lightCyan,2.2,a);
  g.line([cx,cy,cx+58,cy],P.blue,2.8,a,true,true);
  g.line([cx,cy,cx+58*Math.cos(theta),cy-58*Math.sin(theta)],P.lightCyan,2.8,a,true,true);
  for(const [i,s] of ['RMSNorm','SwiGLU','RoPE'].entries())
    txt(g,s,652,324+i*96,36,P.white,a*(.60+.40*beat(b,['norm','glu','rope'][i],24)));
  sparseStack(g,d,beat(b,'fine',32),beat(b,'shared',32),beat(b,'gate',32));
  const taps=[{x:676,id:'qwen',name:'Qwen 3.5'},{x:1117,id:'glm',name:'GLM-5'},{x:1570,id:'kimi',name:'Kimi'}];
  for(let i=0;i<taps.length;i++){
    const dest=taps[i],t=beat(b,dest.id,32);
    const route:Pt[]=[[1337,608],[1337,647],[dest.x,647],[dest.x,706]];
    path(g,route,P.green,2.8,t);signal(g,route,phase(b,dest.id,176),P.green,t,6);
    txt(g,dest.name,dest.x,754,38,P.white,t,'center','anchor');
  }
};
function matrix(i:number):Bounds{
  return [732+(i%8)*123,201+Math.floor(i/8)*59,99,38];
}
const winner=2;
export const collapse:Scene=(g,b)=>{
  const zoom=beat(b,'open',142,29),train=beat(b,'start',30),bad=beat(b,'collapse',142);
  const feedback=beat(b,'feedback',42);
  // Leave the previous tower as its cells move out; nothing underneath gets stretched.
  sparseStack(g,1-beat(b,'open',25),1,1,1,false);
  const live=beat(b,'field',36);
  const [wx,wy,ww,wh]=matrix(winner),cx=wx+ww/2,cy=wy+wh/2;
  term(g,'专家分工','Expert routing',182,196,41,P.white,zoom);
  txt(g,'64 FFNs',182,278,53,P.lightCyan,zoom,'left');
  for(let i=0;i<64;i++){
    const [x,y,w,h]=blendBox(ribbon(i),matrix(i),zoom);
    const flick=.68+.32*Math.sin(i*2.41+b.frame*.017+Math.max(0,b.frame-b.row.cues.start)*.020)**2;
    const rout=ease((b.frame-b.row.cues.collapse-Math.floor(i/8)*8)/72);
    const dim=i===winner?1:mix(flick,mix(.18,.085,rout),rout);
    solid(g,x,y,w,h,P.blue,mix(.92,.52+.48*live,zoom)*dim);
    if([2,9,17,25,35,45,52,61].includes(i))solid(g,x,y,w,h,P.gold,1-zoom);
    if(i===winner)solid(g,x,y,w,h,P.coral,bad);
  }
  const loss=beat(b,'loss',32);
  txt(g,'L',189,487,63,P.white,loss,'left');
  txt(g,'CE',251,515,25,P.white,loss);
  txt(g,'= −log p(y | x)',289,499,42,P.white,loss,'left');
  txt(g,'SGD',183,582,34,P.gold,beat(b,'sgd',30),'left','anchor');
  const drive:Pt[]=[[279,582],[547,582],[547,719],[1185,719],[1185,679]];
  path(g,drive,P.gold,2.6,loss);
  signal(g,drive,phase(b,'start',148),P.gold,train,8);
  // Flow vectors contract into E3. All trails share the same attractor but start
  // inside different expert rows; a spiral remains visible after the losers dim.
  if(bad>0){
    for(let j=0;j<9;j++){
      const [sx,sy,sw,sh]=matrix([56,58,61,63,47,39,29,24,17][j]);
      const dx=sx+sw/2-cx,dy=sy+sh/2-cy;
      const end=clamp((b.frame-b.row.cues.collapse-j*6)/128);
      const pts:Pt[]=Array.from({length:39},(_,k)=>{
        const t=k/38*end,fade=(1-t)**1.55,angle=j*.44+5.1*t;
        const swirl=Math.sin(t*Math.PI)*Math.min(94,Math.hypot(dx,dy)*.24);
        return [cx+dx*fade+swirl*Math.cos(angle),cy+dy*fade+swirl*Math.sin(angle)];
      });
      path(g,pts,P.coral,1.8+.25*(j%3),(.32+.13*(j%3))*bad);
      signal(g,pts,phase(b,'collapse',105,j/9),P.coral,bad,4.5);
    }
    const ring:Pt[]=Array.from({length:76},(_,k)=>{
      const t=k/75,r=mix(48,5,t),ang=t*tau*1.45+b.frame*.013;
      return [cx+r*Math.cos(ang),cy+.62*r*Math.sin(ang)];
    });
    path(g,ring,P.coral,3,bad);
    txt(g,'E3',cx,wy-44,36,P.coral,bad);
  }
  term(g,'路由坍塌','Routing collapse',182,357,34,P.coral,feedback,'left',feedback);
  // A final burst gets routed down all the already-converged paths at the Act VI handoff.
  const next=beat(b,'next',32);
  if(next>0){
    const t=phase(b,'next',142);
    const pts:Pt[]=[[1185,676],[1185,650],[cx,cy+27]];
    signal(g,pts,t,P.coral,next,6);
  }
};
