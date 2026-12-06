import {type Painter, type Pt, Stage, P, beat, between, math, code, name, line, cite, pulse,
  brace, ease, mix, clamp, tick} from './marks';

// lecture_02.py:638–656. Only whitespace and the omitted docstring differ;
// the long nn.Parameter call is wrapped instead of reducing the type size.
const excerpt=[
  'class Linear(nn.Module):',
  '    def __init__(self, input_dim: int, output_dim: int):',
  '        super().__init__()',
  '        self.weight = nn.Parameter(',
  '            torch.randn(input_dim, output_dim) / np.sqrt(input_dim))',
  '    def forward(self, x: torch.Tensor) -> torch.Tensor:',
  '        return x @ self.weight',
  '',
  'class Cruncher(nn.Module):',
  '    def __init__(self, dim: int, num_layers: int):',
  '        super().__init__()',
  '        self.layers = nn.ModuleList([',
  '            Linear(dim, dim) for i in range(num_layers)',
  '        ])',
  '        self.final = Linear(dim, 1)',
];
export const parameterTree:Painter=(g,b)=>{
  const reg=beat(b,'register'), sl=beat(b,'moduleList'), head=beat(b,'head'), mv=between(b,'move','device');
  const paper=beat(b,'open',24), px=143,py=131,pw=1036,ph=649;
  g.paper([px,py,pw,ph],paper);
  code(g,'lecture_02.py',px+37,py+37,24,P.bg,paper);
  const cy=(i:number)=>py+91+32.8*i;
  excerpt.forEach((v,i)=>code(g,v,px+37,cy(i),23,P.bg,paper));
  // A source margin bracket follows the line that creates the currently registered object.
  const yp=cy(3),ym=cy(11),yh=cy(14);
  for(const [y,h,a] of [[yp,47,beat(b,'parameter')*(1-sl)],[ym,74,sl*(1-head)],[yh,18,head]]){
    g.path([[px+26,y-13],[px+19,y-13],[px+19,y+h],[px+26,y+h]],P.blue,3.5,a,true);
  }
  cite(g,'Paszke et al., 2019',px+pw-34,py+ph-36,P.bg,paper);
  name(g,'参数登记','Registry',1223,149,35);
  // One root moves with *all* leaves into the destination device, including the head.
  const dx=mv*22,dy=mv*40,rootX=1234+dx,rootY=248+dy;
  g.rect([1209,232,568,473],P.cyan,2,mv,true);
  code(g,'GPU',1748,262,24,P.cyan,mv,'right');
  code(g,'state_dict()',rootX,rootY,34,P.gold,.35+.65*reg);
  const rows=['layers.0.weight','layers.1.weight','final.weight'];
  const sizes=['4,096','4,096','64'];
  const arrivals=['layer0','layer1','head'],counts=['count0','count1','count2'];
  line(g,rootX+15,rootY+35,rootX+15,rootY+274,P.gold,.22+.78*reg,2);
  rows.forEach((v,i)=>{
    const y=rootY+94+90*i,a=.18+.82*beat(b,arrivals[i]);
    line(g,rootX+15,y,rootX+54,y,P.gold,a,2);
    g.dot(rootX+57,y,4.7,P.gold,a,true);
    code(g,v,rootX+74,y,25,P.white,a);
    math(g,sizes[i],1726+dx,y,34,P.lightCyan,beat(b,counts[i],13),'right');
  });
  const total=beat(b,'total',16);
  line(g,rootX+70,rootY+323,1726+dx,rootY+323,P.blue,total,2);
  math(g,'8,256',rootX+72,rootY+374,56,P.gold,total,'left');
  math(g,'params',1726+dx,rootY+382,28,P.white,total,'right');
  code(g,'model.to(device)',1477,746,30,P.cyan,beat(b,'move'),'center');
};

