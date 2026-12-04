import {Clock,Stage,P,before,book,caliper,enter,ink,legend,mix,pulse,seed,through} from './engraving';

export function indexQuestion(g:Stage,b:Clock) {
  const a=enter(b,'open'),scan=enter(b,'scan'),full=enter(b,'search'),tiny=enter(b,'snippets');
  const booksX=214, base=502;
  // The page masks below are a worked query, not quotations attributed to a
  // litigant. Shelf → concordance → two short contexts is a lossy public view.
  ink(g,'Google Books',booksX,176,45,enter(b,'google'),P.white,'left');
  ink(g,'Authors Guild v. Google',1698,188,35,enter(b,'guild'),P.white,'right');
  // The uprights really carry the scanner head and the cradle beneath the
  // shelf. The volumes spread into that cradle at the digitization cue.
  const spread=through(b,'scale','case');
  g.path([[196,679],[196,225],[619,225],[619,376]],P.blue,2.6,a,true);
  g.path([[196,677],[196,695],[622,695],[622,529]],P.blue,2.6,a,true);
  for(let i=0;i<11;i++){
    const h=[171,143,193,156,199,165,182,138,202,153,184][i];
    const x=mix(243+i*29.2,booksX+i*34.5,spread),c=[P.blue,P.green,P.purple][i%3];
    book(g,x,base,28,h,c,a*mix(.72,1,scan));
  }
  g.data([206,507,402,11],P.blue,.88*a);
  ink(g,'Copyrighted books',407,567,32,a);
  const beam=through(b,'scan','permission'),bx=mix(218,587,beam);
  g.data([bx-13,226,26,22],P.cyan,.86*a);
  g.line([bx,249,bx,268],P.lightCyan,2.2,a);
  g.line([bx,280,bx,494],P.gold,3,scan*before(b,'search'),false,true);
  caliper(g,209,612,613,a);
  const count=enter(b,'millions');
  ink(g,'Millions of volumes',407,659,29,count);
  const indexX=738,indexW=444;
  g.glass([indexX,270,indexW,262],P.blue,a);
  ink(g,'Four fair use factors',960,318,30,enter(b,'balance')*before(b,'case'));
  ink(g,'Google Books case',960,318,33,enter(b,'case')*before(b,'search'));
  ink(g,'11 years of litigation',960,436,30,enter(b,'years')*before(b,'search'));
  ink(g,'Full-Text Search Index',960,318,33,full);
  g.line([777,364,1143,364],P.lightCyan,1.8,a);
  ink(g,'river',791,419,28,full,P.white,'left','sample');
  ink(g,'A, C',1129,419,28,full,P.white,'right','sample');
  ink(g,'bridge',791,480,28,full,P.white,'left','sample');
  ink(g,'B',1129,480,28,full,P.white,'right','sample');
  for(const [x1,x2,cue,on] of [[623,718,'scan',scan],[1202,1287,'snippets',tiny]] as const){
    g.line([x1,400,x2,400],P.lightCyan,2.8,a,true,true);
    pulse(g,b,cue,96,0,u=>[mix(x1,x2,u),400],P.gold,on*before(b,'why',42));
  }
  // The screen is physically shallower than the book case: only contexts
  // around the hit cross the second port; the remaining text stays behind.
  g.glass([1307,270,403,262],P.green,a);
  ink(g,'Reader’s view',1508,318,32,a*before(b,'snippets'));
  ink(g,'Tiny Search Snippets',1508,318,31,tiny);
  g.line([1344,364,1673,364],P.green,1.8,a);
  ink(g,'… along the river …',1508,419,27,tiny);
  ink(g,'… across the river …',1508,480,27,enter(b,'returned'));
  g.path([[1465,532],[1465,555],[1552,555],[1552,532]],P.green,2,a,true);
  g.line([1418,561,1599,561],P.green,2.7,a);
  ink(g,'No full chapters',1508,630,30,enter(b,'chapter'));
  ink(g,'Mass copying',960,615,33,enter(b,'sued')*before(b,'why'));
  const ask=enter(b,'why');
  ink(g,'?',960,629,89,ask,P.gold,'center','question');
  ink(g,'Why did courts treat search indexing differently from republishing?',960,737,35,ask,P.white,'center','question');
  const compare=enter(b,'index'),right=through(b,'index','reprint');
  caliper(g,mix(indexX,1307,right),mix(indexX+indexW,1710,right),mix(554,592,right),compare,7);
  legend(g,b,[['scan','谷歌扫描百万版权图书 · Google Scans Millions of Books'],['search','后台建索引前台仅显片段 · Index Backend, Tiny Snippets'],['why','法院为何区别于盗版传播？ · Why Not a Book Substitute?']],960,94);
  // The compositor freezes this pose, then adds the sole timer at (960,831).
}

