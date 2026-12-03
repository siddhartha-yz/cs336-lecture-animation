import {Stage,Clock,P,beat,travel,ramp,clamp,ease,mix,cycle,light,tail,fadeExcept,text,formula,glass,block,plus,packet,sweep,samples,type Pt} from './ink';

// Three real force vectors act on the same point. The corners stay fixed.
export function trilemma(g:Stage,b:Clock){
  const f=b.frame,real=beat(b,'real',110),tension=beat(b,'tension',32);
  const a:Pt=[960,174],l:Pt=[670,676],r:Pt=[1250,676],corners=[a,l,r];
  const inks=[P.cyan,P.gold,P.green];
  const stressed=[beat(b,'generalize'),beat(b,'gpu'),beat(b,'blowup')];
  // The changing separating line is the miniature for VC dimension, not a
  // loss measurement. It recedes as the real objectives take over.
  const theory=1-.84*real, vc=beat(b,'vc',12);
  const ox=366,oy=372;
  g.line([ox-112,oy+65,ox+119,oy+65],P.axis,1.5,theory,true,true);
  g.line([ox-99,oy+83,ox-99,oy-89],P.axis,1.5,theory,true,true);
  const angle=.25*Math.sin(f/145);
  g.line([ox-80,oy+52+angle*90,ox+82,oy-57-angle*90],P.white,2.8,theory);
  for(const [x,y] of [[-71,-17],[-43,-47],[-22,-18],[4,-40],[14,29],[44,11],[72,-6],[66,45]]){
    g.dot(ox+x,oy+y,6,y< -10?P.cyan:P.gold,theory,true);
  }
  formula(g,'VC(H) = d',ox,oy+123,38,theory*(.75+.25*vc));
  const skel=mix(.33,.82,real);
  for(let i=0;i<3;i++){
    const end=corners[(i+1)%3];g.line([...corners[i],...end],inks[i],2.4,skel,true,true);
  }
  const dx=Math.sin(f/116)*14,dy=Math.sin(f/155+.3)*8;
  const p:Pt=[960+dx+18*(stressed[2]-stressed[1]),508+dy-19*stressed[0]];
  corners.forEach(([x,y],i)=>{
    const vx=x-p[0],vy=y-p[1],s=.42+.18*Math.sin(f/148+i*2);
    g.line([p[0],p[1],x,y],inks[i],1.5,.40+.25*tension);
    g.line([p[0],p[1],p[0]+vx*s,p[1]+vy*s],inks[i],4.4,.60+.40*tension,true,true);
    g.dot(x,y,8,inks[i],.75+.25*tension,true);
  });
  g.dot(...p,19,P.white,.11);g.dot(...p,11,P.white,.24);g.dot(...p,6.5,P.white,1,true);
  const labels=[['泛化能力','Generalization',960,102,300],['硬件满载','GPU utilization',442,668,327],['训练稳定','Stability',1478,668,327]] as const;
  labels.forEach(([zh,en,x,y,w],i)=>{
    const v=.40+.60*Math.max(stressed[i],.75*tension),c=inks[i];
    const box:[number,number,number,number]=[x-w/2,y-39,w,78];
    glass(g,box,c,v,.35);text(g,zh,x,y-12,25,P.white,v);text(g,en,x,y+16,25,P.white,v);
    if(i===0)g.line([x,y+39,x,164],c,2,v);
    else g.line([x+(i===1?1:-1)*w/2,y,corners[i][0],676],c,2,v);
  });
  const spike=beat(b,'blowup',12);
  const pts=samples(94,u=>[654+620*u,782+23*(1-Math.exp(-7*u))+2.8*Math.sin(u*120)
    -spike*74*Math.exp(-(((u-.64)/.021)**2))]);
  g.line([652,816,1278,816],P.axis,1.5,.74,true,true);
  g.path(pts,P.lightCyan,2.8,.75,true);
  g.path(pts.slice(54,67),P.coral,4,spike,true);
  text(g,'Loss',626,804,24,P.white,.81,'right');
  text(g,'半程尖峰 · Mid-run blowup',1303,803,24,P.coral,spike,'left');
}

