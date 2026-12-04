import {Clock, Stage, P, mix, headings, type, travel, ruleLines, bracket, type Point} from './drawing';

export function selection(g: Stage, b: Clock) {
  headings(g,b,[
    ['before','预训练仍是不可动摇地基','Pretraining Is the Bedrock'],
    ['broad','原始汤蕴藏广博潜在行为','Primordial Soup of Behaviors'],
    ['post','后训练显式抽取并塑行为','Post-Training Extracts & Steers'],
  ]);
  const bed = b.fade('bedrock'), wide = travel(b,'broad','post');
  const draw = travel(b,'extract','want'), release = travel(b,'steer','tidy');
  g.glass([240,568,1440,193], P.cyan, mix(.62,1,bed));
  type(g,'Pretraining',280,617,43,1,'left');
  type(g,'Indispensable bedrock',282,683,27,1,'left');
  g.line([603,599,603,729],P.lightCyan,1.5,.8);
  // Streamlines in the reservoir remain distinct; only the selected paths enter the filter.
  for (let j=0;j<6;j++) {
    const points: Point[] = [];
    for (let i=0;i<=65;i++) {
      const u=i/65;
      const x=644+u*982, y=653+Math.sin(u*9+j*.93+wide*1.8)*32+Math.cos(u*3-j)*14;
      points.push([x,y]);
    }
    g.path(points,j%2?P.lightCyan:P.cyan,2,mix(.28,.82,wide));
  }
  const intakeX = 983;
  for (let i=0;i<3;i++) {
    const offset=(i-1)*96;
    const path: Point[] = Array.from({length:41},(_,j) => {
      const t=j/40*draw;
      return [intakeX+mix(offset,offset*.18,t)+Math.sin(t*Math.PI)*offset*.18, mix(650,369,t)];
    });
    g.path(path,P.gold,3,draw);
  }
  // The gold intake narrows into a vertical throat. The outlet turns toward the target.
  g.path([[835,492],[922,395],[922,325],[1044,325],[1044,395],[1131,492]],P.gold,3,mix(.38,1,draw),true);
  g.line([835,492,1131,492],P.gold,1.8,draw);
  g.line([922,360,1044,360],P.gold,2,draw);
  type(g,'Post-training',665,317,36,mix(.58,1,draw));
  type(g,'Explicit steering',665,367,26,draw);
  for(let i=0;i<3;i++) {
    const y=224+29*i, x=961+22*i;
    g.path([[x,324],[x,y],[mix(x,1590,release),y]],P.green,3,draw);
    g.dot(mix(x,1590,release),y,5,P.green,release);
  }
  type(g,'Target behaviors',1455,354,31,release);
  const skip = b.fade('skip')*(1-b.fade('broad'));
  g.path([[286,416],[316,446]],P.coral,4,skip);
  g.path([[316,416],[286,446]],P.coral,4,skip);
  type(g,'Skip pretraining',352,418,27,skip,'left');
  type(g,'No capability',352,466,27,b.fade('empty')*(1-b.fade('broad')),'left');
  type(g,'Primordial soup of behaviors',1177,811,30,b.fade('soup'));
}

