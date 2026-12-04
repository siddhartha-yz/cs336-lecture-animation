import {Stage, Clock, P, on, before, between, mix, ease, type, anchors, credit, bracket,
  cubic, trace, envelope, lock, leaf, type Point, type Ink} from './geometry';

const hub: Point = [960, 463];
function orbit(angle: number): Point {
  return [hub[0] + 410*Math.cos(angle), hub[1] + 172*Math.sin(angle)];
}
const sourceNodes = Array.from({length: 22}, (_, i) => orbit(2*Math.PI*i/22 - Math.PI/2));
const orbitLine = Array.from({length: 89}, (_, i) => orbit(2*Math.PI*i/88 - Math.PI/2));
const satellites: readonly [number, string, string, number, boolean, Ink][] = [
  [20, 'cc', 'Pile-CC', 281, true, P.cyan], [18, 'pubmed', 'PubMed Central', 392, true, P.green],
  [16, 'arxiv', 'arXiv', 517, true, P.purple], [14, 'github', 'GitHub', 634, true, P.blue],
  [2, 'wiki', 'Wikipedia', 281, false, P.lightCyan], [4, 'irc', 'IRC chat logs', 392, false, P.magenta],
  [6, 'philosophy', 'Philosophy', 517, false, P.gold], [8, 'books', 'Books', 634, false, P.coral],
];

export function pileVolunteers(g: Stage, b: Clock) {
  const assembly = between(b, 'volunteers', 'pile'), collection = on(b, 'sources', 64);
  const mass = on(b, 'volume'), tokens = on(b, 'tokens'), proof = on(b, 'proof', 75);
  const early = before(b, 'pile'), established = on(b, 'pile');
  g.path(orbitLine, P.blue, 1.6, .28 + .5*collection, true);
  // Each tick and its corresponding star stand for a source, never for its size.
  sourceNodes.forEach(([x,y], i) => {
    const angle = i*2*Math.PI/22 - Math.PI/2;
    const incoming = ease((assembly - .45*i/21)/.55);
    const radius = mix(1.105, 1, incoming);
    const px = hub[0] + (x-hub[0])*radius, py = hub[1] + (y-hub[1])*radius;
    g.line([x+9*Math.cos(angle), y+9*Math.sin(angle), x+17*Math.cos(angle), y+17*Math.sin(angle)],
      P.lightCyan, 1.6, .32 + .48*incoming, false, true);
    g.dot(px, py, 4.8, P.blue, .34 + .66*incoming, true);
    const tickX = 302 + i*1316/21;
    g.data([tickX-8, 702, 16, 22], P.blue, .18 + .71*ease(collection*1.7 - .7*i/21));
  });
  g.glass([754,373,412,180], P.blue, .5 + .5*assembly);
  type(g, 'GPT-3', 960, 433, 55, early*on(b,'launch'));
  type(g, '2020', 960, 506, 35, early*on(b,'year'));
  type(g, 'EleutherAI', 860, 216, 30, on(b,'volunteers'));
  type(g, 'Discord', 1090, 216, 30, on(b,'discord'));
  const ties = [[860, 835, 798], [1090, 1085, 1122]] as const;
  ties.forEach(([x,bend,end], i) => {
    trace(g, cubic([x,252], [x,281], [bend,306], [end,350]),
      on(b,i ? 'discord':'volunteers',66), P.blue, .85);
  });
  type(g, 'The Pile (2020)', 960, 418, 48, established);
  type(g, '825 GB', 960, 478, 41, mass, {role:'number'});
  type(g, '~275B tokens', 960, 523, 27, tokens, {role:'number'});

  satellites.forEach(([index,cue,name,y,left,color]) => {
    const [nx,ny] = sourceNodes[index], x = left ? 496 : 1424, end = left ? x+22 : x-22;
    const a = on(b,cue), elbow = left ? end+45 : end-45;
    const wire: Point[] = [[nx,ny],[elbow,y],[end,y]];
    g.path(wire, P.axis, 1.5, .32, true);
    trace(g, wire, on(b,cue,32), color);
    g.dot(nx,ny,7.3,color,a,true);
    type(g, name, x, y, 32, a, {align:left?'right':'left'});
  });
  type(g, '~5M papers', 496, 438, 25, on(b,'papers'), {align:'right', role:'number'});
  const gather = between(b,'assemble','sources');
  bracket(g, mix(754,285,gather), mix(1166,1635,gather), 780, .55 + .45*on(b,'grassroots'));
  type(g, '22 sources', 960, 823, 29, collection, {role:'number'});
  g.line([286,747,286+1348*proof,747], P.lightCyan, 1.6, proof);
  anchors(g,b,[
    ['volunteers','志愿者协作汇集 22 个来源 · 22 Curated Open Sources'],
    ['volume','总量 825 GB 语料 · 825 GB / ~275B Tokens'],
    ['blend','医学、论文、代码与聊天记录 · PubMed, arXiv, GitHub & IRC'],
  ]);
  credit(g, 'Gao et al., 2020 · The Pile', established);
}