type StackState={base:number;pe:number;ffn:number;norm:number;bias:number};
function architecture(g:Stage,x:number,modern:boolean,s:StackState,f:number){
  const a=s.base,br=x+275,col=modern?P.cyan:P.purple;
  const rail=mix(.50,.94,a);
  const cuts:number[][]=[[705,746]];
  for(const y of [504,267]){
    cuts.push([y-14,y+14]);
    if(!modern)cuts.push([y-86,y-43]);
  }
  // All opaque joins end at the edges of the glass, never through its label.
  let bot=740;
  for(const [lo,hi] of cuts.filter(c=>c[0]<705).sort((p,q)=>q[1]-p[1])){
    g.line([x,bot,x,hi],P.white,3.6,rail*a,false,true);bot=lo;
  }
  g.line([x,bot,x,144],P.white,3.6,rail*a,true,true);
  for(const [j,y] of [504,267].entries()){
    const bottom=j&&!modern?y+135:y+177,mid=y+67;
    const signal=j?s.ffn:s.pe;
    const h=modern&&j===0?69:55;
    g.dot(x,bottom,5,P.white,a,true);
    g.path([[x,bottom],[br,bottom],[br,modern?y+148:mid+h/2]],col,2.6,a,true);
    if(modern){
      block(g,br,y+130,198,37,P.green,'RMSNorm',23,s.norm*a,.34);
      g.line([br,y+111,br,mid+h/2],col,2.3,a,true);
    }
    g.path([[br,mid-h/2],[br,y],[x+14,y]],col,2.8,a,true);
    g.line([x+45,y,x+14,y],col,2.8,a,true);
    plus(g,x,y,P.white,a);
    if(!modern){
      block(g,x,y-64,184,43,P.purple,'LayerNorm',24,a*(.38+.62*s.norm),.34);
    }
    const w=j?213:223;
    glass(g,[br-w/2,mid-h/2,w,h],j&&modern?P.green:col,a*(.58+.42*signal),.34);
    if(modern&&!j){
      text(g,'Attention',br,mid-10,24,P.white,a);text(g,'Q, K · RoPE',br,mid+16,20,P.white,a*s.pe);
    }else if(j){
      if(modern){
        // Two projections meet at a product, rather than treating SwiGLU
        // as just another pointwise activation substituted for ReLU.
        const bx=br-72;
        g.path([[bx-12,mid+12],[bx-12,mid+4],[bx,mid-8]],P.lightCyan,2,a*s.ffn);
        g.path([[bx+12,mid+12],[bx+12,mid+4],[bx,mid-8]],P.gold,2,a*s.ffn);
        g.dot(bx,mid-8,3,P.white,a*s.ffn);
        text(g,'SwiGLU',br+23,mid,28,P.white,a*(.42+.58*s.ffn));
      }else text(g,'ReLU',br,mid,28,P.white,a*(.42+.58*s.ffn));
      if(!modern)text(g,'+ b',br+144,mid,24,P.purple,a*s.bias);
      else {
        // The value leaves an empty gold cut-out; it is not covered by a mask.
        const bx=br+113;
        g.rect([bx,mid-17,49,34],P.gold,1.8,a*s.bias,false,true);
        text(g,'b',bx+24,mid-46*s.bias,25,P.gold,a*s.bias*(1-s.bias));
      }
    }else text(g,'Attention',br,mid,27,P.white,a);
    const t=cycle(f+(j?120:0),216);
    packet(g,[[x,bottom],[br,bottom]],t,col,a*light(t),4);
  }
  if(!modern){
    g.line([x,749,x,780],P.white,3,a,false,true);
    plus(g,x,749,P.white,a);
    g.line([x+143,749,x+15,749],col,2.5,a*s.pe,true);
    block(g,br,749,260,48,col,'Sinusoidal PE',25,s.pe*a,.34);
    g.path(samples(52,u=>[br-92+184*u,795-8*Math.sin(15*u)]),col,2.2,s.pe*a,true);
  }else{
    g.line([x,740,x,780],P.white,3,a,false,true);
    text(g,'x',x,808,30,P.white,a);
  }
}
const full:StackState={base:1,pe:1,ffn:1,norm:1,bias:1};
export function twoStacks(g:Stage,b:Clock){
  const f=b.frame,old=.38+.62*beat(b,'original'),md=.20+.80*beat(b,'modern');
  const post=beat(b,'post'),pre=beat(b,'pre'),sw=beat(b,'swiglu'),rope=beat(b,'rope');
  text(g,'Vaswani · 2017',466,72,43,P.white,old);
  text(g,'初代块 · Vanilla Transformer',466,115,23,P.purple,old);
  text(g,'CS336 · A1',1320,72,43,P.white,md);
  text(g,'现代基线 · Modern LLaMA',1320,115,23,P.cyan,md);
  architecture(g,340,false,{base:old,pe:beat(b,'sines'),ffn:beat(b,'relu'),norm:post,bias:beat(b,'oldbias')},f);
  const modernStart=g.items.length;
  architecture(g,1194,true,{base:md,pe:rope,ffn:sw,norm:pre,bias:beat(b,'bias')},f);
  const modernEnd=g.items.length;
  [[267+67,sw],[504-64,pre],[571,rope]].forEach(([y,a])=>{
    const u=clamp(a);
    g.line([814,y,mix(814,1069,u),y],P.gold,2,.76*u,true);
    g.line([807,y-9,807,y+9],P.gold,1.5,.74*u);
    g.line([1076,y-9,1076,y+9],P.gold,1.5,.74*u);
  });
  fadeExcept(g,tail(b),(_,i)=>i>=modernStart&&i<modernEnd);
}

