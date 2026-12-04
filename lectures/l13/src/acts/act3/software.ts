import {Stage, Clock, P, on, until, between, mix, type, anchor, bracket, bead, block,
  packet, loop, fingerprint, type Point} from './geometry';

const courseFile='lecture_13.py';
export function repoAndEvents(g:Stage,b:Clock) {
  const code=on(b,'code'), repo=on(b,'repos'), tree=on(b,'tree'), commit=on(b,'commits');
  const history=on(b,'flat'), copy=on(b,'copy'), fork=on(b,'fork');
  g.glass([236,178,512,106],P.blue,.60+.40*on(b,'github'));
  type(g,'Code repository',271,230,40,on(b,'pocket')*until(b,'github'),'left');
  type(g,'GitHub',271,230,45,on(b,'github'),'left');
  type(g,'Since 2008',714,232,28,on(b,'year'),'right');

  // Keep the physical file in place. Unfold the directory around it, then use
  // the other half of the board for relationships that do not fit in one file.
  const tx=303, entries=[{name:'lectures/',y:356,indent:0,cue:'tree'},
    {name:courseFile,y:452,indent:1,cue:'code'},{name:'README.md',y:548,indent:0,cue:'tree'},
    {name:'LICENSE',y:644,indent:0,cue:'license'}];
  g.line([tx,284,tx,644],P.blue,2.5,.40+.60*tree,false,true);
  entries.forEach(s=>{
    const a=on(b,s.cue),x=tx+82+52*s.indent;
    if(s.indent){
      g.path([[tx+51,382],[tx+51,s.y],[x-29,s.y]],P.cyan,2.4,.30+.70*a,true);
    }else g.line([tx,s.y,x-30,s.y],P.blue,2.5,.40+.60*a,false,true);
    block(g,[x-24,s.y-8,14,16],s.indent?P.cyan:P.blue,.24+.76*a);
    type(g,s.name,x+14,s.y,30,a,'left',P.white,'mono');
  });
  bracket(g,234,748,763,.35+.65*repo);
  type(g,'Public repositories',492,708,29,on(b,'public')*until(b,'tree'));
  type(g,'Directory tree',492,708,29,tree);

  const excerpt=until(b,'flat',22);
  g.glass([877,199,823,298],P.purple,(.25+.75*code)*excerpt);
  type(g,courseFile,921,247,32,code*excerpt,'left',P.white,'mono');
  g.line([910,289,1665,289],P.purple,2.1,code*excerpt);
  type(g,'text("### Pretraining")',923,374,38,code*excerpt,'left',P.white,'mono');
  type(g,'Code → reasoning',1288,451,31,on(b,'reason')*excerpt);
  type(g,'A repo is not a flat file',1282,198,38,history);
  type(g,'Commit history',888,266,29,history,'left');
  const baseline=377, branchY=467;
  g.line([891,baseline,1680,baseline],P.cyan,3,.80*history,true,true);
  const branch:Point[]=[[1001,baseline],[1127,branchY],[1374,branchY],[1512,baseline]];
  g.path(branch,P.purple,3.6,commit,true);
  const pts:Point[]=[[925,baseline],[1001,baseline],[1230,baseline],[1512,baseline],
    [1650,baseline],[1127,branchY],[1255,branchY],[1374,branchY]];
  for(const [i,[x,y]] of pts.entries())bead(g,x,y,10,i<5?P.cyan:P.purple,commit);
  type(g,'Issues',1032,320,28,on(b,'issue'));
  type(g,'Pull requests',1197,526,28,on(b,'pr'));
  type(g,'Review comments',1538,526,28,on(b,'review'));
  packet(g,branch,between(b,'pr','review'),P.gold);

  type(g,'Permissive licenses',913,628,28,on(b,'license'),'left');
  type(g,'MIT',912,705,35,on(b,'mit'),'left');
  type(g,'/ Apache',1018,705,35,on(b,'apache'),'left');
  // Both copies retain precisely the original blob's fingerprint.
  for(let i=0;i<2;i++){
    const a=i?fork:copy,x=1319+i*207;
    type(g,i?'Fork':'Blob',x+59,625,28,a);
    fingerprint(g,x,681,P.cyan,a);
  }
  g.line([1459,693,1505,693],P.gold,2.4,fork,true,true);
  bracket(g,1318,1641,763,on(b,'dupes'));
  anchor(g,b,'代码锤炼通用逻辑推理 · Code Boosts Reasoning','reason','tree');
  anchor(g,b,'仓库是目录与协作立体网 · Tree, Commits, Issues & PRs','tree','fork');
  anchor(g,b,'拷贝派生造成大量代码重复 · Forks Create Heavy Dupes','fork',undefined);
}