export function disclosure(g: Stage, b: Clock) {
  headings(g,b,[
    ['preface','早期论文详录标注细节','Stiennon & Anthropic HH Docs'],
    ['rivalry','竞争激化后数据成绝密','Post-ChatGPT Trade Secret'],
    ['open','开源配方多靠强教师蒸馏','Open Recipes Rely on Distillation'],
  ]);
  const divide = travel(b,'boom','rivalry');
  g.line([238,281,1681,281],P.axis,2,1,true,true);
  type(g,'Pre-ChatGPT openness',256,228,37,1,'left');
  type(g,'2022–2023',985,227,31,mix(.56,1,b.fade('sparse')));
  g.line([985,307,985,mix(308,727,divide)],P.coral,3,b.fade('boom'),false,true);
  const papers = [
    [256,'2020','Stiennon et al.','Appendix','appendix'],
    [593,'2022','Anthropic','HH paper','hh'],
  ] as const;
  for(const [x,year,author,title,cue] of papers) {
    const ink = .28 + .24*b.fade('docs') + .48*b.fade(cue);
    g.glass([x,345,286,331],P.blue,ink);
    type(g,year,x+28,390,24,1,'left');
    type(g,author,x+28,459,33,1,'left');
    type(g,title,x+28,513,26,1,'left');
    ruleLines(g,x+29,573,[206,174,120],25,P.lightCyan,ink,3);
  }
  type(g,'ChatGPT boom',985,780,29,b.fade('boom'));
  const lock = b.fade('rivalry',.7);
  const lockY = mix(396,425,travel(b,'rivalry','secret'));
  g.path([[1314,462],[1314,lockY-32],[1331,lockY-58],[1395,lockY-58],[1412,lockY-32],[1412,462]],
    P.gloss,5,mix(.25,1,lock));
  g.glass([1191,448,344,115],P.axis,mix(.42,1,lock));
  type(g,'Trade secret',1363,506,38,mix(.68,1,lock));
  const leak = b.fade('leak')*(1-b.fade('open'));
  type(g,'Scale AI memo · 2023',1363,617,27,leak);
  type(g,'Bard vs GPT-4',1363,674,34,b.fade('bard')*leak);
  const open=b.fade('open');
  g.path([[1071,728],[1116,728],[1170,657],[1628,657]],P.purple,3,open,true);
  type(g,'Teacher',1226,610,25,open);
  type(g,'Distilled pairs',1545,610,25,open);
  g.dot(mix(1170,1628,travel(b,'open','distill')),657,7,P.gold,open);
}

export function blueprint(g: Stage,b: Clock) {
  headings(g,b,[
    ['algorithm','先监督示范再偏好对齐','1. SFT → 2. RLHF'],
    ['sft','SFT 算法几乎同预训练','SFT Mirrors Pretraining Loop'],
    ['loop','真正核心杠杆藏在数据里','Real Leverage Lives in Data'],
  ]);
  const left=b.fade('sft'), right=b.fade('rlhf');
  g.glass([247,235,633,364],P.blue,mix(.54,1,left));
  g.glass([1040,235,633,364],P.purple,mix(.42,1,right));
  type(g,'1. SFT',293,303,55,1,'left');
  type(g,'2. RLHF',1086,303,55,1,'left');
  g.line([929,419,1013,419],P.white,2.5,b.fade('pipeline'),true);
  type(g,'Reference demonstration',292,389,30,1,'left');
  const ref=b.fade('reference');
  const tokens=['x','y₁','y₂','y₃'];
  for(let i=0;i<tokens.length;i++) {
    const x=292+i*113;
    g.rect([x,441,82,61],i?P.green:P.cyan,2,mix(.4,1,ref));
    type(g,tokens[i],x+41,472,29);
  }
  const shift=travel(b,'tokens','rlhf');
  g.line([406+226*shift,519,486+226*shift,519],P.gold,4,b.fade('tokens'));
  type(g,'Next-token loss',292,558,27,b.fade('tokens'),'left');
  type(g,'Compare outputs',1086,389,30,1,'left');
  const compare=b.fade('compare'), aligned=b.fade('align');
  g.path([[1087,481],[1135,481],[1184,444],[1438,444]],P.green,3,mix(.34,1,compare));
  g.path([[1087,481],[1135,481],[1184,518],[1438,518]],P.purple,3,mix(.34,1,compare));
  type(g,'A',1489,444,32,mix(.6,1,compare));
  type(g,'B',1489,518,32,mix(.6,1,compare));
  bracket(g,1454,410,70,68,P.gold,aligned);
  // The pivot is displaced toward the algorithm end of the lever.
  const lever=travel(b,'leverage','pipeline');
  const ly=(x:number)=>707+(x-1190)*mix(0,-.058,lever);
  g.line([290,ly(290),1600,ly(1600)],P.gold,4,1,false,true);
  g.path([[1151,766],[1190,713],[1229,766],[1151,766]],P.white,2.5,1,true);
  type(g,'Data',384,ly(384)-45,34,1);
  type(g,'Algorithm',1534,ly(1534)-42,28,1);
  bracket(g,222,211,683,413,P.gold,b.fade('acts'));
  type(g,'Acts 1–3 · SFT data',572,817,30,b.fade('acts'));
}