const cloud: Point[] = [
  ...cubic([327,555],[245,552],[233,442],[302,409]),
  ...cubic([302,409],[284,326],[388,278],[457,318]),
  ...cubic([457,318],[505,222],[666,239],[685,342]),
  ...cubic([685,342],[779,330],[831,430],[774,484]),
  ...cubic([774,484],[789,548],[712,578],[656,555]), [327,555],
];

export function availableMail(g: Stage, b: Clock) {
  const mail = on(b,'email'), privateMail = on(b,'private'), reveal = on(b,'enron',54);
  const skew = on(b,'skew',48), released = on(b,'release',60);
  g.path(cloud, P.gloss, 2.5, mix(.8,.45,reveal), true);
  type(g, 'Private correspondence', 526, 384, 34, on(b,'inspect')*before(b,'private'));
  const privateInk = mail*mix(.72,.28,reveal);
  for (let i=0;i<3;i++) {
    envelope(g,348+i*133,424,88,58,P.gloss,privateInk);
  }
  lock(g, 526, 348, 1.48, P.gloss, privateMail);
  type(g, 'Private everyday emails', 527, 660, 34, privateMail);
  type(g, 'Never public', 527, 715, 26, privateMail);

  // The public aperture stops the private mail. Only the investigation has an exit.
  const opening = between(b,'quirk','public');
  g.line([815,465,886,465], P.gloss, 2.2, .5, false, true, true);
  for (const y of [272,492]) g.glass([906,y,17,193], P.gloss, .35+.35*opening);
  g.line([929,475,997,475], P.axis, 1.8, .65, false, true, true);
  g.glass([1020,297,636,276], P.blue, .23+.77*reveal);
  type(g, 'The Pile', 1338, 231, 42, on(b,'inspect')*before(b,'enron'));
  type(g, 'Enron Email Dataset', 1338, 231, 42, reveal);
  const ex = mix(1136,1065,reveal), ey = mix(448,372,reveal);
  envelope(g, ex, ey, 180, 104, P.lightCyan, on(b,'included'));
  g.line([1055,519,1255,519], P.lightCyan, 4.5, .3+.7*mail, false, true);
  // The lower lip and converging sight lines pick out this single public archive.
  g.line([1045,327,ex+1,ey-16], P.blue, 1.3, .64*reveal);
  g.line([1269,327,ex+178,ey-16], P.blue, 1.3, .64*reveal);
  type(g, '~500K emails', 1460, 376, 45, on(b,'count'), {role:'number'});
  type(g, '150 executives', 1460, 453, 34, on(b,'executives'), {role:'number'});
  type(g, '2002 investigation', 1460, 522, 27, released*on(b,'investigation'));
  const focus=mix(reveal,.86,between(b,'joke','everyday'));
  bracket(g, mix(285,1020,focus), mix(773,1656,reveal), 610, .62+.38*released);
  type(g, 'Fraud investigation', 1338, 682, 32, on(b,'fraud')*before(b,'skew'));
  type(g, 'Weird distribution for everyday email', 1338, 682, 30, skew);
  type(g, 'Simply what existed!', 1338, 750, 32, on(b,'available',21));
  anchors(g,b,[
    ['email','现实私人邮件极少公开 · Private Emails Stay Hidden'],
    ['enron','只能收录安然调查的约 50 万封邮件 · ~500K Enron Collapse Emails'],
    ['skew','数据集受限于恰好可得的材料 · Skewed by What Exists'],
  ]);
}

