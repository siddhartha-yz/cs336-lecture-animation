import {Stage, Clock, P, on, before, between, mix, type, anchors, credit, bracket,
  lock, trace, leaf, type Ink} from './geometry';

function filterTool(g: Stage, i: number, x: number, y: number, color: Ink, a: number) {
  if (i===0) {
    type(g,'Aa',x,y,35,a,{role:'formula'});
  } else if (i===1) {
    g.rect([x-20,y-17,29,29],color,2,a,true);
    g.rect([x-9,y-8,29,29],color,2,a,true);
  } else if (i===2) {
    g.path([[x-21,y-14],[x,y-21],[x+21,y-14],[x+16,y+5],[x,y+21],
      [x-16,y+5],[x-21,y-14]],color,2.5,a,true);
  } else {
    g.line([x-20,y-8,x+20,y-8],color,2.6,a);
    g.line([x-20,y+10,x+20,y+10],color,2.6,a);
    g.dot(x+8,y-8,4.8,color,a);
    g.dot(x-7,y+10,4.8,color,a);
  }
}

export function massiveWeb(g: Stage, b: Clock) {
  const mixture = on(b,'mixture'), web = on(b,'web'), disclosed = on(b,'undisclosed');
  const rule = on(b,'threshold',45), control = on(b,'control',44);
  type(g,'Gopher',530,205,43,on(b,'gopher'));
  type(g,'2021',677,205,29,on(b,'year'),{role:'number'});
  g.glass([263,269,534,420],P.blue,.32+.68*mixture);
  type(g,'MassiveText',530,330,42,mixture);
  type(g,'Unreleased weights',530,429,33,on(b,'closed')*before(b,'paper'));
  type(g,'Chinchilla',530,532,29,on(b,'chinchilla')*before(b,'paper'));
  const bins: readonly [string,string,number,number][] = [
    ['MassiveWeb','mixture',290,189],['C4','c4',501,74],['Wikipedia','wiki',597,172],
  ];
  bins.forEach(([name,cue,x,w]) => {
    const a=on(b,cue);
    g.glass([x,389,w,67],P.blue,a);
    type(g,name,x+w/2,423,26,a);
  });
  g.glass([289,492,481,163],P.gloss,.18+.24*on(b,'books'));
  type(g,'Books',377,541,30,on(b,'books'));
  type(g,'News',525,541,30,on(b,'books'));
  type(g,'GitHub',676,541,30,on(b,'github'));
  lock(g,343,604,1.04,P.gloss,disclosed);
  type(g,'Source undisclosed',559,606,29,disclosed);

  type(g,'MassiveWeb',1321,205,43,web);
  trace(g,[[820,422],[874,422],[874,303],[951,303]],on(b,'web',63),P.blue,.56+.44*on(b,'filters'));
  const gates: readonly [string,string,Ink][] = [
    ['English','english',P.cyan],['Heavy deduplication','dedup',P.purple],
    ['SafeSearch','safe',P.green],['Manual rules','manual',P.lightCyan],
  ];
  gates.forEach(([name,cue,color],i) => {
    const y=267+i*102, a=on(b,cue,31);
    g.glass([983,y,673,73],color,.2+.8*a);
    g.line([1095,y+14,1095,y+59],color,1.5,.3+.7*a);
    filterTool(g,i,1038,y+36,color,.24+.76*a);
    type(g,name,1133,y+36,31,a,{align:'left'});
    if (i>0) {
      g.path([[952,y-66],[952,y+36],[965,y+36]],P.axis,1.5,.55,true);
      trace(g,[[952,y-66],[952,y+36],[965,y+36]],on(b,cue,34),color);
    }
    g.dot(952,y+36,5.5,color,.3+.7*a,true);
  });
  type(g,'Has a letter',1624,609,25,on(b,'letters'),{align:'right'});
  const left=985, width=670, cut=left+.8*width;
  type(g,'Words containing a letter',left,694,27,on(b,'manual'),{align:'left'});
  type(g,'≥80%',1655,694,32,rule,{role:'number',align:'right'});
  g.line([left,748,left+width,748],P.axis,2.3,.74,false,true);
  g.data([cut,738,width*.2,20],P.green,rule);
  g.line([mix(left,cut,rule),728,mix(left,cut,rule),768],P.white,2.2,rule,false,true);
  bracket(g,mix(263,cut,rule),mix(797,1655,rule),799,.5+.5*control);
  anchors(g,b,[
    ['documentation','Gopher 详录网页清洗规则 · Thorough MassiveWeb Docs'],
    ['threshold','至少 80% 的词须含字母 · ≥80% Alphabetic Words Rule'],
    ['control','偏爱透明可控的手工规则 · Manual Control Over Black-Box'],
  ]);
  credit(g,'Rae et al., 2021 · Gopher',on(b,'paper'));
}

