import {Clock, Stage, P, arc, bead, between, bracket, ease, flow, glass, ink, mix, on,
  source, tile, until, type Point} from './geometry';

export function splitWall(g: Stage, b: Clock) {
  const train=on(b,'train'), test=on(b,'test'), web=on(b,'scrape'), erode=on(b,'erase',76);
  const original=mix(1,.62,on(b,'today'));
  ink(g,'经典共享划分界线分明 · ImageNet / SQuAD Clean Split',215,124,32,
    until(b,'scrape'),P.white,'left');
  ink(g,'Pre-foundation era',533,207,36,original*mix(.58,1,on(b,'validity')));
  ink(g,'Foundation era',1360,229,36,mix(.55,1,on(b,'today')));
  // Each row is a published split; the green partition stays intact on this side.
  for (const [i,name] of ['ImageNet','SQuAD'].entries()) {
    const y=367+i*122, a=mix(.48,1,on(b,i?'squad':'imagenet'))*original;
    ink(g,name,216,y+27,26,a,P.white,'left');
    for (let k=0;k<5;k++) tile(g,369+k*30,y,22,53,P.blue,a*mix(.64,1,train));
    for (let k=0;k<3;k++) tile(g,mix(557,611,on(b,'never',60))+k*46,y,35,53,P.gold,a*mix(.64,1,test));
  }
  for (let j=0;j<16;j++) tile(g,548,248+j*29,27,25,P.green,
    original*mix(.35,1,on(b,'never',58)));
  g.line([539,245,585,245],P.green,3,on(b,'contract'),false,true);
  g.line([539,712,585,712],P.green,3,on(b,'contract'),false,true);
  bracket(g,352,519,627,P.blue,original);
  bracket(g,606,743,627,P.gold,original);
  ink(g,'Train split',435,679,31,original);
  ink(g,'Test split',675,679,31,original);
  g.tex('\\text{Train} \\cap \\text{Test}\\; ?', 535, 765, 30, 'formula', {color: P.gold, a: on(b, 'contamination') * until(b, 'never')});
  g.tex('\\text{Train} \\cap \\text{Test} = \\varnothing', 535, 765, 30, 'formula', {color: P.green, a: on(b, 'never') * original});

  const right=mix(.28,1,web), streams=[335,385,435,485,535];
  for (const [i,y] of streams.entries()) {
    const base: Point[]=[[895,y],[1020,y],[1178,y+(2-i)*18],[1305,426+(i-2)*14]];
    g.path(base,P.orange,2+i%2,right,true);
    for (let j=0;j<2;j++) flow(g,base,b.frame/(150+i*9)+j*.48+i*.19,P.orange,web,4+2*on(b,'web'));
    const end: Point[]=[base[3],[1379,426+(i-2)*14],[1449,446+(i-2)*17]];
    g.path(end,P.orange,2.5,erode,true);
    flow(g,end,b.frame/100+i*.18,P.gold,erode);
  }
  ink(g,'Open web',1004,292,28,right);
  const privateData=on(b,'private');
  g.path([[974,605],[1096,605],[1206,542],[1306,502]],P.purple,2.3,privateData,true);
  ink(g,'Private corpora',967,665,28,privateData);
  for (let j=0;j<10;j++) {
    const side=j%2?1:-1, k=ease((erode-j*.014)/.85);
    const x=1323+side*(16+j*2.3)*k, y=291+j*32+(j-4.5)*8*k;
    tile(g,x,y,25,26,P.green,mix(.73,.18,k)*right);
  }
  glass(g,[1457,324,247,245],P.orange,mix(.33,1,erode));
  ink(g,'Training set',1580,374,31,mix(.52,1,web));
  ink(g,'?',1580,476,86,mix(.40,1,on(b,'opaque')),P.gold);
  g.path([[1482,587],[1482,612],[1680,612],[1680,587]],P.orange,1.8,erode,true);
  ink(g,'互联网预训练推平围墙 · Web Scrape Erases the Wall',1704,124,28,web,
    P.white,'right');
  ink(g,'外部评测彻底陷入黑箱 · Opaque Pretraining Data',1704,749,31,erode,
    P.gold,'right');
}

