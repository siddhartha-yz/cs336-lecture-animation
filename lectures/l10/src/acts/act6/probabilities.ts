import {P, between, bracket, ease, math, mix, on, term, trace, type Painter, type Stage} from './ink';

const left = 370, span = 794, right = left+span;
const pY = 281, qY = 459, lowerY = 664, bandH = 50;
// The two-token case p(A)>q(A) from the lecture notes. Only the relative
// lengths matter. q and the unit scale stay fixed even when p crosses q.
const over = .71, targetA = .46, under = .29;
const at = (mass:number) => left+span*mass;

function scale(g: Stage) {
  g.line([left,231,left,745],P.axis,1.4,1,false,true);
  g.line([right,231,right,745],P.axis,1.4,.70,false,true,true);
  g.line([left,744,right,744],P.axis,1.4,1,false,true);
  for(const [x,s] of [[left,'0'],[right,'1']] as const) {
    g.line([x,736,x,753],P.axis,1.4);
    math(g,s,x,786,28);
  }
}

function measure(g:Stage,y:number,value:number,color:string,a:number) {
  g.rect([left,y,span,bandH],P.axis,1.25,.55,true);
  g.data([left,y,span*value,bandH],color,.88*a);
}

export const ratio: Painter = (g,b) => {
  scale(g);
  const p = on(b,'proposal',30), q = on(b,'target',27), rule = on(b,'accept',32);
  const less = between(b,'little','always'), more = between(b,'often','sometimes');
  const proposal = mix(over,under,less) + (over-under)*more;
  const alpha = Math.min(1,targetA/proposal);
  term(g,'草稿概率','Proposal',left+36,196,b.intro());
  term(g,'目标概率','Target',left+36,380,q);
  g.glass([1370,216,192,86],P.gold,mix(.30,1,on(b,'sample')));
  math(g,'x',1466,259,44,1);
  measure(g,pY,proposal,P.purple,p);
  measure(g,qY,targetA,P.cyan,q);
  measure(g,lowerY,alpha,P.gold,rule);
  math(g,'p(x)',left-48,pY+25,37,p,P.purple,'right');
  math(g,'q(x)',left-48,qY+25,37,q,P.lightCyan,'right');
  math(g,'α(x)',left-48,lowerY+25,37,rule,P.gold,'right');
  const compare = on(b,'same',34);
  g.line([at(targetA),pY+bandH+12,at(targetA),qY-10],P.lightCyan,1.5,compare,false,true,true);
  const formula = on(b,'smaller',36);
  math(g,'α(x) = min',1253,451,37,formula,P.white,'left');
  math(g,'(1,',1480,451,40,on(b,'one',20));
  const division = on(b,'divide',27);
  math(g,'q(x)',1574,414,35,division,P.lightCyan);
  g.line([1522,452,1626,452],P.white,1.8,division,false,true);
  math(g,'p(x)',1574,491,35,on(b,'denominator',26),P.purple);
  math(g,')',1656,451,49,division);
  const capped = on(b,'always',25)*(1-on(b,'often',23));
  bracket(g,at(targetA),right,599,10,P.gold,capped);
  math(g,'α(x) = 1',1466,632,38,capped,P.gold);
  math(g,'α(x) < 1',1466,632,38,on(b,'sometimes',25),P.gold);
  trace(g,[[left,lowerY+bandH+10],[at(alpha),lowerY+bandH+10]],
    between(b,'ratio','probabilities'),P.gold,on(b,'ratio'),2,5);
};

export const shortfall: Painter = (g,b) => {
  scale(g);
  const rejection = on(b,'reject',36), pick = on(b,'each',36), positive = on(b,'positive',33);
  const norm = between(b,'normalize','distribution'), sample = on(b,'token',32);
  const exact = on(b,'exact',34);
  const pEnd = at(over), qEnd = at(targetA);
  const candidate = 1-ease(positive*2);
  g.glass([1370,216,192,86],P.coral,mix(.35,1,rejection)*candidate);
  math(g,'x = A',1466,259,36,candidate);
  g.rect([1370,lowerY-18,174,86],P.gold,1.5,.56*on(b,'replacement'),true,true);
  term(g,'正残差','Positive residual',left,135,b.intro());
  term(g,'精确抽样','Exact sampling',1250,135,exact);
  math(g,'p',left-54,pY+25,40,1,P.purple,'right');
  math(g,'q',left-54,qY+25,40,1,P.lightCyan,'right');
  measure(g,pY,over,P.purple,1);
  measure(g,qY,targetA,P.cyan,1);
  // Both distributions now occupy [0,1]. A is left aligned, B is right aligned.
  // The shortfall for B is exactly [q(A),p(A)], between the old edges.
  for(const [y,end,ink] of [[pY,pEnd,P.purple],[qY,qEnd,P.cyan]] as const) {
    g.data([end,y,right-end,bandH],ink,.81*rejection);
    math(g,'A',(left+end)/2,y-43,29,rejection);
    math(g,'B',mix(end,right,.68),y-43,29,rejection);
    g.line([end,y-8,end,y+bandH+8],P.white,2,rejection);
  }
  // This reference outline never chases a sample or follows the normalization.
  g.rect([left-3,qY-3,span+6,bandH+6],P.lightCyan,2,rejection,true);
  const overlap = on(b,'short',35);
  for(const y of [pY,qY]) {
    g.data([left,y+bandH-9,qEnd-left,9],P.lightCyan,.86*overlap);
    g.data([pEnd,y+bandH-9,right-pEnd,9],P.lightCyan,.86*overlap);
  }
  g.data([qEnd,qY,pEnd-qEnd,bandH],P.gold,.89*positive);
  g.line([pEnd,pY+bandH+9,pEnd,qY-9],P.purple,1.5,pick,false,true,true);
  math(g,'[q(x) − p(x)]₊',1460,303,39,ease(2*positive-1),P.gold);
  g.line([1318,350,1648,350],P.white,1.7,on(b,'normalize'),false,true);
  math(g,'Σᵢ [q(i) − p(i)]₊',1460,397,35,on(b,'normalize'));
  math(g,'r(x) =',1204,349,32,on(b,'normalize'),P.white,'left');
  bracket(g,qEnd,pEnd,567,-12,P.gold,positive);
  const deposit = between(b,'positive','minus');
  const l = mix(qEnd,left,norm), r = mix(pEnd,right,norm);
  const y = mix(qY,lowerY,deposit);
  g.data([l,y,r-l,bandH],P.gold,.86*positive);
  g.rect([left,lowerY,span,bandH],P.axis,1.25,rejection*.55,true);
  math(g,'r',left-54,lowerY+25,40,norm,P.gold,'right');
  math(g,'r(A) = 0',left+133,609,29,norm);
  math(g,'r(B) = 1',right-110,609,29,norm,P.gold);
  // B conditional on rejection is distinct from the output law over both branches.
  const emit = between(b,'token','fails');
  trace(g,[[right+5,lowerY+25],[1355,lowerY+25]],emit,P.gold,sample,2.5,6);
  g.glass([1370,lowerY-18,174,86],P.gold,sample);
  math(g,'B',1457,lowerY+25,40,sample);
  math(g,'X ∼ q',1500,527,43,exact,P.lightCyan);
  trace(g,[[right+6,qY+25],[1255,qY+25],[1304,527],[1407,527]],
    between(b,'acceptance','targetLaw'),P.lightCyan,on(b,'acceptance'),2,6);
  trace(g,[[1457,lowerY-22],[1457,575],[1357,575],[1357,527],[1407,527]],
    between(b,'exactness','serving'),P.gold,on(b,'exactness'),2,6);
};
