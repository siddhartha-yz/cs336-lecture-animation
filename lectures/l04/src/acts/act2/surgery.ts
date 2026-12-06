import {P, Stage, type Scene, type Pt, beat, between, text, term, bar, bracket, trace, vector,
  cross, causalTiles, ease, mix} from './ink';

const y0=620, left=325, right=1120, xmax=422, ymax=263;
const valueUnit=182;
const fname='def f(x):';
function keyPlane(g:Stage,x:number,a=1) {
  // Axes belong to this two-key subspace, not to the background.
  for(let i=1;i<=6;i++)g.line([x+64*i,y0+12,x+64*i,y0-ymax],P.axis,1,.48*a);
  for(let i=1;i<=4;i++)g.line([x-12,y0-60*i,x+xmax,y0-60*i],P.axis,1,.48*a);
  vector(g,x-23,y0,xmax+45,0,P.white,.79*a,2);
  vector(g,x,y0+19,0,-ymax-48,P.white,.79*a,2);
  g.path([[x+19,y0],[x+19,y0-19],[x,y0-19]],P.white,1.4,.75*a,true);
  g.tex('k_x',x+xmax+30,y0+36,34,'formula',{color:P.white,a});
  g.tex('k_{\\text{fn}}',x-42,y0-ymax-22,34,'formula',{color:P.white,a});
}
interface Components {
  old:number; other:number; fresh:number; aOld:number; aOther:number; aNew:number;
  ghost?:number; separate?:number;
}
function associations(g:Stage,x:number,s:Components) {
  const sep=s.separate??0;
  if(s.ghost){
    g.line([x+3,y0,x+valueUnit,y0],P.coral,2,s.ghost,false,false,true);
    g.line([x,y0-4,x,y0-202],P.green,2,s.ghost,false,false,true);
  }
  vector(g,x,y0,0,-202*s.other,P.green,s.aOther,6);
  vector(g,x,y0+sep,valueUnit*s.old,0,P.coral,s.aOld,6);
  vector(g,x,y0-sep,2*valueUnit*s.fresh,0,P.gold,s.aNew,6);
  text(g,fname,x+26,y0-219,29,P.green,s.aOther,'left','sample');
  text(g,'x = 1',x+112,y0+52,30,P.coral,s.aOld,'center','sample');
  text(g,'x = 2',x+315,y0-49,30,P.gold,s.aNew,'center','sample');
}
export const dilemma:Scene=(g,b)=>{
  const scalar=beat(b,'scalar'),uniform=beat(b,'uniform',56),old=beat(b,'old',45);
  const soon=beat(b,'later',46),next=beat(b,'new',42),wipe=beat(b,'wipe',90);
  const lost=beat(b,'loss',30),keep=beat(b,'keep',55),clash=beat(b,'clash',46),target=beat(b,'target');
  term(g,'标量衰减','Uniform Scalar Decay',960,125,48,1,'center');
  g.tex('S_{t-1} \\to \\gamma_t S_{t-1}',960,219,44,'formula',{color:P.gold,a:1-soon});
  text(g,'x = 1',686,218,37,P.coral,soon,'center','sample');
  text(g,'+50,000 tokens',960,218,34,P.white,soon);
  text(g,'x = 2',1234,218,37,P.gold,next,'center','sample');
  // One incoming assignment branches into two counterfactual writes.
  g.path([[686,249],[686,258],[1234,258],[1234,249]],P.gold,2,soon,true);
  keyPlane(g,left);keyPlane(g,right);
  for(const [x,isLeft] of [[left,true],[right,false]] as const) {
    const amount=isLeft?1-.982*wipe:1;
    const lit=.34+.66*scalar;
    const newLen=isLeft?beat(b,'loss',48):clash;
    associations(g,x,{old:amount*old,other:amount,fresh:newLen,aOld:old*(isLeft?1-wipe:.96),
      aOther:lit*(isLeft?1-.90*wipe:1),aNew:newLen,ghost:isLeft?.65*wipe:0,separate:isLeft?0:5*clash});
    if(isLeft) {
      cross(g,x,y0-202,11,P.coral,lost);
      g.tex('\\gamma_t \\to 0',x+175,752,44,'formula',{color:P.gold,a:wipe});
      term(g,'正交误删','Collateral Wipe',x+168,816,30,lost,'center',P.coral);
    } else {
      for(let i=0;i<6;i++)g.line([x+43+i*23,y0+8,x+53+i*23,y0-8],P.coral,3,clash);
      text(g,'1 + 2 = 3',x+342,706,29,P.coral,clash);
      g.tex('\\gamma_t \\to 1',x+174,752,44,'formula',{color:P.gold,a:keep});
      term(g,'新旧叠加','Value Collision',x+168,816,30,clash,'center',P.coral);
    }
  }
  term(g,'定向擦除？','Targeted Erasure?',960,285,31,target,'center',P.gold);
  // The bottom centre remains free for story.ts's post-speech timer.
  g.tex('\\gamma_t',left+155,749,40,'formula',{color:P.gold,a:uniform*(1-wipe)});
  g.tex('\\gamma_t',right+155,749,40,'formula',{color:P.gold,a:uniform*(1-keep)});
};

