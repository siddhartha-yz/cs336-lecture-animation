import {P, type Scene, type XY, at, block, curve, ease, heading, ink, mix, on, packet, span, stroke} from './kit';

export const pretraining: Scene = (g,b) => {
  heading(g,'The pre-training blueprint','多模态语料、68 层骨干与学习率',b.intro());
  const corpus=on(b,'corpus'), backbone=on(b,'backbone');
  const guide=on(b,'blueprint')*(1-backbone);
  g.line([215,665,1167,665],P.axis,2,guide,false,true);
  ink(g,'§4  ·  2.74T',1505,266,32,on(b,'section')*(1-on(b,'wsd')),P.gloss);
  ink(g,'Corpus',395,266,36,corpus,P.lightCyan);
  const sources=[['Web','web'],['Books','books'],['Papers','papers'],['PDFs','pdf'],
    ['Code','code'],['Video','video'],['OCR','ocr'],['GUI','gui'],['Visual coding','visual']];
  sources.forEach(([s,c],i)=>{
    const x=219+(i%2)*208, y=350+((i-i%2)/2)*68;
    ink(g,s,x,y,27,on(b,c),P.white,'left');
  });
  g.line([216,665,560,665],P.blue,2,corpus,false,true);
  ink(g,'图像感知过滤与质量打分',389,720,25,on(b,'day'),P.gloss);
  const bridge:XY[]=[[570,472],[690,472]];
  stroke(g,bridge,backbone,P.axis);
  packet(g,bridge,span(b,'backbone','layers'),P.cyan);
  ink(g,'68-layer backbone',963,266,34,on(b,'layers'),P.white);
  ink(g,'h = 7,168',963,349,32,on(b,'hidden'),P.gloss);
  // 17 columns × 4 layers. The first column is dense, the remaining 16 are MoE.
  for(let col=0;col<17;col++)for(let row=0;row<4;row++){
    const x=735+col*27,y=412+row*33;
    const reveal=ease((b.frame-at(b,col?'moe':'dense')-col*2-row*2)/25);
    g.rect([x,y,19,25],P.axis,1,backbone*.7,true);
    g.data([x,y,19,25],col?P.gold:P.cyan,reveal*.9);
  }
  ink(g,'4 dense',782,590,26,on(b,'dense'),P.cyan);
  ink(g,'64 MoE',1090,590,26,on(b,'moe'),P.gold);
  ink(g,'384 routed',963,660,29,on(b,'experts')*(1-on(b,'top')),P.white);
  ink(g,'1 shared',963,722,28,on(b,'shared')*(1-on(b,'size')),P.gloss);
  ink(g,'384 routed · top-4',963,660,29,on(b,'top'),P.white);
  ink(g,'1 shared · f = 5,120',963,722,28,on(b,'size'),P.gloss);
  ink(g,'MSA2 · 前 2 层无前瞻',963,798,25,on(b,'msa'),P.lightCyan);
  const wsd=on(b,'wsd');
  ink(g,'WSD',1490,266,36,wsd,P.green);
  g.path([[1298,341],[1298,532],[1716,532]],P.axis,2,wsd,true);
  const lr:XY[]=[[1309,518],[1376,388],[1582,388],[1693,502]];
  stroke(g,lr,on(b,'wsd',112),P.green,5);
  ink(g,'Peak  2 × 10⁻⁵',1518,334,27,on(b,'peak'),P.green);
  ink(g,'Zero-centered RMSNorm',1505,595,28,on(b,'norm'),P.gloss);
  ink(g,'QK-Norm · WD 0.1',1505,653,27,on(b,'decay'),P.gloss);
  ink(g,'CoCa → VLM',1505,725,26,on(b,'transfer')*(1-on(b,'vit')),P.white);
  ink(g,'CoCa → VLM · ViT LR × 0.1',1505,725,26,on(b,'vit'),P.white);
  g.glass([1300,767,410,78],P.green,on(b,'context'));
  ink(g,'24K sparse pre-training',1505,806,28,on(b,'context'));
};

