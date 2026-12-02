import {Clock,Stage,P,ease,on,term,text} from './ink';

// A typeset excerpt of Su et al., RoFormer §3.2.1, eq. (12):
// https://arxiv.org/html/2104.09864v5#S3.E12
// Re is applied AFTER the conjugate product; taking Re of each factor loses
// the imaginary component. Small runs are real super/subscripts, not TeX.
type Part = string | [script: 'up'|'down', value: string];
const widths:Record<string,number>={' ': .29,'(': .389,')': .389,'[':.278,']':.278,',':.278,
  '−':.78,'=':.78,'*':.50,'θ':.53,W:1.028,R:.736,e:.445,f:.31,g:.50,i:.278,
  k:.528,m:.833,n:.556,q:.528,x:.528,y:.528};
function formula(g:Stage,runs:Part[],x:number,y:number,em:number,a:number){
  for(const run of runs){
    const script=typeof run!=='string',s=script?run[1]:run;
    const size=script?em*.69:em;
    const yy=y+(script?(run[0]==='up'?-.46:.29)*em:0);
    text(g,s,x,yy,size,P.bg,a,'left');
    x+=Array.from(s).reduce((w,c)=>w+(widths[c]??.55),0)*size;
  }
  return x;
}
function exponent(s:string):Part{return ['up',s];}
function subscript(s:string):Part{return ['down',s];}
export function roformer(g:Stage,b:Clock){
  const year=on(b,'year'),blog=on(b,'blog'),eq=on(b,'complex');
  const paper=1-ease((b.frame-b.row.frames+26)/25);
  g.paper([173,163,839,597],paper);
  text(g,'RoFormer',228,243,68,P.bg,paper,'left','source');
  text(g,'Enhanced Transformer with Rotary Position Embedding',230,311,26,P.bg,paper,'left','source');
  text(g,'3.2.1   A 2D case',230,387,30,P.bg,paper,'left','source');
  const x=239;
  const q:Part[]=['f',subscript('q'),'(x',subscript('m'),', m) = (W',subscript('q'),' x',subscript('m'),') e',exponent('imθ')];
  const k:Part[]=['f',subscript('k'),'(x',subscript('n'),', n) = (W',subscript('k'),' x',subscript('n'),') e',exponent('inθ')];
  formula(g,q,x,459,37,paper);
  formula(g,k,x,524,37,paper);
  formula(g,['g(x',subscript('m'),', x',subscript('n'),', m − n)'],x,595,33,paper);
  const phaseStart=formula(g,['= Re[(W',subscript('q'),' x',subscript('m'),')(W',subscript('k'),' x',subscript('n'),')',exponent('*'),' e'],x+25,652,34,paper);
  const phaseEnd=formula(g,[exponent('i(m−n)θ')],phaseStart,652,34,paper);
  formula(g,[']'],phaseEnd,652,34,paper);
  text(g,'(12)',964,520,25,P.bg,paper,'right');
  text(g,'Su et al., 2021',966,724,21,P.bg,paper,'right','source','serif');
  g.line([phaseStart,653,phaseStart+(phaseEnd-phaseStart)*eq,653],P.blue,2.5,paper*eq);

  const rail=1172,top=218,step=155,adopts=[year,on(b,'gptj'),on(b,'palm'),on(b,'standard')];
  const colors=[P.cyan,P.gold,P.green,P.green];
  const labels=['RoFormer','GPT-J','PaLM  →  LLaMA','2024+'];
  const note=['苏剑林 · 科学空间','开源 · EleutherAI','Google / Meta','主流模型 · Mainstream'];
  term(g,'复平面','Complex plane',1127,105,32,P.cyan);
  g.line([rail,top,rail,top+3*step],P.axis,2.2,1,false,true);
  text(g,'2021',rail-31,top,25,P.cyan,year,'right');
  for(let i=0;i<4;i++){
    const y=top+i*step,hi=adopts[i],color=colors[i];
    if(i>0)g.line([rail,y-step,rail,y-step+hi*step],color,3.5,hi,false,true);
    g.dot(rail,y,8,color,.27+.73*hi,true);
    const a=.21+.79*hi;
    if(i===2){
      text(g,'PaLM',rail+52,y,43,color,a,'left','anchor');
      text(g,'→  LLaMA',rail+191,y,43,color,.21+.79*on(b,'llama'),'left','anchor');
    }else text(g,labels[i],rail+52,y,43,color,a,'left','anchor');
    text(g,note[i],rail+53,y+47,26,P.white,i===0?.25+.75*blog:i===1?.21+.79*on(b,'community'):a,'left','source');
  }
}