export function freshCutoff(g: Stage, b: Clock) {
  const fresh=on(b,'fresh'), wall=on(b,'cutoff'), caveat=on(b,'caveat'), fork=on(b,'fork',64);
  ink(g,'按训练截止日筑防火墙 · Post-Cutoff Time Wall',216,101,32,until(b,'gather'),
    P.white,'left');
  ink(g,'Training corpus',394,229,35,mix(.63,1,on(b,'old')));
  // Historical items end at the cutoff. Left-to-right distance is time;
  // the low return path traces code ancestry in the opposite direction.
  const archive=mix(.63,1,on(b,'old'));
  glass(g,[217,293,443,68],P.blue,archive);
  ink(g,'<html>',249,327,24,archive,P.white,'left','sample');
  ink(g,'<body>',451,327,24,archive,P.white,'left','sample');
  glass(g,[217,398,443,68],P.purple,archive);
  ink(g,'Abstract',248,432,26,archive,P.white,'left');
  ink(g,'References',453,432,26,archive,P.white,'left');
  const commits: Point[]=[[234,542],[319,542],[394,503],[475,503],[543,542],[633,542]];
  g.path(commits,P.purple,2,archive,true);
  g.line([234,542,633,542],P.blue,1.8,archive,false,true);
  for(const [xx,yy] of commits) bead(g,xx,yy,6.5,yy===542?P.blue:P.purple,archive);
  const wallX=805;
  tile(g,wallX-6,211,12,502,P.gold,.4+.4*wall+.2*on(b,'date'));
  for (let j=0;j<13;j++) {
    const y=221+j*39;
    g.line([wallX-22,y+12,wallX-10,y],P.gold,2,mix(.42,1,wall),false,true);
  }
  ink(g,'Training cutoff',wallX,171,33,mix(.50,1,wall),P.gold);
  ink(g,'持续抓取新网页论文赛题 · Fresh Web, arXiv & Code',1704,117,31,
    on(b,'gather')*until(b,'caveat'),P.white,'right');
  const tracks=[
    {cue:'web',label:'Web pages',type:'HTML',col:P.lightCyan},
    {cue:'preprint',label:'arXiv papers',type:'Preprint',col:P.purple},
    {cue:'contest',label:'Coding contests',type:'LiveCodeBench',col:P.green},
  ];
  for (const [i,t] of tracks.entries()) {
    const y=293+i*105, a=on(b,t.cue,20);
    ink(g,t.label,867,y+20,28,mix(.45,1,a),P.white,'left');
    const route: Point[]=[[1093,y+20],[1349,y+20]];
    g.path(route,t.col,2,mix(.24,1,a),true);
    for (let j=0;j<3;j++) {
      const x=1125+j*82;
      tile(g,x,y+8,20,24,t.col,mix(.19,1,a));
      flow(g,route,b.frame/170+j/3,t.col,a);
    }
    glass(g,[1376,y-15,325,71],t.col,mix(.22,1,a));
    ink(g,t.type,1538,y+20,29,i===2?on(b,'live'):a);
  }
  const github=on(b,'github');
  ink(g,'GitHub repo',1392,610,28,github,P.white,'left');
  bead(g,1350,610,8,P.orange,mix(.20,1,github));
  arc(g,1350,610,15,15,P.orange,1.6,on(b,'repo'));
  ink(g,'Old code',592,609,27,caveat,P.white,'right');
  bead(g,623,610,8,P.orange,caveat);
  g.path([[633,550],[633,574],[623,586],[623,601]],P.purple,2,caveat,true);
  const lineage: Point[]=[[1350,626],[1350,664],[651,664],[623,636]];
  g.path(lineage,P.orange,2.2,caveat,true,true);
  g.line([641,654,623,636],P.orange,2.3,fork,true,true);
  flow(g,lineage,between(b,'fork','older')*.97,P.orange,fork,7);
  g.line([215,732,1704,732],P.axis,1.8,1,true,true);
  for (let i=0;i<20;i++) {
    const x=228+76*i;
    g.line([x,727,x,738],P.axis,1.6,1);
  }
  bead(g,wallX,732,6,P.gold,on(b,'timestamp'));
  const afterWall=between(b,'published','date');
  bead(g,mix(wallX+20,1350,afterWall),732,6,P.green,on(b,'published')*until(b,'caveat'));
  ink(g,'Publication date',1704,781,27,mix(.64,1,fresh),P.white,'right');
  ink(g,'新时间戳仍防旧库派生 · New Timestamp ≠ Truly Fresh',217,786,30,caveat,P.orange,'left');
  source(g,'Jain et al., 2024 · LiveCodeBench',on(b,'live'));
}

