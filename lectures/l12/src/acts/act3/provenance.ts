import {Clock, Stage, P, anchor, between, bracket, glass, ink, lock, mix, on,
  pin, route, source, tile, until, type Point} from './apparatus';

export function trainingOverlap(g: Stage, b: Clock) {
  const unknown = on(b, 'unknown'), opaque = on(b, 'opaque'), csv = on(b, 'csv');
  const books = on(b, 'books'), papers = on(b, 'papers'), upstream = on(b, 'upstream');
  ink(g, 'Seen in training?', 231, 161, 34, on(b,'students')*until(b,'unknown'), P.white, 'left', 'question');
  // The sealed corpus has no depicted contents. The two routes represent
  // possible provenance, so neither the padlock nor the graph claims a leak.
  g.rect([722, 166, 605, 171], P.cyan, 2.4, 1, true);
  g.rect([735, 179, 579, 145], P.blue, 1.2, .72, true);
  lock(g, 792, 244, .85 + .15*opaque);
  ink(g, 'Training corpus', 863, 227, 40, 1, P.white, 'left');
  ink(g, 'Proprietary', 864, 287, 26, opaque, P.lightCyan, 'left');
  ink(g, '?', 1261, 254, 48, unknown, P.gold, 'center', 'question');
  pin(g, 722, 254, 6, P.cyan);
  pin(g, 1327, 254, 6, P.cyan);

  // This CSV is a schema. No private training records or fictitious sample
  // frequencies are represented in either the vault or the public exam.
  const qx = 235, qy = 466, w = 486;
  glass(g, [qx, qy, w, 191], P.blue);
  ink(g, 'Benchmark', qx+27, qy+47, 36, .80+.20*on(b,'exam'), P.white, 'left');
  ink(g, '.csv', qx+w-27, qy+47, 29, csv, P.lightCyan, 'right');
  g.line([qx+25, qy+86, qx+w-25, qy+86], P.blue, 1.4);
  ink(g, 'question, choices, key', qx+26, qy+137, 29, .96, P.white, 'left', 'sample');
  const literal: Point[] = [[479, qy], [479, 254], [700, 254]];
  const leak = on(b, 'leak');
  route(g, literal, P.coral, between(b, 'leak', 'unknown'), leak*(1-.25*on(b,'contamination')), false, 3.6);
  g.line([662, 254, 700, 254], P.coral, 3.2, leak, true);
  ink(g, 'Literal copy?', 443, 350, 32, leak, P.coral, 'right');
  ink(g, 'Entire item', 443, 398, 24, csv, P.white, 'right');

  const sx = 1225, ex = 1694;
  // Both items connect to the very same orange junction, which in turn
  // feeds both the training set and the exam authors.
  const junction: Point = [1169, 545];
  for (const [top, label, a] of [[433, 'Textbooks', books], [563, 'Papers', papers]] as const) {
    glass(g, [sx, top, ex-sx, 95], P.orange, .74 + .26*a);
    g.line([sx+28, top+15, sx+28, top+80], P.orange, 2, .85);
    ink(g, label, sx+61, top+48, 34, 1, P.white, 'left');
    const trunk: Point[] = [[sx,top+48],[1200,top+48],[1200,junction[1]],junction];
    route(g, trunk, P.orange, a, on(b,'derived'), true);
  }
  const toModel: Point[] = [junction,[1169,394],[1445,394],[1445,254],[1350,254]];
  const toExam: Point[] = [junction,[1064,545],[1064,731],[521,731],[521,675]];
  route(g,toModel,P.orange,between(b,'papers','upstream'),books,true);
  route(g,toExam,P.orange,between(b,'upstream','caution'),papers,true);
  g.line([1385,254,1350,254],P.orange,2.4,books,true);
  g.line([521,713,521,675],P.orange,2.4,papers,true);
  pin(g,...junction,8,P.orange,papers);
  ink(g, 'Shared sources', 1688, 712, 27, upstream, P.orange, 'right');
  bracket(g, 237, 722, 777, 12, on(b,'caution'));
  anchor(g,b,'闭源训练集外界无从查 · Opaque Training Corpora',1025,102,'opaque','derived','center',33);
  anchor(g,b,'污染常来自上游同源教材 · Subtle Upstream Overlap',1694,812,'derived','caution','right',32);
  anchor(g,b,'看待高分须留审慎怀疑 · Take Numbers With Salt',233,833,'caution',undefined,'left',32);
}