export function textOnDisk(g: Stage, b: Clock) {
  const separate=on(b,'separate',55), stock=on(b,'warehouse',47), bytes=on(b,'volume',56);
  const read=on(b,'training',54), budget=on(b,'budget'), share=on(b,'share',68);
  const compare=on(b,'compare',53), both=between(b,'compare','distinct');
  type(g,'Gopher',960,113,45,on(b,'gopher')*before(b,'volume'));
  type(g,'MassiveText inventory',555,220,40,on(b,'storage'));
  type(g,'Gopher training read',1361,220,40,on(b,'reads'));
  // Drive bays express physical inventory. They deliberately have no token scale.
  g.glass([260,283,587,409],P.blue,.26+.74*stock);
  for (let i=0;i<4;i++) {
    const y=312+53*i;
    g.rect([291,y,524,33],P.lightCyan,1.7,.4+.6*stock,true);
    g.line([315,y+17,570,y+17],P.lightCyan,2.3,.34+.59*stock);
    g.line([600,y+17,682,y+17],P.lightCyan,2,.34+.59*stock);
    g.dot(782,y+16,4.5,P.cyan,.25+.75*bytes,true);
  }
  type(g,'10.5 TB',555,579,72,bytes,{role:'number'});
  type(g,'Curated text on disk',555,652,27,on(b,'warehouse'));

  g.glass([1073,283,587,409],P.gold,.19+.51*read);
  type(g,'300B tokens',1366,361,61,budget,{role:'number'});
  const x=1107, w=519, y=456;
  g.rect([x,y,w,48],P.gloss,1.8,.55+.45*read,true);
  if (share>0) g.data([x,y,w*.12*share,48],P.gold,share);
  const head=x+w*.12*share;
  g.line([head,y-15,head,y+64],P.white,2.4,share,false,true);
  type(g,'All available tokens',x+w,552,28,on(b,'share'),{align:'right'});
  type(g,'~12% read',1366,632,42,share,{role:'number'});
  type(g,'≠',960,484,72,separate,{role:'formula'});
  const shift=between(b,'training','budget');
  bracket(g,mix(mix(260,1073,shift),260,both),mix(847,1660,shift),745,.42+.58*on(b,'accounting'));
  type(g,'Storage inventory',553,811,30,compare);
  type(g,'≠',960,811,35,compare,{role:'formula'});
  type(g,'Actual training budget',1366,811,30,compare);
  g.line([x+w,438,x+w,520],P.gloss,2,on(b,'pool'),false,true);
  anchors(g,b,[
    ['volume','硬盘总库存达 10.5 TB · 10.5 TB Storage Warehouse'],
    ['budget','实际训练读入 3000 亿词元 · Trained on 300B (~12%)'],
    ['compare','区分库存体积与训练读量 · Inventory ≠ Read Budget'],
  ]);
}

export function whichWikipedia(g: Stage, b: Clock) {
  const wiki=on(b,'article'), stiff=between(b,'stiff','style'), how=on(b,'how',42);
  const taste=on(b,'taste'), force=on(b,'forcing');
  type(g,'LLaMA 1',960,104,49,on(b,'llama')*before(b,'how'));
  type(g,'2023',1132,104,29,on(b,'year')*before(b,'how'),{role:'number'});
  if (b.row.prompt) type(g,b.row.prompt,960,107,26,how,{role:'question',font:'serif'});
  type(g,'How did LLaMA 1 keep Wikipedia’s editorial taste without stiff encyclopedia style?',
    960,163,29,how,{role:'question'});

  leaf(g,259,260,402,369,P.blue,.39+.61*wiki);
  type(g,'Meta',460,326,38,on(b,'meta')*before(b,'report'));
  type(g,'Training recipe',460,326,33,on(b,'report')*before(b,'article'));
  type(g,'Wikipedia articles',460,326,34,wiki);
  const lineWidths=[240,183,211,144,230];
  lineWidths.forEach((w,i) => {
    const y=401+i*40;
    g.line([306,y,306+mix(w,284,stiff),y],P.lightCyan,2.8,.3+.7*wiki,false,true);
  });
  type(g,'Data sources',460,595,25,on(b,'recipe')*before(b,'article'));
  type(g,'Positive examples',460,595,25,wiki);
  type(g,'Too stylized & stiff',460,684,30,on(b,'stiff'));
  g.glass([789,382,308,151],P.blue,.32+.68*on(b,'ccnet'));
  type(g,'CCNet',943,432,44,on(b,'ccnet'));
  type(g,'Similarity score',943,493,25,on(b,'scoring')*before(b,'classifier'));
  type(g,'Quality classifier',943,493,25,on(b,'classifier'));
  trace(g,[[682,457],[759,457]],on(b,'similarity',44),P.blue);
  type(g,'Common Crawl',943,290,31,on(b,'crawl'));
  trace(g,[[943,326],[943,359]],on(b,'ccnet',28),P.lightCyan);

  const fork=[
    {y:344, label:'Editorial taste', cue:'taste'},
    {y:577, label:'Writing style', cue:'forcing'},
  ];
  for (const {y,label,cue} of fork) {
    const path: [number,number][]=[[1119,457],[1203,457],[1301,y],[1589,y]];
    g.path(path,P.gloss,2,.42,true,true);
    const u=on(b,cue,49);
    trace(g,path.slice(0,3),u,P.lightCyan,.87);
    type(g,label,1461,y-46,31,u);
  }
  type(g,'?',1587,460,100,how,{color:P.gold,role:'question'});
  bracket(g,mix(258,1288,how),mix(663,1657,how),219,.53+.42*on(b,'catch'));
  // The lower centre stays open for the compositor's post-speech timer at (960,831).
  anchors(g,b,[
    ['article','维基词条文风过于刻板 · Wiki Articles Too Stylized'],
    ['how','LLaMA 1 仍借用百科品位 · Keeping Editorial Quality'],
    ['forcing','如何取其眼光去其刻板？ · How Did LLaMA 1 Adapt It?'],
  ],753);
  g.dot(1590,344,5.5,P.lightCyan,taste,true);
  g.dot(1590,577,mix(4.5,7,on(b,'page')),P.lightCyan,force,true);
}
