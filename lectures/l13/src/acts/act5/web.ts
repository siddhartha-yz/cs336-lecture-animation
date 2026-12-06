import {Stage, Clock, P, on, before, between, mix, ease, type, anchors, credit, bracket,
  trace, leaf, type Ink, type Point} from './geometry';

export function refinedWeb(g: Stage, b: Clock) {
  const onlyWeb=between(b,'academic','alone'), raw=on(b,'warc'), parse=on(b,'parse');
  const rules=on(b,'rules'), avoid=on(b,'avoid'), hash=on(b,'hash');
  const total=on(b,'total',58), release=between(b,'release','subset');
  type(g,'Falcon · RefinedWeb',1325,228,44,on(b,'falcon'));
  type(g,'2023',1613,228,30,on(b,'year'),{role:'number'});
  const extras: readonly [string,string,number][]=[
    ['Books','books',340],['Forums','forums',544],['Papers','academic',752],
  ];
  for (const [name,cue,centre] of extras) {
    const x=centre-36*onlyWeb, y=248-24*onlyWeb, a=on(b,cue)*mix(1,.22,onlyWeb);
    leaf(g,x-29,y-31,58,52,P.gloss,.22*on(b,'mixtures')+.78*a);
    g.line([x-16,y-4,x+12,y-4],P.gloss,1.8,a);
    type(g,name,x,y+62,26,a);
  }
  // The narrowing throat carries raw web records. The discarded specialist sources sit outside it.
  g.path([[261,360],[414,360],[604,419],[643,419]],P.blue,2.6,.8,true);
  g.path([[261,563],[414,563],[604,502],[643,502]],P.blue,2.6,.8,true);
  [0,1,2].forEach(i => {
    const y=400+i*56, end=432+i*29;
    trace(g,[[273,y],[374,y],[559,end]],on(b,'alone',82),P.lightCyan,.75,2);
  });
  type(g,'Raw WARC',438,620,35,raw);
  const machines: readonly [number,number,string,string,Ink][]=[
    [665,247,'Trafilatura','parse',P.cyan],
    [973,245,'Gopher rules','rules',P.green],
    [1279,377,'5-gram MinHash','hash',P.purple],
  ];
  machines.forEach(([x,w,name,cue,color],i) => {
    const a=on(b,cue);
    g.glass([x,400,w,125],color,.23+.77*a);
    type(g,name,x+w/2,459,33,a);
    if (i<2) trace(g,[[x+w+14,462],[x+w+46,462]],a,color);
  });
  const pageX=mix(589,623,between(b,'extract','parse'));
  leaf(g,pageX,439,20,39,P.lightCyan,on(b,'extract'));
  type(g,'HTML → text',789,576,27,parse);
  type(g,'No ML quality filter',1095,576,27,avoid);
  type(g,'Near deduplication',1467,576,27,hash);
  const shutter=on(b,'bias',48);
  type(g,'ML classifier',1095,301,26,avoid*mix(.88,.47,shutter));
  g.line([1044,372,1044,398],P.gloss,1.7,avoid);
  g.line([1147,372,1147,398],P.gloss,1.7,avoid);
  g.line([1014,353,mix(1014,1176,shutter),353],P.gold,2.2,shutter);
  // Two five-token windows share four tokens. Their boundaries, not invented scores, show the shingle.
  const grams=on(b,'grams',38), advance=between(b,'grams','hash');
  for (let i=0;i<6;i++) g.data([1317+55*i,318,29,20],P.purple,grams);
  const x=1306+55*advance;
  bracket(g,x,x+271,369,grams);

  const start=267, w=1387, published=.6/5;
  g.rect([start,688,w,42],P.blue,2,.36+.64*total,true);
  if (total>0) g.data([start,688,w*total,42],P.blue,total);
  if (release>0) g.data([start,688,w*published*release,42],P.gold,release);
  type(g,'5T total',1654,636,42,total,{align:'right',role:'number'});
  bracket(g,start,mix(start+w,start+w*published,release),775,.65+.35*raw);
  type(g,'~600B released',start,826,32,on(b,'subset'),{align:'left',role:'number'});
  type(g,'Rivals curated mixes',962,822,29,on(b,'rival'));
  anchors(g,b,[
    ['experiment','单靠精洗网页挑战多源混合 · RefinedWeb: Pure-Web Bet'],
    ['avoid','规则筛查与去重 · Rules + 5-Gram MinHash'],
    ['total','5T 词元中公开约 600B · 5T Total / ~600B Released'],
  ]);
  credit(g,'Penedo et al., 2023 · RefinedWeb',on(b,'refined'));
}

