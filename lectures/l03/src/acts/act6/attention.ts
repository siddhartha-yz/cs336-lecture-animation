import {tower} from './partition';
import {Clock, Stage, P, clamp, mix, on, between, handoff, plot, ring, text, term, wire, block, bracket, signed, probabilities} from './ink';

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
  for(const [v,ang,ink,tag] of [[end,qa[1],P.lightCyan,'q_i'],[kR(r,n),ka[1],P.gold,'k_j']] as const){
    const vx=x+scale*v*Math.cos(ang),vy=y-scale*v*Math.sin(ang);
    g.line([x,y,vx,vy],ink,4.8,a,true,true);
    g.tex(tag,vx+9,tag==='q_i'?vy-23:y+41,31,'formula',{color:ink,a,align:'left'});
  }
  g.tex('d = 2',x,249,29,'formula',{color:P.white,a,align:'center'});
  g.dot(x,y,4,P.white,a,true);
  g.tex('\\operatorname{RMS}(q_i) = '+end.toFixed(2),x,671,31,'formula',{color:P.lightCyan,a,align:'center'});
}
type RigState={r:number; norm:number; projection:number; sockets:number; insert:number; named:{out:number;into:number}; flow?:number};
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
    g.tex(i?'W_K':'W_Q',511,y,35,'formula',{color:P.white,a:a*src,align:'center'});
    const w=22+85*(r-1)/(raw-1);
    g.data([458,y+49,w,8],ink,a*projection);
    g.line([571,y,625,y],ink,2.5,a,true);
    const gx=635;
    g.rect([gx,y-34,157,68],P.gold,2,a*sockets*(1-insert),true,true);
    text(g,'?',gx+78,y,34,P.gold,a*sockets*(1-insert),'center');
    if(insert>0){
      const y0=y-34+dy*62*(1-insert);
      g.glass([gx,y0,157,68],P.green,a*insert);
      g.tex(i?'N(k)':'N(q)',gx+78,y0+34,30,'formula',{color:P.white,a:a*insert*named.out,align:'center'});
      text(g,'RMSNorm',gx+78,y0+34,27,P.white,a*insert*named.into,'center','anchor');
    }
    g.line([sockets||insert?800:635,y,833,y],ink,2.5,a,true);
    const v=z.flow??0;
    if(v)g.dot(gx+157*v,y-34,4,P.green,a*insert);
  }
  scopeVectors(g,r,norm,a);
}
function rightField(g:Stage,r:number,norm:number,a:number,digits:number){
  const mat=scores(r,norm),x=1243,y=330,w=418,h=271;
  g.tex('\\frac{Q K^\\top}{\\sqrt{d}}',x+w/2,246,44,'formula',{color:P.white,a,align:'center'});
  field(g,mat,x,y,w,h,a,0,digits);
  g.rect([x+w/4,y+h/3,w/4,h/3],P.gold,3,a);
  g.line([1151,468,1210,468],P.white,2.8,a,true);
  g.tex('s_{ij} = '+signed(mat[1][1],1).replace('−','-'),x+w/2,671,35,'number',{color:norm>.9?P.lightCyan:P.gold,a,align:'center'});
}

