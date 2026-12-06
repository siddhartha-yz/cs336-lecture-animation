import {P,Stage,Clock,at,span,low,clamp,ease,mix,txt,term,math,line,mesh,bracket,packet,type Pt} from './ink';
import {withZLoss,withoutZLoss,denseTrain,denseValidation,sparseTrain,sparseValidation,type Sample} from './curves';

const lossPath=(ps:Sample[]):Pt[]=>ps.map(([tokens,loss])=>[1055+(tokens-10)*600/740,635-(loss-2.1)*313/1.9]);
const noisy=lossPath(withoutZLoss),regularized=lossPath(withZLoss);
function scan(g:Stage,points:Pt[],u:number,c:string,st:number,a:number){
  if(u<=0||a<=0)return;
  if(u>=1){g.path(points,c,st,a,true);return;}
  const x=mix(points[0][0],points.at(-1)![0],u),i=points.findIndex(p=>p[0]>=x);
  if(i<=0)return;
  const lo=points[i-1],hi=points[i];
  const y=mix(lo[1],hi[1],clamp((x-lo[0])/Math.max(.001,hi[0]-lo[0])));
  g.path([...points.slice(0,i),[x,y]],c,st,a,true);
  g.dot(x,y,5,c,a,true);
}
export function stability(g:Stage,b:Clock){
  const a=ease(b.frame/24),router=at(b,'router'),prec=at(b,'fp32',22),z=at(b,'zloss');
  const smooth=at(b,'smooth',54);
  g.paper([154,116,1612,663],a);
  // Ink on paper. The measured OLMoE paths remain separate experiments:
  // the red run is de-emphasized, never morphed into made-up intermediate losses.
  txt(g,'ST-MoE',235,193,47,P.bg,a,'left');
  txt(g,'OLMoE',1027,193,47,P.bg,a,'left');
  term(g,'专家','Experts',252,292,31,P.bg,a);
  mesh(g,[254,348,206,129],8,5,P.green,a);
  txt(g,'BF16 / FP8',356,534,32,P.bg,a*low(at(b,'bf16')));
  line(g,[552,410],[492,410],P.bg,2.1,a,true);
  g.rect([582,350,269,122],P.bg,2,a,true);
  g.tex('\\exp(z_i)',716,411,46,'formula',{color:P.bg,a});
  term(g,'路由器','Router',596,292,32,P.bg,a);
  if(router){
    bracket(g,566,867,329,36,P.cyan,a*router*low(at(b,'cast')));
    bracket(g,566,867,494,-34,P.cyan,a*router*low(at(b,'cast')));
  }
  txt(g,'float32',716,534,36,P.bg,a*prec);
  const lock=at(b,'squared',37);
  line(g,[257,622],[257,678],P.gold,6,a*z);
  txt(g,'Router Z-Loss  /  token',277,598,25,P.bg,a*z,'left');
  g.tex('\\mathcal{L}_z = \\bigl(\\log \\sum_i \\exp z_i\\bigr)^2',282,654,36,'formula',{color:P.bg,a:a*z,align:'left'});
  g.path([[810,625],[835,625],[835,681],[810,681]],P.gold,3.5,a*lock,true);
  txt(g,'Training loss',1042,260,31,P.bg,a,'left');
  line(g,[1031,306],[1031,646],P.bg,2,a);line(g,[1031,649],[1671,649],P.bg,2,a);
  for(const v of [2.5,3,3.5,4]){
    const y=635-(v-2.1)*313/1.9;
    line(g,[1025,y],[1031,y],P.bg,1.6,a);
    txt(g,v.toFixed(1),1007,y,22,P.bg,a,'right','number');
  }
  for(const v of [10,250,500,750]){
    const x=1055+(v-10)*600/740;
    line(g,[x,649],[x,656],P.bg,1.6,a);
    txt(g,''+v,x,688,23,P.bg,a,'center','number');
  }
  txt(g,'Tokens (B)',1280,722,24,P.bg,a);
  scan(g,noisy,.10+.90*span(b,'exp','stmoe'),P.coral,2.6,a*(1-.82*smooth));
  scan(g,regularized,ease(span(b,'smooth','spikes')),P.green,3.6,a);
  line(g,[1335,261],[1371,261],P.coral,3,a*(1-.55*smooth));
  txt(g,'No Z-loss',1386,260,24,P.bg,a*(1-.55*smooth),'left');
  line(g,[1519,261],[1554,261],P.green,3,a*smooth);
  txt(g,'Z-loss',1569,260,24,P.bg,a*smooth,'left');
  txt(g,'Zoph et al., 2022; Muennighoff et al., 2024',1727,751,18,P.bg,a,'right','source','serif');
}

