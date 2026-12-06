import {Clock,Stage,P,arc,brace,dim,disc,ease,mix,needle,on,span,term,text,token} from './ink';

const cx=1378,cy=493,r=180;
export function target(g:Stage,b:Clock){
  const fx=on(b,'x'),fy=on(b,'y'),map=on(b,'map'),rel=on(b,'relative');
  const ask=on(b,'invariant'),shift=on(b,'shared',42),highlight=on(b,'inner');
  term(g,'相对内积','Relative dot product',218,100,33,P.gold,dim(on(b,'target')));
  // Keep the unknown in view. Highlight the operands as their names are spoken.
  text(g,'⟨ f(x, i), f(y, j) ⟩',887,220,62,P.white,dim(map),'right');
  text(g,'=',966,220,59,P.white,dim(highlight));
  text(g,'g(x, y,',1050,220,62,P.white,dim(map),'left');
  text(g,'i − j',1339,220,61,P.gold,dim(rel));
  text(g,')',1410,220,63,P.white,dim(map),'left');
  g.line([1288,267,1393,267],P.gold,4,rel,false,true);

  const x0=236,unit=117,ry=404;
  g.line([x0,ry,x0+unit*6.4,ry],P.white,2,1,true,true);
  for(let j=0;j<=6;j++)g.line([x0+j*unit,ry-7,x0+j*unit,ry+8],P.axis,2);
  const left=x0+(1+shift)*unit,right=x0+(3+shift)*unit;
  brace(g,left,right,ry-56,31,P.gold,rel);
  g.dot(left,ry,8,P.cyan,dim(fx),true);g.dot(right,ry,8,P.gold,dim(fy),true);
  text(g,'x, i',left,ry+44,32,P.cyan,dim(fx));text(g,'y, j',right,ry+44,32,P.gold,dim(fy));
  const failures=[
    ['Sinusoidal','xᵀpⱼ',on(b,'cross')],
    ['Learned absolute','pᵢ',on(b,'cross')],
    ['ALiBi','+ b(i − j)',on(b,'bias')],
  ] as const;
  failures.forEach(([name,symbol,focus],i)=>{
    const y=550+i*78,a=dim(focus)*(1-.82*ask);
    g.line([228,y-22,228,y+22],P.coral,3,a,false,true);
    text(g,name,260,y,32,P.white,a,'left','anchor');
    text(g,symbol,845,y,34,P.coral,a,'right');
  });
  disc(g,cx,cy,r,.8);
  arc(g,cx,cy,r,0,2*Math.PI,P.lightCyan,dim(ask),2.4);
  text(g,'?',cx+72,cy-72,72,P.lightCyan,.4+.6*ask);
  term(g,'几何不变量','Geometric invariant?',cx,735,32,P.lightCyan,dim(ask),'center');
  // y=836 is exclusively the shared post-speech timer.
}

export function rotation(g:Stage,b:Clock){
  const add=on(b,'addition'),four=on(b,'terms',25),cross=on(b,'cross');
  const replace=on(b,'replace'),collapse=on(b,'collapse',43);
  const geo=on(b,'rotate',26), length=on(b,'lengths'),angle=on(b,'angle');
  // In this unit-vector example the content angle is π/6. A one-position
  // offset adds θ=π/6. A *common* shift then leaves the total angle π/3.
  const theta=Math.PI/6, content=theta;
  const early=span(b,'rotate','angle')*(1-span(b,'angle','addition'));
  const relative=on(b,'encode',108);
  const common=3*theta*span(b,'product','cancel');
  const ax=.9*early+common, ay=ax+content+theta*relative;
  const readout=Math.cos(ax)*Math.cos(ay)+Math.sin(ax)*Math.sin(ay);
  disc(g,cx,cy,r);
  const shared=g.items.length;
  term(g,'正交旋转','Orthogonal rotation',cx,121,34,P.cyan,1,'center');
  needle(g,cx,cy,r,ax,P.cyan,geo,5);
  needle(g,cx,cy,r,ay,P.gold,geo,5);
  arc(g,cx,cy,r*.43,ax,ay,P.green,dim(angle)*geo,5);
  g.dot(cx,cy,5,P.white,geo);
  g.tex('R(i\\theta)x',cx-88,281,31,'formula',{color:P.cyan,a:replace});
  g.tex('R(j\\theta)y',cx+95,281,31,'formula',{color:P.gold,a:replace});
  g.tex('\\|x\\| = \\|y\\| = 1',cx,698,29,'formula',{color:P.white,a:length});
  g.tex('\\langle q, k \\rangle = '+readout.toFixed(3),cx,764,38,'formula',{color:P.green,a:angle});

  const x=226,y=349,w=255,h=117,matA=.28+.72*add;
  term(g,'加法交叉项','Additive cross-terms',x,120,34,P.coral,dim(add));
  g.tex('(x + p_i)^\\top (y + p_j)',536,222,48,'formula',{color:P.white,a:dim(add)});
  const entries=['x^\\top y','x^\\top p_j','p_i^\\top y','p_i^\\top p_j'];
  ['y','p_j'].forEach((s,i)=>g.tex(s,x+(i+.5)*w+63,y-44,31,'formula',{color:P.white,a:matA}));
  ['x','p_i'].forEach((s,i)=>g.tex(s,x-8,y+(i+.5)*h,32,'formula',{color:P.white,a:matA}));
  entries.forEach((v,i)=>{
    const isCross=i===1||i===2,X=x+64+(i%2)*w,Y=y+Math.floor(i/2)*h;
    const fill=isCross?P.coral:P.blue;
    const a=matA*mix(isCross?.32:1,isCross?1:.20,cross)*(1-(isCross?.80:.36)*replace);
    g.glass([X,Y,w-9,h-8],fill,a);
    g.tex(v,X+(w-9)/2,Y+(h-8)/2,40,'formula',{color:P.white,a:a*dim(four)});
  });
  g.tex('x^\\top R(i\\theta)^\\top R(j\\theta) y',551,685,40,'formula',{color:P.white,a:replace*(1-.65*collapse)});
  g.rect([437,651,253,66],P.gold,2.1,on(b,'transpose')*(1-collapse),true,true);
  g.tex('= x^\\top R((j - i)\\theta) y',550,780,42,'formula',{color:P.green,a:collapse});
  // The empty plane survives the question. The new lettering waits for the
  // held question to leave it, rather than printing two equations on one line.
  if(b.frame<46){
    const enter=ease((b.frame-20)/26);
    for(let i=shared;i<g.items.length;i++)g.items[i].a*=enter;
  }
}

