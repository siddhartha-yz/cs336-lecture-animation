import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {bracket, label, leaf, legend, pane, reveal, route, type Scene} from './drawing';

export const inventory: Scene = (g,b) => {
  legend(g,b,'The Stack v1   /   2022',[
    ['clone','克隆 1.37 亿个公开仓库 · 137M Public Repositories'],
    ['raw','510 亿份原始代码文件 · 51B Raw Code Files'],
    ['distinct','精确去重后保留 50 亿份独立文件 · 5B Distinct Files Remain']
  ],'Kocetkov et al., 2022 · The Stack');
  const levels = [
    {w:1416, count:'2015–2022', unit:'Public repository index', cue:'index', color:P.gloss},
    {w:1152, count:'137M', unit:'Cloned repositories', cue:'clone', color:P.green},
    {w:930, count:'51B', unit:'Raw files', cue:'raw', color:P.lightCyan},
    {w:704, count:'5B', unit:'Distinct files', cue:'distinct', color:P.blue},
  ];
  levels.forEach(({w,count,unit,cue,color}, i) => {
    const x=960-w/2, y=202+130*i, t=reveal(b,cue,44);
    g.glass([x,y,w,84],color,.18+.82*t);
    if (i<3) {
      const nx=960-levels[i+1].w/2;
      for (const s of [-1,1]) {
        const from=960+s*(960-x-24), to=960+s*(960-nx-24);
        route(g,[[from,y+85],[to,y+129]],reveal(b,levels[i+1].cue,42),color,.66);
      }
    }
    label(g,count,x+w*.32,y+42,44,t);
    label(g,unit,x+w*.68,y+42,30,.25+.75*t);
    bracket(g,x+w*.18,y+103,w*.28,t*(i===3?1:1-reveal(b,levels[i+1].cue)));
  });
  // Duplicate silhouettes share a destination; the distinct leaf stays behind.
  const collapse=reveal(b,'collapse',86);
  for (const s of [-1,0,1]) {
    leaf(g,304+38*s*(1-collapse),545+12*s*(1-collapse),52,72,P.lightCyan,
      (.18+.82*reveal(b,'representation'))*(s===0?1:1-collapse));
  }
  leaf(g,1547,535,58,80,P.gold,.18+.82*reveal(b,'provenance'));
  label(g,'Code',319,684,27);
  label(g,'Provenance',1574,684,27);
};

export const permissive: Scene = (g,b) => {
  legend(g,b,'The Stack v1   /   From files to bytes',[
    ['license','仅收 MIT 与 Apache 等宽松许可 · Permissive Licenses Only'],
    ['dedup','清除派生副本与模板 · MinHash + Jaccard Dedup'],
    ['volume','合规源码共 3.1 TB · 3.1 TB Permissive Code']
  ]);
  const xs=[260,654,1076,1418];
  const license=reveal(b,'license'), dedup=reveal(b,'dedup'), volume=reveal(b,'volume');
  label(g,'Distinct files',342,232,32);
  label(g,'License',735,232,32,license);
  label(g,'Near-duplicates',1158,232,32,dedup);
  label(g,'Corpus',1498,232,32,volume);
  for(const [i,cue] of ['license','dedup','volume'].entries()){
    route(g,[[xs[i]+154,419],[xs[i+1]-14,419]],reveal(b,cue,80),P.lightCyan,.72);
  }
  for(const [i,color] of [P.axis,P.lightCyan,P.white].entries()) {
    leaf(g,248+18*i,344+13*i,102,122,color);
  }
  label(g,'5B files',330,543,39,reveal(b,'files'));
  for(const [x,color,t] of [[654,P.green,license],[1076,P.gold,dedup]] as const){
    g.glass([x,291,156,43],color,.25+.75*t);
    g.data([x+10,351,14,136],color,.18+.82*t);
    g.data([x+132,351,14,136],color,.18+.82*t);
  }
  label(g,'MIT / Apache',734,543,30,reveal(b,'mit'));
  label(g,'MinHash',1154,529,30,reveal(b,'minhash'));
  label(g,'+ Jaccard',1154,578,28,reveal(b,'jaccard'));
  const drop=reveal(b,'reject',86);
  g.path([[600,438],[600,618],[510,618]],P.coral,2,drop,true);
  leaf(g,448,586,42,58,P.coral,drop);
  label(g,'No license',503,688,27,drop);
  const merge=reveal(b,'variants',94);
  for(const dy of [-1,0,1]) {
    g.path([[867,419+dy*52],[923,419+dy*52],[1028,419+dy*8*(1-merge)]],
      P.gold,2,dedup*(dy===0?1:1-.65*merge));
  }
  g.rect([1380,345,228,146],P.blue,2,.32*(1-volume),true);
  pane(g,[1380,345,228,146],P.blue,'3.1 TB',volume,46);
  bracket(g,1380,524,228,volume);
  bracket(g,947,713,660,.24+.76*reveal(b,'units'));
  label(g,'File count ≠ saved terabytes',1277,670,29,reveal(b,'units'));
};