// Split the two factors visually: gamma still scales the entire state. Only the
// rank-one correction leaves the orthogonal subspace invariant. The plane below
// isolates it (gamma=1, normalized key); a complete deletion also requires beta=1.
export const projector:Scene=(g,b)=>{
  const named=beat(b,'delta'),gate=beat(b,'writeGate'),no=beat(b,'noop');
  const op=beat(b,'eraseOp'),id=beat(b,'identity'),geom=beat(b,'geometry',55);
  const intact=beat(b,'intact',55),erase=beat(b,'erase',50),write=beat(b,'write',70);
  const beta=erase;
  term(g,'门控记忆','Gated DeltaNet',219,114,38,1,'left',P.white);
  g.tex('S_t = \\gamma_t',465,207,48,'formula',{color:P.white});
  g.tex('(I - \\beta_t k_t k_t^\\top)',767,207,48,'formula',{color:P.cyan,a:.32+.68*op});
  g.tex('S_{t-1} +',1057,207,48,'formula',{color:P.white});
  g.tex('\\beta_t k_t v_t^\\top',1321,207,48,'formula',{color:P.magenta,a:.32+.68*gate});
  keyPlane(g,right);
  term(g,'键平面','Key Plane',right+190,300,31,1,'center');
  // The sheet sweeps perpendicular to the key; the green vector never shortens.
  const sweep=between(b,'geometry','erase');
  if(sweep>0 && erase<1){
    const sx=right+375*(1-sweep);
    g.glass([sx-8,y0-ymax+5,16,ymax+12],P.cyan,(1-erase)*.82);
  }
  associations(g,right,{old:1-erase,other:1,fresh:write,aOld:1-erase,aOther:1,aNew:write,
    ghost:.26*erase*(1-write)});
  term(g,'正交保留','Orthogonal Intact',right+184,748,34,intact,'center',P.green);

  const mx=403,my=370,mw=300,mh=224;
  g.tex('\\|k_t\\| = 1,\\quad \\gamma_t = 1',mx+mw/2,293,31,'formula',{color:P.white});
  bracket(g,mx,my,mw,mh,1,P.cyan);
  const dim=.20+.80*named;
  g.tex('1 - \\beta_t',mx+82,my+58,39,'formula',{color:P.magenta,a:(1-beta)*dim});
  text(g,'0',mx+82,my+58,45,P.cyan,beta);
  text(g,'0',mx+222,my+58,37,P.white,.45);
  text(g,'0',mx+82,my+171,37,P.white,.45);
  text(g,'1',mx+222,my+171,45,P.green,dim);
  g.tex('k_x',mx-65,my+58,33,'formula',{color:P.coral});
  g.tex('k_{\\text{fn}}',mx-65,my+171,33,'formula',{color:P.green});
  g.line([mx+36,628,mx+mw-36,628],P.magenta,2,gate,false,true);
  g.dot(mx+36+(mw-72)*beta,628,7,P.magenta,gate,true);
  g.path([[1194,238],[1194,248],[1448,248],[1448,238]],P.magenta,2.3,gate,true);
  g.tex('\\beta_t = 0',mx+mw/2,684,39,'formula',{color:P.magenta,a:no*(1-geom)});
  g.tex('\\beta_t : 0 \\to 1',mx+mw/2,684,39,'formula',{color:P.magenta,a:geom*(1-beta)});
  g.tex('\\beta_t = 1',mx+mw/2,684,39,'formula',{color:P.magenta,a:beta});
  term(g,'秩一擦除','Key Erasure',mx+mw/2,751,33,id,'center',P.cyan);
  const path:Pt[]=[[750,487],[836,487],[910,487],[986,487]];
  trace(g,path,op,P.cyan,3,op,5);
  text(g,'Yang et al., 2024',1734,828,20,P.white,1,'right','source');
};

