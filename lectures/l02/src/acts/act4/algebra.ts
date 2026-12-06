import {Clock,Stage,P,clamp,ease,mix,u,between,dim,math,mono,anchor,code,charWidth,
  brace,under,cell,outline,arrow,type Pt,arriving,departing} from './ink';

export function contract(g:Stage,b:Clock){
  const xOn=u(b,'x'),yOn=u(b,'y'),o=u(b,'output'),triple=u(b,'triple');
  const walk=between(b,'multiply','sum')*4,sum=u(b,'sum',62),finish=u(b,'omit',77);
  anchor(g,'广义矩阵乘','einops.einsum',226,116,departing(sum));
  anchor(g,'省略轴求和','Omitted axis summed',226,116,arriving(sum));
  const line=code(g,'einsum(x, y, "seq1 hidden, hidden seq2 -> seq1 seq2")',286,223,41);
  for(const [term,n,c,p] of [
    ['seq1',0,P.cyan,xOn],['hidden',0,P.gold,u(b,'xHidden')],['hidden',1,P.gold,u(b,'yHidden')],
    ['seq2',0,P.green,yOn],['seq1 seq2',0,P.lightCyan,o],
  ] as const){
    const t=line(term,n);under(g,t.l,t.r,256,c,p*(term==='hidden'?1-.82*sum:1),p);
  }
  const i=1,k=2;
  const xs=[322,836,1348],ys=[424,394,424],cw=70,ch=57;
  math(g,'X',xs[0]+39,334,50,P.cyan);mono(g,'(3, 4)',xs[0]+165,337,32,P.white,xOn);
  math(g,'Y',xs[1]+32,334,50,P.green);mono(g,'(4, 3)',xs[1]+150,337,32,P.white,yOn);
  math(g,'Z',xs[2]+28,334,50,P.lightCyan);mono(g,'(3, 3)',xs[2]+143,337,32,P.white,o);
  math(g,'×',712,505,57,P.white,.75);math(g,'=',1209,505,57,P.white,.75);
  for(let side=0;side<2;side++){
    const x=xs[side],y=ys[side],rCount=side?4:3,cCount=side?3:4;
    const base=side?P.green:P.cyan,on=side?yOn:xOn;
    for(let r=0;r<rCount;r++)for(let c=0;c<cCount;c++){
      const selected=side?c===k:r===i,j=side?r:c;
      const matched=Number(selected)*clamp(1-Math.abs(walk-(j+.5))*1.45)*u(b,'multiply',10)*(1-sum);
      const a=(.24+.76*on)*(1-(selected?0:.8)*triple);
      cell(g,x+c*cw,y+r*ch,cw-3,ch-3,base,'1',a,27);
      if(matched>0)cell(g,x+c*cw,y+r*ch,cw-3,ch-3,P.gold,'1',matched,27);
    }
  }
  brace(g,xs[0],xs[0]+4*cw-3,626,11,P.gold,xOn);
  mono(g,'hidden',xs[0]+2*cw,660,26,P.gold,xOn);
  g.path([[xs[1]-13,ys[1]],[xs[1]-23,ys[1]],[xs[1]-23,ys[1]+4*ch-3],[xs[1]-13,ys[1]+4*ch-3]],P.gold,2.5,yOn,true);
  mono(g,'hidden',747,660,26,P.gold,yOn);
  g.path([[782,644],[813,614]],P.gold,1.8,yOn,true);
  mono(g,'seq2',xs[1]+1.5*cw,660,26,P.green,yOn);
  mono(g,'seq1 × seq2',xs[2]+1.5*cw,660,26,P.lightCyan,o);
  const lock=u(b,'yHidden',38);
  const wire:Pt[]=[[xs[0]+4*cw-3,626],[642,626],[677,595],[783,595],[813,577]];
  g.path(wire,P.gold,2,lock*(1-.65*sum),true);
  if(walk>0&&walk<4){
    const t=walk/4*4,i=Math.min(3,Math.floor(t)),p=t-i;
    g.dot(mix(wire[i][0],wire[i+1][0],p),mix(wire[i][1],wire[i+1][1],p),5,P.gold,1,true);
  }
  // The selected output indexes a whole row of X and a whole column of Y.
  const zcx=xs[2]+(k+.5)*cw,zcy=ys[2]+(i+.5)*ch;
  for(let r=0;r<3;r++)for(let c=0;c<3;c++){
    const x=xs[2]+c*cw,y=ys[2]+r*ch,sel=r===i&&c===k;
    outline(g,x,y,cw-3,ch-3,sel?P.gold:P.green,sel?.30+.70*o:.20+.55*o);
    const show=sel?sum:ease((finish*1.7-(r*3+c)*.072));
    if(show>0)cell(g,x,y,cw-3,ch-3,sel?P.gold:P.green,'4',show,28);
  }
  math(g,'Z[1, 2]',332,764,37,P.white,triple);
  math(g,'=',444,764,38,P.white,triple);
  for(let j=0;j<4;j++){
    const f=clamp(walk-j),xx=550+j*199;
    math(g,'1 · 1',xx,764,40,P.gold,triple*mix(.24,1,f)*(1-.22*sum));
    if(j<3)math(g,'+',xx+96,764,36,P.white,triple*(1-.28*sum));
    const fly=ease(clamp((sum*1.6-j*.15)));
    if(fly>0&&fly<1){
      const x=mix(xx,zcx,fly),y=mix(724,zcy,fly)+53*Math.sin(Math.PI*fly);
      g.dot(x,y,9,P.gold,Math.sin(Math.PI*fly),true);
    }
  }
  math(g,'= 4',1464,764,54,P.gold,sum);
}