// A change in scale carries the right-hand reference block into the margin.
// Strip its lettering before reducing, then add labels at reading size outside.
function surveySpine(g:Stage,b:Clock){
  const u=ramp(b.frame,16,110);
  const tmp=new Stage();architecture(tmp,1194,true,full,b.frame);
  const s=mix(1,.47,u),px=mix(1194,214,u),py=mix(450,494,u);
  for(const m of tmp.items){
    if(m.kind==='text'){m.a*=1-ramp(b.frame,0,20);if(m.a<.01)continue;m.x=px+(m.x-1194)*s;m.y=py+(m.y-450)*s;}
    else if(m.kind==='rect'){const [x,y,w,h]=m.box;m.box=[px+(x-1194)*s,py+(y-450)*s,w*s,h*s];}
    else if(m.kind==='line'){const [x,y,X,Y]=m.dots;m.dots=[px+(x-1194)*s,py+(y-450)*s,px+(X-1194)*s,py+(Y-450)*s];}
    else if(m.kind==='path')m.points=m.points.map(([x,y])=>[px+(x-1194)*s,py+(y-450)*s]);
    else if(m.kind==='dot'||m.kind==='arc'){m.x=px+(m.x-1194)*s;m.y=py+(m.y-450)*s;m.r*=s;}
    g.items.push(m);
  }
  text(g,'A1',288,298,39,P.cyan,u);text(g,'Modern block',287,698,24,P.white,u);
}
// Off-trunk does not mean pre-only: Gemma and OLMo also normalize branch outputs.
const models=[
  ['Qwen 2','RMSNorm','SwiGLU','qwen2'],['Gemma 3','RMSNorm','GeGLU','gemma3'],
  ['InternLM2','RMSNorm','SwiGLU','intern'],['Nemotron-4','LayerNorm','ReLU²','nemo'],
  ['Qwen 3','RMSNorm','SwiGLU','qwen3'],['Gemma 4','RMSNorm','GeGLU','gemma4'],
  ['OLMo 3','RMSNorm','SwiGLU','olmo'],['Marin 8B','RMSNorm','SwiGLU','marin'],
];
export function survey(g:Stage,b:Clock){
  surveySpine(g,b);
  const enter=ramp(b.frame,80,88),sv=beat(b,'survey',48),fixed=beat(b,'fixed',20),free=beat(b,'free',20);
  const count=beat(b,'nineteen',14),x=525,y0=324,rowH=56;
  text(g,'横评矩阵 · Architecture survey',x,116,38,P.white,enter,'left');
  text(g,'2024–2026',1713,116,31,P.white,enter,'right');
  g.data([x,169,Math.max(1,387*count),49],P.lightCyan,.86*count);
  text(g,'19 Dense Models · 2024–25',x+193,194,25,P.bg,count);
  const cols=[x,985,1250,1550];
  ['Model','残差直通 · Bypass','Norm','FFN'].forEach((s,i)=>text(g,s,cols[i],273,24,i===1?P.gold:P.white,enter,i?'center':'left'));
  g.line([x,299,1714,299],P.axis,1.5,enter,false,true);
  const scan=mix(929,1610,travel(b,'fixed','free'));
  g.line([scan,299,scan,756],P.gold,2,light(travel(b,'fixed','free'))*enter);
  const rules=new Set<number>();
  for(const [i,[name,norm,ffn,cue]] of models.entries()){
    const y=y0+i*rowH,pop=beat(b,cue,12),focus=light(clamp((b.frame-b.row.cues[cue])/100));
    const a=(.42+.55*sv+.03*pop)*enter;
    text(g,name,x+23,y,29,P.white,a,'left','sample');
    rules.add(g.items.length);
    g.line([x,y+29,1714,y+29],P.axis,1,enter*.66,false,true);
    g.data([929,y-7,112,14],P.green,enter*(.25+.72*fixed));
    g.dot(x+2,y,4.8,P.gold,focus);
    const v=enter*(.70-.52*free+.62*focus*free);
    text(g,norm,cols[2],y,26,P.white,v);text(g,ffn,cols[3],y,26,i===3?P.orange:P.lightCyan,v);
  }
  fadeExcept(g,tail(b,22),(_,i)=>rules.has(i));
}

