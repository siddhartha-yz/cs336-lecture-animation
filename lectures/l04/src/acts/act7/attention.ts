import {P,Stage,Clock,at,span,ease,clamp,mix,low,leave,enter,txt,term,math,line,mesh,bracket,packet,node,type Pt} from './ink';

export function mla(g:Stage,b:Clock){
  const prior=at(b,'wide'),compress=ease(span(b,'project','latent')),old=1-.82*compress;
  const cached=at(b,'store'),up=at(b,'up',48),rope=at(b,'decouple',50),rotate=span(b,'decouple','position');
  term(g,'多头缓存','MHA',180,139,41,P.white,old);
  term(g,'潜在注意力','MLA',758,139,43,P.lightCyan,low(at(b,'mla')));
  const rows=5,top=325,rh=53;
  for(let j=0;j<rows;j++){
    const y=top+j*rh,a=old*(.63+.37*prior);
    mesh(g,[198,y,147,39],6,1,P.coral,a);mesh(g,[370,y,147,39],6,1,P.coral,a);
  }
  txt(g,'K',271,269,39,P.coral,old);
  txt(g,'V',444,269,39,P.coral,old);
  bracket(g,190,526,616,-14,P.coral,old);
  txt(g,'KV cache',356,675,34,P.white,old);
  // Hidden state, not the already materialized K/V, is down-projected once.
  const hX=704,base=449;
  for(let j=-3;j<=3;j++){
    const y=base+j*19,path:Pt[]=[[hX,y],[770,y],[906,base+j*4],[988,base+j*4]];
    g.path(path,P.cyan,3.4,low(compress),true);
    packet(g,path,span(b,'project','store')*1.35-(j+3)*.041,P.lightCyan,1,5);
  }
  g.tex('h_t',708,335,38,'formula',{color:P.white,a:low(compress)});
  g.path([[769,368],[908,423],[908,475],[769,530],[769,368]],P.gold,3,compress,true);
  txt(g,'Down-project',829,571,26,P.gold,compress);
  bracket(g,978,1162,257,12,P.cyan,low(cached));
  txt(g,'KV cache',1070,214,31,P.white,low(cached));
  for(let j=0;j<rows;j++){
    const y=top+j*rh;
    mesh(g,[1003,y,57,39],2,1,P.cyan,low(compress)*(.79+.21*cached));
    g.rect([1105,y,34,32],P.gold,1.4,rope*.65,true);
    if(rope)g.data([1108,y+3,28,26],P.gold,rope);
  }
  g.tex('c_t',1031,619,36,'formula',{color:P.cyan,a:low(compress)});
  g.tex('k_t^R',1123,619,34,'formula',{color:P.gold,a:rope});
  const tap:Pt=[1225,474];
  const tapPath:Pt[]=[[1060,449],[1082,449],[1082,474],tap];
  g.path(tapPath,P.cyan,3.2,low(up),true);g.dot(...tap,5,P.cyan,low(up),true);
  const toK:Pt[]=[tap,[1302,345],[1443,345]];
  const toV:Pt[]=[tap,[1302,550],[1443,550]];
  txt(g,'Up-project',1415,450,27,P.lightCyan,up);

  for(const p of [toK,toV]){
    g.path(p,P.cyan,2.8,low(up),true);packet(g,p,span(b,'up','rotary'),P.lightCyan,1,7);
  }
  for(const [i,y] of [327,532].entries()){
    mesh(g,[1463,y,128,37],5,1,P.lightCyan,low(up));
    g.tex(i?'V':'K^C',1527,i?y-45:246,34,'formula',{color:P.white,a:up});
  }
  // Position has a separate route into the keys ONLY. The gold cache column
  // is in addition to c_t; neither the values nor the content projection rotates.
  const bypass:Pt[]=[[1122,325],[1122,291],[1673,291],[1673,319]];
  g.path(bypass,P.gold,2.7,rope,true);
  mesh(g,[1645,327,56,37],2,1,P.gold,rope);
  g.tex('K^R',1673,254,32,'formula',{color:P.gold,a:rope});
  const dial:Pt=[825,702],rad=34;
  g.path([[698,526],[698,702],[770,702]],P.gold,2.5,rope,true);
  const circle:Pt[]=Array.from({length:41},(_,i)=>[dial[0]+rad*Math.cos(i*Math.PI/20),dial[1]+rad*Math.sin(i*Math.PI/20)]);
  g.path(circle,P.gold,2,rope,true);
  const theta=mix(.15,2.33,ease(rotate));
  line(g,dial,[dial[0]+Math.cos(theta)*25,dial[1]-Math.sin(theta)*25],P.gold,3,rope,true);
  g.path([[874,702],[1183,702],[1183,559],[1156,559]],P.gold,2.8,rope,true);
  term(g,'解耦位置','Decoupled RoPE',743,806,31,P.gold,rope);
  const conflict=at(b,'collide')*(1-rope);
  g.tex('q_t^\\top R_t^\\top R_j W^U c_j',1280,751,38,'formula',{color:P.coral,a:conflict});
}

