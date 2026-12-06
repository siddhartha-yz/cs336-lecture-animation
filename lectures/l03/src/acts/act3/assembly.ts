import {P, at, ease, focus, mix, node, relu, ring, samples, term, text, trace, tween,
  type Draw, type Pt} from './ink';

export const squared:Draw=(g,b)=>{
  const named=at(b,'model',38),big=at(b,'size',28),skip=at(b,'skip',42);
  const square=at(b,'square',56),zero=at(b,'zero',36),pos=at(b,'positive',55);
  const twin=at(b,'pair',38),parts=at(b,'sharding',75),sparse=at(b,'sparse',42),family=at(b,'family',29);
  term(g,'非门控例外','An ungated FFN',191,124,36);
  text(g,'Nemotron-4',1026,128,47,P.white,named,'left');
  text(g,'340B',1392,124,58,P.magenta,big,'left','number');
  const X=(z:number)=>518+155*z,Y=(v:number)=>599-96*v;
  g.line([199,599,847,599],P.axis,2,1,true,true);
  g.line([518,633,518,184],P.axis,2,1,true,true);
  for(const z of [-2,-1,0,1,2]){
    g.line([X(z),599,X(z),608],P.axis,1.4);
    text(g,String(z).replace('-','−'),X(z),632,24,P.white);
  }
  for(const v of [1,2,3,4]){
    g.line([508,Y(v),518,Y(v)],P.axis,1.4);
    text(g,String(v),486,Y(v),23,P.white,1,'right');
  }
  text(g,'z',854,621,28);
  g.tex('\\operatorname{ReLU}(z)',228,262,33,'formula',{color:P.gloss,a:1-square*.82,align:'left'});
  g.path(samples(z=>[X(z),Y(relu(z))],-2,2),P.gloss,3.4,1-.82*square,true);
  g.path(samples(z=>[X(z),Y(relu(z)**2)],-2,mix(-2,2,square)),P.magenta,5,square,true);
  g.tex('\\max(0, z)^2',233,334,40,'formula',{color:P.magenta,a:square,align:'left'});
  for(const z of [-1.8,-1.35,-.9,-.45]){
    g.line([X(z),577,X(z),594],P.magenta,1.6,zero,true);
    g.dot(X(z),Y(0),5.4,P.magenta,zero,true);
  }
  const z=mix(.1,1.85,pos);
  g.line([X(z),Y(0),X(z),Y(z*z)],P.magenta,1.3,pos,false,false,true);
  g.dot(X(z),Y(z*z),6.6,P.white,pos,true);
  g.tex('z \\le 0 \\implies f(z) = 0',483,734,35,'formula',{color:P.magenta,a:sparse,align:'center'});
  // W2 is drawn transposed: each column of W1 then aligns with the
  // corresponding row of W2 on the SAME device. No third projection.
  const x=1073,w=555,ys=[286,510],h=100;
  g.tex('W_1',x-33,ys[0]+50,31,'formula',{color:P.white,a:1,align:'right'});
  g.tex('W_2^\\top',x-33,ys[1]+50,31,'formula',{color:P.white,a:1,align:'right'});
  ys.forEach((y,i)=>{
    g.data([x,y,w,h],P.cyan,focus(twin)*.88);
    const n=i===0?parts:tween(b,'sharding',65,10);
    for(let j=1;j<8;j++){
      const xx=x+w*j/8;
      g.line([xx,y,xx,y+h*ease(n*1.55-(j-1)*.08)],P.white,1.5,n);
    }
  });
  const third=1-skip;
  if(third){
    g.rect([x,423,w,53],P.gold,2,.7*third,true,true);
    text(g,'V',x+w/2,450,29,P.gold,third);
  }
  for(let i=0;i<8;i++){
    const xx=x+w*(i+.5)/8,aa=parts;
    g.line([xx,ys[0]+h+3,xx,ys[1]-3],P.lightCyan,1.4,aa*.58,true,true);
    text(g,String(i),xx,647,23,P.white,aa);
  }
  term(g,'张量并行','TP = 8',x+w/2,707,30,parts,'center');
  // The transcript names an exception and calls ungated models rare; it
  // doesn't report a census. Name the other family instead of inventing dots.
  if(family){
    text(g,'SwiGLU',198,834,30,P.gold,family,'left');
    ['PaLM','LLaMA','Qwen','OLMo'].forEach((v,i)=>{
      const xx=448+i*265;
      g.dot(xx-24,833,4,P.gold,family);
      text(g,v,xx,833,27,P.white,family,'left');
    });
  }
};

