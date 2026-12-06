import {P,on,between,mix,ease,clamp,line,span,code,label,term,cell,matrix,dot,diamond,type Painter,type Stage,type Ink} from './instruments';

const scoreX=1400,scoreY=423,fullSide=326;
function score(g:Stage, side:number, a:number, warn:number, dimension:string) {
  const l=scoreX-side/2,t=scoreY-side/2;
  matrix(g,l,t,side,P.coral,a);
  // Independent dimension lines, outside the measured square.
  if(a>0){
    span(g,l,l+side,t-21,P.white,a);
    label(g,dimension,scoreX,t-56,28,P.white,a,'center','formula');
    g.path([[l+side+20,t],[l+side+30,t],[l+side+30,t+side],[l+side+20,t+side]],P.white,1.7,a,true);
    label(g,dimension,l+side+54,scoreY,28,P.white,a,'left','formula');
  }
  if(warn>0)g.rect([l-5,t-5,side+10,side+10],P.coral,2,warn,true);
}
function vector(g:Stage,x:number,y:number,ink:Ink,a:number){
  for(let j=0;j<8;j++)g.data([x+j*39,y-15,37,30],ink,a);
}
export const question:Painter=(g,b)=>{
  const att=on(b,'naive',49),prior=1-att,wrap=on(b,'wrapper'),ask=on(b,'ask');
  const grow=on(b,'length',64),s=on(b,'scores'),p=on(b,'softmax'),o=on(b,'output');
  term(g,'逐元素 · GELU',168,154,40,prior);
  term(g,'自注意力 · Self-attention',168,154,40,att);
  // First ask what compilation buys on a vector. Replace only the operand:
  // vectors of independent values become the rows and columns of S.
  const ca=.23+.77*on(b,'compile');
  const xd=193,w=760;
  code(g,'@torch.compile',xd+33,237,38,P.gold,prior*ca+att*wrap);
  g.rect([xd,192,w,400],P.gold,2.4,prior*ca+att*wrap,true);
  code(g,'def manual_gelu(x):',xd+36,357,33,P.white,prior);
  code(g,'a = 0.79788456 * (x + 0.044715*x**3)',xd+67,430,26,P.white,prior);
  code(g,'return 0.5 * x * (1 + torch.tanh(a))',xd+67,503,26,P.white,prior);
  code(g,'def naive_attn(Q, K, V):',xd+35,330,31,P.white,att);
  for(const [i,l,a] of [[0,'S = Q @ K.T',s],[1,'P = softmax(S)',p],[2,'O = P @ V',o]] as const){
    code(g,l,xd+70,400+i*69,35,P.white,att*(.19+.81*a));
    const sel=a*(i===0?1-p:i===1?1-o:1);
    line(g,xd+33,385+i*69,xd+33,415+i*69,[P.coral,P.gold,P.green][i],sel*att,4);
  }
  label(g,'x',scoreX-209,337,34,P.lightCyan,prior,'center');
  vector(g,scoreX-156,337,P.lightCyan,prior);
  line(g,scoreX,382,scoreX,445,P.white,prior*(.22+.78*on(b,'fused')),2,true);
  vector(g,scoreX-156,500,P.green,prior);
  label(g,'y',scoreX-209,500,34,P.green,prior,'center');
  label(g,'≈ 1.1 ms',scoreX,584,48,P.gold,on(b,'bandwidth')*prior,'center','number');
  label(g,'Triton?',scoreX,716,48,P.gold,on(b,'why')*prior,'center','question');
  score(g,mix(156,fullSide,grow),att*(.19+.81*s),grow,grow>.98?'64K':'N');
  g.tex('S = Q K^\\top',scoreX,639,30,'formula',{color:P.coral,a:att});
  // Sequence-length slider. The square scales in both dimensions, not just in area tint.
  const x0=232,x1=849,y=684,thumb=mix(x0,x1,grow);
  line(g,x0,y,x1,y,P.axis,att,2);
  line(g,x0,y,thumb,y,P.gold,att,3);
  dot(g,thumb,y,8,P.gold,att);
  code(g,'N',x0,y+45,29,P.white,att,'center');
  code(g,'64,000',x1,y+45,29,P.white,att,'center');
  const flash=on(b,'flash',16);
  label(g,'FlashAttention?',scoreX,739,53,P.gold,clamp(2*flash-1),'center','question');
  label(g,'?',scoreX,739,53,P.gold,ask*clamp(1-2*flash),'center','question');
  // The only countdown belongs to story.ts, after row.frames. Keep (960,836) empty.
};

