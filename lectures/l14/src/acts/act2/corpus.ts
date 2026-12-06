import {Clock,Stage,P,label,mix,on,port,route,sheet,source} from './ink';

export function positiveExamples(g:Stage,b:Clock){
  const gpt=on(b,'wiki'),draw=on(b,'pareto'),llama=on(b,'llama');
  label(g,'GPT-3 正例集 · Wiki, WebText2, Books',570,161,36);
  const targets=['Wikipedia','WebText2','Books'];
  targets.forEach((name,i)=>{
    const x=238+i*183;
    sheet(g,x+42,243,80,81,P.lightCyan,mix(.64,1,gpt));
    label(g,name,x+82,371,27);
  });
  g.path([[255,397],[255,409],[744,409],[744,397]],P.cyan,2.5,1);
  label(g,'Positive examples',504,448,26,P.lightCyan);
  const upper=310,lower=623;
  g.glass([902,235,383,154],P.blue);
  label(g,'GPT-3',1093,278,37);
  g.tex('\\operatorname{Pareto}(9) > 1 - \\text{score}', 1093, 339, 27, 'formula', {color: P.lightCyan, a: draw});
  route(g,[[753,upper],[902,upper]],P.cyan,b.frame,147,gpt);
  route(g,[[1093,442],[1093,389]],P.coral,b.frame,125,on(b,'negatives'));
  label(g,'Negatives: random CC',1093,473,26,P.coral,on(b,'negatives'));
  label(g,'LLaMA 1 正例 · Wiki-Cited Pages',530,782,34,P.purple);
  sheet(g,251,557,98,111,P.blue);
  label(g,'Wikipedia',300,703,26);
  route(g,[[349,lower],[497,lower]],P.purple,b.frame,141,llama);
  for(let i=0;i<3;i++)sheet(g,515+i*75,566-i*6,68,84,P.purple,mix(.57,1,llama));
  label(g,'Cited pages',620,703,27,P.purple);
  g.glass([902,550,383,116],P.purple);
  label(g,'LLaMA 1',1093,lower,37);
  route(g,[[736,lower],[902,lower]],P.purple,b.frame,145,llama);
  for(const [i,y] of [upper,lower].entries()){
    const c=i?P.purple:P.cyan;
    route(g,[[1285,y],[1397,y]],c,b.frame+i*47,128,i?llama:gpt);
    g.rect([1399,y-96,251,192],c,2,1,true);
    // The two output trays inherit the colors of their exemplar sources.
    for(let j=0;j<6;j++){
      const col=[c,i?P.purple:P.green,c,i?P.blue:P.gold,c,c][j];
      g.data([1420+j*36,y-53+(j%3)*9,25,110-(j%3)*9],col);
    }
  }
  label(g,'正例重塑语料 · Target Set Reshapes Corpus',1430,781,30,P.white,on(b,'reshape'));
}

