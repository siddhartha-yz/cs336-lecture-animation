import {Stage, Clock, P, on, until, between, mix, type, anchor, bracket, block, bead,
  trace, packet, fingerprint, citation, type Point} from './geometry';

const tau=2*Math.PI;
export function encyclopediaSelection(g:Stage,b:Clock) {
  const curated=on(b,'curate',68), count=on(b,'articles'), langs=on(b,'languages');
  const centerX=663,centerY=378;
  // Move individual web records onto language-edition orbits. Their count on
  // screen is illustrative; only the two printed totals are dataset statistics.
  for(let ring=0;ring<2;ring++){
    const rx=ring?435:387, ry=ring?199:166, n=ring?34:23;
    const pos=(angle:number):Point=>[centerX+rx*Math.cos(angle),centerY+ry*Math.sin(angle)];
    trace(g,u=>pos(tau*u),ring?P.blue:P.lightCyan,.25+.65*curated,1,1.8,80);
    for(let i=0;i<n;i++){
      const angle=(i+.27*ring)*tau/n;
      const drift=(.024+ring*.009)*between(b,'wiki','policy');
      const [x,y]=pos(angle+drift);
      const loose=11*Math.sin(i*3.3+ring)+12*Math.cos(i*1.7);
      bead(g,x+loose*(1-curated),y+loose*(1-curated),i%4===0?6.8:4.6,
        i%5===0?P.gold:ring?P.cyan:P.lightCyan,.72+.28*curated);
    }
  }
  type(g,'Web pages',centerX,367,47,on(b,'web')*until(b,'wiki'));
  type(g,'Wikipedia',centerX,296,53,on(b,'wiki'));
  type(g,'Since 2001',centerX,347,26,on(b,'year'));
  type(g,'~67M articles',centerX,411,53,count);
  type(g,'300+ language editions',centerX,473,30,langs);

  const record=until(b,'core',24);
  g.glass([1170,218,527,290],P.blue,.60*record);
  type(g,'Page record',1205,266,34,record*on(b,'web'),'left');
  type(g,'title',1207,333,24,record*curated,'left',P.white,'mono');
  type(g,'Graph traversal',1662,333,29,record*curated,'right');
  type(g,'revision',1207,403,24,record*on(b,'wiki'),'left',P.white,'mono');
  fingerprint(g,1538,389,P.cyan,record*on(b,'wiki')*(1-on(b,'open')));
  fingerprint(g,1538,389,P.cyan,record*on(b,'open'),1,P.gold);
  type(g,'References',1207,469,26,record*on(b,'cite'),'left');
  type(g,'Books',1662,469,26,record*on(b,'books'),'right');

  const core=on(b,'core'), curve=on(b,'core',53);
  type(g,'Edits per contributor',1453,219,30,core);
  const x=1231,y=452;
  g.line([x,y,1690,y],P.white,1.8,core,true,true);
  g.line([x,y,x,262],P.white,1.8,core,true,true);
  const profile=(t:number):Point=>[x+23+t*407,447-156*Math.exp(-5.5*t)];
  trace(g,profile,P.lightCyan,core,curve,3.3);
  bead(g,...profile(curve),6,P.gold,core);
  type(g,'Core editors',1474,305,26,on(b,'volunteers'));
  type(g,'Editors by activity',1455,491,26,core);
  type(g,'Administrators',1454,551,26,on(b,'admins')*until(b,'bots'));
  type(g,'Admins + anti-vandalism bots',1454,551,26,on(b,'bots'));

  const gates=[
    {x:225,w:369,lines:['No original','research'],cue:'research'},
    {x:650,w:603,lines:['Mandatory citations','Including offline books'],cue:'cite'},
    {x:1309,w:390,lines:['Notability','bar'],cue:'notable'},
  ];
  for(const [i,s] of gates.entries()){
    const a=on(b,s.cue),cx=s.x+s.w/2;
    g.glass([s.x,625,s.w,122],P.gold,.18+.82*a);
    type(g,s.lines[0],cx,662,30,a);
    type(g,s.lines[1],cx,712,26,i===1?on(b,'books'):a);
    if(i<2)g.line([s.x+s.w+12,686,s.x+s.w+44,686],P.gold,2.5,.32+.68*a,true,true);
  }
  bracket(g,225,1699,773,.28+.72*on(b,'policy'));
  anchor(g,b,'多语种约 6700 万词条 · ~67M Multilingual Articles','articles','policy');
  anchor(g,b,'严守引文显著与无原创 · Citations & Notability Rules','policy','core');
  anchor(g,b,'少数高产编辑与防破坏护航 · Core Editors & Bots','core',undefined);
}