// Upper: teacher-forced causal chain. Lower: proposals stay provisional until
// one target-model pass verifies their prefix. D is the number of EXTRA targets;
// V3 uses D=1 (https://arxiv.org/html/2412.19437v2#S4.SS2); t+3 is the dashed generalization.
export function prediction(g:Stage,b:Clock){
  const train=at(b,'sequential'),more=at(b,'multiple'),rep=at(b,'rep'),inference=at(b,'inference',56);
  const draft=at(b,'draft'),verify=at(b,'verify',45),trainLight=1-.8*inference;
  term(g,'多词元预测','Multi-Token Prediction',209,112,40,P.white);
  const xs=[367,936,1504],inks=[P.cyan,P.lightCyan,P.purple],hot=[1,low(train),low(more)];
  for(let j=0;j<3;j++){
    const x=xs[j],a=trainLight*hot[j],c=inks[j];
    math(g,'t + '+(j+1),x,224,49,c,j?a:a*low(at(b,'next')));
    line(g,[x,357],[x,277],c,3,a,true,j===2);
    if(j===2){
      g.rect([x-122,385,244,84],P.purple,2,a,true,true);
      txt(g,'MTP₂',x,427,36,P.white,a);
    }else node(g,[x-122,385,244,84],j?'MTP₁':'Backbone',c,a,36);
    if(j>0){
      const prevX=xs[j-1]+146,p:Pt[]=[[prevX,426],[x-148,426]];
      line(g,p[0],p[1],c,3,a,true,j===2);
      packet(g,p,span(b,j===1?'sequential':'module','simultaneous')*1.16,c,1,8);
      const k=j===1?'t+1':'t+2';
      math(g,'Emb('+k+')',x,556,31,c,a);
      line(g,[x,521],[x,487],c,2,a,true,j===2);
    }else g.tex('h_t',x,541,40,'formula',{color:P.white,a});
  }
  const xa=638,xb=1277;
  txt(g,'V3  /  D = 1',xa,343,28,P.white,train*trainLight);
  txt(g,'D ≥ 2',xb,343,28,P.purple,more*trainLight);
  bracket(g,238,1059,604,-12,P.lightCyan,rep*(1-inference));
  term(g,'前瞻表征','Foresight',643,656,32,P.lightCyan,rep*(1-inference),'center');
  const reveal=at(b,'propose',24),proposal=span(b,'propose','verify');
  // Candidate and verification rows occupy separate tracks; no label gets swept.
  const track:Pt[]=[[533,733],[1553,733]];
  line(g,track[0],track[1],P.axis,2.5,.24+.76*inference,true);
  term(g,'内置草稿','Self-Draft',226,675,31,P.gold,inference);
  txt(g,'Main model',226,807,31,P.green,inference,'left');
  const labels=['t+1','t+2','t+3'];
  for(let i=0;i<3;i++){
    const x=745+i*316,t=ease(proposal*1.8-i*.31);
    // Time labels are the same tokens from the training apparatus, now on a verification rail.
    node(g,[x-80,642,160,62],labels[i],inks[i],draft*(.18+.82*t),31);
    line(g,[x,713],[x,725],inks[i],2,draft);
    if(reveal)packet(g,[[553,733],[x,733]],clamp(proposal*2.1-i*.37),P.gold,1,7);
    const yy=803;
    g.path([[x-14,yy],[x-3,yy+11],[x+16,yy-16]],P.green,5.2,verify,true);
  }
  if(verify){
    bracket(g,633,1506,764,10,P.green,verify);
    line(g,[477,802],[601,802],P.green,2.6,verify,true);
  }
}