export function educationalCode(g:Stage,b:Clock){
  const sample=on(b,'python'),teacher=on(b,'teacher'),top=on(b,'rated'),
    forest=on(b,'forest'),scale=on(b,'remaining');
  label(g,'GPT-4 评估 100K 份代码 · GPT-4 Grades 100K Python Files',716,162,34);
  for(let i=0;i<4;i++)sheet(g,225+i*12,325-i*12,111,151,P.blue);
  label(g,'The Stack',296,533,33);
  label(g,'Python',296,578,28,P.lightCyan);
  route(g,[[374,379],[535,379]],P.cyan,b.frame,161,sample);
  label(g,'100K',454,326,35,P.cyan,teacher,'number');
  g.glass([535,256,349,244],P.gold);
  label(g,'GPT-4',709,308,42);
  label(g,'Educational',709,388,34,P.gold,teacher);
  label(g,'textbook value?',709,437,30,P.gold,teacher);
  route(g,[[884,379],[1001,379],[1001,423],[1073,423]],P.gold,b.frame,154,top);
  label(g,'Top-rated',975,317,26,P.gold,top);
  // A second path supplies document embeddings to the same forest.
  g.path([[296,612],[296,646],[535,646]],P.blue,2,.65);
  g.glass([535,598,349,96],P.blue);
  label(g,'CodeGen embeddings',709,646,29,P.lightCyan);
  route(g,[[884,646],[1001,646],[1001,541],[1073,541]],P.blue,b.frame,155,forest);
  g.glass([1073,277,318,354],P.green);
  label(g,'Random forest',1232,334,32,P.green);
  for(let i=0;i<3;i++){
    const x=1138+94*i,y=410+(i%2)*31;
    for(const sign of [-1,1]){
      const child=x+sign*25;
      g.line([x,y,child,y+61],P.green,2.5);
      port(g,child,y+61,P.green);
      g.line([child,y+61,child+sign*13,y+104],P.green,2);
      port(g,child+sign*13,y+104,P.lightCyan,mix(.55,1,forest));
    }
    port(g,x,y,P.gold);
  }
  label(g,'蒸馏进随机森林 · Distill Into Random Forest',1204,688,30,P.green,forest);
  route(g,[[1391,456],[1480,456]],P.green,b.frame,104,scale);
  for(let i=0;i<5;i++)sheet(g,1480+i*12,411-i*11,119,127,P.green,mix(.46,1,scale));
  label(g,'快速筛遍代码库 · Scale Cheaply to Full Stack',1440,757,29,P.white,scale);
  source(g,'Gunasekar et al., 2023 · Phi-1');
}

export function talkPageLabels(g:Stage,b:Clock){
  label(g,'维基讨论页 6 类标注 · 6 Jigsaw Talk-Page Labels',609,161,34);
  label(g,'Wikipedia talk pages',519,244,32,P.lightCyan);
  const tags=['Toxic','Severe','Obscene','Threat','Insult','Identity Hate'];
  tags.forEach((name,i)=>{
    const x=240+(i%2)*269,y=296+Math.trunc(i/2)*149;
    const lit=on(b,['toxic','severe','obscene','threat','insult','identity'][i]);
    g.glass([x,y,245,77],P.coral,mix(.65,1,lit));
    g.data([x+16,y+24,8,28],P.coral,lit);
    label(g,name,x+132,y+39,28);
  });
  const classifier=on(b,'classifiers'),sweep=on(b,'sweep');
  // Both heads learn from annotations; they are separate binary decisions.
  g.path([[759,468],[854,468],[854,366],[934,366]],P.coral,2.5,.8);
  g.path([[854,468],[854,566],[934,566]],P.coral,2.5,.8);
  port(g,854,468,P.coral);
  for(const [i,name] of ['Hate','NSFW'].entries()){
    const y=366+i*200,c=i?P.purple:P.coral;
    g.glass([934,y-58,257,116],c);
    label(g,name,1062,y,37,P.white,mix(.65,1,classifier));
    route(g,[[1191,y],[1251,y],[1299,466],[1351,466]],c,b.frame+71*i,149,classifier);
  }
  label(g,'Dolma 双分类器 · Hate & NSFW Filters',1062,704,30);
  g.rect([1353,217,293,474],P.blue,2,1,true);
  label(g,'Common Crawl',1499,286,27);
  for(let i=0;i<5;i++){
    const blocked=i===1||i===4,y=399+i*43;
    g.data([1390,y-6,111,13],P.blue);
    if(blocked){
      g.line([1522,y-8,1538,y+8],P.coral,3,sweep);
      g.line([1538,y-8,1522,y+8],P.coral,3,sweep);
    }else{
      g.line([1524,y,1604,y],P.green,2,sweep,true);
    }
  }
  label(g,'拦截有害网页 · Same Pipeline Blocks Toxicity',1407,767,30,P.green,sweep);
  source(g,'Jigsaw, 2018 · Dolma');
}
