import {P,Stage,Clock,at,span,low,ease,clamp,mix,txt,term,math,line,mesh,bracket,packet,sum,dim,type Pt} from './ink';

export function mystery(g:Stage,b:Clock){
  const prompt=at(b,'prompt'),morning=at(b,'morning'),noon=at(b,'noon');
  const correct=at(b,'flawless'),wrong=at(b,'degraded'),compare=at(b,'fixed');
  term(g,'同一提示词','Same Prompt',194,118,43,P.white,1);
  txt(g,'Temperature = 0.0',1717,108,37,P.gold,low(at(b,'zero')),'right','formula');
  term(g,'贪心解码','Greedy',1717,174,26,P.gold,at(b,'greedy'),'right');
  [337,627].forEach((y,i)=>{
    const highlight=i?noon:morning,onset=i?'noon':'morning',result=i?'degraded':'flawless';
    const a=low(highlight),q=i?wrong:correct;
    txt(g,i?'12:00 PM':'03:00 AM',212,y-76,36,i?P.magenta:P.lightCyan,a,'left');
    if(i)term(g,'高峰期','Peak Batch',471,y-76,25,P.magenta,noon);
    g.glass([212,y-30,397,60],P.cyan,low(prompt));
    txt(g,'def square(x):',410,y,35,P.white,low(prompt),'center','sample','mono');
    const input:Pt[]=[[633,y],[906,y]];
    line(g,input[0],input[1],P.cyan,2.5,low(prompt),true);
    packet(g,input,clamp(span(b,onset,result)*1.65),P.cyan,a,10);
    // Same installed experts and the same greedy rule in both runs.
    for(let k=0;k<4;k++)mesh(g,[935+k*44,y-40,31,80],2,4,P.green,a);
    const output:Pt[]=[[1132,y],[1314,y]];
    line(g,output[0],output[1],P.white,2.5,a,true);
    packet(g,output,clamp(span(b,onset,result)*2.1-1.08),P.cyan,a,10);
    txt(g,i?'return x + x':'return x * x',1343,y,36,i?P.coral:P.green,q,'left','sample','mono');
    if(i){
      const u=span(b,'noon','degraded');
      for(let j=0;j<4;j++){
        const x=685+j*49;
        const path:Pt[]=[[x,y+80],[x,y+49],[869,y+19]];
        g.path(path,P.magenta,2.1,noon*.64,true);
        const phase=clamp(u*1.4-j*.1);
        packet(g,path,phase,P.magenta,noon,7);
        g.dot(x,y+80,7,P.magenta,noon,true);
      }
    }
  });
  bracket(g,936,1097,234,12,P.green,compare);
  math(g,'W',1017,192,33,P.green,compare);
  term(g,'并发串扰','Cross-User Bug?',1393,751,34,P.gold,at(b,'stranger'),'center');
  // Golden contemplation arc belongs to story.ts. Nothing moves in its held pose.
}

