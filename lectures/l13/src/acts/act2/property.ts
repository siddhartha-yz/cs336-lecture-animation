import {Clock,Stage,P,caliper,curve,ease,enter,before,ink,legend,mix,seed,through,tick,type Point} from './engraving';

export function colonnade(g:Stage,b:Clock) {
  const a=enter(b,'open'),ip=enter(b,'ip'),right=enter(b,'copyright',48);
  const hist=enter(b,'history'),purpose=enter(b,'purpose'),crest=200;
  // The portico is one piece: the four capitals carry the same triangular pediment.
  g.path([[200,250],[960,151],[1720,250],[200,250]],P.gold,3.4,a,true);
  g.path([[281,240],[960,161],[1639,240]],P.gold,1.4,a*.58,true);
  ink(g,'Intellectual Property',960,214,31,ip);
  g.data([200,255,1520,9],P.gold,.85*a);
  const columns=[
    {x:crest+26,label:'Patents',cue:'patent',color:P.blue},
    {x:crest+400,label:'Trademarks',cue:'trademark',color:P.purple},
    {x:crest+774,label:'Trade Secrets',cue:'secret',color:P.green},
    {x:crest+1148,label:'Copyright Law',cue:'copyright',color:P.gold},
  ];
  columns.forEach(({x,label,cue,color},i)=>{
    const named=enter(b,cue),strength=i===3?mix(.40,1,right):mix(.56+.38*named,.18,right);
    const body=a*strength;
    g.glass([x,278,346,73],color,body);
    ink(g,label,x+173,314,34,named);
    const sx=x+63, sw=220;
    g.glass([sx,357,sw,170],color,body);
    for(let j=0;j<7;j++){
      const fx=sx+19+j*28;
      g.line([fx,369,fx,515],color,5,body,false,true);
      if(i===3)g.line([fx,515,fx,mix(515,369,through(b,'copyright','text'))],P.gold,5,right);
      g.line([fx+4,369,fx+4,515],P.white,1,body*.57);
    }
    g.data([x+45,532,256,10],color,.86*body);
    g.glass([x+21,548,304,16],color,body);
  });
  g.line([200,575,1720,575],P.lightCyan,2.4,a,false,true);
  // The inscription first holds the crawl receipt; the same brass setting comes
  // to contain the legislative purpose once the historical axis has been drawn.
  const panel=[419,602,1082,75] as const;
  g.glass([...panel],P.gold,a);
  const receipt=before(b,'copy');
  for(const [i,[name,cue]] of [['robots.txt','robots'],['Rate limit','rate'],['Server load','server']].entries()){
    const cx=606+348*i,lit=enter(b,cue);
    ink(g,name,cx,639,31,a*receipt);
    tick(g,cx+112,639,P.green,a*lit*receipt);
  }
  ink(g,'A clean copy on disk',960,639,36,enter(b,'copy')*before(b,'question'));
  ink(g,'Can this copy train a language model?',960,639,37,enter(b,'question')*before(b,'purpose'));
  ink(g,'Incentivize Creation of Intellectual Goods',960,639,37,purpose);
  const scope=through(b,'ip','copyright');
  caliper(g,mix(205,1345,scope),1715,587,a*(1-hist),8);
  // Keep the scale in years. The two dates do not stand for statute durations.
  g.line([251,728,1669,728],P.axis,2,a,false,true);
  const receiptTrack=enter(b,'rules')*before(b,'history');
  const transfer=through(b,'server','disk'),sendX=mix(350,1430,transfer);
  g.line([350,728,sendX,728],P.lightCyan,2.8,receiptTrack);
  g.data([sendX-10,720,20,16],P.cyan,.88*receiptTrack);
  ink(g,'Web server',350,772,28,receiptTrack);
  ink(g,'Local copy',1397,772,28,enter(b,'disk')*before(b,'history'));
  g.line([1504,701,1504,751],P.gold,4,enter(b,'train')*before(b,'history'));
  const path=through(b,'history','act');
  g.line([350,728,mix(350,1560,path),728],P.gold,3.1,hist,false,true);
  for(const [x,year,act,cue,side] of [[350,'1709','Statute of Anne','anne',1],[1560,'1976','US Copyright Act','act',-1]] as const){
    const show=enter(b,cue);
    seed(g,x,728,7,P.gold,show);
    ink(g,year,x,772,38,show,P.white,'center','number');
    ink(g,act,x+side*79,772,29,show,P.white,side===1?'left':'right');
  }
  // At the point of the timeline, the bracket embraces the two statutes.
  caliper(g,350,mix(350,1560,through(b,'anne','us')),696,hist,10);
  g.rect([419,602,1082,75],P.gold,2.4,enter(b,'creation'));
  legend(g,b,[['open','合礼抓回仍须过版权关 · Polite Crawl Still Faces Law'],['copyright','版权领衔文本知识产权 · Copyright Leads IP for Text'],['purpose','根本宗旨激励智力创作 · Incentivize Intellectual Goods']],960,88);
}