const pdf=(u:number)=>Math.exp(-.5*u*u);
function curvePts(cx:number,base:number,sd:number,height:number,lo:number,hi:number,n=104):Pt[]{
  return Array.from({length:n+1},(_,i)=>{const z=mix(lo,hi,i/n);return [cx+sd*z,base-height*pdf(z)];});
}
const cy=643, cx=1255;
// Moving plotting units are shown by the two calibrated ticks. Bell area on
// the canvas is conserved: pixel height is inversely proportional to pixel σ.
function outputBell(g:Stage,sigma:number,ink:string,a:number,showTicks:number) {
  const logU=clamp(Math.log(sigma)/Math.log(128)), sd=mix(68,162,logU),h=202*68/sd;
  const lo=Math.max(-4.2,(802-cx)/sd),hi=Math.min(4.2,(1728-cx)/sd);
  g.path(curvePts(cx,cy,sd,h,lo,hi),ink,5,a,true);
  // Each hatch is a density ordinate, not an unnormalized change in histogram mass.
  for(let i=-16;i<=16;i++){
    const u=i/8,x=cx+sd*u;
    line(g,x,cy-1,x,cy-h*pdf(u),ink,a*.31,2.5);
  }
  const display=sigma>9?String(Math.round(sigma)):Number(sigma.toFixed(1)).toString();
  tick(g,cx-sd,cy,'−'+display,a*showTicks,ink);
  tick(g,cx+sd,cy,display,a*showTicks,ink);
}
function benchAxes(g:Stage,left=true) {
  if(left)line(g,191,cy,676,cy,P.axis,1,2,true);
  line(g,797,cy,1747,cy,P.axis,1,2,true);
  tick(g,cx,cy,'0');
}
function inputBell(g:Stage,a:number){
  const center=423,sd=62;
  g.path(curvePts(center,cy,sd,191,-3.6,3.6),P.lightCyan,4,a,true);
  // Same law for both input and weight — one dotted overlay, rather than two fictitious variances.
  g.path(curvePts(center,cy,sd,191,-3.6,3.6),P.cyan,2.5,a,true,true);
  for(let i=-7;i<=7;i++){const z=i/3.5;line(g,center+z*sd,cy-1,center+z*sd,cy-191*pdf(z),P.lightCyan,a*.33,2);}
  tick(g,center-sd,cy,'−1',a);tick(g,center,cy,'0',a);tick(g,center+sd,cy,'1',a);
}
function instrument(g:Stage){
  name(g,'输入与权重','Input / weight',184,110,35);
  name(g,'输出','Output',803,110,35);
}
function multiply(g:Stage,a:number) {
  line(g,705,222,1068,222,P.lightCyan,.45+.55*a,2,true);
  g.glass([1082,170,346,104],P.blue,.44+.56*a);
  code(g,'x @ w',cx,222,45,P.white,1,'center');
}
export const blowup:Painter=(g,b)=>{
  instrument(g); benchAxes(g);
  const width=beat(b,'width',13), init=beat(b,'randn'), op=beat(b,'product');
  const exp=between(b,'variance','sigma'), sigma=Math.pow(128,exp);
  code(g,'d_in = 16,384',188,223,40,P.gold,width);
  g.tex('x, w \\sim \\mathcal{N}(0, 1)',193,323,38,'formula',{color:P.lightCyan,a:.36+.64*init,align:'left'});
  inputBell(g,.32+.68*init);
  multiply(g,op);
  g.tex('\\sum_i x_i w_i',cx,326,44,'formula',{color:P.lightCyan,a:op*(1-beat(b,'variance',15)),align:'center'});
  const variance=beat(b,'variance',15);
  g.tex('\\operatorname{Var} = 16{,}384',cx,324,42,'formula',{color:P.coral,a:variance,align:'center'});
  outputBell(g,sigma,P.coral,.17+.83*op,op);
  g.tex('\\sigma = \\sqrt{16{,}384} = 128',cx,432,44,'formula',{color:P.coral,a:beat(b,'sigma',13),align:'center'});
  const deep=beat(b,'deep',27),risk=beat(b,'risk',14);
  line(g,190,781,679,781,P.axis,.5+.5*width,1.5);
  g.tex('\\operatorname{Var}(x_i w_i) = 1',423,741,31,'formula',{color:P.white,a:beat(b,'independent'),align:'center'});
  g.tex('128 \\to 128^2 \\to 128^3',982,781,34,'formula',{color:P.coral,a:deep,align:'center'});
  math(g,'⋯   Inf / NaN',1519,781,34,P.coral,risk);
};

