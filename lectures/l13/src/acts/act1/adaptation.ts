import {Clock, Stage, P, bracket, drawRoute, ease, ink, legends, mix, on, packet, phase,
  source, travel, until, type Point} from './drawing';

export function context(g:Stage,b:Clock) {
  const a=on(b,'opening'), full=on(b,'full'), grow=travel(b,'quadratic','expensive');
  const sparse=on(b,'sparse',45), shift=on(b,'position',40);
  ink(g,'Long-context adaptation',173,112,45,a,'left');
  g.tex('\\text{Full Attention} = O(L^2)', 1746, 113, 36, 'formula', {align: 'right', color: P.coral, a: full, write: full});
  // Fix the cell pitch: increasing L adds both query rows and key columns.
  // The later two offset groups give neighbouring windows an overlapping reach.
  const gx=209,gy=224,pitch=30;
  g.path([[gx-26,gy-33],[gx-26,gy+247],[gx+252,gy+247]],P.lightCyan,2.2,a,true);
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const extent=3+5*grow;
    const lit=ease(extent-Math.max(r,c));
    const same=(r<4)===(c<4), offset=(r<2&&c<2)||(r>=2&&r<6&&c>=2&&c<6)||(r>=6&&c>=6);
    const active=mix(1,mix(same?1:.1,offset?1:.1,shift),sparse);
    g.data([gx+pitch*c,gy+pitch*r,23,23],P.blue,.87*a*lit*active);
  }
  const side=pitch*(3+5*grow)-7;
  g.path([[gx+side+14,gy],[gx+side+24,gy],[gx+side+24,gy+side],[gx+side+14,gy+side]],P.coral,2,full,true);
  g.tex('L \\times L', gx+112, 165, 29, 'formula', {color: P.coral, a: on(b, 'quadratic')});
  ink(g,'Query × Key',gx+112,519,27,a);
  ink(g,'Pretrained base',657,239,40,on(b,'adapt')*until(b,'model'),'left');
  ink(g,'Llama 2 7B',657,239,49,on(b,'model'),'left');
  ink(g,'Sequence length',657,305,38,a*until(b,'mid'),'left');
  ink(g,'Context window',657,305,38,on(b,'mid'),'left');
  const start=655,end=1747,w=end-start, expansion=travel(b,'four','tokens');
  const cap=start+w*mix(.04,1,expansion);
  // The movable edge and bracket are on one linear token scale (4K is 1/25 of 100K).
  g.rect([start,380,w,71],P.blue,2,a,true);
  g.data([start,380,cap-start,71],P.blue,.88*a);
  for(let i=1;i<25;i++){
    const x=start+w*i/25;
    g.line([x,381,x,450],P.white,1.25,a*.62);
  }
  const base=on(b,'base');
  g.line([cap,358,cap,465],P.gold,3.5,a*mix(.54,1,Math.max(base,on(b,'length'))),false,true);
  bracket(g,start,cap,490,a);
  ink(g,'4K',start,535,33,on(b,'four',13),'left',P.white,'number');
  ink(g,'100K Tokens',end,535,43,on(b,'hundred',24),'right',P.gold,'number');

  // Each feeder carries one long document. A fan-in joins the context ruler
  // below the tick labels; a book and a mathematical proof retain separate beds.
  const feeds=[
    {y:583,cue:'feed',name:'fiction',label:'PG-19 (Books)',color:P.green},
    {y:672,cue:'math',name:'proof',label:'Proof-Pile (Math)',color:P.purple},
  ] as const;
  for(const [i,s] of feeds.entries()){
    const active=on(b,s.cue,17), named=on(b,s.name,14);
    g.glass([173,s.y,393,73],s.color,a*mix(.52,1,active));
    const pages=a*until(b,s.cue);
    for(let j=0;j<8;j++){
      const h=22+6*((i+j)%3);
      const feed=on(b,i?'long':'books');
      g.data([202+j*43,s.y+(73-h)/2,25,h],s.color,.85*pages*mix(.39,1,feed));
    }
    ink(g,s.label,205,s.y+37,29,active,'left');
    g.data([527,s.y+27,14,18],s.color,.88*named);
    const path:Point[]=[[567,s.y+37],[620+54*i,s.y+37],[690+54*i,642],[803,642]];
    g.path(path,s.color,2.2,a*mix(.43,1,active),true);
    packet(g,path,phase(b,'feed',108,.4*i),s.color,on(b,i?'math':'feed'));
  }
  g.glass([831,584,915,158],P.blue,a*mix(.62,1,sparse));
  ink(g,'Token positions',867,629,32,a*until(b,'sparse'),'left');
  ink(g,'0   1   2   3   …',867,695,28,a*until(b,'position'),'left',P.white,'sample','mono');
  ink(g,'Shifted Sparse Attention',867,629,32,sparse,'left');
  ink(g,'Position Interpolation',867,695,32,on(b,'position'),'left');
  // Equal output ticks are compressed from a long input position span.
  for(let i=0;i<7;i++){
    const x=1395+50*i, xx=mix(x,1460+29*i,shift);
    g.line([x,622,xx,694],P.lightCyan,1.8,a*mix(.41,.94,shift),false,true);
    g.dot(xx,694,4.6,P.gold,shift);
  }
  legends(g,b,[
    ['full','全注意力平方开销高昂 · Quadratic Full Attention'],
    ['hundred','窗口自 4K 延展至 100K · Llama 2 7B: 4K → 100K'],
    ['feed','借书库与数学长文适配 · PG-19 Books & Proof-Pile'],
  ]);
  source(g,'Chen et al., 2023 · LongLoRA',on(b,'project'));
}