export const assignment:Draw=(g,b)=>{
  const weights=at(b,'weights',40),width=at(b,'width',40),align=at(b,'align',33);
  const go=at(b,'forward',36),gate=at(b,'silu',44),mul=at(b,'multiply',45);
  const project=at(b,'project',38),res=at(b,'residual',32);
  term(g,'作业一','CS336 A1',187,123,42);
  text(g,'SwiGLU',843,125,45,P.gold,1,'right');
  const box:[number,number,number,number]=[185,205,768,528];
  g.glass(box,P.cyan,.93); // .38 × .93 = .3534 ink behind the source.
  const rows:[string,number,number][]=[
    ['d_ff = 64 * ceil((8/3 * d_model) / 64)',263,focus(width)],
    ['W1 = nn.Linear(d_model, d_ff, bias=False)',349,focus(weights)],
    ['W2 = nn.Linear(d_ff, d_model, bias=False)',397,focus(weights)],
    ['W3 = nn.Linear(d_model, d_ff, bias=False)',445,focus(weights)],
    ['w = torch.cat((W1.weight, W3.weight), dim=0)',537,focus(go)],
    ['a, v = F.linear(x, w).chunk(2, dim=-1)',587,focus(go)],
    ['y = W2(F.silu(a) * v)',665,focus(gate)],
  ];
  // Code keeps its size: the moving left margin selects a line, not a page.
  rows.forEach(([s,y,a])=>text(g,s,212,y,25,P.white,a,'left','sample','mono'));
  const marginY=mix(mix(mix(350,262,width),554,go),665,gate);
  g.line([196,marginY-17,196,marginY+17],P.gold,3.5,focus(weights));
  term(g,'对齐','Alignment',190,797,27,align,'left',P.lightCyan);
  g.tex('d_{\\mathrm{ff}} \\in 64\\mathbb{N}',520,799,31,'formula',{color:P.white,a:align,align:'center'});
  const left=1060,mid=1320,right=1644;
  const pipe=(pts:Pt[],p:number,c:string)=>{g.path(pts,c,2,.18,true);trace(g,pts,p,c,3.1,1,true,4.5);};
  // x is the normalized FFN input. r is a separate, untouched residual.
  text(g,'x : [B, N, d_model]',mid,142,28,P.white,1,'center','formula','mono');
  pipe([[mid,177],[mid,233]],Math.max(weights,go),P.cyan);
  node(g,[mid-147,236,294,68],'[W₁ ; W₃]',P.cyan,focus(weights),34);
  text(g,'[B, N, 2 d_ff]',mid,345,26,P.white,focus(go),'center','formula','mono');
  const p1:Pt[]=[[mid,375],[mid,389],[left+47,389],[left+47,430]];
  const p3:Pt[]=[[mid,389],[1487,389],[1487,430]];
  pipe(p1,go,P.cyan);pipe(p3,go,P.gold);
  node(g,[left-12,432,119,64],'SiLU',P.cyan,focus(gate),30);
  node(g,[1436,432,102,64],'v',P.gold,focus(go),33);
  pipe([[left+47,497],[left+47,554],[mid-25,554]],gate,P.cyan);
  pipe([[1487,497],[1487,554],[mid+25,554]],mul,P.gold);
  text(g,'[B, N, d_ff]',mid,477,23,P.white,gate,'center','formula','mono');
  ring(g,mid,554,25,P.green,focus(mul),2.8);text(g,'⊙',mid,554,33,P.white,focus(mul));
  pipe([[mid,582],[mid,630]],mul,P.green);
  node(g,[mid-66,634,132,64],'W₂',P.green,focus(project),36);
  pipe([[mid,700],[mid,749],[right-23,749]],project,P.green);
  text(g,'r',right,143,39,P.white);
  g.line([right,183,right,724],P.white,2.3,focus(weights),true,true);
  ring(g,right,749,22,P.white,focus(res),2.4);
  text(g,'+',right,748,36,P.white,focus(res));
  text(g,'[B, N, d_model]',1490,824,28,P.white,project,'center','formula','mono');
};