const blockH=44,top=311,left=1181,colW=140;
// Each row belongs to one token. The cyan capped token becomes the fourth
// row of the first block, not a decorative success light elsewhere in the matrix.
function packed(g:Stage,b:Clock,a:number){
  if(!a)return;
  const pack=span(b,'packing','blocks'),run=span(b,'blocks','dropless');
  term(g,'无丢弃','MegaBlocks',1110,148,41,P.green,a);
  txt(g,'Dropless dMoE',1112,214,28,P.white,a,'left');
  bracket(g,left,left+3*colW-12,top-38,12,P.axis,a);
  txt(g,'Experts',left+1.5*colW,top-79,25,P.white,a);
  for(let i=0,row=0;i<3;i++){
    const n=[4,2,1][i],x=left+i*colW;
    for(let j=0;j<n;j++,row++){
      const y=top+row*blockH,t=ease(pack*1.7-row*.095),mine=i===0&&j===3,c=mine?P.cyan:i===0?P.magenta:i===1?P.green:P.purple;
      const px=mix(1084,x,t);
      g.rect([x,y,colW-12,blockH-3],P.axis,1,a*.60,true);
      mesh(g,[px,y,mix(28,colW-12,t),blockH-3],4,1,c,a);
      if(run>0)line(g,[x+5,y+blockH/2],[x+5+(colW-23)*ease(run*1.7-i*.27),y+blockH/2],P.white,2,a);
    }
  }
  const d=at(b,'dropless',32);
  math(g,'0',1512,712,72,P.green,a*d);
  txt(g,'dropped tokens',1512,779,28,P.white,a*d);
  txt(g,'Gale et al., 2023',1708,840,20,P.white,a,'right','source');
}
export function dropping(g:Stage,b:Clock){
  const cap=at(b,'cap'),slots=at(b,'fixed'),over=at(b,'overflow'),zero=at(b,'zeros'),m=at(b,'mega',60);
  term(g,'定长队列','Expert 0',193,148,42,P.white,1);
  txt(g,'Capacity factor cap',742,219,33,P.coral,low(cap));
  const x0=365,pitch=120,y=370;
  // First strangers arrive; the target token can only take the rejection port.
  for(let i=0;i<3;i++){
    const x=x0+i*pitch,fill=ease(span(b,'crowd','overflow')*1.75-i*.34);
    g.rect([x,y-44,105,88],P.lightCyan,2,low(slots),true);
    mesh(g,[x+13,y-28,79,56],3,2,P.magenta,fill);
  }
  line(g,[737,291],[737,449],P.coral,5,low(cap));
  bracket(g,x0,x0+345,top+153,-14,P.white,low(slots));
  txt(g,'Fixed capacity',x0+172,513,28,P.white,low(slots));
  const inPt:Pt=[211,y],end:Pt=[325,y];
  const arrive=span(b,'crowd','overflow');
  g.dot(...inPt,10,P.cyan,1-ease(arrive*4),true);
  packet(g,[inPt,end],arrive,P.cyan,1,10);line(g,[234,y],[302,y],P.cyan,3,1,true);
  const dropPath:Pt[]=[end,[325,474],[273,547],[273,589]];
  g.path(dropPath,P.coral,2.6,over,true,true);
  const t=span(b,'overflow','zeros');
  packet(g,dropPath,t,P.cyan,1,10);
  // During the explanation of co-batching, follow the foreign requests again.
  for(let j=0;j<3;j++){
    const p:Pt[]=[[x0+50+j*pitch,254],[x0+50+j*pitch,311]];
    packet(g,p,span(b,'strangers','bumped')*1.45-j*.16,P.magenta,1,8);
  }
  packet(g,dropPath,span(b,'bumped','gale'),P.cyan,1,10);
  txt(g,'0 0 0 0',273,627,37,P.coral,zero,'center','formula','mono');
  line(g,[273,659],[273,710],P.coral,2.7,zero,true);
  line(g,[191,738],[850,738],P.white,3,1,true);
  sum(g,273,738,14,P.white,zero);
  term(g,'残差','Residual',852,802,29,P.white,1,'right');
  // Show exactly what went missing: the skipped expert's contribution,
  // not the token's residual stream. The same space becomes the dropless die.
  const compare=1-at(b,'gale',40);
  if(compare){
    term(g,'静默丢弃','Token Dropping',1086,148,40,P.white,compare*at(b,'drop'));
    mesh(g,[1116,335,172,64],6,2,P.cyan,compare);
    g.tex('h_t',1202,452,36,'formula',{color:P.cyan,a:compare});
    math(g,'+',1360,366,51,P.white,compare);
    const lost=at(b,'dropped',24),rest=compare*(1-lost);
    mesh(g,[1432,335,172,64],6,2,P.green,rest);
    g.tex('E_0(h_t)',1518,452,34,'formula',{color:P.green,a:rest});
    for(let j=0;j<4;j++){
      g.rect([1430+j*48,335,40,64],P.coral,2,compare*lost,true);
      math(g,'0',1450+j*48,367,30,P.coral,compare*zero);
    }
    bracket(g,1116,1604,515,-12,P.axis,compare);
    g.tex('y_t = h_t',1360,610,52,'formula',{color:P.cyan,a:compare*at(b,'residual')});
    term(g,'拼批效应','Batch Dependence',1360,735,32,P.magenta,compare*at(b,'batch'),'center');
  }
  packed(g,b,m);
  if(b.frame<125){
    // Pull the leftmost expert of the noon batch out of the held diagram.
    // Give the old lettering its own exit before the new queue is legible.
    const lens=ease((b.frame-17)/81),stage=ease((b.frame-84)/35);
    dim(g,0,stage);
    const x=mix(935,x0,lens),yy=mix(587,y-44,lens);
    const w=mix(31,3*pitch-15,lens),h=mix(80,88,lens);
    const ink=ease((b.frame-10)/18)*(1-stage);
    mesh(g,[x,yy,w,h],2,4,P.green,ink*(1-lens));
    for(let i=0;i<3;i++)g.rect([x+w*i/3,yy,w/3-10*lens,h],P.lightCyan,2,ink*lens,true);
  }
}
