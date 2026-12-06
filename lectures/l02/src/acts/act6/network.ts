import {type Painter, Stage, P, beat, between, math, code, name, line, brace, axisGrid, vector, pulse, clamp, ease, mix, type Pt} from './marks';

const stations = [485, 865, 1385], identities = ['W₁','W₂','W'];
// A weight array and its rectifier share one housing. The same rail returns in the question.
function network(g: Stage, y: number, input: number, layers: number[], weights: number, relu: number,
  fwd: number, rev: number) {
  const h=174, mid=y+h/2, end=1683;
  const edges:[[number,number],[number,number],[number,number],[number,number]]=
    [[319,477],[761,857],[1141,1377],[1661,end+66]];
  edges.forEach(([x,X])=>line(g,x,mid,X,mid,P.lightCyan,.68,2,true));
  axisGrid(g,[185,mid-50,129,100],3,4,P.lightCyan,input);
  math(g,'X',250,mid-92,40,P.lightCyan,input);
  stations.forEach((x,i)=>{
    const a=layers[i];
    g.glass([x,y,270,h],P.cyan,a);
    g.tex(['W_1','W_2','W_L'][i],x+77,y+43,40,'formula',{color:P.white,a,align:'center'});
    for(let r=0;r<3;r++)for(let c=0;c<4;c++){
      // The cells are addresses of the weight matrix, not invented weight values.
      g.data([x+27+c*25,y+86+r*19,23,17],P.blue,a*(.46+.42*weights));
    }
    line(g,x+146,y+26,x+146,y+h-26,P.lightCyan,a*.62,1.25);
    math(g,'ReLU',x+204,y+48,27,P.white,a);
    const ry=y+128;
    line(g,x+162,ry,x+247,ry,P.axis,a,1.3);
    line(g,x+204,ry+10,x+204,ry-54,P.axis,a,1.3);
    g.path([[x+165,ry],[x+204,ry],[x+238,ry-38]],P.gold,3.5,a*(.36+.64*relu),true);
  });
  for(let i=0;i<3;i++)g.dot(1225+20*i,mid-15,3,P.lightCyan,.8,true);
  const track:Pt[]=[[185,y+h+19],[end+68,y+h+19]];
  line(g,185,y+h+19,end+68,y+h+19,P.blue,.42,1.5);
  pulse(g,track,fwd,P.cyan);
  pulse(g,[...track].reverse(),rev,P.green);
}
export const testbed:Painter=(g,b)=>{
  const intro=1-ease((b.frame-216)/24), grow=between(b,'stack','train'), input=beat(b,'input');
  name(g,'第六幕','Act VI',184,119,40,intro);
  name(g,'深度测试网','Deep MLP',184,119,40,1-intro);
  const params=beat(b,'params',16), shape=beat(b,'shape',14);
  g.tex('N = L \\cdot D^2',1660,119,50,'formula',{color:P.gold,a:params,align:'right'});
  const layers=stations.map((_,i)=>i===0?1:.20+.80*ease(grow*1.6-i*.30));
  network(g,309,.65+.35*input,layers,beat(b,'weights'),beat(b,'relu'),between(b,'traverse','layers'),0);
  if(!grow){
    // The opening chapter lives on the preceding act's single matrix. Start
    // the wider network only when the voice actually says "stacks layers".
    const t=clamp(b.frame/Math.max(1,b.row.cues.stack));
    pulse(g,[[315,396],[478,396]],t,P.lightCyan);
    const col=Math.min(3,Math.floor(t*4));
    g.rect([512+col*25,395,23,55],P.gold,2.5,.88*(1-beat(b,'act',44)),true);
  }
  math(g,'B × D',250,562,34,P.lightCyan,shape);
  brace(g,485,1655,268,-12,P.cyan,.36+.64*beat(b,'blocks'));
  math(g,'L',1070,219,38,P.white,.5+.5*beat(b,'blocks'));
  stations.forEach((x,i)=>math(g,'D × D',x+135,562,33,P.white,beat(b,'weights')*layers[i]));
  const sweep=between(b,'sweep','total'), total=beat(b,'total',16);
  const y=681;
  line(g,185,y,1749,y,P.blue,.65,2);
  pulse(g,[[185,y],[1749,y]],sweep,P.cyan);
  for(const x of stations){
    g.rect([x,y-15,270,30],P.cyan,1.5,.24+.76*beat(b,'layers'),true);
    if(sweep>0)g.data([x,y-15,270*sweep,30],P.cyan,.86);
  }
  g.tex('2 B D^2',620,756,42,'formula',{color:P.lightCyan,a:beat(b,'sweep',14),align:'center'});
  name(g,'前向','Forward',1035,756,33,total);
  g.tex('2 B N\\text{ FLOPs}',1658,756,48,'formula',{color:P.cyan,a:total,align:'right'});
};