export function batched(g:Stage,b:Clock){
  const shape=u(b,'shape'),pairs=u(b,'pairs'),old=u(b,'transpose'),rewrite=u(b,'write',42);
  const match=u(b,'match',40),res=u(b,'out',62),second=u(b,'orientation',60);
  anchor(g,'批内点积','Batched inner products',226,116,departing(old));
  anchor(g,'告别手工转置','Zero manual transpose',226,116,arriving(old)*departing(match));
  anchor(g,'同名轴配对','Named contraction',226,116,arriving(match));
  const oldCode='z = x @ y.transpose(-2, -1)',ox=418,oy=220,fs=39;
  const lift=1-rewrite,ly=oy-rewrite*51;
  const s=code(g,oldCode,ox,ly,fs,lift*(.42+.58*old));
  const sel=s('y.transpose(-2, -1)');
  g.rect([sel.l-10,ly-32,sel.r-sel.l+20,64],P.gold,2,lift*old,true,true);
  const line=code(g,'"batch seq1 hidden, batch seq2 hidden -> batch seq1 seq2"',300,225,38,rewrite);
  for(const [w,n,c,on] of [['batch',0,P.purple,u(b,'b1')],['hidden',0,P.gold,u(b,'h1')],
    ['hidden',1,P.gold,u(b,'h2')],['batch seq1 seq2',0,P.green,res]] as const){
    const t=line(w,n);under(g,t.l,t.r,258,c,on*rewrite,on);
  }
  const cx=[493,930,1430],cw=55,ch=42;
  ['x','y','z'].forEach((t,j)=>{
    mono(g,t,cx[j]-85,325,37,j===0?P.cyan:P.green);
    mono(g,j<2?'(2, 3, 4)':'(2, 3, 3)',cx[j]+41,325,29,P.white,j<2?shape:res);
  });
  for(let h=0;h<2;h++){
    const top=397+215*h,active=h===1?second:1-second;
    const batchA=1-pairs*.78*(1-active);
    const row=1,col=2;
    mono(g,'b = '+h,312,top+63,28,P.purple,dim(batchA),'right');
    g.path([[339,top-6],[327,top-6],[327,top+3*ch+3],[339,top+3*ch+3]],P.purple,3,batchA,true);
    for(let side=0;side<3;side++){
      const count=side===2?3:4,xx=cx[side]-cw*count/2;
      for(let r=0;r<3;r++)for(let c=0;c<count;c++){
        const x=xx+cw*c,y=top+r*ch;
        if(side===2){
          outline(g,x,y,cw-3,ch-3,P.green,.40+.5*shape);
          cell(g,x,y,cw-3,ch-3,(r===row&&c===col)?P.gold:P.green,'4',res*batchA,24);
        }else{
          const focus=(side===0?r===row:r===col);
          const a=batchA*(.52+.48*shape)*(1-(focus?0:.78)*pairs);
          cell(g,x,y,cw-3,ch-3,side?P.green:P.cyan,'1',a,24);
          if(focus)outline(g,x-1,y-1,cw-1,ch-1,P.gold,pairs*batchA);
        }
      }
      if(side<2){
        brace(g,xx,xx+count*cw-3,top+3*ch+12,6,P.gold,match*batchA);
        if(side===0)math(g,'·',716,top+65,49,P.gold,pairs*batchA);
        else arrow(g,1115,top+63,1286,top+63,P.green,res*batchA);
      }
    }
  }
  g.tex('b, i, d \\;\\cdot\\; b, j, d \\;\\to\\; b, i, j',975,817,34,'formula',{color:P.white,a:match,align:'center'});
}