export function boundaries(g:Stage,b:Clock) {
  const a=enter(b,'open'),facts=enter(b,'raw'),sorted=through(b,'list','arrange');
  const idea=enter(b,'idea'),code=enter(b,'code'),second=enter(b,'second');
  // A directory has physically indexed leaves. Facing cuts compare the record
  // order above each rule with the author's choices below it.
  g.glass([210,187,699,249],P.blue,a);
  g.path([[221,437],[221,446],[897,446]],P.blue,1.8,a,true);
  ink(g,'Written entries',557,228,36,a*before(b,'list'));
  ink(g,'Alphabetical Phone Book',557,228,36,enter(b,'list'));
  ink(g,'Partition',1360,228,36,a*before(b,'second'));
  ink(g,'Abstract idea',1360,228,36,second*before(b,'quick'));
  ink(g,'Quicksort Algorithm',1360,228,36,enter(b,'quick'));
  // Only the order of the records matters. Mask the telephone fields rather
  // than use an actual subscriber's number or ascribe a number to a source.
  const listings=['Archive','Clinic','Library'];
  listings.forEach((name,i)=>{
    const y=290+i*54;
    ink(g,name[0],268,y,25,a);
    ink(g,name,335,y,28,a,P.white,'left');
    ink(g,'•••–••••',837,y,24,a,P.white,'right','sample');
  });
  g.line([303,265,303,415],P.lightCyan,1.6,a);
  g.line([637,265,637,415],P.lightCyan,1.6,a);
  const tabY=mix(290,398,sorted);
  g.data([212,tabY-13,10,26],P.gold,.86*facts);
  ink(g,'pivot p',1360,283,27,second);
  const px=[1160,1360,1560];
  px.forEach((x,i)=>{
    const y=377,lit=enter(b,'quick');
    g.path([[1360,316],[1360,328],[x,348]],P.lightCyan,2.2,a*mix(.62,1,idea),true);
    g.glass([x-67,y-25,134,60],i===1?P.gold:P.blue,a*mix(.62,1,lit));
    ink(g,['A','M','Z'][i],x,y+5,26,a*before(b,'second'));
    g.tex(['x < p', 'x = p', 'x > p'][i], x, y + 5, 26, 'formula', {color: P.white, a: second});
  });
  for(const [l,r] of [[210,909],[1011,1710]]){
    g.line([l,475,mix(l,r,enter(b,'boundary',48)),475],P.coral,3.8,a,false,true);
    g.line([l,466,l,484],P.coral,2.6,a);
    g.line([r,466,r,484],P.coral,2.6,a);
  }
  // Selection by subject is an arrangement of entries, unlike an A–Z listing.
  const sel=enter(b,'arrange');
  g.glass([210,514,699,213],P.green,a*mix(.48,1,facts));
  const unfiled=a*before(b,'arrange');
  ink(g,'Entries to arrange',557,556,35,unfiled);
  listings.forEach((name,i)=>{
    const x=329+i*227;
    g.glass([x-92,625,184,70],i===1?P.green:P.purple,unfiled);
    ink(g,name,x,660,26,unfiled);
  });
  ink(g,'Creative Arrangement',557,556,36,sel);
  // The same entries can be selected and given a reading order instead.
  for(const [i,[theme,entries,c]] of [['Reading','Library → Archive',P.purple],['Health','Clinic',P.green]].entries()){
    const x=392+334*i;
    ink(g,theme,x,623,29,sel);
    ink(g,entries,x,682,26,sel);
    g.path([[x-135,654],[x-146,654],[x-146,696],[x-135,696]],c,2.2,sel,true);
  }
  g.glass([1011,514,699,213],P.green,a*mix(.46,1,second));
  ink(g,'Concrete expression',1360,556,33,enter(b,'expression')*before(b,'code'));
  ink(g,'Your Specific Written Code',1360,556,33,code);
  const original=before(b,'rewrite'),again=enter(b,'rewrite');
  ink(g,'lo = [x for x in xs if x < p]',1054,622,28,enter(b,'quick')*original,P.white,'left','sample');
  ink(g,'hi = [x for x in xs if x > p]',1054,675,28,enter(b,'quick')*original,P.white,'left','sample');
  // A worked partition precedes the source file: M is the pivot. The input
  // records M, Z, A move to the equal, greater and smaller slots respectively.
  const notation=a*before(b,'expression');
  g.tex('p = M', 1360, 553, 27, 'formula', {color: P.white, a: notation});
  for(const [i,[letter,slot,color]] of ([['M',1,P.gold],['Z',2,P.green],['A',0,P.cyan]] as const).entries()){
    const y=598+i*42,dest=598+slot*42,travel=through(b,'list','lacks');
    ink(g,letter,1059,y,25,notation);
    ink(g,letter,1662,dest,25,notation);
    const at=(t:number):Point=>[mix(1100,1621,t),mix(y,dest,ease(t))];
    curve(g,at,color,1.9,notation*.72);
    seed(g,...at(travel),6,color,notation);
  }
  ink(g,'lo = list(filter(lambda x: x < p, xs))',1054,622,25,again,P.white,'left','sample');
  ink(g,'hi = list(filter(lambda x: x > p, xs))',1054,675,25,again,P.white,'left','sample');
  const side=through(b,'second','expression');
  caliper(g,mix(210,1011,side),mix(909,1710,side),752,a);
  ink(g,'Raw facts',555,141,30,enter(b,'facts')*before(b,'lacks'));
  ink(g,'Raw facts: no copyright',555,141,30,enter(b,'lacks'));
  ink(g,'Abstract idea: free to implement',1360,141,29,idea);
  legend(g,b,[['raw','纯粹事实汇编不受保护 · Raw Facts Not Copyrightable'],['expression','保护具体表达不垄断思想 · Expression, Not the Idea'],['code','快排思想开放代码受保护 · Algorithm Free, Code Protected']]);
}