export const trajectories: Scene = (g,b) => {
  heading(g,'Refining an agent trajectory','中训数据引擎 · 保留可用回合',b.intro());
  const entry=on(b,'inject')*ease((at(b,'filter')-b.frame)/26);
  ink(g,'Pre-training',469,318,31,entry,P.gloss);
  ink(g,'Post-training',1449,318,31,entry,P.gloss);
  stroke(g,[[632,318],[1275,318]],on(b,'bridge'),P.blue,3,entry);
  const names=['Filter','Exact / fuzzy dedup','Decontaminate','Turn refinement'];
  const cues=['filter','dedup','clean','turn'];
  const colors=[P.blue,P.cyan,P.purple,P.green];
  names.forEach((s,i)=>{
    const x=205+i*397, a=on(b,cues[i]);
    block(g,x,279,330,80,s,colors[i],a,28);
    if(i<3)g.line([x+339,319,x+386,319],P.axis,2,a,true,true);
  });
  const trace=on(b,'trace'), retire=1-on(b,'env');
  ink(g,'Turn sequence',209,409,25,trace*retire,P.gloss,'left');
  for(let i=0;i<22;i++){
    const bad=i===8||i===14, mask=on(b,'mask');
    const x=207+69*i;
    g.rect([x,460,56,54],P.axis,1.5,trace*retire,true);
    const a=(i===14?1-mask:1)*trace*retire;
    g.data([x+5,465,46,44],bad?P.coral:P.blue,a*.84);
    if(i===8)g.data([x+5,465,46,44],P.green,on(b,'rewrite')*retire*.95);
    if(i===14)g.line([x+8,502,x+48,470],P.coral,3,mask*retire);
  }
  ink(g,'Rewrite',789,569,28,on(b,'rewrite')*retire,P.green);
  ink(g,'Loss mask',1201,569,28,on(b,'mask')*retire,P.coral);
  const env=on(b,'env');
  ink(g,'Executable environment',205,423,29,env,P.gloss,'left');
  const axes=[['Task','task'],['File system','file'],['OS','os']];
  axes.forEach(([v,c],i)=>ink(g,v,922+i*275,423,27,on(b,c),P.lightCyan));
  const verticals=[['Coding','coding'],['Cowork','cowork'],['CUA','cua'],['Design','design'],['RSI','rsi'],['Cyber','cyber']];
  verticals.forEach(([s,c],i)=>{
    const x=205+263*i;
    g.line([x,500,x+228,500],P.blue,3,on(b,'verticals'),false,true);
    ink(g,s,x+114,550,31,on(b,c),P.white);
  });
  ink(g,'Expert trajectories · hundreds of turns',961,636,27,on(b,'expert')*(1-on(b,'harness')),P.gloss);
  const harnesses=[['Claude Code','claude'],['Codex','codex'],['OpenCode','open'],['Pi','pi'],['WorkBuddy','buddy'],['MiniMax Code','native']];
  harnesses.forEach(([s,c],i)=>ink(g,s,319+263*i,636,26,on(b,c),P.gloss));
  ink(g,'Reasoning effort',202,777,28,on(b,'efforts'),P.gold,'left');
  ['low','medium','high','xhigh','max'].forEach((name,i)=>{
    const x=674+251*i;
    const a=ease((b.frame-mix(at(b,'low'),at(b,'max'),i/4))/14);
    g.line([x-75,770,x+75,770],P.axis,2,on(b,'efforts'),false,true);
    g.dot(x,770,8,P.gold,a,true);
    ink(g,name,x,822,25,a,P.white);
  });
};

export const contextExtension: Scene = (g,b) => {
  heading(g,'Extending the context','中训阶段 · 上下文与学习率',b.intro());
  const base=on(b,'base');
  ink(g,'§5.2',260,252,27,on(b,'mid'),P.gloss);
  ink(g,'YaRN relative to 24K',620,252,31,on(b,'yarn'),P.lightCyan);
  ink(g,'Optimizer reset at each transition',1327,252,29,on(b,'reset'),P.gloss);
  const xs=[215,721,1227], ys=[718,598,478], w=492;
  // The reference stays fixed as the context grows; each reset has its
  // own rate curve. The final shelf keeps the same 1M YaRN setting.
  g.line([215,283,1719,283],P.axis,2,on(b,'base'),false,true);
  const ledge:XY[]=[[215,718],[714,718],[714,598],[1220,598],[1220,478],[1719,478]];
  g.path(ledge,P.axis,3,on(b,'stages'),true);
  const cs=[P.cyan,P.green,P.gold];
  const phases=['first','second','third'];
  const titles=['24K → 192K','192K → 1M','1M · ChatML SFT'];
  xs.forEach((x,i)=>{
    const y=ys[i], c=cs[i], a=on(b,phases[i]);
    g.line([x,y,x+w,y],c,5,a,false,true);
    ink(g,titles[i],x+w/2,y-155,36,on(b,['k192','m1','sft'][i]),c);
    const origin=x+69, top=y-107, bottom=y-44;
    const lr=i===0?[[origin,bottom],[origin+80,top],[origin+350,bottom-13]] as XY[]:
      i===1?[[origin,bottom-13],[origin+350,bottom-13]] as XY[]:
      curve(u=>[origin+350*u,u<.15?mix(bottom,top,u/.15):mix(top,bottom,(1-Math.cos(Math.PI*(u-.15)/.85))/2)]);
    stroke(g,lr,on(b,['linear','rate','cosine'][i],80),c,4);
    g.dot(origin,bottom,5,c,a,true);
    ink(g,['长文档 + 轨迹','重调 1M 长度桶','短升温 · 余弦衰减'][i],x+w/2,y+53,26,on(b,['natural','buckets','cosine'][i]),P.gloss);
  });
  ink(g,'Base 24K',319,815,29,base,P.lightCyan);
  ink(g,'FP4 / FP8 QAT',975,721,28,on(b,'qat'),P.white);
  ink(g,'5-layer DSpark',975,783,27,on(b,'draft'),P.gloss);
  ink(g,'1M YaRN',1479,609,28,on(b,'fixed'),P.gloss);
  g.glass([1295,659,368,87],P.gold,on(b,'cold'));
  ink(g,'Cold-start policy',1479,703,30,on(b,'cold'));
};
