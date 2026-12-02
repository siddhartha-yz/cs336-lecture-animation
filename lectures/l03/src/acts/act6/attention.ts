import {tower} from './partition';
import {Clock, Stage, P, clamp, ease, mix, on, between, plot, ring, text, term, wire, block, bracket, signed, probabilities} from './ink';

const qa=[2.36,.76,-.46],ka=[2.25,.15,-.46,-2.10];
const raw=Math.sqrt(80/(Math.SQRT2*Math.cos(qa[1]-ka[1])));
const boost=[1.5*Math.cos(qa[1]-ka[1])/Math.cos(qa[0]-ka[0]),1,1];
const qR=(r:number,i:number,n:number)=>mix(r*boost[i],1,n);
const kR=(r:number,n:number)=>mix(r,1,n);
// In this 2D head q = √2 · RMS(q) · (cos θ, sin θ). Every number and color
// in the dot product, probability row and Jacobian comes from these same vectors.
function scores(r:number,n:number){
  return qa.map((q,i)=>ka.map(k=>Math.SQRT2*qR(r,i,n)*kR(r,n)*Math.cos(q-k)));
}
function field(g:Stage,mat:number[][],x:number,y:number,w:number,h:number,a:number,focus:number,numbers:number){
  const cw=w/4,ch=h/3;
  bracket(g,x-9,y-7,w+18,h+14,a);
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
    const s=mat[i][j],k=a*(i===1?1:1-.79*focus);
    const box:[number,number,number,number]=[x+j*cw+2,y+i*ch+2,cw-4,ch-4];
    g.data(box,s>=0?P.cyan:P.blue,k*(.80+.20*Math.min(1,Math.abs(s)/1.4)));
    const heat=clamp((Math.abs(s)-2)/70);
    if(heat>0)g.data(box,s>=0?P.orange:P.purple,k*heat);
    if(i===1||(focus===0&&i===0&&j===0))text(g,signed(s,Math.abs(s)<2?1:0),x+(j+.5)*cw,y+(i+.50)*ch,28,P.white,k*numbers,'center','number');
  }
  g.rect([x-3,y+ch-2,w+6,ch+4],P.gold,2.7,a*focus);
}
function scopeVectors(g:Stage,r:number,n:number,a:number){
  const x=985,y=465,end=qR(r,1,n),scale=mix(18*r,103,n)/kR(r,n);
  g.line([x-139,y,x+157,y],P.axis,1.5,a,true,true);
  g.line([x,y+145,x,y-152],P.axis,1.5,a,true,true);
  ring(g,x,y,scale,P.green,a*.90,2,true);
  for(const [v,ang,ink,tag] of [[end,qa[1],P.lightCyan,'qᵢ'],[kR(r,n),ka[1],P.gold,'kⱼ']] as const){
    const vx=x+scale*v*Math.cos(ang),vy=y-scale*v*Math.sin(ang);
    g.line([x,y,vx,vy],ink,4.8,a,true,true);
    text(g,tag,vx+9,tag==='qᵢ'?vy-23:y+41,31,ink,a);
  }
  text(g,'d = 2',x,249,29,P.white,a,'center');
  g.dot(x,y,4,P.white,a,true);
  text(g,'RMS(qᵢ) = '+end.toFixed(2),x,671,31,P.lightCyan,a,'center');
}
type RigState={r:number; norm:number; projection:number; sockets:number; insert:number; named:number; digits:number; flow?:number};
function rig(g:Stage,z:RigState,a=1){
  const {r,norm,projection,sockets,insert,named}=z;
  const src=.22+.78*projection;
  const xx=244,cx=396;
  block(g,[xx-34,418,162,82],'Pre-Norm',P.cyan,a,29);
  g.line([xx+128,459,cx,459],P.white,2.7,a);
  for(let i=0;i<2;i++){
    const y=i?619:314,ink=i?P.gold:P.lightCyan,dy=i?1:-1;
    wire(g,[[cx,459],[cx,y],[448,y]],P.white,2.5,a*src,true);
    g.glass([457,y-32,109,64],ink,a*src);
    text(g,'W',502,y,35,P.white,a*src,'center');text(g,i?'K':'Q',523,y+13,21,P.white,a*src);
    const w=22+85*(r-1)/(raw-1);
    g.data([458,y+49,w,8],ink,a*projection);
    g.line([571,y,625,y],ink,2.5,a,true);
    const gx=635;
    g.rect([gx,y-34,157,68],P.gold,2,a*sockets*(1-insert),true,true);
    text(g,'?',gx+78,y,34,P.gold,a*sockets*(1-insert),'center');
    if(insert>0){
      const y0=y-34+dy*62*(1-insert);
      g.glass([gx,y0,157,68],P.green,a*insert);
      text(g,i?'N(k)':'N(q)',gx+78,y0+34,30,P.white,a*insert*(1-named),'center');
      text(g,'RMSNorm',gx+78,y0+34,27,P.white,a*insert*named,'center','anchor');
    }
    g.line([sockets||insert?800:635,y,833,y],ink,2.5,a,true);
    const v=z.flow??0;
    if(v)g.dot(gx+157*v,y,4,P.green,a*insert);
  }
  scopeVectors(g,r,norm,a);
  rightField(g,r,norm,a,z.digits);
}
function rightField(g:Stage,r:number,norm:number,a:number,digits:number){
  const mat=scores(r,norm),x=1243,y=330,w=418,h=271;
  text(g,'QKᵀ / √d',x+w/2,251,56,P.white,a,'center');
  field(g,mat,x,y,w,h,a,0,digits);
  g.rect([x+w/4,y+h/3,w/4,h/3],P.gold,3,a);
  g.line([1151,468,1210,468],P.white,2.8,a,true);
  text(g,'sᵢⱼ = '+signed(mat[1][1],1),x+w/2,671,35,norm>.9?P.lightCyan:P.gold,a,'center','number');
}