function itemLattice(g: Stage, b: Clock) {
  const x = 239, y = 327, side = 394, pitch = side / 50;
  const count = on(b, 'count', 40), fields = on(b, 'fields');
  g.rect([x, y, side, side], P.lightCyan, 1.5, 1, true);
  tile(g, [x, y, side, side], P.blue, count);
  // The selected collection is exactly 50 × 50. A heavier rule separates
  // each group of ten, without changing the size of a question.
  for (let i = 1; i < 50; i++) {
    const major = i % 10 === 0, p = i * pitch;
    const a = major ? .74 : .24 + .52*fields;
    g.line([x+p,y+1,x+p,y+side-1], major ? P.bg : P.white, major ? 2.6 : 1, a);
    g.line([x+1,y+p,x+side-1,y+p], major ? P.bg : P.white, major ? 2.6 : 1, a);
  }
  ink(g, '2,500', x, 252, 75, count, P.gold, 'left', 'number');
  ink(g, 'items', x + 206, 265, 34, count, P.white, 'left');
  ink(g, 'Text + image', x, 258, 37, on(b,'modal')*until(b,'count'), P.lightCyan, 'left');
  bracket(g, x, x+side, 746, 10, count);
}

export function lastExam(g: Stage, b: Clock) {
  const experts = on(b,'experts'), pool = on(b,'pool'), credit = on(b,'credit');
  const formats = until(b,'experts'), review = on(b,'review'), filter = on(b,'filter');
  ink(g, 'Humanity’s Last Exam', 234, 147, 52, 1, P.white, 'left');
  itemLattice(g,b);
  const left = 766, right = 1261, w = 438, y = 216;
  glass(g,[left,y,w,132],P.gold);
  glass(g,[right,y,w,132],P.cyan);
  ink(g,'Multiple choice',left+27,y+41,32,formats,P.white,'left');
  ink(g,'A     B     C     D',left+28,y+96,29,formats*on(b,'choices'),P.gold,'left');
  ink(g,'Short answer',right+27,y+41,32,formats,P.white,'left');
  g.line([right+30,y+102,right+226,y+102],P.lightCyan,1.8,formats*on(b,'short'));
  ink(g,'Total prize pool',left+27,y+39,28,experts,P.white,'left');
  ink(g,'$500,000',left+27,y+93,43,pool,P.white,'left','number');
  ink(g,'Paper byline',right+27,y+39,28,experts,P.white,'left');
  ink(g,'Co-authorship',right+27,y+93,38,credit,P.white,'left');
  const mid = 1235, cy = 414;
  ink(g,'Expert submissions',mid,380,25,experts);
  route(g,[[985,351],[985,cy],[mid,cy]],P.gold,between(b,'pool','credit'),.40+.60*experts);
  route(g,[[1480,351],[1480,cy],[mid,cy]],P.cyan,between(b,'credit','review'),.40+.60*experts);
  pin(g,mid,cy,7,P.gold);
  g.line([mid,cy+7,mid,451],P.lightCyan,2.3,1,true);
  const bodyX = 985, bodyW = 500;
  glass(g,[bodyX,470,bodyW,77],P.blue);
  ink(g,'Multi-stage expert review',mid,508,32);
  g.line([mid,549,mid,586],P.blue,2.4,1,true);
  glass(g,[bodyX,605,bodyW,77],P.green);
  ink(g,'Frontier model test',mid,643,32);
  const reject: Point[] = [[1487,643],[1563,643],[1607,601]];
  route(g,reject,P.coral,between(b,'filter','frontier'),filter);
  g.path([[1614,590],[1630,606]],P.coral,3,filter);
  g.path([[1614,606],[1630,590]],P.coral,3,filter);
  ink(g,'Solved',1621,551,27,filter,P.coral);
  const keep: Point[] = [[mid,684],[mid,728],[700,728],[700,636],[654,636]];
  route(g,keep,P.green,on(b,'frontier',65),filter);
  g.line([685,636,654,636],P.green,2.4,filter,true);
  ink(g,'Retained',839,681,27,review,P.green);
  anchor(g,b,'2,500 道多模态难题 · 2,500 Multimodal Items',229,799,'count','experts','left',31);
  anchor(g,b,'$500K 奖金加论文署名 · $500K Pool + Co-Authorship',1697,151,'credit','review','right',31);
  anchor(g,b,'前沿模型筛除易解题 · Filtered by Frontier Models',1697,783,'filter',undefined,'right',31);
  source(g,'Phan et al., 2025 · HLE',on(b,'hle'));
}

