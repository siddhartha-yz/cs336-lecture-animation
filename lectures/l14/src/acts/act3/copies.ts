import {Stage, Clock, P, mix, on, phase, text, anchor, page, lines, tag, tile, packet} from './ink';

export function mirrors(g: Stage, b: Clock) {
  const mirror = on(b,'mirrors'), copies = on(b,'bytes'), fork = on(b,'fork');
  anchor(g,'语料库中的精确副本 · Exact Dupes Abound',960,169,42);
  anchor(g,'多址同稿 · Mirrors Host Exact Copies',570,708);
  anchor(g,'派生仓库约 99% 未改 · Forks Clone ~99% of Files',1352,708,29);
  tag(g,'Project Gutenberg Mirrors',572,244,545,P.blue,1,33,66);
  tag(g,'GitHub Repo Fork',1362,244,384,P.blue,mix(.68,1,fork),33,66);
  for (let i=0;i<5;i++) {
    const y=323+i*73, a=mix(.48,1,phase(b,'mirrors',i*11,40));
    tag(g,'URL '+(i+1),315,y,172,P.blue,a,27,46);
    g.path([[402,y],[459,y],[552,470],[636,470]],P.blue,2.4,a);
    packet(g,[459,y],[552,470],b.frame+i*22,119,P.lightCyan,mirror);
  }
  page(g,646,342,199,254,P.lightCyan);
  text(g,'TEXT',745,407,37,P.white);
  lines(g,677,462,139,22,[.94,.73,.89,.61],P.lightCyan,mix(.50,1,copies));
  g.line([958,296,958,649],P.axis,2);
  // The same directory is copied byte for byte, except the edited entries.
  g.rect([1090,313,544,335],P.blue,2,.82,true);
  for (let r=0;r<10;r++) for (let c=0;c<10;c++) {
    const x=1124+c*53, y=337+r*32, changed=(r===2 && c===7)||(r===7 && c===4);
    tile(g,x,y,41,19,P.blue,mix(.38,.98,fork));
    if (changed) tile(g,x,y,41,19,P.orange,on(b,'edit'));
  }
}

export function passages(g: Stage, b: Clock) {
  const license=on(b,'license'), comma=on(b,'comma'), swap=on(b,'swap',58);
  const centers=[463,960,1457];
  ['MIT License','LM1B','Ad Template'].forEach((s,i)=>tag(g,s,centers[i],224,346,[P.lightCyan,P.coral,P.gold][i],1,38,69));
  for(let i=0;i<2;i++){
    const x=271+176*i, y=305+i*74;
    page(g,x,y,195,249,P.lightCyan);
    lines(g,x+23,y+51,142,17,i?[.64,.9,.73]:[.93,.52,.8],P.gloss);
    g.glass([x+16,y+124,162,57],P.blue,mix(.44,1,license));
    text(g,'MIT License',x+97,y+153,22,P.white,mix(.62,1,license));
    lines(g,x+23,y+206,143,14,[.8,.64],P.gloss);
  }
  for(let i=0;i<2;i++){
    const y=361+i*157;
    g.glass([756,y-45,408,90],P.blue);
    // Identical word runs on either side leave just the punctuation position exposed.
    lines(g,783,y,143,1,[1],P.lightCyan);
    lines(g,983,y,133,1,[1],P.lightCyan);
    if(i) text(g,',',955,y-8,67,P.coral,comma);
    g.rect([933,y-31,42,62],P.coral,2,comma);
    g.glass([1250,y-45,415,90],P.gold);
    lines(g,1274,y,86,1,[1],P.gloss);
    lines(g,1554,y,84,1,[1],P.gloss);
    text(g,'Canada',1457,y,34,P.gold,i?1-swap:1);
    if(i) text(g,'USA',1457,y,34,P.gold,swap);
  }
  text(g,'≠',960,440,48,P.coral,comma,'formula');
  g.line([1457,413,1457,458],P.gold,2.8,swap,true);
  anchor(g,'跨页复用',463,672,24);
  text(g,'Shared Licenses & Footers',463,706,22,P.gloss);
  anchor(g,'1 个逗号破坏相等',960,672,24);
  text(g,'A Comma Breaks Equality',960,706,22,P.gloss);
  anchor(g,'模板换国名',1457,672,24);
  text(g,'Ad Templates Swap Entities',1457,706,22,P.gloss);
  text(g,'Whole-page equality misses these copies',960,777,32,P.coral,on(b,'miss'));
}

export function audit(g: Stage,b: Clock) {
  const blurb=on(b,'blurb'), count=on(b,'count',99), inspect=on(b,'weird');
  anchor(g,'防毒面具页的婚礼文案 · Bizarre Gas-Mask Blurb',665,201,33);
  page(g,265,262,800,242,P.blue);
  text(g,'C4  /  Product listing',579,318,31,P.lightCyan);
  g.line([308,353,1012,353],P.axis,2);
  text(g,'Gas mask',462,424,43);
  g.glass([648,384,358,80],P.gold,mix(.56,1,blurb));
  text(g,'Wedding-party copy',827,424,33,P.gold,mix(.62,1,blurb));
  g.line([660,505,660,555],P.blue,3,1,true);
  g.glass([345,563,634,131],P.orange,mix(.66,1,count));
  const total=Math.round(61036*count);
  text(g,total.toLocaleString('en-US'),662,629,105,P.orange,on(b,'count',22),'number');
  anchor(g,'C4 中的出现次数 · Occurrences in C4',665,734,35);
  // A loupe isolates a single record from the repeated corpus.
  const cx=1392, cy=370;
  const rim=Array.from({length:61},(_,i):[number,number]=>[
    cx+109*Math.cos(i*Math.PI/30), cy+109*Math.sin(i*Math.PI/30)]);
  g.path(rim,P.lightCyan,6,1,true);
  g.line([1470,448,1568,546],P.blue,15,1,false,true);
  page(g,1347,308,90,122,P.gold);
  lines(g,1362,352,56,15,[1,.78,.85],P.white);
  text(g,'The Real Web Is Weird',1398,618,41,P.gold,mix(.42,1,inspect));
  anchor(g,'抽检真实语料 · Always Inspect Real Data',1398,712,31);
  text(g,'Lee et al., 2021 · C4 Audit',1560,807,18,P.gloss,1,'source');
}
