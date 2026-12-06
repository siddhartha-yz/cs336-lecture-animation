import {Stage, Clock, P, on, until, between, mix, type, anchor, bracket, bead, block,
  packet, fingerprint, type Point} from './geometry';

export function paperIsNotText(g:Stage,b:Clock) {
  const arxiv=on(b,'arxiv'), year=on(b,'year'), paper=on(b,'papers'), bundle=on(b,'bundle');
  const meta=on(b,'metadata'), pdf=on(b,'pdf'), latex=on(b,'latex'), equation=on(b,'equation');
  const x=218, w=395;
  g.glass([x,270,w,352],P.blue,.57+.43*arxiv);
  type(g,'arXiv',x+w/2,334,62,arxiv);
  type(g,'Since 1991',x+w/2,405,31,year);
  type(g,'Physics preprints',x+w/2,464,29,on(b,'physics'));
  type(g,'~3M submissions',x+w/2,564,39,paper);
  bracket(g,x,x+w,656,.4+.6*paper);
  type(g,'One submission',x+w/2,709,34,bundle);

  const sheetX=754, sheetW=548;
  // One of the sources already seen in this act, displayed as a catalog
  // record before the submission opens. Its identifier is not a sample count.
  const catalog=on(b,'pocket')*until(b,'bundle',22);
  g.glass([sheetX,174,sheetW,576],P.blue,catalog);
  type(g,'arXiv',803,253,43,catalog,'left');
  type(g,'2406.11794',803,336,38,catalog,'left',P.white,'mono');
  g.line([804,401,1251,401],P.blue,2.2,catalog,false,true);
  type(g,'DataComp-LM',803,485,50,catalog,'left');
  type(g,'Li et al.',803,564,34,catalog,'left');
  fingerprint(g,805,647,P.lightCyan,catalog,1.5);
  g.line([613,444,754,444],P.blue,3,catalog,true,true);
  const subject=on(b,'physics')*until(b,'bundle'), fields=on(b,'fields')*until(b,'bundle');
  type(g,'Subjects',1548,250,36,subject);
  type(g,'Physics',1548,343,33,subject);
  type(g,'Mathematics',1548,448,32,fields);
  type(g,'Computer science',1548,550,31,fields);
  bracket(g,1393,1701,622,subject);
  const sheets=[{y:174,h:151,cy:248,c:P.blue,a:meta},{y:354,h:180,cy:444,c:P.purple,a:pdf},
    {y:562,h:188,cy:656,c:P.green,a:latex}];
  for(const s of sheets){
    const p:Point[]=[[613,444],[675,444],[675,s.cy],[sheetX,s.cy]];
    g.path(p,s.c,2.3,bundle*(.33+.67*s.a),true);
    packet(g,p,between(b,'bundle','latex'),s.c,bundle);
    g.glass([sheetX,s.y,sheetW,s.h],s.c,bundle*(.29+.71*s.a));
  }
  type(g,'Structured metadata',788,216,35,meta,'left');
  type(g,'title',788,282,26,meta,'left',P.white,'mono');
  type(g,'authors',944,282,26,meta,'left',P.white,'mono');
  type(g,'license',1128,282,26,meta,'left',P.white,'mono');
  type(g,'Compiled PDF',788,403,37,pdf,'left');
  type(g,'Typeset equation',788,482,26,equation*until(b,'messy'),'left');
  type(g,'Flat text:  a  b',788,482,26,on(b,'messy'),'left',P.white,'mono');
  // Stacked glyphs and a true fraction rule expose the reading-order problem.
  // The source below spells the same expression with its grouping intact.
  type(g,'a',1199,391,30,equation);
  g.line([1172,443,1226,443],P.white,2,equation,false,true);
  type(g,'b',1199,495,30,equation);
  type(g,'Optional LaTeX source',788,605,35,latex,'left');
  type(g,'main.tex',789,672,26,latex,'left',P.white,'mono');
  type(g,'body.tex',1057,672,26,on(b,'multi'),'left',P.white,'mono');
  g.line([939,672,1027,672],P.green,2.5,on(b,'multi'),true,true);
  type(g,'\\frac{a}{b}',789,717,24,on(b,'equation'),'left',P.white,'mono');

  // Retrieval and rights have separate endpoints. Metadata can be permissive
  // even when the submitted paper has another license.
  const bulk=on(b,'bulk'), item=on(b,'item');
  g.glass([1393,189,308,126],P.blue,bundle*(.20+.80*bulk));
  type(g,'Official bulk',1547,228,31,bulk);
  type(g,'download',1547,278,30,bulk);
  g.line([1302,249,1374,249],P.blue,2.4,bulk,true,true);
  g.glass([1393,411,308,202],P.gold,bundle*(.20+.80*item));
  type(g,'Per-paper',1547,454,33,item);
  type(g,'license',1547,505,32,item);
  type(g,'Creative Commons',1547,569,26,on(b,'cc'));
  g.line([1302,445,1374,445],P.gold,2.4,item,true,true);
  type(g,'Permissive metadata',1547,686,26,on(b,'rights'));
  bracket(g,1393,1701,738,.28+.72*item);
  anchor(g,b,'300 万前沿论文三种载体 · ~3M Papers: Meta / PDF / LaTeX','papers','choice');
  anchor(g,b,'选 PDF 还是源码影响巨大 · PDF Parsing vs LaTeX Source','choice','bulk');
  anchor(g,b,'官方批量下载且许可清晰 · Bulk Access & Clear Licenses','bulk',undefined);
}