function openBook(g: Stage, x: number, y: number, color: Ink, a: number, opened: number) {
  const half = mix(61,119,opened);
  for (const side of [-1,1]) {
    const end = x+side*half;
    const top = cubic([x,y+15],[x+side*32,y-9],[end-side*13,y-17],[end,y-6]);
    const bottom = cubic([end,y+68],[end-side*13,y+59],[x+side*32,y+66],[x,y+90]);
    g.path([...top,[end,y+68],...bottom],color,2.8,a,true);
    for (const offset of [22,39,56]) {
      g.path(cubic([x+side*15,y+offset],[x+side*37,y+offset-14],
        [end-side*32,y+offset-18],[end-side*17,y+offset-18]),color,1.5,a*.73,true);
    }
  }
  g.line([x,y+15,x,y+90],color,2.5,a,false,true);
}

export function splitBooks(g: Stage, b: Clock) {
  const split = on(b,'split',72), green = on(b,'gutenberg',42), red = on(b,'books',42);
  const cutoff = on(b,'cutoff',44), removal = on(b,'removal',50);
  type(g, 'The Pile', 960, 214, 50, on(b,'pile'));
  [-1,1].forEach(side => {
    const x = 960+side*398, color = side<0 ? P.green:P.coral;
    trace(g, cubic([960+side*58,255],[960+side*129,303],[x,248],[x,328]), split, color);
    g.line([x-299,560,x+299,560], color, 2.2, .44, false, true);
    g.path([[x-295,578],[x-295,744],[x+295,744],[x+295,578]], color, 1.6, .32, true);
  });
  openBook(g, 562, 375, P.green, .33+.67*green, green);
  openBook(g, 1358, 375, P.coral, .25+.75*red, red);
  type(g, 'Project Gutenberg', 562, 512, 39, green);
  type(g, '1971', 763, 413, 33, on(b,'founded'), {role:'number'});
  type(g, 'Copyright cleared', 562, 622, 32, on(b,'clearance')*before(b,'pg'));
  type(g, 'Public-domain classics', 562, 686, 29, on(b,'publicDomain')*before(b,'pg'));
  type(g, 'PG-19', 562, 617, 42, on(b,'pg'));
  type(g, 'Original publication before 1919', 562, 683, 31, cutoff);
  type(g, 'Books3', 1358, 512, 43, red);
  type(g, '~196K books', 1358, 622, 37, on(b,'count')*before(b,'contemporary'), {role:'number'});
  type(g, '~196K contemporary books', 1358, 622, 34, on(b,'contemporary')*before(b,'removal'), {role:'number'});
  type(g, 'Bibliotik · shadow library', 1358, 683, 31, on(b,'bibliotik')*before(b,'removal'));
  trace(g, [[1093,672],[1093,591],[1120,591]], on(b,'shadow',44), P.coral, before(b,'removal'));
  const stampY = mix(590,582,removal);
  g.glass([1192,stampY,332,72], P.coral, removal);
  type(g, 'Taken down', 1358, stampY+36, 39, removal);
  type(g, 'Legal lightning rod', 1358, 699, 30, on(b,'legal'));
  bracket(g, mix(264,1062,on(b,'neighbour',64)), mix(860,1656,on(b,'neighbour',64)),
    784, .6+.4*on(b,'downstream'));
  anchors(g,b,[
    ['gutenberg','古登堡与 PG-19 严查公版 · Gutenberg & PG-19 (<1919)'],
    ['books','Books3 溯源影子图书馆 · Books3 (~196K) ← Bibliotik'],
    ['removal','2 套书源的法律命运相反 · Opposite Legal Provenance'],
  ]);
}