export function prompts(g:Stage,b:Clock) {
  const a=on(b,'opening'), wrap=on(b,'wrap',50), declare=on(b,'declarative');
  const superNI=on(b,'super'), flan=on(b,'flan'), count=on(b,'eighteen');
  ink(g,'NLP tasks',168,114,46,a,'left');
  ink(g,'Instruction tuning',1750,114,44,on(b,'tuning'),'right');
  const tasks=['Entailment','Translation','Summarization','Question answering'];
  const raw=on(b,'existing');
  for(const [i,name] of tasks.entries()){
    const y=210+90*i;
    const selected=i===0?1:mix(1,.18,wrap);
    g.glass([170,y,392,66],P.blue,a*selected);
    ink(g,name,203,y+33,30,a,'left');
    g.data([577,y+22,25,22],P.lightCyan,.85*a*selected);
  }
  const transport=travel(b,'existing','wrap');
  const routing:Point[]=[[604,243],[677,243],[730,296],[804,296]];
  g.path(routing,P.cyan,2.5,a,true);
  packet(g,routing,transport,P.cyan,raw,10);
  // The input pair stays in place as the two halves of a declarative prompt
  // close around it. The task count is a catalogue size, independent of examples.
  const L=805,R=1749,top=187,base=517;
  g.path([[L+42,top],[L,top],[L,base],[L+42,base]],P.cyan,3,a,true);
  g.path([[R-42,top],[R,top],[R,base],[R-42,base]],P.cyan,3,a,true);
  const promptY=mix(205,237,wrap), underline=mix(308,330,wrap);
  g.glass([846,promptY,861,76],P.cyan,declare);
  ink(g,'Does the premise entail the hypothesis?',1276,promptY+38,33,declare);
  ink(g,'Next-token predictor',1278,244,37,on(b,'predictor')*until(b,'assistant'));
  ink(g,'Assistant',1278,244,37,on(b,'assistant')*until(b,'requests'));
  ink(g,'User request',1278,244,37,on(b,'requests')*until(b,'wrap'));
  g.line([854,underline,1699,underline],P.cyan,2,a,false,true);
  ink(g,'Premise',865,384,28,a,'left');
  g.tex('p \\land q', 1111, 384, 38, 'formula', {align: 'left', color: P.white, a});
  ink(g,'Hypothesis',865,458,28,a,'left');
  g.tex('p', 1111, 458, 38, 'formula', {align: 'left', color: P.white, a});
  g.line([1255,396,1356,396],P.cyan,2.6,declare,true);
  ink(g,'Entails',1530,397,39,declare);
  const x1=167,x2=1751;
  const catalogue=superNI*until(b,'flan');
  bracket(g,199,533,571,a*until(b,'super'));
  ink(g,'Super-NaturalInstructions',x1,589,33,catalogue,'left');
  ink(g,'Flan 2022',x1,589,36,flan,'left');
  ink(g,'1,600+ tasks',x2,587,40,on(b,'sixteen')*until(b,'flan'),'right',P.gold,'number');
  ink(g,'1,800+ tasks',x2,587,40,count,'right',P.gold,'number');
  const books=travel(b,'super','tasks'), scale=travel(b,'flan','eighteen');
  const width=324*books+40.5*scale;
  bracket(g,x2-width,x2,641,superNI,12);
  const forms=[
    {name:'Zero-Shot',cue:'zero',color:P.blue},
    {name:'Few-Shot',cue:'few',color:P.green},
    {name:'Reasoning Chains',cue:'steps',color:P.gold},
  ] as const;
  forms.forEach((f,i)=>{
    const x=169+537*i,active=on(b,f.cue,22);
    g.glass([x,658,509,90],f.color,a*mix(.50,1,active));
    const before=a*until(b,f.cue);
    ink(g,['Task specification','Example input','Expected output'][i],x+28,703,29,before,'left');
    for(let j=0;j<=i;j++)g.data([x+363+34*j,691,19,24],f.color,.86*before);
    ink(g,f.name,x+28,703,31,active,'left');
    if(i===1){
      for(let j=0;j<3;j++)g.data([x+331+48*j,688,28,29],f.color,.86*active);
    }else if(i===2){
      drawRoute(g,[[x+315,709],[x+361,709],[x+382,686],[x+434,686],[x+458,709]],active,f.color,active,3);
    }else{
      g.rect([x+359,683,84,40],f.color,2,active,true,true);
    }
  });
  const probe=travel(b,'generalize','unseen');
  g.line([679,478,679,478-157*probe],P.gold,2.5,on(b,'generalize'),true,true);
  legends(g,b,[
    ['assistant','旧任务包装成声明指令 · Tasks Wrapped as Prompts'],
    ['eighteen','1,600–1,800+ 任务大合集 · 1,600+ to 1,800+ Tasks'],
    ['zero','混入零样本与分步推理 · Zero/Few-Shot & Reasoning'],
  ]);
  source(g,'Super-NaturalInstructions · Flan 2022',superNI);
}

