import {P,Stage,Clock,at,span,ease,clamp,mix,low,txt,term,math,line,bracket,mesh,packet,type Pt} from './ink';
const colors=[P.cyan,P.green,P.purple,P.orange,P.green,P.purple,P.orange,P.cyan];
const indices=['₀','₁','₂','₃','₄','₅','₆','₇'];
function copy(g:Stage,x:number,y:number,w:number,h:number,c:string,a:number,variant:number,spec:number){
  // A small diagonal fingerprint makes the common initialization visible even
  // without color. Training changes the fingerprint, not the assignment labels.
  mesh(g,[x,y,w,h],4,4,c,a);
  for(let k=0;k<4;k++){
    const to=(k+((variant>>(k%3))&1)+variant%3)%4;
    const one=(row:number,alpha:number)=>g.data([x+w*k/4+1.5,y+h*row/4+1.5,w/4-3,h/4-3],P.lightCyan,a*alpha*.82);
    one(k,1-spec);one(to,spec);
  }
}
export function upcycle(g:Stage,b:Clock){
  const copies=span(b,'clone','identical'),r=at(b,'random',42),div=ease(span(b,'break','specialize'));
  const fresh=at(b,'scratch',56),past=1-.74*fresh,seed:Pt=[217,406];
  term(g,'稀疏升级','Sparse Upcycling',200,112,43,P.white);
  txt(g,'Komatsuzaki et al., 2022',1712,113,22,P.white,at(b,'author'),'right','source');
  copy(g,...seed,149,136,P.green,past,0,0);
  txt(g,'Dense FFN',292,593,34,P.green,past);
  g.path([[239,358],[239,330],[341,330],[341,358]],P.cyan,2.5,past,true);
  txt(g,'Attention',290,284,29,P.lightCyan,past);
  line(g,[390,473],[478,473],P.white,3,past,true);
  const xs=Array.from({length:8},(_,i)=>527+i*153),rw=24;
  g.path([[1110,202-rw],[1153,202],[1110,202+rw],[1067,202],[1110,202-rw]],P.gold,3,past*low(r),true);
  term(g,'随机路由','Random Router',1110,147,30,P.gold,past*r,'center');
  line(g,[1110,230],[1110,294],P.gold,3,past*low(r));
  line(g,[xs[0]+53,294],[xs[7]+53,294],P.gold,2.5,past*low(r));
  for(let i=0;i<8;i++){
    const x=xs[i],xc=x+53,t=ease(copies*1.63-i*.088),hot=past*low(r);
    const fork:Pt[]=[[1110,232],[1110,294],[xc,294],[xc,399]];
    line(g,[xc,294],[xc,396],P.gold,2,hot,true);
    g.rect([x,422,106,101],P.green,1.6,past*.33,true);
    if(t>0){
      const u=clamp(t*2.8),xx=mix(seed[0],x,t),yy=mix(seed[1],422,t)-60*4*t*(1-t);
      copy(g,xx,yy,mix(149,106,t),mix(136,101,t),P.green,past*u*(1-div),i,0);
      copy(g,x,422,106,101,colors[i],past*div,i,div);
    }
    txt(g,'E'+indices[i],xc,570,27,P.white,past*t);
    const flow=span(b,'train','specialize')*2.35-i%3*.27;
    packet(g,fork,flow,colors[i],past*r,6);
  }
  const mp=at(b,'minicpm'),qw=at(b,'qwen');
  txt(g,'MiniCPM',227,704,35,P.white,past*mp,'left');
  math(g,'2.4B',226,774,41,P.green,past*at(b,'sourceModel'),'left');
  math(g,'→ 13.4B',349,774,41,P.green,past*at(b,'targetModel'),'left');
  txt(g,'Qwen',716,704,35,P.white,past*qw,'left');
  txt(g,'1.5-MoE',843,704,35,P.white,past*at(b,'qmoe'),'left');
  math(g,'1.8B',716,774,41,P.cyan,past*at(b,'qbase'),'left');
  math(g,'→ A2.7B',838,774,41,P.cyan,past*at(b,'qactive'),'left');
  // A fresh (uncopied) seed starts its own training path.
  mesh(g,[1286,700,60,61],4,4,P.gold,fresh);
  line(g,[1316,696],[1316,638],P.gold,3,fresh);
  g.path([[1316,638],[1380,652],[1316,671]],P.gold,3,fresh,true);
  term(g,'原生预训练','From Scratch',1380,710,29,P.gold,fresh);
  txt(g,'Train MoE',1380,776,31,P.white,fresh,'left');
}

