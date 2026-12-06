import {Stage,Clock,P,beat,travel,ramp,clamp,ease,mix,cycle,light,tail,fadeExcept,text,formula,block,plus,packet,pointAt,samples,type Pt} from './ink';

// Below the fork, up the computation, back through +. All four placement
// experiments use these physical sockets; only the gate changes address.
export const R={bottom:732,split:664,entry:588,op:485,outlet:390,join:325,post:238,top:162};
export const branchOffset=300;
export type Gate={x:number;y:number;label:string;ink:string;a:number;width?:number};
type Hole={x:number;y:number;w:number;h:number};
function wire(g:Stage,p:Pt,q:Pt,holes:Hole[],color:string,st:number,a:number,main=true,dashed=false){
  // Subtract occupied intervals on the wire itself, so the transparent gate
  // can pass through an elbow without drawing a wire on top of the lettering.
  const dx=q[0]-p[0],dy=q[1]-p[1],v=dx===0,d=v?dy:dx;
  if(!d)return;
  const cut:[number,number][]=[];
  for(const h of holes){
    if(Math.abs((v?p[0]:p[1])-(v?h.x:h.y))>(v?h.w:h.h)/2)continue;
    const c=(v?h.y:h.x)-(v?p[1]:p[0]),r=(v?h.h:h.w)/2;
    cut.push([Math.min((c-r)/d,(c+r)/d),Math.max((c-r)/d,(c+r)/d)]);
  }
  let t=0;
  const seg=(l:number,r:number)=>{if(r>l)g.line([p[0]+l*dx,p[1]+l*dy,p[0]+r*dx,p[1]+r*dy],color,st,a,false,main,dashed);};
  for(const [l,r] of cut.sort((u,v)=>u[0]-v[0])){seg(t,clamp(l));t=Math.max(t,clamp(r));}
  seg(t,1);
}
export function slot(x:number,where:'post'|'entry'|'outlet',ink:string,a=1,label='LayerNorm'):Gate{
  return {x:x+(where==='post'?0:branchOffset),y:R[where],label,ink,a};
}
export function route(x:number):Pt[]{
  const d=x+branchOffset;
  return [[x,R.post],[d+199,R.post],[d+199,R.entry],[d,R.entry]];
}
export function looseGate(x:number,t:number):Gate{
  const [gx,gy]=pointAt(route(x),ease(t));
  return {x:gx,y:gy,ink:t>=.999?P.green:P.gold,label:'LayerNorm',a:1};
}
export function rig(g:Stage,x:number,f:number,gates:Gate[],options:{
  a?:number;op?:string;opInk?:string;flow?:number;glow?:number;dashed?:'entry'|'outlet';
  candidate?:number;labelIO?:boolean;trunkInk?:string;packetScale?:number
}={}){
  const {a=1,op='Attention',opInk=P.blue,flow=.75,glow=0,dashed,candidate=0,
    labelIO=true,trunkInk=P.white,packetScale=1}=options;
  const br=x+branchOffset,j=R.join,brPath:Pt[]=[[x,R.split],[br,R.split],[br,j],[x+16,j]];
  const holes:Hole[]=[{x:br,y:R.op,w:226,h:62},
    ...gates.filter(s=>s.a>.01).map(s=>({x:s.x,y:s.y,w:(s.width??178)*s.a,h:55*s.a}))];
  const onWire=(p:Pt,q:Pt,ink:string,st:number,alpha=a)=>wire(g,p,q,holes,ink,st,alpha);
  for(const [lo,hi] of [[R.bottom,j+16],[j-16,R.top]]){
    if(glow)onWire([x,lo],[x,hi],P.cyan,12,a*.34*glow);
    onWire([x,lo],[x,hi],trunkInk,3.6);
  }
  g.line([x,R.top+17,x,R.top],trunkInk,3,a,true);
  for(let i=1;i<brPath.length;i++)onWire(brPath[i-1],brPath[i],opInk,2.8);
  g.line([x+37,j,x+16,j],opInk,2.8,a,true);
  g.line([br,R.op+49,br,R.op+32],opInk,2.5,a,true);
  g.dot(x,R.split,5,P.white,a,true);plus(g,x,j,P.white,a,16);
  block(g,br,R.op,226,62,opInk,op,30,a);
  if(dashed)g.rect([br-93,R[dashed]-29,186,58],P.gold,2.6,a*candidate,true,true);
  const signal=(path:Pt[],t:number,ink:string,pa:number,r=6)=>{
    const [u,v]=pointAt(path,t);
    let visibility=1;
    for(const h of holes){
      const edge=Math.max(Math.abs(u-h.x)-h.w/2,Math.abs(v-h.y)-h.h/2);
      visibility=Math.min(visibility,clamp(edge/10));
    }
    packet(g,path,t,ink,pa*visibility,r);
  };
  const postGate=gates.find(s=>s.y===R.post&&s.x===x);
  const t=cycle(f,222);
  signal([[x,R.bottom],[x,R.top]],t,P.white,flow*a*light(t),packetScale*(postGate?mix(8,4,ramp(t,.83,.05)*postGate.a):6));
  const bt=cycle(f-27,270);
  signal(brPath,bt,P.lightCyan,flow*a*light(bt));
  for(const s of gates)block(g,s.x,s.y,s.width??178,55,s.ink,s.label,26,s.a*a);
  if(labelIO){g.tex('x_\\ell',x,R.bottom+39,35,'formula',{color:P.white,a});g.tex('x_{\\ell+1}',x-66,R.top,29,'formula',{color:P.white,a});}
}
export function postAnatomy(g:Stage,b:Clock){
  const x=378,f=b.frame,n=beat(b,'norm'),a=beat(b,'attn'),add=beat(b,'add'),rec=beat(b,'recenter',28);
  text(g,'2017 · Post-Norm',345,82,45,P.white);
  text(g,'后置归一化 · Residual norm',345,124,25,P.coral);
  const firstRig=g.items.length;
  rig(g,x,f,[slot(x,'post',P.coral,.62+.38*n)],{op:'Attn(xₗ)',flow:.55+.45*a});
  const endRig=g.items.length;
  g.tex('\\Delta x_\\ell',x+202,R.join-34,30,'formula',{color:P.lightCyan,a:add});
  // Track one token all the way through this exact operation. Both children
  // of the fork reach the same plus on "adds"; only their sum enters LN.
  const br=x+branchOffset,branchRun=travel(b,'attn','add');
  const signal=(pts:Pt[],t:number,ink:string,r:number,gateY?:number)=>{
    const [,y]=pointAt(pts,t);
    const outside=gateY===undefined?1:clamp((Math.abs(y-gateY)-32)/9);
    packet(g,pts,t,ink,light(t)*outside,r);
  };
  signal([[x,R.bottom],[x,R.split]],travel(b,'x','attn'),P.white,10);
  signal([[x,R.split],[br,R.split],[br,R.join],[x+16,R.join]],branchRun,P.lightCyan,9,R.op);
  signal([[x,R.split],[x,R.join+16]],branchRun,P.white,8);
  g.items.push({kind:'arc',x,y:R.join,r:21,t:1,st:3,color:P.gold,
    a:light(clamp((f-b.row.cues.add)/43)),timer:false});
  signal([[x,R.join-17],[x,R.post+28]],travel(b,'add','gate'),P.white,11);
  g.rect([x-94,R.post-32,188,64],P.coral,2,light(clamp((f-b.row.cues.gate)/54)));
  signal([[x,R.post-28],[x,R.top]],travel(b,'gate','recenter'),P.white,5);
  // Before the affine parameters: translation by μ, then division by the
  // actual RMS of those centered coordinates. There is no second signal.
  const px=1078,w=564,mid=px+w/2,y=615;
  text(g,'残差更新 · Residual update',px,185,29,P.lightCyan,1,'left');
  g.tex('u = x_\\ell + f_\\ell(x_\\ell)',mid,270,46,'formula',{color:P.white,a:.7+.30*add});
  g.tex('x_{\\ell+1} = \\operatorname{LN}(x_\\ell + f_\\ell(x_\\ell))',mid,359,39,'formula',{color:P.white,a:.48+.52*n});
  g.line([px,420,px+w,420],P.axis,1.3,1,false,true);
  text(g,'逐层重缩放 · Rescaling',px,478,30,P.coral,.82+.18*rec,'left');
  const input=[-1.45,-.52,.30,.91,1.69,2.25],mu=input.reduce((v,z)=>v+z,0)/input.length;
  const sigma=Math.sqrt(input.reduce((v,z)=>v+(z-mu)**2,0)/input.length);
  const u=beat(b,'recenter',44),v=beat(b,'rescale',45);
  const yy=y+25,origin=mid-18;
  g.line([px,yy,px+w,yy],P.axis,2,1,true,true);
  g.line([origin,yy+15,origin,yy-62],P.white,1.4,.66,false,false,true);
  text(g,'0',origin,yy+43,24,P.white);
  for(const [i,z] of input.entries()){
    const pos=origin+(z-mu*u)/mix(1,sigma,v)*106;
    const lift=[22,47,68,41,84,29][i];
    g.line([pos,yy,pos,yy-lift],P.blue,2,.7);
    g.dot(pos,yy-lift,8,P.lightCyan,.94,true);
  }
  const cx=origin+(1-u)*mu*106;
  g.line([cx,yy+4,cx,yy+19],P.gold,3);text(g,'μ',cx,yy+69,26,P.gold);
  g.tex('\\frac{u - \\mu}{\\sqrt{\\sigma^2 + \\varepsilon}}',mid,780,34,'formula',{color:P.white,a:.45+.55*rec});
  fadeExcept(g,tail(b),(m,i)=>i>=firstRig&&i<endRig&&!(m.kind==='text'&&m.value==='Attn(xₗ)'));
}