function beamPan(g:Stage,x:number,y:number,c:typeof P.green|typeof P.coral,a:number) {
  g.path([[x-121,y+107],[x,y],[x+121,y+107]],c,2.2,a,true);
  g.path([[x-135,y+107],[x-110,y+140],[x+110,y+140],[x+135,y+107]],c,2.9,a,true);
  g.glass([x-128,y+105,256,10],c,a);
}
export function searchVerdict(g:Stage,b:Clock) {
  const a=enter(b,'open'),tool=enter(b,'transform',56),result=enter(b,'verdict',66);
  const years=enter(b,'years'),labs=enter(b,'labs'),x=603,y=290;
  // Left pan goes down as the court recognizes the different purpose.
  const drop=25*tool+11*result;
  g.path([[x-63,546],[x,307],[x+63,546],[x-63,546]],P.gold,2.8,a,true);
  g.glass([479,548,248,24],P.gold,a);
  g.line([333,y+drop,873,y-drop],P.lightCyan,4.5,a,false,true);
  seed(g,x,y,10,P.gold,a);
  beamPan(g,333,y+drop,P.green,a);
  beamPan(g,873,y-drop,P.coral,a*.87);
  g.data([299,y+drop+84,68,18],P.green,.89*tool);
  ink(g,'Search tool',333,494+drop,32,a);
  ink(g,'Book sales',873,494-drop,32,a);
  ink(g,'Transformative use',603,171,42,tool);
  const noMarket=enter(b,'market');
  caliper(g,205,1009,605,a);
  ink(g,'No Market Substitute',606,643,32,noMarket);
  // Trace the same search result as the question. It becomes evidence cited
  // by a lab, with a dotted link to distinguish its argument from the judgment.
  const l=1105,r=1708;
  g.glass([l,216,r-l,323],P.blue,a);
  const example=before(b,'labs');
  ink(g,'Search result',l+38,272,35,enter(b,'search')*example,P.white,'left');
  ink(g,'“river”',l+38,359,39,enter(b,'verify')*example,P.white,'left');
  ink(g,'… along the river …',r-38,445,32,enter(b,'phrase')*example,P.white,'right');
  const snippet=enter(b,'tiny')*example;
  caliper(g,1331,1670,497,snippet);
  // A lookup locates one phrase. The full book stays behind the read boundary.
  g.line([l+42,482,l+42+129*enter(b,'whole'),482],P.coral,3,enter(b,'whole')*example);
  g.line([l+171,467,l+171,497],P.coral,3,enter(b,'whole')*example);
  g.line([l+41,320,r-41,320],P.lightCyan,1.8,a);
  ink(g,'AI labs’ training argument',l+38,272,33,labs,P.white,'left');
  ink(g,'Statistical learning of world patterns',(l+r)/2,378,30,labs);
  ink(g,'≠  Re-hosting books',(l+r)/2,465,33,enter(b,'rehost'));
  g.path([[1028,399],[1068,399],[1068,368],[1094,368]],P.gold,2.4,enter(b,'precedent'),true,true);
  g.line([l+40,579,r-40,579],P.cyan,2.5,labs,false,true,true);
  const p=through(b,'training','patterns');
  seed(g,mix(l+40,r-40,p),579,7,P.gold,labs);
  // Mark filing, district judgment, appeal and denied review on the same year scale.
  const origin=256,end=1655,yearX=(year:number)=>origin+(year-2005)*(end-origin)/11;
  g.line([205,720,1710,720],P.axis,2.2,a,false,true);
  g.line([origin,720,mix(origin,end,through(b,'years','verdict')),720],P.gold,3,years,false,true);
  for(const [year,label,yLabel] of [[2005,'Filed',771],[2013,'District court',771],[2015,'2d Cir.',669],[2016,'Review denied',771]] as const){
    const xx=yearX(year);
    g.line([xx,706,xx,734],P.white,2.2,years,false,true);
    ink(g,String(year),xx,year===2015?764:673,27,years,P.white,'center','number');
    ink(g,label,xx,yLabel,24,years);
  }
  ink(g,'11 years',785,765,36,years,P.gold,'center','number');
  ink(g,'Authors Guild v. Google, 2d Cir. 2015',1708,845,18,enter(b,'circuit'),P.white,'right','source');
  legend(g,b,[['open','转换检索工具非市场替代 · Transformative, Not Substitute'],['years','11 年诉讼终裁合理使用 · 11-Year Fair Use Precedent'],['labs','成为大模型训练重要援引 · Key Precedent for AI Labs']],960,92);
}