export function provenance(g:Stage,b:Clock) {
  const a=on(b,'opening');
  ink(g,'Instruction & dialogue sources',166,112,45,a,'left');
  ink(g,'Counting unit',1748,114,32,on(b,'unit'),'right',P.gold);
  const columns=[
    {name:'Alpaca',from:'text-davinci-003',unit:'Synthetic Instructions',value:'~52K',cue:'alpaca',n:'fiftyTwo',origin:'davinci',color:P.cyan},
    {name:'Vicuna',from:'ShareGPT',unit:'Multi-Turn Conversations',value:'~70K',cue:'vicuna',n:'seventy',origin:'share',color:P.green},
    {name:'Llama 2 Chat',from:'Human vendors',unit:'Vendor Annotations',value:'27,540',cue:'vendor',n:'twentySeven',origin:'annotation',color:P.purple},
    {name:'WildChat',from:'Real users',unit:'Real User Logs',value:'1M',cue:'wild',n:'million',origin:'interaction',color:P.orange},
  ] as const;
  const links=[on(b,'vicuna',45),on(b,'vendor',45),on(b,'wild',45)];
  const position=links.reduce((s,t)=>s+t,0);
  const pitch=400;
  for(const [i,s] of columns.entries()){
    const x=170+i*pitch,w=380,c=x+w/2;
    const active=on(b,s.cue), n=on(b,s.n), from=on(b,s.origin,22);
    const preview=on(b,['instruction','dialogue','sources','chat'][i])*until(b,'alpaca');
    const available=a*mix(.18,1,Math.max(active,.82*preview)), base=a*mix(.80,1,active);
    g.glass([x,182,w,111],s.color,base);
    ink(g,s.name,c,237,35,a);
    // Four independent specimen strips, all the same height. None is a metric bar.
    g.path([[x,331],[x,735],[x+w,735],[x+w,331]],s.color,2,a,true);
    ink(g,s.value,c,361,60,n,'center',P.white,'number');
    ink(g,s.unit,c,436,26,a*mix(.86,1,on(b,'unit')));
    const sy=508;
    if(i===0){
      for(let j=0;j<3;j++){
        g.data([x+53+j*98,sy,68,52],s.color,.86*available);
        const record=on(b,'single');
        g.line([x+71+j*98,sy+18,x+99+j*98,sy+18],P.white,2,available);
        g.line([x+71+j*98,sy+33,x+92+j*98,sy+33],P.white,2,record);
      }
    }else if(i===1){
      const turns=on(b,'turns');
      for(let j=0;j<3;j++){
        const xx=x+50+(j%2)*87,yy=sy-14+j*34;
        g.data([xx,yy,186,19],s.color,.88*available);
        g.line([xx+186,yy+9,xx+207,yy+9],s.color,2,turns);
      }
    }else if(i===2){
      for(let j=0;j<3;j++){
        const xx=x+57+97*j;
        g.rect([xx,sy,62,52],s.color,2,available,true);
        drawRoute(g,[[xx+12,sy+28],[xx+25,sy+38],[xx+49,sy+11]],from,P.white,from,3);
      }
    }else{
      g.line([x+45,sy+28,x+w-45,sy+28],s.color,2,available,false,true);
      for(let j=0;j<5;j++){
        const xx=x+58+j*64,h=24+9*(j%3);
        g.line([xx,sy+28-h,xx,sy+28+h],s.color,2,available);
        g.data([xx-7,sy+20,14,16],s.color,.86*available);
      }
    }
    g.line([x+29,607,x+w-29,607],s.color,1.7,base,false,true);
    if(i===0)ink(g,'Synthetic',c,654,29,on(b,'synthetic')*until(b,'davinci'));
    ink(g,s.from,c,654,31,from);
    if(i===0)ink(g,'→ LLaMA 7B',c,702,24,on(b,'tune'));
    if(i===3)ink(g,'→ Rewritten prompts',c,702,24,on(b,'rewrite'));
  }
  const left=184+pitch*position;
  bracket(g,left,left+352,764,a);
  legends(g,b,[
    ['instruction','合成指令与多轮对话异源 · Synthetic vs Shared Chats'],
    ['seventy','52K 指令不等 70K 对话 · 52K Items ≠ 70K Dialogs'],
    ['vendor','人工精标与真实日志并行 · Vendor Labels & WildChat'],
  ]);
}