// The three prefix slots physically narrow together. The word is replaced by
// three separate points, while the two trailing dimension names never change.
function foldedPattern(g:Stage,p:number){
  const sz=36,cw=charWidth(sz),prefix=mix(5,3,p)*cw;
  const tails=[' seq1 hidden, ',' seq2 hidden -> ',' seq1 seq2'];
  let x=(1920-(tails.join('').length*cw+3*prefix))/2;
  for(const tail of tails){
    mono(g,'batch',x,226,sz,P.purple,1-p,'left');
    for(let j=0;j<3;j++)g.dot(x+(j+.5)*prefix/3,232,3.4,P.white,p,true);
    x+=prefix;mono(g,tail,x,226,sz,P.white,1,'left');x+=tail.length*cw;
  }
}
function shapeStrip(g:Stage,axes:string[],right:number,cy:number,a:number){
  const step=62,x=right-axes.length*step;
  axes.forEach((name,i)=>{
    const c=name==='B'||name==='H'?P.purple:name==='D'?P.gold:name==='S₁'?P.cyan:P.green;
    g.glass([x+i*step,cy-20,step-4,40],c,a);
    math(g,name,x+(i+.5)*step-2,cy,25,P.white,a);
  });
}
export function ellipsis(g:Stage,b:Clock){
  const fold=u(b,'replace',56),dots=u(b,'dots',24);
  anchor(g,'任意前导轴','Arbitrary leading axes',224,114,departing(dots));
  const rank=u(b,'rank',40);
  anchor(g,'省略号广播','Ellipsis broadcast',224,114,arriving(dots)*departing(rank));
  anchor(g,'阶数无关','Rank-agnostic layer',224,114,arriving(rank));
  foldedPattern(g,fold);
  g.tex('x, y',572,329,38,'formula',{color:P.white,a:1,align:'center'});
  g.tex('\\sum_d',1038,332,42,'formula',{color:P.gold,a:1,align:'center'});
  math(g,'z',1516,329,38,P.green);
  g.line([999,383,999,780],P.green,2,.85,false,true);
  g.line([1079,383,1079,780],P.green,2,.85,false,true);
  const pres=[[],['B'],['B','H']];
  for(let i=0;i<3;i++){
    const y=427+i*148,pre=pres[i],f=i===0?1:u(b,i===1?'batch':'heads',44);
    const travel=u(b,['run2','run3','run4'][i],70),base=.18+.82*f;
    mono(g,(i+2)+'D',309,y,30,P.white,base);
    shapeStrip(g,[...pre,'S₁','D'],737,y-24,base);
    shapeStrip(g,[...pre,'S₂','D'],737,y+24,base);
    // Two operands converge at the very same contraction, once per prefix.
    for(const dy of [-24,24]){
      g.path([[756,y+dy],[899,y+dy],[948,y],[996,y]],P.lightCyan,1.9,base*.76,true);
    }
    arrow(g,1079,y,1300,y,P.green,base);
    shapeStrip(g,[...pre,'S₁','S₂'],1595,y,.18+.82*travel);
    if(travel>0&&travel<1){
      const xx=mix(760,1310,travel);
      g.dot(xx,y,7,P.gold,Math.sin(Math.PI*travel),true);
    }
  }
  mono(g,'... seq1 seq2',1474,815,27,P.green,u(b,'rank'));
}

