import {Clock,Stage,P,arc,brace,clamp,dim,ease,mix,minus,needle,on,span,sub,term,text,token,translated,type Pt} from './ink';

const names=['dog','bites','man'];
const queries:Pt[]=[[1,0],[0,1],[1,1]], keys:Pt[]=[[1,.5],[-.5,1],[0,-1]];
const values:Pt[]=[[1,0],[0,1],[1,1]];
const dot=(a:Pt,b:Pt)=>a[0]*b[0]+a[1]*b[1];
const scores=queries.map(q=>keys.map(k=>dot(q,k)));
const mixed=scores.map(row=>{
  const weights=row.map(Math.exp),sum=weights.reduce((x,y)=>x+y);
  return [0,1].map(d=>weights.reduce((s,w,j)=>s+w/sum*values[j][d],0));
});
const tuple=(xs:number[])=>'('+xs.map(x=>String(x).replace('-','−')).join(', ')+')';

function chapter(g:Stage,b:Clock,a:number){
  const enter=ease((b.frame+6)/38);
  const x=506,y=454,r=154,phi=Math.PI/3;
  arc(g,x,y,r,-.36,Math.PI*1.32,P.lightCyan,.65*a,2);
  g.line([x-r*.83,y,x+r+24,y],P.axis,1.8,a,true,true);
  needle(g,x,y,r,0,P.cyan,a,5);
  needle(g,x,y,r,phi*enter,P.gold,a,5);
  arc(g,x,y,r*.39,0,phi*enter,P.gold,a);
  text(g,'第四幕',762,307,29,P.gold,a,'left','format','serif',enter);
  text(g,'旋转位置编码',752,427,88,P.white,a,'left','format','serif',enter);
  text(g,'Rotary Position Embeddings',759,537,54,P.lightCyan,a,'left','format');
}

export function permutation(g:Stage,b:Clock){
  const gate=1-ease((b.frame-b.row.cues.matrix+32)/32);
  if(gate>0)chapter(g,b,gate);
  const show=on(b,'matrix',33);if(!show)return;
  const cells=on(b,'dot',35),outputs=on(b,'weights',34);
  const u=span(b,'shuffle','landing'),theta=Math.PI*u;
  const moving=Math.sin(theta),parts=[g.pose];
  const xs=665,ys=494,dx=152,dy=100;
  // Simultaneously reversing row and column order is a half-turn of the
  // index lattice. Entries travel with their word, not with the screen slot.
  term(g,'内积','Dot products',218,113,33,P.cyan,show*dim(on(b,'algebra')));
  g.tex('S = Q K^\\top',665,123,44,'formula',{color:P.white,a:show});
  g.tex('k_j',346,259,32,'formula',{color:P.cyan,a:show});
  g.tex('q_i',225,336,32,'formula',{color:P.cyan,a:show});
  for(let j=0;j<3;j++){
    const q=j-1,x=xs+dx*q,y=259;
    const part=translated(g,dx*q*(Math.cos(theta)-1),70*q*moving);
    token(part,names[j],x,y,128,56,P.cyan,show,32);
    text(part,tuple(keys[j]),x,y+52,23,P.lightCyan,show*(1-ease(moving/.60)));
    parts.push(part.pose);
  }
  for(let i=0;i<3;i++){
    const s=i-1,y=ys+dy*s;
    const word=translated(g,s*moving*99,dy*s*(Math.cos(theta)-1));
    text(word,names[i],272,y-13,34,P.white,show,'center','sample','mono');
    text(word,tuple(queries[i]),272,y+29,23,P.lightCyan,show*(1-ease(moving/.60)));
    parts.push(word.pose);
    for(let j=0;j<3;j++){
      const t=j-1,x=xs+dx*t;
      const X=xs+dx*(t*Math.cos(theta)-s*Math.sin(theta));
      const Y=ys+dy*(t*Math.sin(theta)+s*Math.cos(theta));
      const tile=translated(g,X-x,Y-y),w=108,h=67,v=scores[i][j];
      const col=v<0?P.purple:v===0?P.blue:P.cyan;
      tile.data([x-w/2,y-h/2,w,h],col,show*dim(cells));
      text(tile,minus(v,1),x,y,32,P.white,show*cells,'center','number','mono');
      parts.push(tile.pose);
    }
  }
  // A ledger keyed by WORD rather than by slot. Values never blink or move
  // during the permutation, making equality checkable throughout the move.
  g.tex('O_i = \\sum_j \\alpha_{ij} v_j',1380,148,42,'formula',{color:P.white,a:show});
  g.tex('\\alpha_i = \\operatorname{softmax}(S_i)',1380,216,27,'formula',{color:P.lightCyan,a:show});
  term(g,'按词对齐','By token',1176,307,27,P.green,show*outputs);
  const reordered=on(b,'landing',24);
  for(let i=0;i<3;i++){
    const y=ys+(i-1)*dy,a=show*dim(outputs);
    g.line([1164,y+32,1700,y+32],P.green,2,a,false,true);
    text(g,names[i],1170,y,29,P.white,a,'left','sample','mono');
    text(g,'('+mixed[i].map(v=>v.toFixed(2)).join(', ')+')',1545,y,33,P.green,a,'right','number','mono');
    text(g,i+' → '+(2-i),1645,y,26,P.lightCyan,a*reordered);
  }
  const eq=on(b,'equivariant'),same=on(b,'same');
  text(g,'V = [(1, 0), (0, 1), (1, 1)]',665,723,27,P.white,show*(1-eq),'center','sample');
  term(g,'置换等变','Permutation equivariance',222,757,33,P.white,eq,'left',eq);
  g.tex("S' = P S P^\\top",966,757,33,'formula',{color:P.lightCyan,a:same});
  g.rect([1206,716,356,80],P.coral,2,same,true);
  g.tex("O' = P O",1384,756,40,'formula',{color:P.green,a:same});
  term(g,'词袋','Bag of words',1680,307,25,P.coral,on(b,'bag',15),'right');
  return parts;
}

