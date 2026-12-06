import {Clock, Stage, P, brackets, curve, ease, ellipse, elapsed, enter, inscription,
  mix, packet, point, span, tau, type, until, type XY} from './geometry';

// The blocked port is also the origin of the fragments in the next shot.
const gate={x:777,y:365,w:375,h:180};
const flowY=455;

function bench(g:Stage,a:number,phase:number,traffic:number,hardware:number,polar:number,labels=1) {
  if(a<=0)return;
  const x=242,y=303,side=302,pitch=side/8;
  brackets(g,x-19,y-14,side+38,side+28,P.lightCyan,a);
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const v=Math.sin(3.7*r+1.8*c)+Math.cos(2.3*c-r*.6);
    const inset=2.8+3.8*(1+v/2);
    g.data([x+c*pitch+inset,y+r*pitch+inset,pitch-2*inset,pitch-2*inset],
      v>0?P.blue:P.purple,.86*a);
  }
  type(g,'Transformer',394,227,39,a*labels);
  type(g,'W ∈ ℝ',301,683,46,a*labels,P.white,'left');
  type(g,'d×d',436,665,27,a*labels,P.white,'left');
  // A queue fills in front of the factorization. All three paths end at the stop.
  for(let j=0;j<3;j++){
    const yy=flowY+(j-1)*36;
    g.line([584,yy,749,yy],P.lightCyan,2.2,a,false,true);
    packet(g,[584,yy],[745-52*traffic,yy],phase+j/3,P.cyan,a,6);
    for(let k=0;k<3;k++)g.data([729-k*17,yy-5.5,10,11],P.coral,.87*a*traffic);
    g.line([1178,yy,1316,yy],P.green,2.2,a*(1-.72*traffic),true,true);
  }
  const cx=1506;
  g.glass([1345,187,322,550],P.blue,a);
  type(g,'GPU Tensor Core',cx,240,30,a*labels);
  for(let r=0;r<4;r++)for(let c=0;c<3;c++){
    const xx=1380+c*88,yy=302+r*66;
    g.rect([xx,yy,72,46],P.lightCyan,1.6,.91*a,true);
    for(let j=0;j<4;j++){
      const lit=.78+.10*Math.cos(tau*(phase+c/3+r/4+j/4));
      g.data([xx+8+j*15,yy+9,10,28],P.cyan,lit*a*(1-.68*hardware));
    }
  }
  type(g,'U Vᵀ',cx,638,49,polar*a*labels);
  type(g,'Polar factor',cx,694,23,polar*a*labels);
}

function gateFace(g:Stage,a:number) {
  g.glass([gate.x,gate.y,gate.w,gate.h],P.coral,a);
  for(let j=0;j<7;j++){
    const x=gate.x+26+j*53;
    g.line([x,gate.y-18,x+10,gate.y-41],P.coral,4,a);
    g.line([x,gate.y+gate.h+41,x+10,gate.y+gate.h+18],P.coral,4,a);
  }
  type(g,'Exact SVD',964,421,43,a);
  type(g,'per optimization step',964,495,28,a);
}

export function factorize(g:Stage,b:Clock) {
  const start=enter(b,'open'),form=enter(b,'product'),exact=enter(b,'exact',42);
  const stress=enter(b,'slow',40),asked=enter(b,'question'),busy=enter(b,'hardware');
  bench(g,start,elapsed(b,'open')/158,exact,busy,form);
  const scan=span(b,'weights','step'),sx=mix(252,534,scan);
  g.path([[sx-7,265],[sx,276],[sx+7,265]],P.gold,2.7,enter(b,'weights'),true);
  gateFace(g,exact);
  const named=enter(b,'student')*until(b,'exact');
  brackets(g,777,365,375,180,P.gold,named);
  const round=span(b,'product','polarForm');
  ellipse(g,850,455,41,19+22*round,P.gold,named,3);
  type(g,'Polar(Bₜ)',1013,455,43,named*until(b,'product'));
  type(g,'U Vᵀ',1013,455,48,named*form);
  // W identifies the Transformer parameter; Muon polarizes its momentum Bₜ.
  type(g,'Bₜ',668,355,36,enter(b,'muon'));
  g.line([1367,276,1645,276],P.lightCyan,2.4,enter(b,'gpu'),false,true);
  type(g,'Slow & Hardware-Unfriendly',964,660,30,stress,P.coral);
  inscription(g,b,['open','exact','question'],[
    '每步极因子硬件考题 · Polar Factor Systems Cost',
    '精确奇异值分解极慢 · Exact SVD Slow on GPUs',
    'GPU 真得每步硬算吗？ · Full SVD Every Step?']);
  type(g,'Run Full SVD Every Step on GPU?',965,201,36,asked,P.gold);
  type(g,'?',965,270,71,enter(b,'full'),P.gold);
  // Preserve the clear central lane below the modules for the compositor's 180-frame hold.
}

function fragments(g:Stage,t:number,a:number) {
  // A slice of the same red block separates along a fan of velocities.
  for(let r=0;r<3;r++)for(let c=0;c<7;c++){
    const px=gate.x+c*gate.w/7,py=gate.y+r*gate.h/3;
    const dx=(c-3)*27,dy=(r-1)*79+Math.sin(c*2.3+r)*35;
    const scale=1-.80*t;
    g.data([px+dx*t,py+dy*t,gate.w/7*.89*scale,gate.h/3*.80*scale],
      P.coral,.86*a*(1-t));
  }
}