const census=[
  'GPT-3','GPT-J','PaLM','Gopher','Chinchilla','OPT-175B','LLaMA 2','OPT-350M',
  'Mistral 7B','Qwen 2','Nemotron-4','Gemma 3','Qwen 3','Gemma 4','OLMo 3','Marin 8B',
];
// The two columns ask about the skip, not whether a model has only one pre-norm.
export function holdout(g:Stage,b:Clock){
  const x=378,f=b.frame,move=travel(b,'outside','entry'),red=beat(b,'opt',23),
    back=travel(b,'lone','opt'),pos=move*(1-ease(back));
  const gate=looseGate(x,pos);
  if(pos<.001)gate.ink=P.coral;else if(pos>.985)gate.ink=P.green;
  rig(g,x,f,[gate],{op:'Sublayer'});
  const endRig=g.items.length;
  text(g,'残差路径 · Residual path',323,88,35,P.white);
  const tableX=953,off=1394,on=1632,top=187,dy=39;
  text(g,'归一化位置 · Norm placement',tableX,84,35,P.white,1,'left');
  text(g,'Model',tableX,139,25,P.white,1,'left');
  text(g,'Off-trunk',off,139,24,P.green);text(g,'On-trunk',on,139,24,P.coral);
  g.line([tableX,165,1720,165],P.axis,1.6,1,false,true);
  for(const [i,name] of census.entries()){
    const only=i===7,y=top+dy*i,reveal=ramp(f,20+i*8,36);
    const a=reveal*(only?1:1-.80*red);
    text(g,name,tableX+20,y,25,P.white,a,'left','sample');
    g.line([tableX,y+20,1720,y+20],P.axis,1,a*.68,false,true);
    const identified=beat(b,'outside',24);
    if(!only)g.data([off-45,y-7,90,14],P.green,a*(.48+.52*identified));
    else{
      g.rect([tableX-10,y-18,776,37],P.coral,2.4,red*(.78+.22*Math.cos((f-b.row.cues.opt)/52)**2),true);
      g.data([on-45,y-7,90,14],P.coral,red);
    }
  }
  text(g,'OPT-350M',675,810,37,P.coral,red);
  const call=beat(b,'relic',18);
  g.path([[x+90,R.post],[x+149,R.post],[x+176,R.post-27]],P.coral,2,call);
  text(g,'On-trunk',x+188,R.post-30,26,P.coral,call,'left');
  text(g,'15 / 16',off,825,33,P.green,beat(b,'pre')*(1-.72*red),'center','number');
  text(g,'1 / 16',on,825,33,P.coral,red,'center','number');
  fadeExcept(g,tail(b),(_,i)=>i<endRig);
}

