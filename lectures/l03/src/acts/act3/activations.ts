import {P, at, clamp, dGelu, dSwish, ease, focus, gelu, mix, relu, ring, samples, swap, swish,
  term, text, tween, type Draw, type Pt, type Stage} from './ink';

type Fn = (z:number)=>number;
const elu:Fn=z=>z<0?Math.expm1(z):z;
const alphabet:[string,string,Fn][]=[
  ['ReLU','relu',relu],['GELU','gelu',gelu],['Swish','swish',swish],
  ['ELU','elu',elu],['SELU','selu',z=>1.05070099*(z<0?1.67326324*Math.expm1(z):z)],['LiGLU','liglu',z=>z*z],
  ['ReGLU','reglu',z=>z*relu(z)],['GeGLU','geglu',z=>z*gelu(z)],['SwiGLU','swiglu',z=>z*swish(z)],
];

// The GLU glyphs are diagonal sections of the two-input function f(a)b.
// Keeping both inputs explicit avoids treating a gate as a unary activation.
export function miniature(g:Stage, x:number, y:number, w:number, h:number, fn:Fn,
  color:string, a:number, gated=false, end=1) {
  const X=(z:number)=>x+(z+2)/4*w;
  const Y=(v:number)=>y+h*.73-v*h*(gated?.165:.29);
  g.line([x,Y(0),x+w,Y(0)],P.axis,1.3,a);g.line([X(0),y,X(0),y+h],P.axis,1.3,a);
  g.path(samples(z=>[X(z),Y(fn(z))],-2,mix(-2,2,clamp(end)),48),color,3.6,a,true);
}

export const zoo:Draw=(g,b)=>{
  const chapter=1-ease((b.frame-205)/35);
  if(chapter>0){
    const intro=ease((b.frame+1)/32),start=ease((b.frame-15)/30);
    // These three strokes are pieces of the same function diagram that will
    // shortly be unfolded into the atlas; the chapter takes no extra frames.
    const X=(z:number)=>1060+(z+2)*160, Y=(v:number)=>548-v*116;
    g.line([1054,548,1710,548],P.axis,1.7,chapter*intro,false,true);
    g.line([1380,230,1380,680],P.axis,1.7,chapter*intro,false,true);
    [relu,gelu,swish].forEach((fn,i)=>{
      const p=ease((b.frame-10-i*20)/108);
      g.path(samples(z=>[X(z),Y(fn(z))],-2,mix(-2,2,p)),[P.gloss,P.cyan,P.gold][i],4,chapter*intro,true);
    });
    term(g,'第三幕','ACT III',207,300,31,chapter,'left',P.gold,start);
    text(g,'前馈网络',200,418,99,P.white,chapter,'left','format','serif',start);
    text(g,'ReLU  →  SwiGLU',209,548,57,P.lightCyan,chapter*start,'left');
  }
  const a=ease((b.frame-210)/30);if(!a)return;
  const low=at(b,'low',33),high=at(b,'high',33),atlas=at(b,'atlas',38);
  const family=at(b,'family',46),champion=at(b,'champion',48);
  const bars=a*(1-.82*family),y0=701,H=382,bw=mix(370,100,atlas);
  term(g,'参数占比','Parameter share',mix(345,194,atlas),160,34,bars);
  text(g,'FFN',mix(342,191,atlas),248,70,P.gold,bars,'left');
  [2/3,.8].forEach((v,i)=>{
    const l=[low,high][i],x=mix(345+i*779,259+i*151,atlas);
    g.data([x,y0-H,bw,H],P.blue,.18*bars);
    if(l)g.data([x,y0-H*v*l,bw,H*v*l],P.gold,.9*bars);
    text(g,i?'80%':'≈ 67%',x+bw/2,747,31,P.gold,bars*l);
  });
  g.line([mix(320,236,atlas),y0+1,mix(1518,540,atlas),y0+1],P.white,1.4,bars,false,true);
  term(g,'激活图鉴','Activation zoo',740,112,35,a*atlas);
  const tag=at(b,'reglu',22);
  text(g,'GLU(a, b)   |   a = b = z',1715,117,24,P.lightCyan,a*tag,'right');
  alphabet.forEach(([name,key,fn],i)=>{
    const p=at(b,key,20),active=i>=6,lit=1-family*(active?0:.82);
    const col=i%3,row=Math.floor(i/3),x=740+col*330,y=173+row*202;
    const opacity=a*clamp(atlas*.18+p*.82)*lit;
    const color=i>=5?P.green:[P.lightCyan,P.cyan,P.gold,P.blue,P.purple][i];
    g.glass([x,y,305,180],color,opacity);
    miniature(g,x+31,y+15,243,108,fn,color,opacity,i>=5,p);
    text(g,name,x+152.5,y+150,32,P.white,opacity);
    if(i===8)g.rect([x-5,y-5,315,190],P.gold,2.8,a*champion,true);
  });
};

