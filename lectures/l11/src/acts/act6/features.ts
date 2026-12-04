import {Clock, Stage, P, brackets, ease, ellipse, enter, inscription, mix, point,
  span, type, until, type XY} from './geometry';

function spectralPaper(g:Stage,b:Clock) {
  const sheet=enter(b,'open',22)*(1-enter(b,'axioms',50));
  if(sheet<=0)return;
  const fold=enter(b,'axioms',50),y=151+36*fold,h=594-72*fold;
  g.paper([207,y,1506,h],sheet);
  const ink=enter(b,'open')*until(b,'axioms',32);
  type(g,'A Spectral Condition for Feature Learning',275,233,53,ink,P.bg,'left');
  type(g,'Spectral scaling condition',278,328,33,ink,P.bg,'left');
  g.line([278,374,1637,374],P.bg,1.4,ink);
  const rows=[
    ['Weights at initialization','‖Wₗ‖ₒₚ = Θ(√(q/p))'],
    ['Gradient updates','‖ΔWₗ‖ₒₚ = Θ(√(q/p))'],
  ];
  rows.forEach(([name,formula],i)=>{
    const yy=453+i*116;
    type(g,name,300,yy,32,ink,P.bg,'left');
    type(g,formula,976,yy,47,ink,P.bg,'left');
    const rule=i?span(b,'two','width'):span(b,'spectral','authors');
    g.line([962,yy+47,962+496*rule,yy+47],P.blue,2,ink*rule);
  });
  type(g,'p  →  q',298,669,30,ink,P.bg,'left');
  type(g,'Yang, Simon & Bernstein, 2023',1640,683,21,ink,P.bg,'right','source');
  type(g,'谱条件精炼两条不变量 · Spectral Condition Paper',218,93,38,ink,P.white,'left','anchor');
}

const levels=[.58,-.71,.95,.41,-.55,.84];
const changes=[.37,.51,-.44,.59,-.33,-.54];
export function invariants(g:Stage,b:Clock) {
  spectralPaper(g,b);
  const stage=enter(b,'axioms',55),init=enter(b,'init',60);
  const move=span(b,'step','order'),delta=enter(b,'delta',38);
  if(stage<=0)return;
  for(let i=0;i<2;i++){
    const x=217+i*791,w=685,mid=x+w/2;
    g.glass([x,204,w,527],P.gold,stage);
    type(g,i?'A2   ·   Update':'A1   ·   Init',mid,276,45,stage);
    type(g,i?'after one step':'at t = 0',mid,346,29,stage);
    const base=516;
    g.line([x+53,base,x+w-53,base],P.white,1.7,stage,false,true);
    if(!i){
      const bounds=span(b,'unit','vanish');
      for(const sign of [-1,1])g.line([x+56,base+sign*103,x+w-56,base+sign*103],
        P.gold,1.6,bounds,false,true,true);
    }
    for(let j=0;j<levels.length;j++){
      const px=x+94+j*100,y=base-95*levels[j];
      if(!i){
        const v=base-95*levels[j]*mix(.28,1,init);
        g.data([px-15,Math.min(v,base),30,Math.abs(base-v)],j%2?P.blue:P.lightCyan,.87*stage);
        point(g,px,v,5,P.lightCyan,init);
      }else{
        const to=y-104*changes[j]*move;
        g.line([px,y,px,to],P.white,2.6,stage*move,true);
        ellipse(g,px,y,7,7,P.white,stage,1.7);
        point(g,px,to,7,P.green,move);
      }
    }
    type(g,i?'Δhᵢ = Θ(1)':'hᵢ = Θ(1)',mid,663,49,stage*(i?delta:init));
  }
  const a1=enter(b,'axioms')*until(b,'second');
  type(g,'公理一初始激活稳居一阶 · A1: Init Activations Θ(1)',220,96,37,a1,P.white,'left','anchor');
  type(g,'公理二单步变化仍居一阶 · A2: 1-Step Shift Θ(1)',220,96,37,enter(b,'second'),P.white,'left','anchor');
}

// The same four input examples are projected into both hidden feature planes.
// A second depth slice and the Gram matrices inherit exactly these coordinates.
const before:XY[]=[[-.83,-.42],[-.46,.37],[.55,-.56],[.76,.46]];
const after:XY[]=[[-.69,.78],[-.28,.89],[.29,-.91],[.87,-.62]];
function gram(g:Stage,x:number,y:number,pts:XY[],a:number) {
  const pitch=21;
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const [ax,ay]=pts[i],[bx,by]=pts[j],v=(ax*bx+ay*by)/(Math.hypot(ax,ay)*Math.hypot(bx,by));
    const side=8+10*Math.abs(v);
    g.data([x+i*pitch+(pitch-side)/2,y+j*pitch+(pitch-side)/2,side,side],
      v>=0?P.lightCyan:P.purple,.85*a);
  }
}

export function features(g:Stage,b:Clock) {
  const a=enter(b,'open'),infty=span(b,'change','infinity'),step=span(b,'step','adapt');
  const kernel=enter(b,'fixed'),learn=enter(b,'feature');
  inscription(g,b,['vanishing','fixed','feature'],[
    'NTK 极限表征彻底冻结 · NTK Limit: Δh → 0',
    '退化为固定随机核机器 · Fixed Random Kernel',
    'μP 保住无穷宽特征学习 · μP Preserves Feature Learning']);
  for(let i=0;i<2;i++){
    const x=216+i*793,w=692,mid=x+w/2,col=i?P.green:P.coral;
    const name=i?'feature':'ntk';
    type(g,'h(0)',mid,199,38,a*until(b,name));
    type(g,i?'μP  ·  Feature Learning':'Neural Tangent Kernel',mid,199,38,enter(b,name));
    const cy=459;
    const screen=([u,v]:XY):XY=>[mid+254*u,cy-133*v];
    g.line([x+35,cy,x+w-35,cy],P.white,1.6,a,true,true);
    g.line([mid,615,mid,276],P.white,1.6,a,true,true);
    g.path([[x,281],[x,248],[x+w,248],[x+w,281]],col,2.3,a,true);
    const mobile=i?step:.21*enter(b,'change')*(1-infty);
    const pts:XY[]=before.map(([u,v],j)=>[mix(u,after[j][0],mobile),mix(v,after[j][1],mobile)]);
    for(let j=0;j<4;j++){
      const [ox,oy]=screen(before[j]),[px,py]=screen(pts[j]);
      const [nx,ny]=screen(pts[[1,3,0,2][j]]);
      g.line([px,py,nx,ny],col,1.8,a*.65);
      ellipse(g,ox,oy,9,9,P.white,.91*a,1.7);
      if(i)g.line([ox,oy,px,py],P.green,2.8,learn,true);
      point(g,px,py,9,col,a);
    }
    const xx=x+55,yy=656;
    brackets(g,xx-10,yy-7,104,98,col,a);
    gram(g,xx,yy,pts,a);
    type(g,i?'Δh = Θ(1)':'Δh → 0',x+212,679,41,i?enter(b,'require'):enter(b,'vanishing'),P.white,'left');
    type(g,i?'after one step':'width → ∞',x+212,742,29,i?enter(b,'step'):enter(b,'infinity'),P.white,'left');
    type(g,'K(x, x′)',x+94,798,26,i?learn:kernel);
  }
}