function shield(g:Stage,x:number,y:number,show:number) {
  g.path([[x-56,y-47],[x,y-61],[x+56,y-47],[x+53,y+5],[x+36,y+35],[x,y+58],[x-36,y+35],[x-53,y+5],[x-56,y-47]],P.green,4,show,true);
  ink(g,'©',x,y-3,49,show);
}
export function fixation(g:Stage,b:Clock) {
  const a=enter(b,'open'),reform=enter(b,'reform'),fixed=enter(b,'fixed'),patent=enter(b,'patents');
  // An application advances through separate filing and examination slots.
  g.glass([210,208,602,402],P.purple,a);
  ink(g,'Publication formalities',511,260,39,a*before(b,'patents'));
  ink(g,'Patent',511,260,48,patent);
  const rows=[['Application','hoops'],['Filing fees','cost'],['Examination','lengthy']];
  rows.forEach(([label,cue],i)=>{
    const y=343+i*86,q=enter(b,cue,48);
    ink(g,['Publication','Formalities','Protection'][i],244,y,29,a*before(b,'patents'),P.white,'left');
    ink(g,label,244,y,30,patent,P.white,'left');
    g.rect([464,y+12,303,16],P.purple,1.8,a,true);
    g.data([469,y+16,Math.max(1,(i===0?233:i===1?266:287)*q),8],i===1?P.gold:P.purple,.87*a*q);
    if(i>0)ink(g,i===1?'Thousands of dollars':'Lengthy filings',615,y-22,23,q);
  });
  g.glass([900,208,808,402],P.blue,a);
  ink(g,'1976 Act',947,264,42,reform,P.white,'left');
  ink(g,'Copyright',1667,264,44,a,P.white,'right');
  g.line([944,315,1664,315],P.lightCyan,1.7,a);
  const editor=enter(b,'original');
  ink(g,'Written work',944,360,28,a*before(b,'fixed'),P.white,'left');
  ink(g,'Tangible medium',944,360,28,fixed*before(b,'site'),P.white,'left');
  ink(g,'personal website',944,360,28,enter(b,'site'),P.white,'left');
  g.glass([944,402,503,80],P.cyan,a);
  ink(g,'<p> … </p>',978,441,29,editor*before(b,'type'),P.white,'left','sample');
  const written=through(b,'type','site');
  g.text('<p>My first post.</p>',978,441,29,'sample',{a:editor,rise:written,font:'mono',align:'left'});
  shield(g,1575,437,a*mix(.26,1,fixed));
  const typing=through(b,'type','site');
  ['W','R','I','T','E'].forEach((c,i)=>{
    const x=945+i*87,q=ease(1-Math.abs(typing*5-i-.5)*1.8)*enter(b,'type')*before(b,'site');
    g.glass([x,516+4*q,67,57],P.blue,a);ink(g,c,x+33.5,544.5+4*q,23,a);
    g.data([x+6,583,55,4],P.gold,.86*q);
  });
  ink(g,'Automatic on Fixation!',1302,156,39,enter(b,'auto'));
  const side=enter(b,'lowered',62);
  caliper(g,mix(210,900,side),mix(811,1708,side),636,a);
  // Only litigation branches to the registration fee; the ownership shield is upstream.
  const fee=enter(b,'fee'),file=enter(b,'suit'),old=before(b,'fee');
  g.glass([210,676,487,76],P.gold,a);
  ink(g,'Publication',453,714,34,enter(b,'publish')*before(b,'reform'));
  ink(g,'Fixed expression',453,714,34,reform*old);
  ink(g,'Copyright',1138,715,34,a*old,P.white,'left');
  ink(g,'$65',297,714,41,fee,P.white,'center','number');
  ink(g,'Registration Fee',387,714,30,fee,P.white,'left');
  g.line([725,715,1091,715],P.gold,2.8,a*mix(.39,1,fee),true,true);
  const angle=through(b,'reform','lowered')*Math.PI/2;
  g.line([1020,683,1020+59*Math.sin(angle),683+59*Math.cos(angle)],P.lightCyan,4,a*old,false,true);
  seed(g,1020,683,5,P.lightCyan,a*old);
  ink(g,'Federal court',1138,715,33,fee,P.white,'left');
  ink(g,'Only to sue',1689,715,29,file,P.white,'right');
  legend(g,b,[['auto','作品一经固定自动获权 · Automatic Upon Fixation'],['zero','无需花重金登记或申请 · Zero Filing Needed to Own'],['fee','起诉时仅须 $65 登记 · $65 Filing Only to Sue']]);
  tick(g,1658,570,P.green,patent*enter(b,'instantly'),19);
}