const handsTheta=Math.PI/6;
function phasePair(g:Stage,x:number,y:number,rad:number,first:number,second:number,a:number,ga:number){
  disc(g,x,y,rad,a);
  needle(g,x,y,rad,first,P.cyan,a,4.5);
  needle(g,x,y,rad*.93,second,P.gold,ga,4.5);
  arc(g,x,y,rad*.49,first,second,P.green,ga,5);
  g.dot(x,y,4,P.white,a,true);
}
export function handTrace(g:Stage,b:Clock){
  const first=on(b,'first'),we=on(b,'we'),know=on(b,'know'),angle=on(b,'one',66);
  const pre=on(b,'prepend',60),shift=span(b,'two','three');
  const eq=on(b,'equal'),low=dim(pre);
  const top=285,bot=644,X=1330,R=120,tokenX=(j:number)=>284+j*178;
  term(g,'相位差','Phase gap',196,105,34,P.white);
  text(g,'θ',X+187,top,53,P.green,on(b,'gap'));
  text(g,'θ',X+187,bot,53,P.green,eq);
  for(let j=0;j<4;j++){
    const x=tokenX(j);
    if(j<3){
      const col=[P.cyan,P.gold,P.blue][j],a=j===2?.25:dim(first);
      token(g,['we','know','that'][j],x,top,154,78,col,a);
      text(g,String(j),x,top+78,27,P.white,a);
    }
    text(g,String(j),x,bot+78,27,P.white,low);
  }
  phasePair(g,X,top,R,0,handsTheta*angle,dim(we),know);
  brace(g,tokenX(0),tokenX(1),top-82,19,P.green,on(b,'gap'));
  // The copy of the pair makes room for "of course"; the two original
  // pointers stay on the first disc as the reference for the second.
  for(let j=0;j<2;j++){
    const word=['of','course'][j];
    token(g,word,tokenX(j),bot,154,78,P.blue,.22*pre,29);
    const x=tokenX(j+2*pre),col=j===0?P.cyan:P.gold;
    token(g,['we','know'][j],x,bot,154,78,col,low);
  }
  brace(g,tokenX(2),tokenX(3),bot-84,19,P.green,on(b,'prefix'));
  phasePair(g,X,bot,R,handsTheta*2*shift,handsTheta*(1+2*shift),low,low);
  needle(g,X,bot,R,0,P.cyan,.25*shift,2,true);
  needle(g,X,bot,R,handsTheta,P.gold,.25*shift,2,true);
  g.tex('0\\theta',tokenX(0),top+127,29,'formula',{color:P.cyan,a:on(b,'zero')});
  g.tex('1\\theta',tokenX(1),top+127,29,'formula',{color:P.gold,a:on(b,'one')});
  g.tex('2\\theta',tokenX(2),bot+126,29,'formula',{color:P.cyan,a:on(b,'two')});
  g.tex('3\\theta',tokenX(3),bot+126,29,'formula',{color:P.gold,a:on(b,'three')});
  g.tex('1\\theta - 0\\theta',1595,top+78,29,'formula',{color:P.white,a:on(b,'gap')});
  g.tex('3\\theta - 2\\theta',1595,bot+78,29,'formula',{color:P.white,a:eq});
  g.tex('\\langle q_0, k_1 \\rangle = \\langle q_2, k_3 \\rangle',1327,828,33,'formula',{color:P.green,a:eq});
}