function releasePolicy(g: Stage, b: Clock, a: number) {
  if (a<=0) return;
  // Availability is categorical. These representative files encode no
  // assertion about the relative sizes of the public and private splits.
  const left=237,w=469;
  for(const [y,label,color] of [[242,'Released item',P.green],[511,'Withheld item',P.blue]] as const) {
    glass(g,[left,y,w,190],color,a);
    ink(g,label,left+27,y+42,33,a,P.white,'left');
    g.line([left+25,y+80,left+w-25,y+80],color,1.5,a);
    if(y===242) {
      ink(g,'Prompt',left+28,y+132,27,a,P.white,'left');
      ink(g,'Answer key',left+w-27,y+132,27,a,P.white,'right');
    } else {
      lock(g,left+55,y+117,a);
      ink(g,'Private split',left+124,y+135,29,a*on(b,'private'),P.white,'left');
    }
  }
  g.line([730,339,814,339],P.green,2.4,a,true,true);
  ink(g,'Open web',850,339,29,a*on(b,'unseen'),P.lightCyan,'left');
  const toVault:Point[]=[[707,607],[1034,607],[1034,351],[1108,351]];
  route(g,toVault,P.gold,between(b,'private','unseen'),a);
  g.line([1074,351,1108,351],P.gold,2.2,a,true);
}

export function privateExam(g: Stage, b: Clock) {
  const L=315, R=977, top=237, base=720, py=(n:number)=>mix(base,top,n/100);
  const intro=until(b,'launch',27), chart=on(b,'launch',38);
  ink(g,'HLE',232,146,55,.80+.20*on(b,'hle'),P.white,'left');
  ink(g,'Question access',389,149,32,intro,P.lightCyan,'left');
  releasePolicy(g,b,intro);
  ink(g,'Accuracy',389,149,32,chart,P.lightCyan,'left');
  g.line([L,base,R,base],P.axis,2,chart,true,true);
  g.line([L,base,L,top],P.axis,2,chart,true,true);
  for (const v of [0,25,50,75,100]) {
    const y=py(v);
    g.line([L-7,y,L+8,y],P.axis,1.5,chart);
    ink(g,v+'%',L-34,y,24,chart,P.white,'right','number');
  }
  const digits=on(b,'digits'), live=on(b,'live'), score=on(b,'score',45), gap=on(b,'headroom');
  const slot=177, x1=405, x2=717;
  g.rect([x1,top,slot,base-top],P.blue,1.3,.62*chart,true,true);
  g.rect([x2,top,slot,base-top],P.green,1.3,.76*chart,true,true);
  // A band, not a column at a made-up launch score: the lecture gives only <10%.
  for (let i=0;i<8;i++) {
    const xx=x1+3+i*20;
    g.line([xx,base-3,xx+15,py(10)+3],P.orange,2.1,digits);
  }
  g.line([x1,py(10),x1+slot,py(10)],P.orange,2,digits,false,true,true);
  ink(g,'Single digits',x1+slot/2,625,25,digits);
  const h=(base-py(64.7))*(.44*between(b,'climb','score')+.56*score);
  tile(g,[x2,base-h,slot,h],P.green,on(b,'climb'));
  ink(g,'64.7%',x2+slot/2,py(64.7)-44,40,score,P.green,'center','number');
  g.path([[905,top],[928,top],[928,py(64.7)],[905,py(64.7)]],P.gold,2.4,gap,true);
  ink(g,'2025 · Launch',x1+slot/2,766,26,on(b,'launch'));
  ink(g,'2026 · Class',x2+slot/2,766,26,live);

  const priv=on(b,'private'), api=on(b,'api'), trust=on(b,'trust'), queries=on(b,'queries');
  const vx=1132, vw=566;
  glass(g,[vx,208,vw,226],P.blue);
  g.rect([vx+16,224,vw-32,194],P.blue,1.2,.85,true);
  ink(g,'Private held-out split',vx+38,269,36,1,P.white,'left');
  // Sealed test items: neither stems nor answers leave the vault on screen.
  for(let r=0;r<2;r++)for(let c=0;c<7;c++)
    tile(g,[vx+46+c*39,333+r*30,24,17],c%3===0?P.lightCyan:P.cyan,.92+.08*priv);
  lock(g,1604,338,.85+.15*priv);
  const query:Point[]=[[1415,436],[1415,515]];
  route(g,query,P.gold,between(b,'api','queries'),trust,true);
  g.line([1415,490,1415,514],P.gold,2.3,trust,true);
  ink(g,'Private query',1450,474,25,api,P.gold,'left');
  glass(g,[1215,536,400,80],P.green);
  ink(g,'Model API',1415,576,38,1);
  const branch:Point[]=[[1415,618],[1415,683],[1524,683]];
  route(g,branch,P.orange,on(b,'queries',52),queries,true);
  ink(g,'Training?',1620,682,30,queries,P.orange);
  bracket(g,1216,1696,735,12,queries);
  anchor(g,b,'保留永不公开私有题库 · Private Held-Out Split',1695,144,'private','trust','right',31);
  anchor(g,b,'接口测试仍须信任厂商 · API Query Privacy Trust',1695,793,'trust','digits','right',32);
  anchor(g,b,'从个位数攀升至 64.7% · Single Digits → 64.7%',234,831,'score',undefined,'left',32);
}