const windows=[0,500],bases=[184,720],plotW=362;
function wave(g:Stage,base:number,offset:number,freq:number,cos:boolean,y:number,color:string,a:number){
  const pts:Pt[]=Array.from({length:81},(_,i)=>{
    const t=i/80,x=base+t*plotW,phase=(offset+t*7)*freq;
    return [x,y-36*(cos?Math.cos(phase):Math.sin(phase))];
  });
  g.path(pts,color,3.2,a,true);
}
export function absolute(g:Stage,b:Clock){
  const fourier=on(b,'fourier'),learned=on(b,'learned'),slots=on(b,'slots',60);
  const phrase=on(b,'phrase'),shift=on(b,'shift',46),cap=on(b,'cap'),cliff=on(b,'cliff',58);
  term(g,'加法位置编码','Additive input PE',184,115,35,P.white);
  g.tex('x_i + p_i',1492,211,54,'formula',{color:P.white});
  text(g,'2017  /  Sinusoidal',185,202,34,P.cyan,dim(fourier),'left');
  for(let j=0;j<2;j++){
    const base=bases[j],a=dim(fourier)*(j===0?1:.30+.70*shift);
    g.line([base,339,base+plotW,339],P.axis,1.7,1,false,true);
    wave(g,base,windows[j],1,false,326,P.cyan,a);
    wave(g,base,windows[j],1,true,326,P.lightCyan,a*.86);
    wave(g,base,windows[j],.1,false,326,P.blue,a*.78);
    for(let n=0;n<8;n++){
      const x=base+n*plotW/7;
      g.line([x,377,x,384],P.white,1.3,a);
      if(n<2||n===7)text(g,String(windows[j]+n),x,405,21,P.white,a);
    }
    const focus=phrase*(j===0?1-shift:shift);
    for(let n=0;n<2;n++){
      const x=base+n*plotW/7;
      g.dot(x,326-36*Math.sin(windows[j]+n),6,P.gold,focus,true);
    }
  }
  text(g,'//',636,340,29,P.white,fourier);
  const phraseA=.18+.82*phrase;
  token(g,'we',1394,335,134,63,P.cyan,phraseA);
  token(g,'know',1560,335,159,63,P.cyan,phraseA);
  text(g,'(0, 1)',1479,410,33,P.gold,phrase*(1-shift));
  text(g,'(500, 501)',1479,410,33,P.gold,shift);
  [0,500].forEach((m,j)=>{
    const a=phrase*(j===0?1-shift:shift);
    text(g,'x(we) + ('+minus(Math.sin(m))+', '+minus(Math.cos(m))+')',1465,462,29,P.white,a);
  });
  term(g,'绝对下标','Learned absolute',183,508,35,P.purple,dim(learned));
  text(g,'GPT-2 / GPT-3',1690,510,30,P.white,learned,'right');
  const xs=[249,393,537,787,931,1230];
  const symbols=['0','1','2','500','501','Nₘₐₓ − 1'];
  for(let k=0;k<6;k++){
    const hi=(k===0||k===1)?phrase*(1-shift):(k===3||k===4)?shift:0;
    const a=dim(learned)*(.6+.4*Math.max(1-phrase,hi));
    g.glass([xs[k]-62,611,124,85],P.purple,a);
    const entry=k===5?'p(N−1)':'p'+sub([0,1,2,500,501][k]);
    text(g,entry,xs[k],654,k===5?27:35,P.white,a);
    text(g,symbols[k],xs[k],739,25,P.white,a);
    g.line([xs[k]-57,706,xs[k]+57,706],P.gold,4,hi,false,true);
  }
  text(g,'···',654,657,32,P.white,learned);text(g,'···',1075,657,32,P.white,learned);
  const wall=1382;
  g.line([wall,562,wall,777],P.coral,4,dim(cap),false,true);
  g.tex('N_{\\max}',wall,820,32,'formula',{color:P.coral,a:cap});
  const pointer=mix(mix(249,537,slots),mix(787,1230,clamp((b.frame-b.row.cues.shift-44)/80)),shift);
  const px=mix(pointer,1510,cliff);
  g.path([[px-8,581],[px+8,581],[px,594],[px-8,581]],P.gold,3,learned,true);
  g.rect([1463,614,112,80],P.coral,2,cliff,true,true);
  text(g,'∅',1519,654,40,P.coral,cliff);
  term(g,'越界','Context cliff',1700,750,26,P.coral,cliff,'right');
}

