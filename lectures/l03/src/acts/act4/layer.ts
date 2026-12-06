import {Clock,Stage,P,arc,dim,disc,ease,labelBox,needle,on,pulse,span,term,text,translated,wire,type Pt} from './ink';

export function ports(g:Stage,b:Clock){
  const cache=on(b,'cache'),linear=on(b,'linear'),q=on(b,'q'),k=on(b,'k'),v=on(b,'value');
  const x=[885,1170,1550],bus=740;
  term(g,'逐对乘法','Pairwise multiply',173,114,35,P.green);
  g.tex('\\cos(m\\theta_k)',291,243,34,'formula',{color:P.cyan,a:dim(cache)});
  g.tex('\\sin(m\\theta_k)',549,243,34,'formula',{color:P.gold,a:dim(cache)});
  // The rows of the trigonometric cache are positions; two coordinates
  // consume one cosine and one sine. No d × d matrix is built.
  const m=1+Math.round(2*span(b,'ids','dense'));
  for(let i=0;i<4;i++){
    const y=316+i*64,a=dim(i===m?cache:0),ang=i*Math.PI/6;
    text(g,'m = '+i,205,y,23,P.white,a,'right');
    g.data([236,y-24,160,49],P.lightCyan,a);
    g.data([454,y-24,160,49],P.gold,a);
    text(g,Math.cos(ang).toFixed(3),316,y,27,P.bg,a,'center','number','mono');
    text(g,Math.sin(ang).toFixed(3),534,y,27,P.bg,a,'center','number','mono');
  }
  g.tex('\\theta_k = \\pi/6',402,566,28,'formula',{color:P.white,a:cache});
  g.tex('(a, b) \\mapsto (ca - sb,\\, sa + cb)',402,667,31,'formula',{color:P.white,a:linear});
  g.tex('O(d)',402,764,42,'formula',{color:P.green,a:linear});

  const outY=151,scoreY=257,rotY=443,projY=632;
  term(g,'逐层注意力','Every attention layer',x[0]-80,84,31,P.white,dim(on(b,'layer')));
  g.tex('x_m',x[1],810,40,'formula',{color:P.white});
  g.line([x[1],780,x[1],bus],P.white,2.5,1,false,true);
  g.line([x[0],bus,x[2],bus],P.white,2,1,false,true);
  const feed=on(b,'install',48),cacheY=316+m*64;
  const rail:Pt[]=[[614,cacheY],[676,cacheY],[676,389],[1106,389],[1106,rotY],[1119,rotY]];
  wire(g,rail,P.green,feed,1.8);
  wire(g,[[818,389],[818,rotY],[834,rotY]],P.green,feed,1.8);
  g.dot(818,389,4,P.green,feed);
  const cols=[P.cyan,P.gold,P.blue];
  for(let i=0;i<3;i++){
    const hi=i===0?q:i===1?k:v,ink=cols[i];
    const pts:Pt[]=[[x[i],bus],[x[i],projY+34]];
    wire(g,pts,ink);
    g.glass([x[i]-72,projY-34,144,68],ink);
    g.tex(`W_${['Q','K','V'][i]}`,x[i],projY,34,'formula',{color:P.white});
    const top=i===2?outY:rotY+49;
    g.line([x[i],projY-35,x[i],top],ink,i===2?3.5:2.5,1,true,true);
    text(g,['Q','K','V'][i],x[i]+43,552,34,ink,1,'left');
    if(i<2){
      disc(g,x[i],rotY,49,.24+.76*hi);
      needle(g,x[i],rotY,43,Math.PI/6*m*hi,P.green,dim(hi),4.2);
      arc(g,x[i],rotY,28,0,Math.PI/6*m*hi,P.green,hi,2.5);
      const neck=scoreY+86,dest=985+87*i;
      const path:Pt[]=[[x[i],rotY-50],[x[i],neck],[dest,neck],[dest,scoreY+31]];
      wire(g,path,ink);
      pulse(g,path,on(b,i===0?'q':'k',44),P.green);
    }else{
      pulse(g,[[x[i],projY-35],[x[i],outY],[1408,outY]],on(b,'value',78),P.blue);
      term(g,'直通','Unrotated',x[i]+40,rotY,26,P.blue,v,'left');
    }
  }
  const sx=1028;
  g.glass([sx-107,scoreY-31,214,62],P.blue,.35+.65*Math.max(q,k));
  g.tex("Q' {K'}^\\top",sx,scoreY,31,'formula',{color:P.white,a:.35+.65*Math.max(q,k)});
  wire(g,[[sx,scoreY-32],[sx,outY],[1408,outY]],P.green);
  text(g,'softmax',1100,outY-27,23,P.green);
  g.tex('\\alpha',1243,outY-28,29,'formula',{color:P.green,a:dim(q)});
  g.line([x[2],outY,1408,outY],P.blue,2.5,1,true,true);
  g.dot(1408,outY,6,P.green,1,true);
  g.line([1408,outY,1408,119],P.green,2.5,1,true,true);
  g.tex('\\sum_j \\alpha_{ij} v_j',1442,77,35,'formula',{color:P.white});
}

