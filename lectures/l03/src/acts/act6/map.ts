import {Clock, Stage, P, mix, on, between, text, term, wire, block, ring} from './ink';

function sum(g:Stage,x:number,y:number,a:number){
  ring(g,x,y,13,P.white,a,2);
  g.line([x-7,y,x+7,y],P.white,2,a);g.line([x,y-7,x,y+7],P.white,2,a);
}
export function evolution(g:Stage,b:Clock){
  const a=on(b,'clear',32),future=on(b,'modern',46),old=a*(1-.82*future);
  const lock=on(b,'locks',30),bright=(v:number)=>a*(.18+.82*v);
  const trunk=321;
  text(g,'2017',228,125,61,P.white,old,'left','anchor');
  for(let i=0;i<2;i++){
    const bottom=747-259*i,merge=bottom-136;
    g.line([trunk,bottom+37,trunk,merge+12],P.white,3,old,false,true);
    wire(g,[[trunk,bottom],[524,bottom],[524,bottom-27]],P.white,2,old,true);
    block(g,[444,bottom-95,160,64],i?'FFN':'Attn',P.blue,old,29);
    wire(g,[[524,bottom-97],[524,merge],[trunk+18,merge]],P.white,2,old,true);
    sum(g,trunk,merge,old);
    g.line([trunk,merge-13,trunk,merge-32],P.white,2,old,true);
    block(g,[trunk-68,merge-90,136,54],'LN',P.coral,old*(.50+.50*lock),29);
  }
  g.line([trunk,253,trunk,202],P.white,3,old,true,true);
  term(g,'主干内','Post-norm',226,826,31,P.coral,old);

  const x=882,center=1321,base=a*(.19+.81*future),white=a*(.18+.82*on(b,'highway',27));
  text(g,'2026',813,125,61,P.white,base,'left','anchor');
  term(g,'残差主干','Residual stream',x-32,826,30,P.white,base);
  g.line([x,779,x,292],P.white,5.3,white,false,true);
  g.line([x,262,x,192],P.white,5.3,white,true,true);sum(g,x,277,white);
  const pulse=between(b,'invariant','bounded');
  g.dot(x,mix(751,196,pulse),7,P.gold,white*on(b,'invariant'),true);
  wire(g,[[x,744],[center,744],[center,707]],P.white,2.8,base,true);
  block(g,[center-118,635,236,65],'Pre-Norm',P.green,bright(on(b,'pre')),29);
  g.line([center,630,center,604],P.white,2,base);
  const qx=1110,kx=1380,vx=1582;
  for(const [j,xx,label,key] of [[0,qx,'Q-Norm','query'],[1,kx,'K-Norm','key']] as const){
    wire(g,[[center,604],[xx,604],[xx,559]],P.white,2.2,base,true);
    block(g,[xx-90,491,180,62],label,P.green,bright(on(b,key,20)),29);
    wire(g,[[xx,487],[xx,457],[1233,457],[1233,435]],P.lightCyan,2,base,true);
    text(g,j===0?'Q':'K',xx-24,582,22,P.white,base,'right');
  }
  wire(g,[[center,604],[vx,604],[vx,401],[1436,401]],P.white,2.3,base,true);
  text(g,'V',vx+18,531,29,P.white,base);
  block(g,[1200,369,229,62],'Attention',P.blue,base,30);
  g.line([center,366,center,346],P.white,2.5,base,true);
  block(g,[center-160,274,320,65],'Post-Sublayer Norm',P.green,bright(on(b,'post')),29);
  wire(g,[[center,272],[center,234],[972,234],[972,277],[x+18,277]],P.white,2.4,base,true);
  const z=on(b,'zloss',23);
  wire(g,[[x,192],[x,180],[1091,180],[1091,128],[1235,128]],P.gold,2.4,a*z,true);
  text(g,'Z-Loss',1275,128,44,P.gold,a*z,'left','anchor');
  g.tex('\\alpha (\\log Z)^2',1492,128,34,'formula',{color:P.gold,a:a*z,align:'left'});
}