export const reveal:Painter=(g,b)=>{
  const ctrl=on(b,'control'),broken=on(b,'break',44),split=on(b,'split',56);
  const alg=on(b,'algorithm',34),local=on(b,'local'),blocked=on(b,'invent'),hb=on(b,'hbm');
  const online=on(b,'online',42),phase=between(b,'online','matmuls');
  term(g,'图断裂 · Graph breaks',154,119,40);
  term(g,'算法边界 · Algorithmic blindness',1035,119,37,.18+.82*alg);
  code(g,'if x.sum() > 0:',164,246,42,P.coral,.22+.78*on(b,'branch'));
  const y=413,xs=[217,390,588+55*split,757+55*split];
  const names=['x','sum','f(x)','y'];
  // The cut opens only at the data-dependent scalar test.
  g.rect([154,350,706*(1-split)+300*split,126],P.cyan,2,.8,true);
  g.rect([mix(464,579,split),350,290,126],P.green,2,split,true);
  for(let i=0;i<4;i++){
    cell(g,xs[i]-47,y-29,94,58,names[i],i<2?P.blue:P.green,1,i===2?24:27);
    if(i<3){
      const left=xs[i]+58,right=xs[i+1]-61;
      if(i===1){
        line(g,left,y,right,y,P.lightCyan,1-broken,2,true);
        line(g,left,y,483,y,P.coral,broken,2);
        line(g,567,y,right,y,P.coral,split,2,true);
      }else line(g,left,y,right,y,P.lightCyan,1,2,true);
    }
  }
  const crack=[[512,335],[493,395],[517,407],[482,485]] as [number,number][];
  g.path(crack,P.coral,4,broken,true);
  const launches=on(b,'launches');
  label(g,'compiled region',309,526,28,P.lightCyan,launches,'center');
  label(g,'compiled region',724,526,28,P.green,launches,'center');
  // Keep the score plane across the answer cut. Change the other instruments
  // only after the outgoing question has cleared their part of the stage.
  if(b.frame<42){
    const enter=ease((b.frame-12)/30);
    for(const m of g.items)m.a*=enter;
  }
  // The full matrix from the question persists while the viewer considers the first wall.
  const l=scoreX-fullSide/2,t=scoreY-fullSide/2,fade=1-.79*ctrl*(1-alg);
  score(g,fullSide,fade*(1-.79*online),blocked,'64K');
  g.tex('S = Q K^\\top',scoreX,639,30,'formula',{color:P.coral,a:1-ctrl});
  label(g,'N × N',scoreX,622,34,P.coral,on(b,'quadratic')*clamp(1-2*hb),'center','formula');
  label(g,'HBM',scoreX,622,38,P.coral,clamp(2*hb-1)*(1-.79*online),'center');
  // Outline a tile in the *logical* score plane. The independent lower path
  // reads Q/K/V blocks, never tiles of a precomputed HBM score matrix.
  const col=phase*3, tile=fullSide/4;
  g.rect([l+tile*col,t+tile,tile,tile],P.gold,3,on(b,'softmax'),true);
  const yy=748;
  code(g,'Q, K, V',152,yy,33,P.white,online);
  line(g,318,yy,372,yy,P.green,online,2.5,true);
  cell(g,394,yy-35,249,70,'Q @ K.T',P.green,online,30);
  line(g,665,yy,706,yy,P.green,online,2.5,true);
  cell(g,728,yy-35,334,70,'online softmax',P.green,online,31);
  const acc=on(b,'sram');
  line(g,1084,yy,1126,yy,P.green,online,2.5,true);
  cell(g,1148,yy-35,253,70,'p @ V',P.green,online,30);
  line(g,1423,yy,1535,yy,P.green,acc,2.5,true);
  label(g,'O',1591,yy,43,P.green,acc,'center','formula');
  span(g,394,1401,807,P.green,online,9);
  label(g,'SRAM · max, sum, acc',899,849,28,P.green,online,'center');
  const token=clamp((b.frame-b.row.cues.sram)/(b.row.cues.matmuls-b.row.cues.sram));
  diamond(g,mix(1435,1520,token),yy,5,P.gold,acc*(1-on(b,'matmuls')));
};