// Causal masks are read left-to-right by a query row. Showing both local and
// full masks makes NoPE a layer choice, not another name for the p-RoPE tail.
function mask(g:Stage,x:number,y:number,local:boolean,a:number){
  const n=6,s=16;
  for(let i=0;i<n;i++)for(let j=0;j<=i;j++){
    if(local && i-j>1)continue;
    g.data([x+j*s,y+i*s,s-2,s-2],local?P.cyan:P.purple,a);
  }
}
function assembly(g:Stage,b:Clock){
  const norm=on(b,'norm'),noBias=on(b,'bias'),sw=on(b,'swiglu'),rope=on(b,'rope');
  const spine=590,side=920,ys=[716,421,177];
  text(g,'x',spine,790,43,P.white);
  text(g,'x′',spine,106,41,P.white,dim(on(b,'complete')));
  g.line([spine,750,spine,136],P.lightCyan,4,1,true,true);
  for(const [j,tag] of ['Attention','SwiGLU'].entries()){
    const yb=ys[j],yt=ys[j+1],Ynorm=yb-63,Yop=yt+90;
    const tint=j===0?P.cyan:P.purple;
    const a=dim(j===0?rope:sw);
    wire(g,[[spine,yb],[side,yb],[side,Ynorm+25]],P.white,.8);
    labelBox(g,'RMSNorm',[side-139,Ynorm-25,278,50],P.green,dim(norm),28);
    g.line([side,Ynorm-26,side,Yop+31],P.green,2.2,dim(norm),true,true);
    labelBox(g,tag,[side-139,Yop-31,278,62],tint,a,31);
    wire(g,[[side,Yop-32],[side,yt],[spine+18,yt]],tint,a);
    g.dot(spine,yt,12,P.lightCyan,1,true);
    text(g,'+',spine,yt-1,23,P.bg);
    text(g,j===0?'RoPE / p-RoPE':'⅔ width',side+172,Yop,28,tint,a,'left');
  }
  term(g,'残差支路','Outer norm',476,855,27,P.green,dim(norm),'left');
  text(g,'bias = 0',710,604,27,P.green,noBias);
}
export function blueprint(g:Stage,b:Clock){
  const local=on(b,'local'),global=on(b,'global'),nope=on(b,'nope');
  const move=on(b,'next',70),plan=on(b,'config',45);
  const prior=1-move;
  const diagram=translated(g,-321*move,0);
  assembly(diagram,b);
  if(prior>0){
    const x=1449,y=203;
    mask(g,x,y,true,dim(local)*prior);
    mask(g,x,y+178,false,dim(global)*prior);
    text(g,'Local',x+127,y+22,32,P.white,prior,'left');
    text(g,'RoPE',x+127,y+70,28,P.cyan,prior*dim(local),'left');
    text(g,'Global',x+127,y+200,32,P.white,prior,'left');
    text(g,'NoPE',x+127,y+248,28,P.purple,prior*dim(nope),'left');
    term(g,'局部与全局','Local / global',x-45,y+356,26,P.white,prior);
  }
  if(plan>0){
    const x=1106,y=179,dy=73;
    term(g,'模型配置','Model config',x,y-66,30,P.gold,plan,'left',plan);
    text(g,'TransformerConfig(',x,y+13,39,P.white,plan,'left','sample','mono');
    const names=['d_ff','n_heads','n_layers','vocab','wd'];
    names.forEach((s,i)=>{
      const yy=y+112+i*dy+(i===4?108:0);
      const a=plan*ease((b.frame-b.row.cues.config-i*7)/27);
      const focus=i===0?on(b,'detour')*(1-on(b,'decay')):i===4?on(b,'decay'):0;
      text(g,s,x+48,yy,32,i===4?P.purple:P.cyan,a,'left','sample','mono');
      text(g,'=',x+329,yy,31,P.white,a,'center','sample','mono');
      text(g,'?',x+414,yy,36,P.gold,a,'center','sample','mono');
      g.line([x+393,yy+27,x+436,yy+27],P.gold,3,a*focus,false,true);
    });
    // Weight decay belongs to the optimizer rather than to model geometry.
    text(g,')',x,y+386,37,P.white,plan,'left','sample','mono');
    text(g,'Optimizer',x,y+456,27,P.purple,plan,'left','sample','mono');
    g.path([[x+515,y-8],[x+537,y-8],[x+537,y+387],[x+515,y+387]],P.gold,2,plan*dim(on(b,'basin')),true);
  }
  return [g.pose,diagram.pose];
}