export function growth(g:Stage,b:Clock){
  const a=on(b,'enter',32),travel=between(b,'top','second'),dive=on(b,'attention',48),proj=on(b,'projection',42);
  if(dive<1){
    const cutaway=new Stage(g.bilingual),v=a*(1-ease(dive*1.5));
    tower(cutaway,v,1-.82*travel,.18+.82*travel);
    cutaway.camera(1+.09*travel,0,0,[515,537]);
    const y=mix(190,537,travel);
    wire(cutaway,[[596,190],[707,190],[707,y]],P.gold,2.4,v);
    cutaway.dot(707,y,8,P.gold,v,true);
    text(cutaway,'log Z ≈ 0',754,190,43,P.green,v*(1-travel));
    text(cutaway,'Attention',740,537,41,P.coral,v*travel);
    rightField(g,1,0,a*(.24+.76*travel)*(1-dive),0);
    if(!dive)return [cutaway.pose,g.pose];
    // On entry to the head, the enlarged score matrix remains in the same place.
    return [cutaway.pose,g.pose,...insideHead(g.bilingual,b,ease((dive-.22)/.78),proj)];
  }
  return insideHead(g.bilingual,b,1,proj);
}
function insideHead(bilingual:boolean,b:Clock,a:number,proj:number){
  const g=new Stage(bilingual),r=1+(raw-1)*between(b,'drift','extreme');
  term(g,'层内注意力','Attention softmax',211,120,44,P.white,a);
  rig(g,{r,norm:0,projection:proj,sockets:0,insert:0,named:0,digits:on(b,'extreme',23)},a);
  const f=a*on(b,'prenorm');
  text(g,'q = x W',225,766,41,P.white,f);text(g,'Q',379,781,23,P.white,f);
  text(g,'k = x W',457,766,41,P.white,f);text(g,'K',609,781,23,P.white,f);
  text(g,'sᵢⱼ ∝ ‖qᵢ‖ ‖kⱼ‖',1670,767,41,P.orange,a*on(b,'dot'),'right');
  return [g.pose];
}
function reaction(g:Stage,b:Clock,a:number){
  const sat=between(b,'balloon','dominates'),r=Math.sqrt(mix(1,raw*raw,sat)),m=scores(r,0);
  const p=probabilities(m[1]),cold=probabilities(scores(1,0)[1]);
  const h=-p.reduce((s,v)=>s+(v>0?v*Math.log(v):0),0);
  const jac=p.map((pi,i)=>p.map((pj,j)=>pi*((i===j?1:0)-pj)));
  const jOn=on(b,'jacobian',24),pOn=on(b,'weights',24),spike=on(b,'storm',36);
  term(g,'注意力熵','Attention entropy',211,115,43,P.white,a);
  text(g,'QKᵀ / √d',438,230,43,P.white,a,'center');
  field(g,m,225,321,431,233,a,.85,1);
  text(g,'max sᵢ = '+Math.max(...m[1]).toFixed(1),440,623,36,P.gold,a,'center');
  g.line([249,744,624,744],P.axis,2,a,false,true);
  g.dot(249+375*sat,744,8,P.gold,a,true);
  text(g,'1.2',249,780,25,P.white,a,'center');
  text(g,'80',624,780,25,P.white,a,'center');
  g.line([682,439,762,439],P.gold,2.5,a,true);
  text(g,'softmax(sᵢ)',980,229,44,P.white,a,'center');
  const base=577;
  g.line([780,base,1170,base],P.axis,2,a,false,true);
  p.forEach((v,i)=>{
    const xx=801+i*90;
    g.rect([xx,base-255*cold[i],50,255*cold[i]],P.lightCyan,1.6,a*.6);
    if(v>.0001)g.data([xx,base-255*v,50,255*v],i===1?P.gold:P.lightCyan,a*pOn);
    text(g,v.toFixed(3),xx+25,base-255*v-22,25,P.white,a*pOn,'center','number');
  });
  text(g,'H(p) = '+h.toFixed(3),971,634,34,P.gold,a*pOn,'center');
  text(g,'∂p / ∂s',1467,229,45,P.white,a*(.25+.75*jOn),'center');
  bracket(g,1306,308,322,267,a*(.4+.60*jOn));
  const faded=a*(.45+.55*jOn);
  jac.forEach((row,i)=>row.forEach((v,j)=>{
    const xx=1327+j*75,yy=332+i*62;
    g.rect([xx,yy,55,40],P.blue,1.7,faded,true);
    const vsize=Math.sqrt(Math.abs(v)/.25);
    if(vsize>.003)g.data([xx+27.5-23*vsize,yy+20-17*vsize,46*vsize,34*vsize],v>=0?P.green:P.purple,faded);
    if(jOn>.01&&Math.abs(v)<.0005)text(g,'0',xx+27,yy+20,23,P.white,faded*jOn,'center','number');
  }));
  text(g,'max |Jᵢⱼ| = '+Math.max(...jac.flat().map(Math.abs)).toFixed(3),1466,634,32,P.lightCyan,a*jOn,'center');
  // Network gradient spikes are a separate observation; the softmax Jacobian itself stays near zero.
  text(g,'‖∇W‖',803,773,33,P.coral,a*spike);
  g.line([936,790,1632,790],P.axis,1.5,a*spike,false,true);
  const trace=plot(100,t=>{
    const v=.84*Math.max(0,1-Math.abs(t-.68)/.027)+.44*Math.max(0,1-Math.abs(t-.76)/.032);
    return [939+674*t,783-99*v];
  },spike);
  g.path(trace,P.coral,3.5,a*spike,true);
}
function openQuestion(g:Stage,a:number){
  rig(g,{r:raw,norm:0,projection:1,sockets:1,insert:0,named:0,digits:1},a);
  term(g,'源头控尺度？','Clamp at the source?',216,144,48,P.gold,a);
}
export function collapse(g:Stage,b:Clock){
  const start=on(b,'enter',29),back=on(b,'source',45);
  if(back<1)reaction(g,b,start*(1-ease(back*1.7)));
  if(back>0)openQuestion(g,ease((back-.32)/.68));
}
export function cure(g:Stage,b:Clock){
  const insert=on(b,'insert',45),named=on(b,'rms',22),norm=between(b,'divide','unit'),title=on(b,'answer',21);
  const r=raw,n=norm;
  rig(g,{r,norm:n,projection:1,sockets:1,insert,named,digits:1-.8*norm*(1-norm)*4,
    flow:(b.frame%69)/69*on(b,'flow',30)},1);
  term(g,'源头控尺度？','Clamp at the source?',216,144,48,P.gold,1-title);
  term(g,'查询键归一化','QK-Norm',216,143,55,P.green,title);
  text(g,'Per-head RMSNorm',217,743,36,P.white,named,'left','anchor');
  text(g,'RMS(q̂) = RMS(k̂) = 1',1127,757,38,P.green,on(b,'unit',19),'right');
  text(g,'(γ = 1)',1162,757,31,P.white,on(b,'unit',19));
  const regained=on(b,'flow',28),p=probabilities(scores(r,n)[1]);
  const j=Math.max(...p.map(v=>v*(1-v)));
  text(g,'max |Jᵢⱼ| = '+j.toFixed(3),1686,755,32,P.green,regained,'right');
  g.line([1682,815,1390,815],P.green,2.6,regained,true,true);
  g.dot(1679-279*((b.frame-b.row.cues.flow)%80)/80,815,5,P.green,regained,true);
}
