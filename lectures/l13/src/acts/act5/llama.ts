import {Stage, Clock, P, on, before, between, mix, type, anchors, bracket,
  trace, leaf, type Ink} from './geometry';

function referencePages(g: Stage, b: Clock, a: number) {
  const cited=on(b,'cited',56), judgement=on(b,'editors'), style=on(b,'natural',40);
  leaf(g,262,249,439,410,P.blue,a*(.55+.45*on(b,'instead')));
  type(g,'Wikipedia article',482,317,38,a*on(b,'article'));
  [303,258,312].forEach((w,i) => {
    g.line([310,394+46*i,310+w,394+46*i],P.gloss,2.5,.74*a,false,true);
  });
  g.glass([301,554,360,71],P.gold,a*(.2+.8*cited));
  type(g,'References',481,590,32,a);
  const wire: [number,number][]=[[727,590],[803,590],[877,480],[984,480]];
  g.path(wire,P.axis,1.8,.4*a,true);
  trace(g,wire,between(b,'cited','editors'),P.gold,a,3.5);
  leaf(g,1011,249,646,410,P.green,a*(.38+.62*cited));
  type(g,'Cited web page',1334,317,40,cited*a);
  // The same editor endorsement can point at documents with very different measures.
  [328,433,265,382].forEach((w,i) => {
    const y=383+39*i;
    g.line([1068,y,1068+mix(332,w,style),y],P.lightCyan,2.4,a*(.22+.68*judgement),false,true);
  });
  type(g,'+ Positive example',1334,589,35,a*cited);
  bracket(g,mix(302,1011,cited),mix(662,1657,cited),719,a);
  type(g,'Editorial selection',482,785,30,a*judgement);
  type(g,'Quality classifier',1334,785,30,a*on(b,'classifier')*before(b,'natural'));
  type(g,'Natural web styles',1334,785,30,a*style);
}

function recipeRegister(g: Stage, b: Clock, a: number) {
  leaf(g,262,224,1395,504,P.blue,a);
  type(g,'LLaMA 1',316,289,42,a,{align:'left'});
  type(g,'Training mixture',1596,289,30,a,{align:'right'});
  g.line([316,340,1597,340],P.gloss,1.6,a*.65);
  const rows: readonly [string,string,number,number][]=[
    ['C4','c4',316,395],['Permissive GitHub code','code',316,478],
    ['Wikipedia · 20 languages','languages',316,561],['arXiv LaTeX','arxiv',988,395],
    ['Stack Exchange · 28 sites','sites',988,478],['Project Gutenberg','gutenberg',988,561],
  ];
  for (const [name,cue,x,y] of rows) {
    const entry=on(b,cue,22)*a;
    g.glass([x,y-16,13,32],P.blue,a*.2+.8*entry);
    type(g,name,x+41,y,33,entry,{align:'left'});
  }
  g.glass([316,622,1278,73],P.coral,a*(.18+.82*on(b,'listed')));
  type(g,'Books3',956,659,36,a*on(b,'books',20));
  bracket(g,314,1596,772,a);
}

function abstract(g: Stage, b: Clock, a: number) {
  g.paper([248,208,1424,527],a);
  type(g,'LLaMA',316,289,51,a,{align:'left',color:P.bg});
  type(g,'Abstract',1601,290,32,a,{align:'right',color:P.bg});
  g.line([317,350,1602,350],P.axis,1.2,a);
  type(g,'“using publicly available datasets exclusively”',960,470,54,a*on(b,'abstract',26),{color:P.bg});
  const underline=between(b,'public','exclusively');
  g.line([430,531,430+1060*underline,531],P.bg,2.1,a*underline);
  type(g,'Touvron et al., 2023',1601,669,23,a,{align:'right',color:P.bg,font:'serif',role:'source'});
}

function provenance(g: Stage, b: Clock, a: number) {
  const origin=on(b,'bibliotik',51), fallout=on(b,'legal'), silent=on(b,'silence',51);
  leaf(g,264,240,502,352,P.blue,a);
  type(g,'LLaMA 1 recipe',515,313,40,a);
  g.glass([321,404,387,99],P.coral,a);
  type(g,'Books3',515,454,49,a);
  trace(g,[[790,454],[1129,454]],between(b,'trace','bibliotik'),P.coral,a,3.8);
  g.path([[1113,443],[1129,454],[1113,465]],P.coral,3,a*origin,true);
  g.glass([1153,358,504,193],P.coral,a*(.24+.76*origin));
  type(g,'Bibliotik',1405,426,48,a*origin);
  type(g,'Shadow library',1405,499,29,a*origin);
  bracket(g,1154,1657,598,a*origin);
  type(g,'Later frontier reports',298,713,36,a*fallout,{align:'left'});
  g.line([747,674,1643,674],P.axis,1.5,a*fallout,false,true);
  [402,308].forEach((w,i) => {
    g.line([749,716+i*32,749+w*(1-silent),716+i*32],P.gloss,2.2,a*fallout*(1-silent));
  });
  type(g,'Data details withheld',1644,728,30,a*silent,{align:'right'});
}