export const engineering: Scene = (g,b) => {
  legend(g,b,'StarCoder 2   /   The Stack v2   /   2024',[
    ['sources','纳入源码、议题、评论与文档 · Repos, Issues, PRs & Docs'],
    ['binary','剔除二进制文件、恶意软件与机器人提交 · Strip Binaries, Malware & Bots'],
    ['pii','隐私脱敏与均衡抽样 · PII Removal & Subsampling']
  ],'Lozhkov et al., 2024 · The Stack v2');
  const feeds=[['Software Heritage','sources'],['GitHub issues / comments','issues'],['Pull requests','reviews'],['Technical docs','docs']];
  feeds.forEach(([name,cue],i)=>{
    const y=219+i*116, t=reveal(b,cue,56);
    pane(g,[253,y,386,72],P.blue,name,.22+.78*t,28);
    route(g,[[639,y+36],[686,y+36],[765,429],[820,429]],t,P.lightCyan,.28+.72*t);
  });
  const rejects=[['Binaries','binary'],['Malware','malware'],['Bot PRs','bot'],['PII','pii']];
  rejects.forEach(([name,cue],i)=>{
    const x=842+i*141, t=reveal(b,cue,48);
    g.rect([x-17,328,34,203],P.lightCyan,2,.55,true);
    // Each comb separates one class of debris from the continuing stream.
    for(const d of [-7,0,7]) g.line([x+d,341,x+d,518],P.blue,1.5,.52);
    g.line([x+18,429,x+118,429],P.lightCyan,2,.75);
    const endY=580+(i%2)*58;
    route(g,[[x,526],[x,endY-22]],t,P.coral,t);
    label(g,name,x,endY+12,25,t);
  });
  const sample=reveal(b,'sample',90);
  label(g,'Cleaning pipeline',1053,237,34,reveal(b,'hazard'));
  for(let i=0;i<5;i++){
    const y=381+i*24;
    g.path([[1392,y],[1445,y],[1513,405+i*12]],P.green,2,.3+.7*sample,true);
  }
  leaf(g,1538,367,75,111,P.green,.3+.7*sample);
  label(g,'Balanced',1567,556,31,sample);
  label(g,'subsampling',1567,607,28,sample);
  bracket(g,1435,660,225,sample);
};

export const compiler: Scene = (g,b) => {
  legend(g,b,'The Stack v2   /   A shared representation',[
    ['rare','冷门语言 Nim 的公开样本稀缺 · Scarce Low-Resource Nim'],
    ['llvm','编译到共享底层表示 · Shared LLVM IR Bridge'],
    ['pair','源码与中间表示配对迁移 · Paired Code + IR Transfer']
  ]);
  pane(g,[260,213,634,87],P.blue,'C / Mainstream languages',.95,35);
  pane(g,[1318,213,292,87],P.purple,'Nim',.95,37);
  const mainstream=reveal(b,'plentiful'), nim=reveal(b,'rare');
  for(let i=0;i<7;i++){
    const x=322+79*i;
    route(g,[[x,301],[x,339],[814+i*16,447]],reveal(b,'mainstream',90),P.lightCyan,.3+.7*mainstream);
  }
  route(g,[[1464,301],[1464,350],[1110,447]],reveal(b,'compile',80),P.purple,.35+.65*nim);
  const ir=reveal(b,'llvm'), pair=reveal(b,'pair',100);
  pane(g,[536,449,848,96],P.gold,'LLVM Intermediate Representation (IR)',.24+.76*ir,35);
  route(g,[[960,546],[960,607]],pair,P.gold,.5+.5*ir);
  const gap=mix(150,16,pair);
  pane(g,[960-gap/2-266,608,266,75],P.purple,'Nim source',pair);
  pane(g,[960+gap/2,608,266,75],P.gold,'LLVM IR',pair);
  bracket(g,682,711,556,.18+.82*pair);
  route(g,[[1257,647],[1392,647]],reveal(b,'transfer',95),P.green,pair);
  pane(g,[1411,608,188,75],P.green,'Model',reveal(b,'transfer'),32);
};