// Singular values of an illustrative normalized two-axis input under Muon's
// quintic Newton–Schulz polynomial. The five sections are successive iterates.
const singular:XY[]=[[Math.sqrt(1-.25**2),.25]];
for(let k=0;k<5;k++){
  const poly=(s:number)=>3.4445*s-4.775*s**3+2.0315*s**5;
  const [major,minor]=singular[k];
  singular.push([poly(major),poly(minor)]);
}
const iterationNames=['X₁','X₂','X₃','X₄','X₅'];

export function multiply(g:Stage,b:Clock) {
  const no=enter(b,'answer',55),split=enter(b,'split',82),pure=enter(b,'pure');
  bench(g,1-enter(b,'split',33),elapsed(b,'answer')/158,1-no,1-no,1,until(b,'split'));
  gateFace(g,1-enter(b,'answer',18));
  fragments(g,no,Math.sin(Math.PI*no)*ease((no-.26)/.30));
  const rings=enter(b,'systems',38),ready=ease((split-.43)/.57);
  const five=enter(b,'five',64),poly=enter(b,'polynomial');
  const live=span(b,'ortho','matmul'),clock=(elapsed(b,'five')+.7*elapsed(b,'peak'))/109;
  const from=214,to=1196,yy=443;
  g.path([[from,236],[from,215],[to,215],[to,236]],P.lightCyan,2.3,ready,true);
  type(g,'Newton–Schulz',705,160,43,enter(b,'newton'));
  const base=[288,497,706,915,1124];
  const xAt=(i:number)=>mix(825+69*i,base[i],split);
  const aperture=mix(24,77,split);
  g.tex('X_0 \\propto B_t',from+4,293,30,'formula',{a:ready,align:'left',color:P.white});
  for(let i=0;i<5;i++){
    const x=xAt(i),lit=ease((live-i*.15)/.37);
    ellipse(g,x,yy,aperture,aperture,P.lightCyan,rings,2.8);
    g.dot(x,yy,aperture-3,P.blue,.34*rings);
    const [u,v]=singular[i],[U,V]=singular[i+1];
    const sx=aperture*.52*mix(u,U,lit),sy=aperture*.52*mix(v,V,lit);
    g.line([x-52,yy,x+52,yy],P.white,1.25,.63*ready);
    g.line([x,yy-52,x,yy+52],P.white,1.25,.63*ready);
    ellipse(g,x,yy,sx,sy,P.gold,rings,3.2);
    const angle=tau*(clock-i*.16);
    point(g,x+sx*Math.cos(angle),yy+sy*Math.sin(angle),5,P.gold,five);
    type(g,iterationNames[i],x,575,36,ready);
    if(i<4){
      const next=xAt(i+1),dx=aperture+5;
      g.line([x+dx,yy,next-dx,yy],P.green,2.8,rings,true,true);
      packet(g,[x+dx,yy],[next-dx,yy],clock+i*.25,P.green,five,5);
    }
  }
  g.tex('A = X X^\\top',390,672,34,'formula',{a:poly,color:P.white});
  g.tex("X' = aX + bAX + cA^2X",873,672,34,'formula',{a:poly,color:P.white,write:poly});
  g.path([[from,722],[from,740],[to,740],[to,722]],P.green,2.4,ready,true);
  type(g,'5 pure matmul iterations',705,802,32,pure,P.green);
  const xs=1271,w=420,stack=enter(b,'three',40);
  const core=ready*until(b,'three',24);
  g.rect([xs,239,w,461],P.cyan,2,core,true);
  type(g,'Tensor-core matmul',1481,308,32,core);
  // Read one row of X and one column of Xᵀ into the matching dot product.
  const row=span(b,'polynomial','standard')*2,column=span(b,'standard','peak')*2;
  const tile=[[1,0,1],[0,1,1],[1,1,0]];
  for(let m=0;m<3;m++){
    const startX=1301+134*m,top=412;
    for(let r=0;r<3;r++)for(let c=0;c<3;c++){
      const xx=startX+c*30,yy=top+r*30;
      const value=m===2?tile[r].reduce((v,t,j)=>v+t*tile[c][j],0):m===1?tile[c][r]:tile[r][c];
      const match=m===0?1-Math.min(1,Math.abs(r-row)):m===1?1-Math.min(1,Math.abs(c-column)):
        (1-Math.min(1,Math.abs(r-row)))*(1-Math.min(1,Math.abs(c-column)));
      g.rect([xx,yy,24,24],P.lightCyan,1.4,core,true);
      const ink=m===2?P.green:P.lightCyan;
      g.data([xx+4,yy+4,16,16],ink,core*(value ? .80+.10*match : .15));
    }
    type(g,['X','Xᵀ','XXᵀ'][m],startX+42,556,30,core);
  }
  type(g,'A = X Xᵀ',1481,639,29,core*enter(b,'standard'));
  const labels=['1. Matrix View','2. Spectral Orthogonalization','3. GPU-Native Matmuls'];
  for(let j=0;j<3;j++){
    const y=277+j*142,lit=enter(b,['matrix','spectra','native'][j],36);
    g.rect([xs,y,w,91],P.lightCyan,1.7,stack*(1-lit),true);
    g.glass([xs,y,w,91],j===2?P.green:P.blue,lit);
    type(g,labels[j],xs+w/2,y+45,j===1?25:29,lit);
    const parent=xs-36;
    g.path([[parent,yy],[parent,y+46],[xs,y+46]],P.green,2.4,lit,true);
  }
  g.line([1207,yy,1235,yy],P.green,2.7,stack,true,true);
  inscription(g,b,['approximate','cores','three'],[
    '五步牛顿舒尔茨逼近 · NewtonSchulz5 Polynomial',
    '纯矩阵乘法吃满张量核 · Pure Tensor-Core Matmuls',
    '三重巧思叠加成就 Muon · Matrix + Ortho + Systems'],220,93,34);
}