export function oneStep(g:Stage,b:Clock){
  const f=b.frame,x=378,x2=1100,progress=travel(b,'slide','land'),mv=looseGate(x2,progress);
  if(progress===0)mv.ink=P.coral;
  const reveal=beat(b,'slide',15),end=beat(b,'land',28);
  text(g,'Post-Norm',x+115,135,38,P.coral);
  text(g,'Pre-Norm',x2+125,135,38,P.green);
  // Park the equality gauge above both lanes. The post-question timer owns
  // the entire middle at the foot of the canvas.
  const par=beat(b,'params'),fl=beat(b,'flops');
  formula(g,'Δ Params = 0',699,58,34,par,P.white);
  formula(g,'Δ FLOPs = 0',1220,58,34,fl,P.white);
  g.line([883,58,1036,58],P.gold,1.8,fl);
  const guide=route(x2);
  guide[0]=[x2+89,R.post];guide[guide.length-1]=[x2+branchOffset+89,R.entry];
  for(let i=1;i<guide.length;i++){
    wire(g,guide[i-1],guide[i],[{x:mv.x,y:mv.y,w:188,h:65}],P.gold,2,(.84-.42*end)*reveal,false,true);
  }
  if(progress>0){
    g.rect([x2-89,R.post-27.5,178,55],P.gold,1.7,.42*reveal,false,true);
    g.rect([x2+branchOffset-89,R.entry-27.5,178,55],P.gold,1.7,.68*reveal*(1-end),false,true);
  }
  rig(g,x,f,[slot(x,'post',P.coral)],{op:'Sublayer'});
  rig(g,x2,f,[mv],{op:'Sublayer',opInk:P.blue});
  text(g,'主干 · Trunk',x,823,25,P.coral);
  text(g,'支路入口 · Branch input',x2+branchOffset,823,25,P.green,.30+.70*end);
}