export function citedPages(g: Stage, b: Clock) {
  const references=before(b,'mix'), register=on(b,'mix')*before(b,'claim');
  const paper=on(b,'claim',36)*before(b,'trace',25), origin=on(b,'trace',28);
  if (references>0) referencePages(g,b,references);
  if (register>0) recipeRegister(g,b,register);
  if (paper>0) abstract(g,b,paper);
  if (origin>0) provenance(g,b,origin);
  anchors(g,b,[
    ['cited','拿维基引用外页当正例 · Wikipedia-Cited Pages = Pos'],
    ['claim','摘要宣称仅用公开数据集 · “Publicly Available Exclusively”'],
    ['trace','Books3 引发诉讼令业界沉默 · Books3 Fallout Silenced Labs'],
  ]);
}

function folio(g: Stage, x: number, color: Ink, a: number, separation: number) {
  for (let i=2;i>0;i--) {
    const d=i*separation;
    g.path([[x+d,288-d],[x+371+d,288-d],[x+371+d,511-d]],color,1.6,a*.6,true);
  }
  g.glass([x,288,371,246],color,a);
}

export function recipeTravels(g: Stage, b: Clock) {
  const meta=on(b,'meta'), v1=on(b,'v1'), slim=on(b,'cerebras');
  const dedup=on(b,'dedup',72), v2=on(b,'v2'), inherit=on(b,'inherited',40);
  const strip=on(b,'strip',64), echo=on(b,'echo',66);
  type(g,'Data recipe',960,202,41,on(b,'recipe')*before(b,'meta'));
  folio(g,265,P.blue,.32+.68*meta,6);
  folio(g,771,P.green,.29+.71*v1,6);
  folio(g,1277,P.lightCyan,.25+.75*slim,mix(7,2,dedup));
  const first: [number,number][]=[[661,409],[743,409]];
  const second: [number,number][]=[[1167,409],[1249,409]];
  for (const path of [first,second]) g.path(path,P.gloss,2,.45,true);
  trace(g,first,between(b,'transparent','v1'),P.green);
  trace(g,second,between(b,'cerebras','size'),P.lightCyan);
  type(g,'Meta',451,337,27,meta);
  type(g,'LLaMA 1',451,398,45,meta);
  type(g,'1.2T  ·  lecture',451,455,28,on(b,'lecture'),{role:'number'});
  type(g,'~1.4T  ·  paper',451,501,27,on(b,'paper'),{role:'number'});
  type(g,'Together AI',957,337,27,on(b,'together'));
  type(g,'RedPajama v1',957,401,40,v1);
  type(g,'Open reproduction',957,476,28,v1);
  type(g,'Cerebras',1463,337,27,slim);
  type(g,'SlimPajama',1463,400,40,on(b,'slim'));
  type(g,'627B deduped tokens',1463,476,30,on(b,'size'),{role:'number'});
  type(g,'Corpus unreleased',451,618,31,on(b,'withheld'));

  // A separate, unconnected basin for v2 prevents it from reading as a SlimPajama child.
  g.rect([1182,589,477,166],P.lightCyan,2,.24+.44*v2+.32*on(b,'separate'),true,true);
  type(g,'RedPajama v2',1420,631,32,v2);
  type(g,'~30T raw tokens',1420,680,28,on(b,'raw'),{role:'number'});
  type(g,'84 dumps',1420,725,24,on(b,'dumps'),{role:'number'});
  const tabY=mix(572,686,strip), tabX=mix(860,779,strip);
  const slot=on(b,'ghosts')*(1-.62*inherit);
  g.line([828,573,1089,573],P.coral,2.4,slot,false,true);
  const redline: [number,number][]=[[454,554],[454,568],[725,568],[725,607],[tabX-19,607]];
  trace(g,redline,between(b,'inherited','books'),P.coral,1-strip);
  g.glass([tabX,tabY,195,66],P.coral,inherit);
  type(g,'Books3',tabX+97.5,tabY+33,30,inherit);
  type(g,'Removed later',957,613,27,Math.max(0,(strip-.72)/.28));
  const lineage=on(b,'downstream',84), stage=on(b,'later',64);
  bracket(g,mix(264,1182,stage),mix(mix(636,1659,lineage),1659,stage),799,.64+.36*echo);
  anchors(g,b,[
    ['together','开源复刻继承原配方隐患 · RedPajama v1 Inherited Books3'],
    ['size','去重后保留 6270 亿词元 · SlimPajama: 627B Deduped'],
    ['v2','v2 是独立的约 30T 原始池 · v2 (~30T) Is Separate Pool'],
  ]);
}