function ellipse(g:Stage,cx:number,cy:number,r:number,a:number){
  const pts:Pt[]=Array.from({length:73},(_,i)=>{
    const th=i*Math.PI/36; return [cx+Math.cos(th)*r,cy+Math.sin(th)*r*.64];
  });
  g.path(pts,P.lightCyan,2,a,true);
}
export const descent:Scene=(g,b)=>{
  const eq=beat(b,'equals',50),err=beat(b,'error',38),step=beat(b,'step',75);
  const before=1-eq,tw=beat(b,'ttt',46),fast=beat(b,'fast',42),end=beat(b,'chunks',34);
  const project=beat(b,'projector',72), add=beat(b,'sum',54);
  const cx=564,cy=518;
  g.tex('(I - \\beta_t k_t k_t^\\top) S_{t-1} + \\beta_t k_t v_t^\\top',960,137,48,'formula',{color:P.white,a:before});
  g.tex('S_t = S_{t-1} - \\beta_t k_t e^\\top',960,137,52,'formula',{color:P.white,a:eq});
  g.tex('\\gamma_t = 1,\\quad \\|k_t\\| = 1',363,225,29,'formula',{color:P.white});
  g.tex('e = S_{t-1}^\\top k_t - v_t',977,220,37,'formula',{color:P.magenta,a:eq});
  // In the two value components, the loss is a circular bowl; vertical
  // foreshortening preserves its common minimum. The ball takes one step only.
  for(let i=1;i<=5;i++)ellipse(g,cx,cy,i*56,(.30+.12*i)*(.40+.6*project));
  g.line([cx-314,cy,cx+316,cy],P.axis,1.4,1,true,true);
  g.line([cx,cy+200,cx,cy-206],P.axis,1.4,1,true,true);
  g.tex('e_1',cx+326,cy+31,25,'formula');g.tex('e_2',cx+36,cy-210,25,'formula');
  const px=cx+201,py=cy-96, beta=.5;
  g.dot(cx,cy,5,P.white,1,true);
  g.line([px,py,cx,cy],P.gold,2.5,.69*err,true,true,true);
  g.dot(px,py,8,P.gold,.35*step,true);
  const ballX=mix(px,cx,beta*step),ballY=mix(py,cy,beta*step);
  trace(g,[[px,py],[mix(px,cx,beta),mix(py,cy,beta)]],step,P.gold,4.2,step);
  g.dot(ballX,ballY,12,P.gold,1,true);
  g.tex('-\\nabla_S \\mathcal{L}',cx+171,cy-17,31,'formula',{color:P.gold,a:err});
  g.tex('\\beta_t = \\frac{1}{2}',cx+165,cy+93,28,'formula',{color:P.gold,a:step});
  g.tex('e = 0',cx-42,cy+39,25,'formula',{color:P.white,a:add});
  g.tex('\\mathcal{L}(S) = \\frac{1}{2}\\|S^\\top k_t - v_t\\|^2',cx,766,34,'formula',{color:P.white});
  term(g,'在线最小二乘','Online Least Squares',cx,823,30,1,'center',P.lightCyan);
  const converge=beat(b,'same',66);
  const names=['Delta Rule · 1960','Fast Weights','Test-Time Training'];
  const ons=[1,fast,tw], ends=[418,520,623];
  for(let i=0;i<3;i++){
    const y=ends[i],a=ons[i];
    text(g,names[i],957,y-32,33,i===0?P.gold:P.lightCyan,a,'left','anchor');
    const pts:Pt[]=[[957,y],[1230,y],[1406,520],[1470,520]];
    g.path(pts,i===0?P.gold:P.lightCyan,2,.17,true);
    trace(g,pts,i===0?(.22+.78*beat(b,'step',100)):converge,i===0?P.gold:P.lightCyan,3,a,5);
  }
  // Fixed-size computation tile used again at the end of the derivation.
  bracket(g,1488,439,182,164,1,P.green);
  causalTiles(g,1500,450,142,3,end,.55+.45*end);
  term(g,'并行','Chunk Parallel',1579,677,29,end,'center',P.green);
};