const opNames=['sum','mean','max','min'];
const opInks=[P.cyan,P.green,P.gold,P.purple];
export function reduce(g:Stage,b:Clock){
  const wr=u(b,'write',36),drop=u(b,'arrow',68),ready=u(b,'sum',22);
  const modes=[ready,u(b,'mean',14),u(b,'max',14),u(b,'min',14)];
  // These final examples explicitly revisit mean and max in the narration.
  const pool=u(b,'pool',20),soft=u(b,'softmax',22);
  const weights=[ready*(1-modes[1]),modes[1]*(1-modes[2])+pool*(1-soft),
    modes[2]*(1-modes[3])+soft,modes[3]*(1-pool)];
  const old=code(g,'x.sum(dim=-1)',331,221,44,(1-wr)*(.4+.6*u(b,'old')));
  const axis=old('dim=-1');under(g,axis.l,axis.r,257,P.coral,(1-wr)*u(b,'dim'));
  anchor(g,'命名归约','einops.reduce',224,113,departing(drop));
  anchor(g,'按名消轴','Named axis drop',224,113,arriving(drop));
  const str='reduce(x, "... hidden -> ...", ';
  const s=code(g,str,332,221,42,wr);
  const end=332+str.length*charWidth(42);
  mono(g,'op)',end,221,42,P.white,wr*(1-ready),'left');
  opNames.forEach((op,k)=>mono(g,'"'+op+'")',end,221,42,opInks[k],weights[k],'left'));
  const nam=s('hidden');under(g,nam.l,nam.r,256,P.gold,u(b,'hidden'));
  mono(g,'x  (2, 3, 4)',584,330,31);
  mono(g,'y  (2, 3)',1391,330,31,P.green,drop);
  for(let s=0;s<3;s++){
    mono(g,'s = '+s,425+s*193,408,25,P.white,.9);
    mono(g,String(s),1305+s*85,408,25,P.white,drop);
  }
  for(let batch=0;batch<2;batch++){
    const yy=474+batch*118;
    mono(g,'b = '+batch,279,yy+29,25,P.purple);
    for(let s=0;s<3;s++){
      const xx=348+s*193,xFinal=1263+s*85;
      for(let d=0;d<4;d++){
        const sx=xx+d*39;
        cell(g,sx,yy,37,59,P.gold,'1',1-.80*drop,25);
        if(drop>0&&drop<1){
          const x=mix(sx,xFinal,drop),w=mix(37,73,drop);
          g.data([x,yy,w,59],P.gold,.88*Math.sin(Math.PI*drop));
        }
      }
      outline(g,xFinal,yy,73,59,P.green,.22+.78*drop);
      for(let k=0;k<4;k++)cell(g,xFinal,yy,73,59,opInks[k],k===0?'4':'1',weights[k],30);
    }
  }
  brace(g,348,501,688,11,P.gold,.75);mono(g,'hidden',424,721,25,P.gold);
  arrow(g,933,563,1201,563,P.green,.4+.6*drop);
  const expressions=['1 + 1 + 1 + 1','(1 + 1 + 1 + 1) / 4','max(1, 1, 1, 1)','min(1, 1, 1, 1)'];
  expressions.forEach((expr,k)=>math(g,expr,1066,506,29,opInks[k],weights[k]));
  const left=483,step=264;
  for(let i=0;i<4;i++){
    const xx=left+i*step,act=weights[i],a=.25+.75*act;
    mono(g,opNames[i],xx,802,31,opInks[i],a);
    const half=(opNames[i].length*charWidth(31))/2+6;
    under(g,xx-half,xx+half,830,opInks[i],act);
  }
}
