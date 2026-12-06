import {P, at, dim, ease, mix, swap, term, text, tween, type Draw, type Stage} from './ink';

// One screen unit is d. The down-projection is displayed transposed so
// that every slab has the same fixed height (including during the proof).
const D=131, W=4*D, L=249, R=1111, Y=310;
function slab(g:Stage,x:number,y:number,w:number,fill:string,a:number) {
  if(a>0)g.items.push({kind:'rect',box:[x,y,w,D],fill,line:P.white,st:1.5,a:.86*a,material:'data',main:true});
}
function unit(g:Stage,x:number,y:number,w:number,fill:string,name:string,a:number,inkA=1) {
  if(w<=0||a<=0)return;
  slab(g,x,y,w,fill,a);
  text(g,name,x+w/2,y+D/2,40,P.white,a*inkA);
}
function reference(g:Stage,a:number) {
  unit(g,L,Y,W,P.blue,'W₁',a);
  unit(g,L,Y+D,W,P.blue,'W₂ᵀ',a);
}
function rulers(g:Stage, wRight:number, leftLabel:string, rightLabel:string, a:number) {
  dim(g,L,Y-19,W,leftLabel,a,P.lightCyan);
  dim(g,R,Y-19,wRight,rightLabel,a,P.gold);
  for(const x of [L,R]){
    g.line([x-24,Y,x-24,Y+D],P.white,1.4,a);
    g.line([x-31,Y,x-16,Y],P.white,1.4,a);
    g.line([x-31,Y+D,x-16,Y+D],P.white,1.4,a);
    text(g,'d',x-46,Y+D/2,27,P.white,a);
  }
}
function totalBrace(g:Stage,x:number,a:number) {
  for(const side of [0,1]){
    const e=x+W*side, inside=x+W/2+(side?80:-80);
    g.path([[e,Y+2*D+12],[e,646],[inside,646]],P.lightCyan,1.6,a,true);
  }
}
function labels(g:Stage){
  term(g,'双矩阵','MLP',L+W/2,197,41,1,'center');
  term(g,'三矩阵','SwiGLU',R+W/2,197,41,1,'center');
}
function outline(g:Stage,a:number){
  // Both outlines represent exactly the original area, even while V protrudes.
  g.rect([L-3,Y-3,W+6,2*D+6],P.gold,1.6,a,true,true);
  g.rect([R-3,Y-3,W+6,2*D+6],P.gold,1.6,a,true,true);
}
function naive(g:Stage,base:number,extra:number) {
  unit(g,R,Y,W,P.blue,'W₁',base);
  unit(g,R,Y+D,W,P.blue,'W₂ᵀ',base);
  unit(g,R,Y+2*D,W*extra,P.coral,'V',extra,ease((extra-.7)/.3));
}
export const trap:Draw=(g,b)=>{
  labels(g);
  const two=at(b,'two',28),classic=at(b,'classic',30),gate=at(b,'gate',28),third=at(b,'extra',42);
  const four=at(b,'four',33),delta=at(b,'fifty',27),ask=at(b,'ask',24);
  const [symbolic,numeric]=swap(four);
  const ref=.18+.82*classic;
  reference(g,ref);naive(g,.18+.82*gate,third);
  totalBrace(g,L,two);outline(g,Math.max(.4,two));rulers(g,W,four>.5?'4d':'h',four>.5?'4d':'h',.18+.82*two);
  g.tex('2 d h',L+W/2,644,42,'formula',{color:P.lightCyan,a:two*symbolic});
  g.tex('8 d^2',L+W/2,644,48,'formula',{color:P.lightCyan,a:numeric});
  g.tex('3 d h',R+W/2,733,42,'formula',{color:P.coral,a:third*symbolic});
  g.tex('12 d^2',R+W/2,733,48,'formula',{color:P.coral,a:numeric});
  text(g,'+50%',944,437,70,P.coral,delta);
  text(g,'Params & FLOPs',944,510,24,P.white,delta);
  g.tex("h' / h =\\; ?",960,747,41,'formula',{color:P.gold,a:ask});
  term(g,'模型宽度','d',L,789,25,classic,'left');
  term(g,'隐藏宽度','h',L+218,789,25,classic,'left');
};
export const conservation:Draw=(g,b)=>{
  labels(g);
  const classic=at(b,'classic',34),eight=at(b,'eight',26);
  const third=at(b,'third',31),eq=at(b,'equal',37),ratio=at(b,'ratio',55);
  const lift=tween(b,'ratio',56,53),stitch=tween(b,'eightThirds',96);
  const approx=at(b,'approx',32),exact=at(b,'eightThirds',30);
  const w=mix(W,2*W/3,ratio),half=w/2;
  reference(g,1);
  // Retain the over-budget red slab until the algebra has named its replacement.
  const letters=1-tween(b,'ratio',15,-15)+tween(b,'ratio',20,55);
  const narrowing=(dy:number,color:string,name:string)=>{
    slab(g,R,Y+dy,w,color,1-ratio);
    slab(g,R,Y+dy,w,P.green,ratio);
    text(g,name,R+w/2,Y+dy+D/2,40,P.white,letters);
  };
  narrowing(0,P.blue,'W₁');narrowing(D,P.blue,'W₂ᵀ');
  if(!lift&&!stitch){
    narrowing(2*D,P.coral,'V');
  }else{
    // Split V once. Move its right half first, along the clear outer edge;
    // only after it has vacated the lower strip can the other half follow.
    const xf=(u:number)=>ease(u/.4),yf=(u:number)=>ease((u-.4)/.6);
    const p1=lift,p2=stitch;
    unit(g,R+mix(half,w,xf(p1)),Y+D*mix(2,0,yf(p1)),half,P.green,'V₂',1,p1);
    unit(g,R+mix(0,w,xf(p2)),Y+D*mix(2,1,yf(p2)),half,P.green,'V₁',1,p1);
  }
  totalBrace(g,L,1);totalBrace(g,R,stitch);outline(g,1);
  rulers(g,w,'4d',exact>.5?'(8/3)d':ratio>.99?'(2/3)h':ratio>0?'h′':'4d',1);
  const param=at(b,'formula',24);
  const [symbolic,numeric]=swap(eight),[termOut,equalIn]=swap(eq),[equalOut,solvedIn]=swap(approx);
  g.tex('2 d h',L+W/2,641,42,'formula',{color:P.lightCyan,a:classic*symbolic});
  g.tex('8 d^2',L+W/2,641,48,'formula',{color:P.lightCyan,a:numeric});
  g.tex("3 d h'",R+W/2,737,42,'formula',{color:P.gold,a:third*(1-stitch)});
  g.tex('8 d^2',R+W/2,641,48,'formula',{color:P.green,a:stitch});
  text(g,'≠',960,460,70,P.coral,eq*(1-ratio));
  text(g,'=',960,460,76,P.green,tween(b,'ratio',22,55));
  g.tex("3 d h'",960,96,40,'formula',{color:P.white,a:param*termOut});
  g.tex("3 d h' = 8 d^2",960,96,40,'formula',{color:P.white,a:equalIn*equalOut});
  g.tex("h' = \\frac{2}{3} \\cdot 4d = \\frac{8}{3} d",960,96,38,'formula',{color:P.green,a:solvedIn});
  g.tex("h' / h =\\; ?",960,747,41,'formula',{color:P.gold,a:1-classic});
  g.tex("h' / h = \\frac{2}{3}",800,783,36,'formula',{color:P.gold,a:ratio*(1-ease(stitch/.25)),align:'right'});
  g.tex('V = [\\, V_1 \\mid V_2 \\,]',800,783,36,'formula',{color:P.green,a:ease((stitch-.65)/.35),align:'right'});
  g.tex("h' \\approx 2.67\\, d_{\\text{model}}",1290,783,36,'formula',{color:P.white,a:approx});
};