export function biases(g:Stage,b:Clock){
  const raw=on(b,'raw'),lin=on(b,'linear'),stamp=on(b,'stamp',88),off=on(b,'offset');
  const tr=span(b,'translate','extra'),factor=on(b,'factor');
  const x=259,y=265,c=85, bx=mix(990,x,stamp);
  const marks=1-ease(Math.sin(stamp*Math.PI)*2.5);
  term(g,'相对偏置','Relative attention bias',194,117,36,P.white);
  g.tex('Q K^\\top',x+2.5*c,205,42,'formula',{color:P.cyan,a:1-stamp});
  g.tex('Q K^\\top + B',x+2.5*c,205,42,'formula',{color:P.white,a:stamp});
  // qᵢ = (i+1, i mod 2), kⱼ = (j mod 3 − 1, j+1)/4; s = 1/2.
  const att=(i:number,j:number)=>((i+1)*(j%3-1)+(j+1)*(i%2))/4;
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const X=x+j*c,Y=y+i*c,w=c-4,d=i-j;
    if(d<0){g.rect([X,Y,w,w],P.axis,1,.4);continue;}
    const isDiag=d===2;
    g.data([X,Y,w,w],P.blue);
    if(isDiag)g.data([X,Y,w,w],P.orange,off);
    const val=att(i,j)-.5*d*stamp;
    text(g,minus(val),X+w/2,Y+w/2,23,P.white,marks,'center','number','mono');
  }
  const flying=(1-ease((stamp-.72)/.28))*dim(on(b,'t5'));
  g.tex('B_{ij}',bx+2.5*c,205,38,'formula',{color:P.orange,a:flying*marks});
  for(let i=0;i<5;i++)for(let j=0;j<=i;j++){
    const X=bx+j*c,Y=y+i*c,d=i-j,w=c-4;
    g.data([X,Y,w,w],P.orange,flying*(d===2?1:mix(.79,1,1-d/4)));
    g.tex(`b_{${d}}`,X+w/2,Y+w/2,28,'formula',{color:P.white,a:flying*(1-lin)});
    text(g,minus(-.5*d,1),X+w/2,Y+w/2,26,P.white,flying*lin*marks,'center','number','mono');
  }
  g.tex('q_i = W_q x_i',1644,461,27,'formula',{color:P.cyan,a:raw*(1-stamp)});
  g.tex('k_j = W_k x_j',1644,529,27,'formula',{color:P.gold,a:raw*(1-stamp)});
  const ruler=stamp;
  if(ruler>0){
    const sx=951,unit=136,baseY=489;
    for(let n=0;n<6;n++){
      const xx=sx+n*unit;
      g.line([xx,baseY-7,xx,baseY+8],P.axis,2,ruler);
      text(g,String(n),xx,baseY+40,23,P.white,ruler);
    }
    g.line([sx-17,baseY,sx+unit*5+18,baseY],P.white,1.6,ruler,false,true);
    const j=2*tr,i=j+2;
    brace(g,sx+j*unit,sx+i*unit,baseY-77,47,P.orange,ruler);
    g.dot(sx+j*unit,baseY,7,P.gold,ruler,true);g.dot(sx+i*unit,baseY,7,P.cyan,ruler,true);
    g.tex('i - j = 2',(sx+(i+j)/2*unit),baseY-112,31,'formula',{color:P.orange,a:ruler});
    g.tex('\\operatorname{score}(i, j) = q_i^\\top k_j',955,225,36,'formula',{color:P.white,a:ruler,align:'left'});
    g.tex('+ b(i - j)',1547,225,35,'formula',{color:P.gold,a:ruler});
    g.rect([1438,185,218,82],P.gold,2.5,on(b,'extra'),true,true);
    term(g,'单词向量','Token vectors',949,624,29,P.cyan,factor);
    g.tex('x_i \\to q_i',1074,700,35,'formula',{color:P.white,a:factor});
    g.tex('x_j \\to k_j',1475,700,35,'formula',{color:P.white,a:factor});
  }
  text(g,'T5 / Chinchilla',206,783,26,P.purple,dim(on(b,'t5')),'left');
  text(g,'b[bucket(i − j)]',431,783,27,P.white,dim(on(b,'lookup')),'left');
  text(g,'ALiBi',779,783,29,P.orange,dim(on(b,'alibi')),'left');
  g.tex('-s \\cdot (i - j)',906,783,28,'formula',{color:P.white,a:dim(lin),align:'left'});
  text(g,'s = 0.5',1418,783,27,P.orange,lin,'left');
}