// These same eight cells will light up again in the frontier cross-section.
const activeSlots=[3,27,70,98,135,171,212,244];
export function bank(g:Stage,x:number,y:number,w:number,h:number,rows:number,a:number,lit=0){
  const cw=w/16,ch=h/rows;
  mesh(g,[x,y,w,h],16,rows,P.green,a*(1-.75*lit));
  if(lit>0)for(const k of activeSlots)g.data([x+k%16*cw+.8,y+Math.floor(k/16)*ch+.8,cw-1.6,ch-1.6],P.gold,a*lit);
}
export function lineage(g:Stage,b:Clock){
  const v1=at(b,'one'),v2=at(b,'two'),v3=at(b,'three'),a1=low(v1)*(1-.82*v2),a2=low(v2)*(1-.82*v3),a3=low(v3);
  const shared=at(b,'shared'),device=at(b,'dev'),comm=at(b,'comm'),active=at(b,'active');
  // Stair risers are architecture, not text containers: undivided matrices,
  // node boundaries and active gates are independently legible on each die.
  const bases:Pt[]=[[197,700],[655,700],[655,626],[1218,626],[1218,551],[1737,551]];
  g.path(bases,P.axis,2.5,1,true);
  txt(g,'DeepSeekMoE',193,315,45,P.cyan,low(v1),'left');
  term(g,'原型','V1 / Platonic Ideal',194,381,27,P.white,low(v1));
  for(let j=0;j<6;j++)mesh(g,[205+j*44,474,32,132],2,6,P.cyan,a1);
  g.path([[487,464],[487,615]],P.axis,2,a1,true);
  mesh(g,[514,474,80,132],3,6,P.green,a1*low(shared));
  txt(g,'Fine + shared',393,660,28,P.white,a1);
  txt(g,'Top-K  /  Switch aux loss',398,757,28,P.cyan,a1*at(b,'aux'));
  txt(g,'DeepSeek-V2',720,240,45,P.green,low(v2),'left');
  term(g,'设备与通信','Device & Comm',722,307,27,P.white,a2);
  bank(g,748,385,311,165,10,a2);
  for(let j=0;j<2;j++)mesh(g,[1083+j*44,385,32,165],2,7,P.green,a2);
  bracket(g,740,900,362,11,P.gold,a2*device);
  bracket(g,910,1068,362,11,P.gold,a2*device);
  txt(g,'160 routed   +   2 shared',951,589,29,P.white,a2);
  txt(g,'Balancing losses',948,692,31,P.green,a2*comm);
  txt(g,'DeepSeek-V3',1280,153,49,P.gold,low(v3),'left');
  term(g,'无辅助偏置','Aux-Free Bias',1284,220,28,P.white,a3*at(b,'bias'));
  bank(g,1310,276,333,202,16,a3,at(b,'experts',48));
  mesh(g,[1667,276,39,202],2,12,P.green,a3);
  txt(g,'256 routed   +   1 shared',1508,513,29,P.white,a3*at(b,'experts'));
  g.tex('\\operatorname{Top\\text{-}8}(s_i + b_i)',1510,610,33,'formula',{color:P.gold,a:a3*at(b,'bias')});
  txt(g,'Sigmoid',1513,666,28,P.green,a3*at(b,'sigmoid'));
  // Expert selection and the *model parameter* ratio are different quantities.
  const total=at(b,'total');
  g.rect([1278,734,430,32],P.gold,2,a3*total,true);
  g.data([1278,734,430*37/671,32],P.gold,a3*active);
  txt(g,'37B active',1278,809,29,P.gold,a3*active,'left');
  txt(g,'671B total',1708,809,29,P.white,a3*total,'right');
}