const xz=(z:number)=>880+219*z;
const yz=(v:number)=>487-98*v;
const yd=(v:number)=>764-99*v;
function plot(g:Stage,fn:Fn,y:(v:number)=>number,p:number,color:string,a:number,
  lo=-3,hi=3,width=4.2) {
  if(p<=0)return;
  g.path(samples(z=>[xz(z),y(fn(z))],lo,mix(lo,hi,p),116),color,width,a,true);
}
const Z_MIN=-.75179152;
function lens(g:Stage,a:number) {
  if(a<=0)return;
  const x=316,y=204,w=356,h=147;
  const X=(z:number)=>x+30+(z+1.6)*166;
  const Y=(v:number)=>y+34-v*434;
  const p:Pt=[xz(Z_MIN),yz(gelu(Z_MIN))];
  g.path([p,[p[0]-30,p[1]-48],[x+w-10,y+h]],P.cyan,1.5,a);
  g.rect([x,y,w,h],P.cyan,1.6,a,true);
  g.line([x+13,Y(0),x+w-14,Y(0)],P.axis,1.3,a);
  g.path(samples(z=>[X(z),Y(gelu(z))],-1.6,.105),P.cyan,3.5,a,true);
  g.dot(X(Z_MIN),Y(gelu(Z_MIN)),5,P.gold,a,true);
  text(g,'(−0.752, −0.170)',x+w/2,y+h+26,26,P.lightCyan,a);
}

export const curves:Draw=(g,b)=>{
  const up=at(b,'up',28),act=at(b,'activation',32),down=at(b,'down',34);
  const r=at(b,'relu',32),ge=at(b,'gelu',52),sw=at(b,'sigmoid',65);
  const div=at(b,'divot',36)*(1-.82*sw);
  // The three operations stay in view while only the middle one changes.
  const labels=['x','W₁','φ','W₂','y'],X=[262,417,585,753,907],lit=[1,up,act,down,down];
  labels.forEach((s,i)=>{
    const ink=i===2?P.gold:P.white;
    text(g,s,X[i],101,i===2?48:40,ink,focus(lit[i]));
    if(i<4)g.line([X[i]+39,101,X[i+1]-40,101],P.blue,2.4,focus(lit[i+1]),true);
  });
  term(g,'激活与斜率','Value & slope',1690,103,34,1,'right');
  for(const [y,top,bottom] of [[487,156,547],[764,625,801]]){
    g.line([210,y,1549,y],P.axis,1.7,1,true,true);
    g.line([880,bottom,880,top],P.axis,1.6,1,true,true);
    for(const z of [-3,-2,-1,0,1,2,3]){
      g.line([xz(z),y-4,xz(z),y+5],P.axis,1.4);
      if(y===764)text(g,String(z).replace('-','−'),xz(z),y+52,23,P.white);
    }
  }
  text(g,'φ(z)',194,186,31,P.white,1,'left');text(g,'φ′(z)',194,625,29,P.white,1,'left');
  text(g,'z',1575,765,27);text(g,'1',852,yd(1),22,P.white,1,'right');
  const rr=focus(1-Math.max(ge,sw)*.82), ga=ge*(1-sw*.58);
  const revealR=Math.max(.08,tween(b,'classic',480));
  plot(g,relu,yz,revealR,P.gloss,rr); // Never connect the two sides of the ReLU derivative.
  plot(g,()=>0,yd,act,P.gloss,rr,-3,-.015,3);
  plot(g,()=>1,yd,act,P.gloss,rr,.015,3,3);
  plot(g,gelu,yz,ge,P.cyan,ga);plot(g,dGelu,yd,ge,P.cyan,ga,-3,3,3.5);
  plot(g,swish,yz,sw,P.gold,sw);plot(g,dSwish,yd,sw,P.gold,sw,-3,3,3.5);
  if(div)lens(g,div);
  const names=['ReLU','GELU','Swish'],colors=[P.gloss,P.cyan,P.gold];
  [Math.max(up,r),at(b,'gpt'),sw].forEach((a,i)=>{
    const Y=250+96*i;
    g.line([1572,Y,1612,Y],colors[i],3.8,a);
    text(g,names[i],1626,Y,34,colors[i],a,'left');
    if(i===1)text(g,'GPT-3 · Chinchilla',1572,Y+36,23,P.white,a,'left');
  });
  const z=mix(mix(-2.65,1.9,tween(b,'up',458)),Z_MIN,at(b,'divot',66));
  const zNow=mix(z,1.6,tween(b,'sigmoid',145));
  const val=mix(mix(relu(zNow),gelu(zNow),ge),swish(zNow),sw);
  const slope=mix(mix(zNow>0?1:0,dGelu(zNow),ge),dSwish(zNow),sw);
  if(up){
    g.line([xz(zNow),yz(val),xz(zNow),yd(slope)],P.white,1.1,.29*up,false,false,true);
    const ink=sw>.5?P.gold:ge>.5?P.cyan:P.white;
    g.dot(xz(zNow),yz(val),6.7,ink,up,true);g.dot(xz(zNow),yd(slope),5,ink,up,true);
    const x=xz(zNow);
    g.line([x-43,yz(val)+43*slope*98/219,x+43,yz(val)-43*slope*98/219],ink,2.2,up);
  }
  const [reluOut,geluIn]=swap(ge),[geluOut,swishIn]=swap(sw);
  text(g,'max(0, z)',1350,578,33,P.gloss,reluOut,'left');
  text(g,'z Φ(z)',1350,578,35,P.cyan,geluIn*geluOut,'left');
  text(g,'z σ(z)',1350,578,35,P.gold,swishIn,'left');
  if(r&&!ge)ring(g,xz(0),yz(0),14,P.white,r*.75);
};