export function growth(g:Stage,b:Clock){
  const a=on(b,'enter',32),travel=between(b,'top','second'),dive=handoff(b,'attention',48),proj=on(b,'projection',42);
  if(dive.out>0){
    const cutaway=new Stage(g.bilingual),v=a*dive.out;
    tower(cutaway,v,1-.82*travel,.18+.82*travel);
    cutaway.camera(1+.09*travel,0,0,[515,537]);
    const y=mix(190,537,travel);
    wire(cutaway,[[596,190],[707,190],[707,y]],P.gold,2.4,v);
    cutaway.dot(707,y,8,P.gold,v,true);
    cutaway.tex('\\log Z \\approx 0',754,190,43,'formula',{color:P.green,a:v*(1-travel),align:'left'});
    text(cutaway,'Attention',740,537,41,P.coral,v*travel);
    rightField(g,1,0,a*(.24+.76*travel),0);
    return [cutaway.pose,g.pose];
  }
  const r=1+(raw-1)*between(b,'drift','extreme');
  rightField(g,r,0,a,on(b,'extreme',23));
  insideHead(g,b,dive.into,proj,r);
  return [g.pose];
}
function insideHead(g:Stage,b:Clock,a:number,proj:number,r:number){
  term(g,'层内注意力','Attention softmax',211,120,44,P.white,a);
  rig(g,{r,norm:0,projection:proj,sockets:0,insert:0,named:{out:1,into:0}},a);
  const f=a*on(b,'prenorm');
  g.tex('q = x W_Q',225,766,41,'formula',{color:P.white,a:f,align:'left'});
  g.tex('k = x W_K',457,766,41,'formula',{color:P.white,a:f,align:'left'});
  g.tex('s_{ij} \\propto \\|q_i\\|\\,\\|k_j\\|',1670,767,41,'formula',{color:P.orange,a:a*on(b,'dot'),align:'right'});
}
function reaction(g:Stage,b:Clock,a:number){
  const sat=between(b,'balloon','dominates'),r=Math.sqrt(mix(1,raw*raw,sat)),m=scores(r,0);
  const p=probabilities(m[1]),cold=probabilities(scores(1,0)[1]);
  const h=-p.reduce((s,v)=>s+(v>0?v*Math.log(v):0),0);
  const jac=p.map((pi,i)=>p.map((pj,j)=>pi*((i===j?1:0)-pj)));
  const jOn=on(b,'jacobian',24),pOn=on(b,'weights',24),spike=on(b,'storm',36);
  term(g,'注意力熵','Attention entropy',211,115,43,P.white,a);
  g.tex('\\frac{Q K^\\top}{\\sqrt{d}}',438,228,36,'formula',{color:P.white,a,align:'center'});
  field(g,m,225,321,431,233,a,.85,1);
  g.tex('\\max s_i = '+Math.max(...m[1]).toFixed(1),440,623,36,'formula',{color:P.gold,a,align:'center'});
  g.line([249,744,624,744],P.axis,2,a,false,true);
  g.dot(249+375*sat,744,8,P.gold,a,true);
  text(g,'1.2',249,780,25,P.white,a,'center');
  text(g,'80',624,780,25,P.white,a,'center');
  g.line([682,439,762,439],P.gold,2.5,a,true);
  g.tex('\\operatorname{softmax}(s_i)',980,229,40,'formula',{color:P.white,a,align:'center'});
  const base=577;
  g.line([780,base,1170,base],P.axis,2,a,false,true);
  p.forEach((v,i)=>{
    const xx=801+i*90;
    g.rect([xx,base-255*cold[i],50,255*cold[i]],P.lightCyan,1.6,a*.6);
    if(v>.0001)g.data([xx,base-255*v,50,255*v],i===1?P.gold:P.lightCyan,a*pOn);
    text(g,v.toFixed(3),xx+25,base-255*Math.max(v,cold[i])-22,25,P.white,a*pOn,'center','number');
  });
  g.tex('H(p) = '+h.toFixed(3),971,634,34,'formula',{color:P.gold,a:a*pOn,align:'center'});
  g.tex('\\frac{\\partial p}{\\partial s}',1467,228,38,'formula',{color:P.white,a:a*(.25+.75*jOn),align:'center'});
  bracket(g,1306,308,322,267,a*(.4+.60*jOn));
  const faded=a*(.45+.55*jOn);
  jac.forEach((row,i)=>row.forEach((v,j)=>{
    const xx=1327+j*75,yy=332+i*62;
    g.rect([xx,yy,55,40],P.blue,1.7,faded,true);
    const vsize=Math.sqrt(Math.abs(v)/.25);
    if(vsize>.003)g.data([xx+27.5-23*vsize,yy+20-17*vsize,46*vsize,34*vsize],v>=0?P.green:P.purple,faded);
    if(jOn>.01&&Math.abs(v)<.0005)text(g,'0',xx+27,yy+20,23,P.white,faded*jOn,'center','number');
  }));
  g.tex('\\max |J_{ij}| = '+Math.max(...jac.flat().map(Math.abs)).toFixed(3),1466,634,32,'formula',{color:P.lightCyan,a:a*jOn,align:'center'});
  // Network gradient spikes are a separate observation; the softmax Jacobian itself stays near zero.
  g.tex('\\|\\nabla W\\|',803,773,33,'formula',{color:P.coral,a:a*spike,align:'left'});
  g.line([936,790,1632,790],P.axis,1.5,a*spike,false,true);
  const trace=plot(100,t=>{
    const v=.84*Math.max(0,1-Math.abs(t-.68)/.027)+.44*Math.max(0,1-Math.abs(t-.76)/.032);
    return [939+674*t,783-99*v];
  },spike);
  g.path(trace,P.coral,3.5,a*spike,true);
}
function openQuestion(g:Stage,a:number){
  rig(g,{r:raw,norm:0,projection:1,sockets:1,insert:0,named:{out:1,into:0}},a);
  rightField(g,raw,0,a,1);
  term(g,'源头控尺度？','Clamp at the source?',216,144,48,P.gold,a);
}
export function collapse(g:Stage,b:Clock){
  const start=on(b,'enter',29),back=handoff(b,'source',45,9);
  if(back.out>0)reaction(g,b,start*back.out);
  if(back.into>0)openQuestion(g,back.into);
}
export function cure(g:Stage,b:Clock){
  const insert=on(b,'insert',45),named=handoff(b,'rms',22),norm=between(b,'divide','unit'),title=handoff(b,'answer',21);
  const r=raw,n=norm;
  rig(g,{r,norm:n,projection:1,sockets:1,insert,named,
    flow:(b.frame%69)/69*on(b,'flow',30)},1);
  rightField(g,r,n,1,1-.8*norm*(1-norm)*4);
  term(g,'源头控尺度？','Clamp at the source?',216,144,48,P.gold,title.out);
  term(g,'查询键归一化','QK-Norm',216,143,55,P.green,title.into);
  text(g,'Per-head RMSNorm',217,743,36,P.white,named.into,'left','anchor');
  g.tex('\\operatorname{RMS}(\\hat{q}) = \\operatorname{RMS}(\\hat{k}) = 1',1127,757,36,'formula',{color:P.green,a:on(b,'unit',19),align:'right'});
  g.tex('(\\gamma = 1)',1162,757,31,'formula',{color:P.white,a:on(b,'unit',19),align:'left'});
  const regained=on(b,'flow',28),p=probabilities(scores(r,n)[1]);
  const j=Math.max(...p.map(v=>v*(1-v)));
  g.tex('\\max |J_{ij}| = '+j.toFixed(3),1686,755,32,'formula',{color:P.green,a:regained,align:'right'});
  g.line([1682,815,1390,815],P.green,2.6,regained,true,true);
  g.dot(1679-279*((b.frame-b.row.cues.flow)%80)/80,815,5,P.green,regained,true);
}