export function history(g:Stage,b:Clock){
  const f=b.frame,early=beat(b,'early'),xf=beat(b,'explore',44),join=beat(b,'converge',62),
    stable=beat(b,'stable',44),fork=beat(b,'context',40),moe=beat(b,'moe',30);
  const x0=222,hub=1144,end=1663,base=475,inks=[P.purple,P.cyan,P.pink,P.gold,P.blue,P.green,P.magenta,P.lightCyan];
  // The eight live survey rows become eight trajectories. Their shared exit
  // point survives; the era labels live outside the field of lines.
  const fold=ramp(f,18,118);
  for(let i=0;i<8;i++){
    const lane=i-3.5;
    const pts=samples(75,u=>{
      const x=mix(mix(525,x0,fold),mix(1714,hub,fold),u);
      const fan=(Math.sin(Math.PI*u)**.84)*((lane*37)+(19+14*xf)*Math.sin(u*10+i*1.1));
      return [x,mix(353+56*i,base+fan+(1-join)*lane*12*u,fold)];
    });
    g.path(pts,inks[i],2.3,.56+.34*early,true);
    const t=cycle(f+31*i,380+9*i);packet(g,pts,t,inks[i],light(t)*fold,3.8);
  }
  g.line([x0,740,1710,740],P.axis,2,.86*fold,true,true);
  for(const [x,yr] of [[x0,'2017'],[676,'2020'],[hub,'2023'],[end,'2026']] as const){
    g.line([x,730,x,750],P.white,1.6,.8*fold);text(g,yr,x,783,27,P.white,.9*fold);
  }
  text(g,'早期试错 · Exploration',351,188,31,P.white,fold,'left');
  text(g,'GPT-3',680,659,27,P.purple,beat(b,'gpt'));
  g.line([hub,712,hub,515],P.axis,1.6,beat(b,'llama'),false,false,true);
  text(g,'LLaMA 2',hub,366,45,P.gold,beat(b,'llama'));
  g.dot(hub,base,15,P.gold,.20+.80*join,true);g.dot(hub,base,6,P.white,join);
  const reach=mix(hub,1692,beat(b,'later',100));
  g.line([hub,base,reach,base],P.green,25,.34*stable,false,true);
  g.line([hub,base-10,reach,base-10],P.green,2.6,stable);
  g.line([hub,base+10,reach,base+10],P.green,2.6,stable);
  g.line([hub,base,reach,base],P.gold,6,join,false,true);
  text(g,'稳定性 · Stability',1310,550,29,P.green,stable);
  const leaves=[[244,fork,'Long context'],[652,moe,'MoE']] as const;
  leaves.forEach(([y,a,name])=>{
    const pts=samples(35,u=>[mix(1404,1674,u),mix(base,y,ease(u))]);
    sweep(g,pts,a,P.lightCyan,4,a,false,5);
    text(g,name,1668,y+(y>base?36:-33),31,P.lightCyan,a,'right');
  });
}