export function domain(g:Stage,b:Clock) {
  const a=enter(b,'open'),old=enter(b,'domain'),web=enter(b,'modern'),balance=enter(b,'balance');
  // Publication cohorts share an observation date. Travel LEFT to see a work
  // old enough to have crossed its own expiry; the axis has no universal term in years.
  const edge=953;
  g.line([205,523,1708,523],P.white,2.4,a,true,true);
  for(let i=0;i<31;i++){
    const x=228+i*48.2,h=i%5===0?12:6;
    g.line([x,524,x,524+h],P.white,1.5,a*.77);
  }
  g.path([[229,493],[229,466],[edge,466]],P.green,2.4,a*.86,true);
  g.path([[edge,466],[1680,466],[1680,493]],P.orange,2.4,a*.90,true);
  g.data([229,477,edge-239,16],P.green,.88*old);
  g.data([edge+10,477,717,16],P.orange,.88*web);
  const green=a*mix(.62,1,old),orange=a*mix(.65,1,web);
  // Two facing leaves share a sewn gutter. They are a book, not a generic page icon.
  for(const side of [-1,1]){
    const cx=554,inside=cx+side*13,outer=cx+side*279;
    curve(g,u=>[mix(inside,outer,u),351-33*Math.sin(Math.PI*u)-25*u],P.green,3,green);
    curve(g,u=>[mix(inside,outer,u),430-33*Math.sin(Math.PI*u)-25*u],P.green,3,green);
    g.line([outer,327,outer,405],P.green,3,green,false,true);
    for(let j=1;j<=3;j++)curve(g,u=>[mix(inside,outer,u),430+j*5-33*Math.sin(Math.PI*u)-25*u],P.green,1.45,green*.83);
  }
  g.line([554,351,554,444],P.green,2,a);
  ink(g,'William',405,351,23,enter(b,'classic'));
  ink(g,'Shakespeare',701,351,23,enter(b,'classic'));
  ink(g,'Classic literature',554,276,34,enter(b,'classic'));
  ink(g,'Public Domain',554,203,45,a);
  // An HTTP article is fixed on publication. The colored edge runs across an
  // entire series of modern pages, while only the front page carries type.
  for(let i=0;i<4;i++){
    const x=1134+i*17,y=281-i*16;
    if(i===3)g.glass([x,y,416,172],P.orange,orange);
    else g.path([[x+12,y],[x,y],[x,y+172],[x+416,y+172],[x+416,y+159]],P.orange,2,orange,true);
  }
  ink(g,'<article>',1232,288,32,a,P.white,'left','sample');
  ink(g,'Modern Web',1232,353,37,a,P.white,'left');
  ink(g,'Copyrighted by Default',1389,176,33,enter(b,'default'));
  g.line([edge,420,edge,590],P.gold,3.1,a,false,true);
  ink(g,'Expiry',edge,377,31,a);
  const u=through(b,'term','expiry'),cx=mix(1603,edge-120,u);
  seed(g,cx,523,10,P.gold,a*balance);
  caliper(g,mix(1603,edge,through(b,'term','decades')),1680,569,a);
  const terms=before(b,'expiry');
  for(const [i,[s,cue]] of [['Authorship','author'],['Publication era','era'],['Work type','type']].entries()){
    ink(g,s,375+i*585,679,32,enter(b,cue)*terms);
  }
  const title=enter(b,'term')*terms;
  ink(g,'Statutory term',1324,613,30,title);
  const early=before(b,'term');
  ink(g,'Creator incentives',556,677,32,enter(b,'creator')*early);
  ink(g,'Public benefit',1370,677,32,enter(b,'public')*early);
  const grant=enter(b,'expiry');
  for(const [i,[s,cue]] of [['Copy','copy'],['Redistribute','share'],['Train','train']].entries()){
    const x=220+i*218,lit=enter(b,cue);
    g.glass([x,638,191,70],P.green,grant*mix(.42,1,lit));
    ink(g,s,x+95.5,673,26,grant);
  }
  ink(g,'Work protected on publication',1370,677,32,web);
  // Baseline of the opposing rights: one duration, two sets of interests.
  g.line([210,728,1707,728],P.axis,1.6,a,false,true);
  legend(g,b,[['balance','平衡创作激励与公共利益 · Balancing Creators & Public'],['expiry','法定期满步入公有领域 · Expiration → Public Domain'],['modern','当代网页默认全受保护 · Modern Web Copyrighted']]);
}