export function snapshotCanLag(g:Stage,b:Clock) {
  const pub=on(b,'publishes'), download=on(b,'download'), edit=on(b,'edit',32);
  const dump=on(b,'dump',32), restored=on(b,'rollback',37), frozen=on(b,'frozen');
  // A dated revision is materialized once. Correcting the live article changes
  // the upper rail alone; the lower rail keeps the bytes captured at the fork.
  g.glass([225,166,504,90],P.blue,.65+.35*pub);
  type(g,'Wikimedia',477,211,39,on(b,'wiki'));
  g.line([729,211,982,211],P.blue,3,.52+.48*pub,true,true);
  type(g,'Periodic dumps',1161,208,34,on(b,'periodic'));
  type(g,'No page-by-page crawl',1688,209,27,on(b,'crawl')*until(b,'download'),'right');
  type(g,'Download · never crawl',1688,209,27,download,'right');
  packet(g,[[741,211],[971,211]],between(b,'periodic','download'),P.cyan);

  const liveY=434,storedY=680,changedX=669,splitX=870,correctedX=1088;
  type(g,'Live article',225,340,35,on(b,'wiki'),'left');
  const page=on(b,'wiki');
  g.glass([225,377,309,116],P.green,.42+.58*page);
  type(g,'page.title',256,411,25,page,'left',P.white,'mono');
  type(g,'Graph traversal',256,459,27,page,'left');
  type(g,'Edit',changedX,363,28,edit);
  type(g,'Dump trigger',splitX,363,28,on(b,'before'));
  type(g,'Rollback',correctedX,363,28,restored);
  g.line([534,liveY,1216,liveY],P.lightCyan,2.7,.56,false,true);
  const grow=between(b,'edit','dump'), repair=between(b,'rollback','live');
  g.line([534,liveY,changedX,liveY],P.green,4,.68+.32*pub,false,true);
  g.line([changedX,liveY,mix(changedX,correctedX,grow),liveY],P.coral,5,edit,false,true);
  g.line([correctedX,liveY,mix(correctedX,1244,repair),liveY],P.green,5,restored,false,true);
  bead(g,changedX,liveY,9,P.coral,edit);
  bead(g,splitX,liveY,9,P.gold,dump);
  bead(g,correctedX,liveY,9,P.green,restored);
  const branch:Point[]=[[splitX,liveY+12],[splitX,storedY],[1244,storedY]];
  g.path(branch,P.blue,2.6,.30+.70*dump,true);
  g.line([splitX,liveY+14,splitX,storedY-12],P.gold,2,on(b,'twist')*until(b,'dump'),false,true,true);
  packet(g,branch,between(b,'dump','frozen'),P.coral,dump,10);
  type(g,'Published snapshot',225,storedY-4,34,on(b,'periodic'),'left');
  type(g,'Captured revision',844,storedY+46,28,dump);

  const x=1258,w=438;
  g.glass([x,liveY-86,w,172],P.green,.34+.66*page);
  type(g,'Live revision',x+w/2,liveY-43,32,page);
  fingerprint(g,x+37,liveY+16,P.green,page*(1-edit+edit*restored));
  fingerprint(g,x+37,liveY+16,P.green,edit*(1-restored),1,P.coral);
  type(g,'Article text',x+286,liveY+29,28,page*until(b,'edit'));
  type(g,'Flagged text',x+286,liveY+29,28,edit*until(b,'rollback'));
  type(g,'Corrected text',x+286,liveY+29,28,restored);
  g.glass([x,storedY-86,w,172],P.blue,.34+.66*on(b,'periodic'));
  type(g,'pages.xml.bz2',x+w/2,storedY-43,32,on(b,'periodic'));
  type(g,'Awaiting snapshot',x+w/2,storedY+29,29,on(b,'periodic')*until(b,'dump'));
  fingerprint(g,x+37,storedY+16,P.green,frozen,1,P.coral);
  type(g,'Flagged text',x+286,storedY+29,28,frozen);
  bracket(g,x+107,x+135,storedY+56,on(b,'preserves'),6);
  bracket(g,1258,1696,778,.28+.72*on(b,'audit'));
  citation(g,'Carlini et al., 2023',on(b,'study'));
  anchor(g,b,'定期下载整包切忌爬虫 · Use Periodic Dumps','periodic','edit',840,823);
  anchor(g,b,'掐准转储前夕篡改词条 · Edit Right Before Dump','edit','frozen',840,823);
  anchor(g,b,'在线回滚快照仍留毒文 · Frozen Dump Keeps Poison','frozen',undefined,840,823);
}