export function fineWeb(g: Stage, b: Clock) {
  const grid=between(b,'dumps','extract'), rack=between(b,'scale','milestone'), quantity=on(b,'tokens',60);
  const edu=on(b,'edu',59), history=on(b,'history',54), past=on(b,'past');
  type(g,'Hugging Face',535,215,40,on(b,'team',20)*before(b,'fineweb',12));
  type(g,'Hugging Face · FineWeb',535,215,40,on(b,'fineweb'));
  type(g,'2024',535,275,29,on(b,'year'),{role:'number'});
  // Nineteen snapshots in each of five rows: every strip corresponds to one complete dump.
  for (let row=0;row<5;row++) {
    for (let col=0;col<19;col++) {
      const transition=ease(grid*1.24-.24*(col+row/5)/19);
      const x=264+26*col, y=341+46*row;
      g.data([mix(x-13,x,rack),mix(y+9,y,rack),6,22],P.blue,.23+.74*transition);
    }
  }
  const scanX=mix(251,750,grid);
  g.line([scanX,321,scanX,564],P.lightCyan,2.1,Math.sin(Math.PI*grid),false,true);
  type(g,'95 Common Crawl dumps',504,617,34,on(b,'dumps'),{role:'number'});
  const feed: Point[]=[[758,443],[792,443],[792,271],[840,271]];
  trace(g,feed,between(b,'process','extract'),P.blue);

  const passes: readonly [string,string,Ink][]=[
    ['Extraction','extract',P.lightCyan],['p(en) > 0.65','threshold',P.cyan],
    ['Ablated rules','rules',P.green],['Fuzzy dedup','dedup',P.purple],['PII masking','pii',P.magenta],
  ];
  passes.forEach(([name,cue,color],i) => {
    const y=242+i*86, a=on(b,cue,33);
    g.glass([865,y-3,383,66],color,.23+.77*a);
    if (i===1) {
      type(g,'English',893,y+30,27,on(b,'language'),{align:'left'});
      g.tex('p(\\text{en}) > 0.65', 1221, y + 30, 26, 'formula', {align: 'right', color: P.white, a});
    } else {
      type(g,name,1056,y+30,30,a);
    }
    if (i<4) {
      const x=i%2===0?1248:865, outer=i%2===0?1282:831;
      const rail: Point[]=[[x,y+30],[outer,y+30],[outer,y+116],[x,y+116]];
      g.path(rail,P.axis,1.5,.48,true);
      trace(g,rail,on(b,passes[i+1][1],34),color);
    }
  });
  type(g,'Email',973,689,24,on(b,'emails'));
  type(g,'Public IPs',1145,689,24,on(b,'ips'));
  trace(g,[[1251,616],[1309,616],[1309,426],[1337,426]],between(b,'deliver','tokens'),P.green);
  g.glass([1357,315,302,218],P.green,.24+.76*quantity);
  type(g,'15T',1508,397,76,quantity,{role:'number'});
  type(g,'tokens',1508,482,29,quantity);
  trace(g,[[1510,552],[1510,586]],edu,P.green);
  type(g,'FineWeb-Edu',1508,631,33,on(b,'subset'));
  type(g,'Education-scored subset',1508,679,24,edu);
  const move=between(b,'deliver','tokens');
  bracket(g,mix(mix(264,1357,move),264,history),mix(739,1659,move),782,.6+.4*grid);
  type(g,'40 GB',265,732,35,past,{align:'left',role:'number'});
  type(g,'5 years',960,737,26,history);
  type(g,'15T tokens',1658,732,35,on(b,'present'),{align:'right',role:'number'});
  anchors(g,b,[
    ['dumps','横扫 95 份公共快照 · 95 Common Crawl Dumps'],
    ['threshold','英语门槛 0.65 与隐私脱敏 · p(en)>0.65 & PII Masking'],
    ['tokens','开源语料库达 15T 词元 · 15T Open Corpus (+ Edu)'],
  ]);
  credit(g,'Penedo et al., 2024 · FineWeb',on(b,'fineweb'));
}