export function stackExchange(g: Stage, b: Clock) {
  const community = on(b,'community'), question = on(b,'posts'), answers = on(b,'answers');
  const votes = on(b,'votes'), xml = on(b,'xml',42);
  g.glass([266,245,766,180], P.blue, .25+.75*community);
  type(g, 'The Pile', 650, 299, 40, on(b,'treasure')*before(b,'exchange'));
  type(g, 'Stack Exchange', 305, 299, 42, on(b,'exchange'), {align:'left'});
  type(g, 'Since 2008', 993, 299, 27, on(b,'since'), {align:'right'});
  type(g, '“Is he not ... vs. is not he ...”', 650, 377, 40, question);
  g.path([[310,451],[310,546],[371,546]], P.lightCyan, 2.6, .32+.68*question, true);
  g.glass([393,473,639,168], P.green, .2+.8*answers);
  type(g, 'A', 451, 553, 56, question, {role:'formula'});
  const lines = [303,246,279];
  lines.forEach((len,i) => {
    const y = 515+i*39;
    g.line([521,y,521+len,y], P.lightCyan, 2.3, .21+.68*question, false, true);
  });
  const vy = mix(557,542,votes);
  g.path([[896,vy+9],[912,vy-9],[928,vy+9]],P.gold,3.3,votes,true);
  g.line([912,vy-5,912,vy+29],P.gold,2.5,votes);
  type(g, 'Q → A', 431, 711, 37, question);
  type(g, '+ Upvote metadata', 746, 711, 31, votes);

  leaf(g, 1196, 226, 455, 481, P.lightCyan, .35+.65*xml);
  const visits=on(b,'less')*before(b,'concept');
  type(g, 'Reader visits', 1423, 354, 35, visits);
  g.path([[1264,470],[1355,470],[1431,435],[1549,435]],P.gloss,2,visits,true);
  trace(g,[[1355,470],[1431,527],[1488,527]],between(b,'less','ai'),P.blue,visits);
  type(g,'AI',1540,527,35,visits*on(b,'ai'));
  const assumption=on(b,'concept')*before(b,'natural');
  type(g,'Encyclopedia prose',1423,354,32,assumption);
  for (let i=0;i<4;i++) {
    trace(g,[[1260,434+i*52],[1571,434+i*52]],on(b,'prose',53),P.gloss,assumption,2.3);
  }
  type(g, 'posts.xml', 1423, 294, 39, on(b,'official'), {font:'mono'});
  const xmlFields: readonly [string, number, string][] = [
    ['<posts>', 373, 'natural'], ['PostTypeId', 445, 'natural'], ['ParentId', 502, 'answers'],
    ['Score', 559, 'votes'], ['</posts>', 635, 'xml'],
  ];
  xmlFields.forEach(([name,y,cue],i) => {
    type(g, name, i===0||i===4?1245:1311, y, 29, on(b,cue), {align:'left',font:'mono'});
  });
  g.path([[1261,421],[1261,559],[1283,559]], P.green, 1.8, answers, true);
  trace(g, [[1056,553],[1100,553],[1100,559],[1171,559]], on(b,'filter',46), P.gold);
  bracket(g, mix(267,1196,xml), mix(1032,1651,xml), 767, .67+.33*xml);
  const takeaway=on(b,'ability')*mix(.68,1,on(b,'learned'));
  type(g, 'Pretraining web already contains natural Q&A examples', 960, 822, 32, takeaway);
  anchors(g,b,[
    ['exchange','网页原生自带问答形态 · Natural Q&A on the Web'],
    ['votes','自带得票元数据便于筛选 · Upvote Metadata for Filtering'],
    ['official','官方 XML 转储可直接下载 · Official Downloadable XML'],
  ]);
}