export function archiveOfEvents(g:Stage,b:Clock) {
  const repo=on(b,'repo'), record=on(b,'preserve'), hourly=on(b,'hourly'), arch=on(b,'archive');
  const web=on(b,'web'), sourceView=web*until(b,'conversation',26);
  type(g,'Source trees',230,149,40,on(b,'web'),'left');
  type(g,'GitHub page',230,243,36,web*until(b,'github'),'left');
  type(g,'Git transport',729,204,29,on(b,'git'));
  const sources=['GitHub','GitLab','Bitbucket'], sourceCues=['github','gitlab','bitbucket'];
  for(const [i,platform] of sources.entries()){
    const cy=222+i*82,a=on(b,sourceCues[i]),p:Point[]=[[455,cy],[539,cy],[636,308],[841,308]];
    type(g,platform,230,cy,31,a,'left');
    g.path(p,P.blue,2.6,.35+.65*a,true);
    packet(g,p,loop(b,sourceCues[i],152,i*.21),P.cyan,a);
  }
  g.glass([853,248,438,126],P.blue,.35+.65*web);
  type(g,'Web interface',1072,311,35,web*until(b,'scraper'));
  type(g,'HTML page',1072,311,35,on(b,'scraper')*until(b,'repo'));
  type(g,'Git repository',1072,311,35,repo*until(b,'heritage'));
  type(g,'Software Heritage',1072,289,36,on(b,'heritage'));
  type(g,'Foundation',1072,340,28,on(b,'heritage'));
  g.line([1291,311,1371,311],P.cyan,2.6,.4+.6*record,true,true);
  const trunk:Point[]=[[1393,311],[1427,311],[1427,257],[1482,257]];
  g.path(trunk,P.cyan,2.3,.33+.67*record,true);
  g.path([[1427,311],[1427,366],[1482,366]],P.cyan,2.3,.33+.67*record,true);
  type(g,'src/',1514,257,27,web,'left',P.white,'mono');
  type(g,'README.md',1514,366,26,web,'left',P.white,'mono');
  bracket(g,1385,1696,409,.30+.70*record);
  packet(g,trunk,between(b,'heritage','preserve'),P.cyan,repo);

  // Open a real source object first. The lower trace becomes the event journal
  // only after the lecturer turns from stored bytes to the conversation.
  type(g,'Directory entry',230,491,35,sourceView,'left');
  g.glass([226,546,438,126],P.blue,sourceView);
  type(g,courseFile,445,609,32,sourceView,'center',P.white,'mono');
  g.line([664,610,848,610],P.cyan,3,sourceView,true,true);
  packet(g,[[671,610],[839,610]],between(b,'repo','git'),P.gold,sourceView);
  g.glass([864,546,824,126],P.purple,sourceView);
  type(g,'text("### Pretraining")',1276,609,33,sourceView,'center',P.white,'mono');
  bracket(g,226,1688,725,sourceView);
  type(g,'Collaboration stream',230,483,39,on(b,'conversation'),'left');
  type(g,'GH Archive',1490,484,39,arch);
  // The event order is visible within each hourly bucket. A watch is GitHub's
  // public star event; it belongs to the journal and never to the source tree.
  const eventCues=['issue','pr','star','review'];
  const events=['Issue comment','Pull request','Star','Review'];
  const centers=[356,655,904,1130];
  const colors=[P.lightCyan,P.purple,P.gold,P.green] as const;
  const streamY=617;
  const journal=on(b,'conversation');
  g.line([225,streamY,1280,streamY],P.lightCyan,2.5,journal,true,true);
  events.forEach((event,i)=>{
    const x=centers[i],a=on(b,eventCues[i]);
    type(g,event,x,555,27,a);
    bead(g,x,streamY,10,colors[i],a);
    packet(g,[[x+13,streamY],[1278,streamY]],between(b,eventCues[i],'archive'),colors[i],a);
  });
  for(let i=0;i<2;i++){
    const x=226+i*545;
    bracket(g,x,x+511,699,journal*(.40+.60*hourly));
    type(g,i?'Hour  h + 1':'Hour  h',x+255,750,27,hourly);
  }
  g.glass([1320,552,370,146],P.purple,journal*(.32+.68*arch));
  type(g,'event.type',1505,598,29,arch,'center',P.white,'mono');
  type(g,'created_at',1505,657,29,arch,'center',P.white,'mono');
  bracket(g,1320,1690,733,on(b,'stream'));
  anchor(g,b,'软件遗产跨平台归档源码 · Software Heritage Source Trees','heritage','hourly');
  anchor(g,b,'GH Archive 按小时录事件 · Hourly GitHub Event Stream','hourly','stream');
  anchor(g,b,'捕获真实开发与调试过程 · Captures Real Dev Process','stream',undefined);
  const u=between(b,'stream','debug');
  bead(g,mix(1320,1690,u),733,5,P.gold,on(b,'stream'));
}