export function dolma(g: Stage, b: Clock) {
  const mixCue=on(b,'mix'), total=on(b,'total'), align=on(b,'combine',53);
  const tools=on(b,'tools'), distinction=on(b,'distinct')*before(b,'combine');
  type(g,'Sources',460,166,31,mixCue);
  type(g,'AI2',931,232,40,on(b,'ai2'));
  type(g,'Cleaning tools',1432,199,31,tools);
  const sources: readonly [string,string,Ink][]=[
    ['Common Crawl','cc',P.blue],['C4','c4',P.cyan],['The Stack','stack',P.purple],
    ['Gutenberg','gutenberg',P.green],['Wikipedia','wiki',P.lightCyan],
    ['Pushshift Reddit','reddit',P.magenta],['PeS2o','papers',P.coral],
  ];
  sources.forEach(([name,cue,color],i) => {
    const y=214+i*83, a=on(b,cue,28);
    g.glass([265,y,393,63],color,.2+.8*a);
    type(g,name,289,y+31.5,27,i===6?on(b,'peso'):a,{align:'left'});
    const wire: Point[]=[[678,y+31.5],[698,y+31.5],[743,463]];
    g.path(wire,P.gloss,1.25,.16+.17*align,true);
    trace(g,wire,on(b,cue,45),color,.91,2.1);
  });
  type(g,'2005',636,660.5,23,on(b,'since')*before(b,'until'),{align:'right',role:'number'});
  type(g,'2005–2023',636,660.5,23,on(b,'until'),{align:'right',role:'number'});
  type(g,'40M papers',636,743.5,24,on(b,'papers'),{align:'right',role:'number'});
  type(g,'Semantic Scholar',462,819,27,on(b,'scholar'));

  g.glass([776,325,309,267],P.green,.26+.17*on(b,'meanwhile')+.57*mixCue);
  type(g,'Dolma',931,383,54,on(b,'dolma'));
  type(g,'3T tokens',931,466,43,total,{role:'number'});
  type(g,'OLMo',931,547,29,on(b,'olmo'));
  g.dot(743,463,6,P.green,.4+.6*mixCue,true);
  g.line([749,463,766,463],P.green,2.5,align);
  g.rect([761,638,341,111],P.gloss,1.6,distinction,true,true);
  type(g,'OLMo 2 mid-training',931,671,25,distinction);
  type(g,'Dolmino',931,718,28,distinction*on(b,'dolmino'));

  const instruments: readonly [string,string,string,Ink][]=[
    ['Language ID','Model','lang',P.blue],['Web quality','Rules','quality',P.green],
    ['Deduplication','Bloom filter','bloom',P.purple],['Toxicity','Rules + Jigsaw','rules',P.coral],
  ];
  instruments.forEach(([target,method,cue,color],i) => {
    const y=263+i*116, a=on(b,cue,29);
    const lead: Point[]=[[1106,463],[1129,463],[1177,y+41],[1197,y+41]];
    g.path(lead,P.gloss,1.3,.24+.19*tools,true);
    trace(g,lead,on(b,cue,43),color);
    g.glass([1221,y,439,82],color,.21+.79*a);
    type(g,target,1247,y+41,28,tools,{align:'left'});
    type(g,method,1634,y+41,27,i===3?on(b,'jigsaw'):a,{align:'right'});
  });
  const filters=between(b,'tools','lang');
  bracket(g,mix(777,1221,filters),mix(1085,1660,filters),782,.63+.37*on(b,'toxicity',17));
  anchors(g,b,[
    ['total','3T 词元的多源透明合集 · Dolma: 3T Open Mix'],
    ['reddit','收录学术论文与 Reddit 存档 · PeS2o (40M) & Pushshift'],
    ['tools','4 类清洗工具各司其职 · Lang / Rules / Bloom / Toxicity'],
  ]);
  credit(g,'Soldaini et al., 2024 · Dolma',on(b,'dolma'));
}