const flagged=new Set([17,42,60]);
export function permissionsPerItem(g:Stage,b:Clock) {
  const synth=on(b,'synthetic'), usable=on(b,'usable'), origin=on(b,'provenance');
  const crawl=on(b,'crawl'), books=on(b,'books'), inspect=on(b,'billions');
  const fair=on(b,'fair'), admission=on(b,'admission');
  const opening=on(b,'opening'), first=opening*until(b,'synthetic'), second=opening*until(b,'crawl');
  type(g,'Acquisition?',473,156,43,on(b,'acquisition')*until(b,'synthetic'));
  type(g,'Permission?',1335,156,43,on(b,'legality')*until(b,'crawl'));
  type(g,'Synthetic data',473,156,47,synth);
  type(g,'Crawled pages',1335,156,43,crawl*until(b,'billions'));
  type(g,'Billions of crawled pages',1335,156,46,inspect);
  type(g,'Common Crawl',1335,97,28,on(b,'common'));
  g.glass([220,211,515,96],P.purple,.32+.68*opening);
  type(g,'One submission',477,259,38,first);
  type(g,'Model output',477,259,39,synth);
  const chain:Point[]=[[477,307],[477,420]];
  g.path(chain,P.purple,3,.4+.6*synth,true);
  packet(g,chain,between(b,'synthetic','usable'),P.purple);
  g.glass([255,426,444,91],P.green,.20+.80*Math.max(first,usable));
  type(g,'Per-paper license',477,471,34,first);
  type(g,'Generally usable',477,471,38,usable);
  const originRoute:Point[]=[[477,517],[477,575],[310,575],[310,622]];
  g.path(originRoute,P.gold,2.6,.24+.76*origin,true,true);
  packet(g,originRoute,between(b,'provenance','seven'),P.gold);
  type(g,'Audit provenance',498,654,37,origin);
  type(g,'Act 7',498,713,32,on(b,'seven'),'center',P.gold);
  bracket(g,220,735,758,.42+.58*origin);

  // A small field of records is opened for inspection. Coral identifies
  // particular book copies; the illustration encodes no prevalence estimate.
  const x0=977,y0=216,dx=48,dy=39;
  for(let r=0;r<6;r++)for(let c=0;c<13;c++){
    const x=x0+c*dx,y=y0+r*dy,id=r*13+c;
    const flaggedBook=flagged.has(id), color=(c+r)%4===0?P.lightCyan:P.blue;
    block(g,[x,y,34,26],color,mix(.57,.98,crawl)*(flaggedBook?1-books:1));
    if(flaggedBook)block(g,[x,y,34,26],P.coral,books);
  }
  const zoom=on(b,'copyright'), scan=between(b,'crawl','books');
  const sx=mix(x0,x0+4*dx,scan),sy=mix(y0,y0+dy,scan);
  g.rect([sx-8,sy-8,50,42],P.gold,2.8,.29+.71*crawl,true);
  // Leave the array via its inter-column gutter, clear of the neighboring records.
  const gutter=x0+5*dx-7,leader:Point[]=[[gutter,y0+dy+5],[gutter,458],[1081,458],[1081,478]];
  g.path(leader,P.gold,2.2,zoom,true);
  type(g,'One license per item?',1325,529,35,on(b,'questions')*second);
  type(g,'Book copy',1081,517,31,zoom);
  type(g,'Everyday blog',1472,517,30,on(b,'blog'));
  fingerprint(g,1024,567,P.coral,zoom);
  fingerprint(g,1415,567,P.blue,on(b,'blog'));
  const no=on(b,'cannot')*until(b,'fair');
  type(g,'Impossible to manually audit every site',1325,674,34,no);
  type(g,'in a web crawl',1325,724,29,no);
  type(g,'Fair use',1085,683,32,fair);
  type(g,'Admission rules',1512,683,34,admission);
  type(g,'or',1291,683,27,admission);
  // Turn the inspection point around: the next candidate now stops at an
  // admission gate before it can enter the collection.
  const gate=on(b,'invert',30);
  g.path([[835,281],[860,281],[860,321]],P.gold,3,gate,true);
  g.path([[835,392],[860,392],[860,352]],P.gold,3,gate,true);
  bead(g,mix(779,847,between(b,'invert','admission')),337,8,P.cyan,gate);
  type(g,'Review',865,443,26,admission);
  bracket(g,941,1701,758,.28+.72*crawl);
  anchor(g,b,'合成数据可用但须溯源 · Synthetic Usable, Audit Later','usable','cannot');
  anchor(g,b,"巨型抓取难逐站排盗版 · Can't Audit Billions of Sites",'cannot','invert');
  anchor(g,b,'逼出更审慎的筛选与准入 · Leads to Careful Curation','invert',undefined);
}