export const tape:Painter=(g,b)=>{
  name(g,'动态计算图','Autograd tape',184,111,40);
  const ix=beat(b,'input',15), iw=beat(b,'weights',15), pg=beat(b,'pred',12), loss=beat(b,'loss',12);
  const leaf=beat(b,'leaf'), back=beat(b,'backward',18), none=beat(b,'none',16);
  const x=184,w=388, y0=216, y1=484;
  for(const [j,v] of ['x','w'].entries()){
    const y=j?y1:y0,c=j?P.gold:P.lightCyan, a=j?.46+.54*leaf:.55+.45*ix, on=j?iw:ix;
    g.glass([x,y,w,134],c,a);
    code(g,v,x+39,y+48,40,P.white,a);
    vector(g,x+116,y+22,j?['1','1','1']:['1','2','3'],c,63,on);
    code(g,j?'requires_grad=True':'requires_grad=False',x+30,y+102,24,P.white,j?beat(b,'require'):.25+.75*ix);
  }
  const yp=406;
  const gx:Pt[]=[[572,283],[642,283],[713,yp]],gw:Pt[]=[[572,551],[642,551],[713,yp]];
  for(const [i,p] of [gx,gw].entries()){
    g.path(p,i?P.gold:P.lightCyan,2.5,.70,true);
    pulse(g,p,between(b,'dot','pred'),i?P.gold:P.lightCyan);
  }
  g.dot(713,yp,8,P.white,1,true);
  line(g,713,yp,786,yp,P.white,.72,2,true);
  g.glass([798,yp-77,290,154],P.blue,.54+.46*pg);
  code(g,'pred_y = x @ w',943,yp-33,25,P.white,1,'center');
  math(g,'6',943,yp+27,53,P.white,pg);
  line(g,1088,yp,1268,yp,P.lightCyan,.7,2.5,true);
  pulse(g,[[1093,yp],[1268,yp]],between(b,'target','loss'),P.cyan);
  g.glass([1280,yp-77,450,154],P.blue,.54+.46*loss);
  code(g,'loss',1505,yp-39,27,P.white,1,'center');
  g.tex('\\tfrac{1}{2}(6 - 5)^2 = 0.5',1505,yp+26,38,'formula',{color:P.white,a:loss,align:'center'});
  const route:Pt[]=[[1505,483],[1505,683],[377,683],[377,624]];
  g.path(route,P.green,2.5,.19+.81*back,true);
  pulse(g,route,between(b,'backward','g1'),P.green);
  code(g,'loss.backward()',1448,748,28,P.green,back,'center');
  code(g,'w.grad',184,793,36,P.green,beat(b,'grad'));
  ['g1','g2','g3'].forEach((k,i)=>vector(g,356+64*i,768,[String(i+1)],P.green,64,beat(b,k,10)));
  code(g,'leaf  ·  .grad = None',x+194,186,23,P.lightCyan,none,'center');
  for(const X of [943,1505])code(g,'non-leaf  ·  .grad = None',X,288,23,P.lightCyan,none,'center');
  g.tex('\\frac{\\partial\\,\\text{loss}}{\\partial\\,\\hat{y}} = 6 - 5 = 1',998,588,30,'formula',{color:P.green,a:back,align:'center'});
};

export const doubleQuestion:Painter=(g,b)=>{
  name(g,'算力','FLOPs',184,111,40);
  const t=beat(b,'tokens',16),two=beat(b,'two',16),call=beat(b,'call',15);
  math(g,'D tokens   ·   N parameters',1735,111,34,P.lightCyan,t,'right');
  network(g,208,1,[1,1,1],1,1,between(b,'forward','two'),between(b,'reverse','symmetric'));
  code(g,'loss.backward()',1725,463,26,P.green,call,'right');
  const x=505, unit=477;
  const forward=between(b,'forward','two'), rev=between(b,'reverse','symmetric');
  const twice=beat(b,'twice',51),four=beat(b,'four',12);
  [543,667].forEach((y,i)=>{
    name(g,i?'反向':'前向',i?'Backward':'Forward',184,y+29,33);
    g.rect([x,y,unit,58],i?P.coral:P.cyan,1.5,.48,true);
  });
  if(forward)g.data([x,543,unit*forward,58],P.cyan,.88);
  if(rev)g.data([x,667,unit*(rev+twice),58],P.coral,.88);
  line(g,x+unit,610,x+unit,748,P.white,.65*rev,1.5,false,true);
  g.tex('2 N D',x+unit+46,572,46,'formula',{color:P.cyan,a:two,align:'left'});
  g.tex('4 N D',x+2*unit+36,695,49,'formula',{color:P.coral,a:four,align:'left'});
  math(g,'?',x+2*unit+184,693,70,P.gold,beat(b,'symmetric'),'center');
  // The shared director keeps this pose and adds its own arc at y=836 after the voice.
};