const cbPlot=(ps:Sample[],x:number):Pt[]=>ps.map(([u,error])=>[x+u*506,461-error*11.6]);
const cb=[{train:cbPlot(denseTrain,301),val:cbPlot(denseValidation,301)},
  {train:cbPlot(sparseTrain,1089),val:cbPlot(sparseValidation,1089)}];
// Vertical slices of the genuine validation-minus-training gap, in the same
// transformed coordinates as the two curves. A single translucent material,
// no interpolated "after treatment" validation curve.
function gapFill(g:Stage,lo:Pt[],hi:Pt[],a:number){
  if(a<=0)return;
  for(let i=0;i<lo.length-1;i++){
    const x=lo[i][0],y1=(lo[i][1]+lo[i+1][1])/2,y2=(hi[i][1]+hi[i+1][1])/2;
    g.items.push({kind:'rect',box:[x,Math.min(y1,y2),lo[i+1][0]-x+.12,Math.abs(y1-y2)],
      fill:P.coral,st:0,a:.34*a,main:false});
  }
}

export function finetune(g:Stage,b:Clock){
  const a=ease(b.frame/24),gap=at(b,'gap',35),freeze=at(b,'freeze'),tune=at(b,'attn');
  const expand=at(b,'expand'),scale=at(b,'sft');
  txt(g,'SuperGLUE  /  CB',210,104,38,P.white,a,'left');
  txt(g,'Zoph et al., 2022',1685,104,21,P.white,a,'right','source');
  const history=.13+.87*span(b,'active','gap');
  for(let i=0;i<2;i++){
    const x=i?1089:301,{train,val}=cb[i],u=i?at(b,'moe',34):at(b,'dense',34),ink=.60+.4*u;
    txt(g,i?'Sparse MoE':'Dense',x+253,179,38,i?P.green:P.cyan,a);
    const left=x-15,base=482;
    line(g,[left,238],[left,base],P.axis,2,a);line(g,[left,base],[x+519,base],P.axis,2,a,true);
    for(const v of [0,10,20]){
      const y=461-v*11.6;line(g,[left-7,y],[left,y],P.axis,2,a);
      txt(g,''+v,left-23,y,24,P.white,a,'right','number');
    }
    if(i)gapFill(g,train,val,a*gap);
    scan(g,train,history,P.cyan,3.8,a*ink);
    scan(g,val,history,i?P.coral:P.gold,3.8,a*ink);
    txt(g,'Step',x+503,523,24,P.white,a,'right');
    line(g,[x+25,523],[x+57,523],P.cyan,3.2,a);
    txt(g,'Train',x+73,523,25,P.white,a,'left');
    line(g,[x+186,523],[x+218,523],i?P.coral:P.gold,3.2,a);
    txt(g,'Validation',x+234,523,25,P.white,a,'left');
  }
  txt(g,'100 − score',207,180,23,P.white,a,'left','formula');
  term(g,'过拟合','Overfitting',1091,105,31,P.coral,a*gap);
  // Keep prescription bays visible as the panels are drawn; the locked expert
  // weights and the trainable attention path have distinct destinations.
  const y=688;
  for(let k=0;k<4;k++)mesh(g,[290+k*45,y-32,35,64],2,4,P.green,a*(.19+.81*at(b,'remedies')-.56*freeze));
  const lockX=382;
  g.path([[lockX-13,618],[lockX-13,601],[lockX-7,593],[lockX+7,593],[lockX+13,601],[lockX+13,618]],P.lightCyan,3.5,a*freeze,true);
  g.data([lockX-19,618,38,26],P.lightCyan,a*freeze);
  g.rect([549,y-32,201,64],P.cyan,2.5,a*low(tune),true);
  txt(g,'Attention',650,y,32,P.white,a*low(tune));
  packet(g,[[555,739],[744,739]],span(b,'tune','expand'),P.cyan,a,7);
  term(g,'冻结专家','Freeze MoE',379,793,27,P.lightCyan,a*freeze,'center');
  txt(g,'Tune Attn',652,793,29,P.cyan,a*tune);
  for(let j=0;j<3;j++){
    const yy=y+(j-1)*34;
    for(let k=0;k<5;k++){
      const xx=1037+k*32;
      g.data([xx,yy-8,20,16],P.gold,a*low(expand)*(.78+.22*(k%2)));
    }
    const stream:Pt[]=[[1204,yy],[1330,y]];
    g.path(stream,P.gold,2.5,a*low(expand),true);
    packet(g,stream,span(b,'expand','sft')*1.5-j*.2,P.gold,a,6);
  }
  txt(g,'1.4M',1477,676,65,P.gold,a*scale);
  txt(g,'SFT examples',1479,758,29,P.white,a*scale);
}