function vaultLock(g: Stage, x: number, y: number, turn: number) {
  arc(g,x,y,30,30,P.gold,2.5);
  for (let i=0;i<3;i++) {
    const t=turn*Math.PI/3+i*2*Math.PI/3;
    g.line([x+8*Math.cos(t),y+8*Math.sin(t),x+24*Math.cos(t),y+24*Math.sin(t)],P.gold,3);
  }
  bead(g,x,y,6,P.gold);
}

export function privateWriting(g: Stage, b: Clock) {
  const locked=on(b,'quarantine',52), personal=on(b,'personal'), text=on(b,'writing');
  const ppl=on(b,'ppl'), held=on(b,'heldout');
  ink(g,'私有留出构筑终极隔离 · Private Held-Out Evals',960,117,35,
    mix(.8,1,on(b,'private'))*until(b,'writing'));
  // Two sealed compartments share a physical lintel, sill and interlock.
  // Only the private manuscript feeds the perplexity calculation.
  g.rect([215,217,1488,506],P.lightCyan,2.5,1,true);
  g.rect([232,234,1454,472],P.blue,1.25,.69,true);
  g.line([947,234,947,706],P.lightCyan,2,1,false,true);
  for (const x of [215,1703]) for (const y of [328,530])
    tile(g,x-7,y,14,49,P.blue);
  vaultLock(g,277,279,locked);
  vaultLock(g,1003,279,on(b,'offline',52));
  ink(g,'Internal codebase',608,281,36,mix(.64,1,on(b,'repo')));
  ink(g,'Private manuscripts',1324,281,36,mix(.64,1,personal));
  const labs=on(b,'labs'), repo=on(b,'repo');
  ink(g,'Google',292,372,30,on(b,'google'),P.white,'left');
  ink(g,'OpenAI',572,372,30,on(b,'openai'),P.white,'left');
  const tree: Point[]=[[302,475],[418,475],[501,422],[630,422],[712,475],[826,475]];
  g.path(tree,P.green,2.8,mix(.42,1,repo),true);
  g.line([302,475,826,475],P.blue,2.3,mix(.48,1,labs),false,true);
  for (const [x,y] of [...tree,[549,475],[660,475]]) bead(g,x,y,9,y===475?P.blue:P.green,mix(.55,1,repo));
  bracket(g,301,827,537,P.blue,.85);
  ink(g,'Quarantined from training',566,600,29,locked);
  const unpub=on(b,'rejected');
  // Exposed page edges imply a physical stack. The only readable sheet is the top one.
  for (const j of [2,1]) g.path([[1538+(j-1)*10,354+j*11],[1538+j*10,354+j*11],
    [1538+j*10,463+j*11],[1081+j*10,463+j*11],[1081+j*10,463+(j-1)*11]],P.purple,1.7,text,true);
  glass(g,[1081,354,457,109],P.purple,mix(.28,1,text));
  ink(g,'Grad-school paper',1309,386,29,text);
  ink(g,'Rejected',1309,433,25,unpub,P.white);
  for (const [i,token] of ['x_1','x_2','x_3','\\dots','x_n'].entries()) {
    const x=1088+i*97, k=ppl*ease((ppl-i*.06)/.75);
    glass(g,[x,518,72,55],P.blue,k);
    g.tex(token, x+36, 545.5, 26, 'formula', {color: P.white, a: k});
  }
  g.tex('p_i = p(x_i \\mid x_1, \\dots, x_{i-1})', 1324, 608, 26, 'formula', {color: P.white, a: held});
  g.tex('\\operatorname{PPL} = \\exp\\!\\left(-\\frac{1}{n}\\sum_i \\log p_i\\right)', 1324, 667, 25, 'formula', {color: P.gold, a: ppl, write: ppl});
  const direct=on(b,'overhead');
  g.path([[1560,545.5],[1618,545.5],[1618,667],[1576,667]],P.gold,1.8,direct,true);
  g.line([1592,667,1576,667],P.gold,2,direct,true);
  ink(g,'企业未公开内部代码库 · Internal Enterprise Repos',216,785,30,repo,P.white,'left');
  ink(g,'未上网退稿直测困惑度 · Unpublished Text for PPL',1704,785,30,unpub,P.gold,'right');
}