export const scaling:Painter=(g,b)=>{
  const tail=between(b,'tails','weights'),cuts=beat(b,'trunc',25);
  const scaled=between(b,'fraction','one'), sigma=128**(1-scaled), unit=beat(b,'one',15);
  const shifting=b.frame>=b.row.cues.tails, working=1-beat(b,'tails',25);
  const lettering=ease((b.frame-b.row.cues.tails-26)/25);
  if(working>0){
    // Explicitly retire the output axes before opening the weight-coordinate close-up.
    const tmp=new Stage(g.bilingual);
    instrument(tmp);
    if(shifting)line(tmp,191,cy,676,cy,P.axis,1,2,true); else benchAxes(tmp);
    inputBell(tmp,1);
    code(tmp,'d_in = 16,384',188,223,40,P.gold);
    tmp.tex('x, w \\sim \\mathcal{N}(0, 1)',193,323,38,'formula',{color:P.lightCyan,a:1-beat(b,'divide'),align:'left'});
    tmp.tex('w = \\frac{z}{\\sqrt{d_{\\mathrm{in}}}}',193,323,40,'formula',{color:P.gold,a:beat(b,'divide'),align:'left'});
    tmp.tex('\\times \\frac{1}{128}',715,420,32,'formula',{color:P.gold,a:beat(b,'fraction'),align:'center'});
    line(tmp,654,482,780,482,P.gold,beat(b,'divide'),3,true);
    multiply(tmp,1);
    tmp.tex('\\operatorname{Var} = 16{,}384',cx,324,42,'formula',{color:P.coral,a:1-beat(b,'divide'),align:'center'});
    tmp.tex('\\sigma = \\sqrt{16{,}384} = 128',cx,432,44,'formula',{color:P.coral,a:1-scaled,align:'center'});
    tmp.tex('\\sigma \\approx 1',cx,364,52,'formula',{color:P.green,a:unit,align:'center'});
    // Cross color at fixed coordinates as the distribution itself contracts.
    if(!shifting) {
      outputBell(tmp,sigma,P.coral,1-scaled,1);
      outputBell(tmp,sigma,P.green,scaled,1);
    }
    tmp.tex('z \\sim \\mathcal{N}(0, 1)',423,744,33,'formula',{color:P.lightCyan,a:beat(b,'divide'),align:'center'});
    cite(tmp,'Glorot & Bengio, 2010',1732,790,P.white,beat(b,'cite'));
    for(const m of tmp.items)g.items.push({...m,a:m.a*working});
  }
  if(!shifting)return;
  // Keep the unit bell itself on screen while moving from normalized output
  // to the standard normal used to draw weights. Only the coordinate labels change.
  const a=lettering,x=mix(cx,1182,tail),base=mix(cy,634,tail);
  const sd=mix(68,131,tail),h=mix(202,273,tail),from=-4.25,to=4.25;
  name(g,'截断采样','Truncated normal',185,110,38,a);
  g.tex('z \\sim \\mathcal{N}(0, 1)',187,278,44,'formula',{color:P.lightCyan,a,align:'left'});
  g.tex('w = \\frac{z}{\\sqrt{d_{\\mathrm{in}}}}',187,376,38,'formula',{color:P.gold,a,align:'left'});
  code(g,'trunc_normal_(z,',190,492,30,P.white,cuts);
  code(g,'  a=-3, b=3)',190,538,30,P.white,cuts);
  line(g,mix(797,x+sd*from-12,tail),base,mix(1747,x+sd*to+20,tail),base,P.axis,1,2,true);
  g.path(curvePts(x,base,sd,h,-3,3),P.green,4.5,1,true);
  for(let i=-18;i<=18;i++){
    const z=i/6;
    line(g,x+sd*z,base-1,x+sd*z,base-h*pdf(z),P.green,.29,2.5);
  }
  tick(g,x,base,'0');tick(g,x-sd,base,'−1');tick(g,x+sd,base,'1');
  for(const sign of [-1,1]){
    const blade=beat(b,sign<0?'minus':'plus',25), xCut=x+sign*3*sd;
    const pts=sign<0?curvePts(x,base,sd,h,from,-3,30):curvePts(x,base,sd,h,3,to,30);
    g.path(pts,P.coral,4,a*(1-blade),true);
    line(g,xCut,mix(399,base-162,blade),xCut,mix(452,base+5,blade),P.cyan,a*cuts,3.5);
    g.tex(sign<0?'-3\\sigma':'+3\\sigma',xCut,base+47,32,'formula',{color:P.lightCyan,a:a*cuts,align:'center'});
  }
  brace(g,x-3*sd,x+3*sd,745,12,P.green,a*cuts);
  g.tex('-3 \\le z \\le 3',x,813,37,'formula',{color:P.green,a:beat(b,'plus',15),align:'center'});
  cite(g,'Glorot & Bengio, 2010',546,790,P.white,a);
};
