import {P, type Scene, type Stage, binding, brackets, ease, ink, lit, mix, on, read, span, term, travel} from './marks';

// Real title fragment from Gao et al. The HTML tags identify the operation on the
// text, without claiming this particular page was a member of RefinedWeb.
const titleWords=['The','Pile:','An','800GB','Dataset','of','Diverse','Text'];
const starts=[417,525,638,736,904,1099,1189,1388];
const ends=[489,611,705,864,1054,1150,1352,1483];

export const refined: Scene = (g,b) => {
  const extract=on(b,'tool',62), hash=read(b,'five'), count=on(b,'whole',69);
  const raw=1-on(b,'tool',24,-39), textA=1-.8*count;
  term(g,'网页语料','RefinedWeb',256,141,37);
  g.glass([255,207,1410,273],P.blue,textA);
  ink(g,'raw HTML',300,271,36,P.white,1-on(b,'tool',23,-25),'left',true);
  ink(g,'Trafilatura',300,271,36,P.white,on(b,'tool',36,12)*(1-.82*on(b,'hash'))*textA,'left');
  ink(g,'MinHash',1621,271,38,P.white,on(b,'hash')*textA,'right');
  ink(g,'<h1>',294,376,31,P.white,raw,'left',true);
  ink(g,'</h1>',1526,376,29,P.white,raw,'left',true);
  titleWords.forEach((word,i)=>{
    const x=starts[i]-54*extract;
    ink(g,word,x,376,39,P.white,textA,'left');
  });
  const pos=travel(b,'five','narrow');
  // Sliding by the actual left and right word edges keeps exactly five words in
  // the reading window at each aligned stop, including the final one.
  const u=3*pos;
  const offsets=[ease(u),ease(u-1),ease(u-2)];
  let x=starts[0], end=ends[4];
  offsets.forEach((t,i)=>{
    x+=(starts[i+1]-starts[i])*t;
    end+=(ends[i+5]-ends[i+4])*t;
  });
  const left=x-54*extract-15,right=end-54*extract+15;
  span(g,left,right,334,-13,hash*textA);
  span(g,left,right,418,13,hash*textA);
  ink(g,'5-gram',1616,534,35,P.gold,hash*(1-count),'right');
  term(g,'题名节选','Title excerpt',262,534,26,1-count);
  const aside=travel(b,'specialty','alone'), specialty=1-aside;
  ['arXiv','Books','Stack Exchange'].forEach((name,i)=>{
    const x=331+430*i, y=mix(682,744,aside);
    g.glass([x,y-39,390,78],P.blue,.62*specialty);
    ink(g,name,x+195,y,35,P.white,specialty);
  });
  const rawFocus=on(b,'alone',35)*(1-on(b,'extract',26));
  brackets(g,[237,190,1446,307],rawFocus);
  const rules=on(b,'rules')*(1-on(b,'learned',33,-25));
  span(g,263,995,619,17,rules,P.blue);
  ink(g,'Gopher rules',263,696,43,P.white,rules,'left');
  ink(g,'MinHash',995,696,43,P.white,rules*on(b,'hash'),'right');
  const avoided=on(b,'learned')*(1-on(b,'whole',24,-27));
  g.rect([323,627,654,96],P.coral,2,avoided,true,true);
  ink(g,'learned quality filter',650,676,39,P.white,avoided);
  g.line([986,624,1039,728],P.coral,3,avoided);

  const x0=260, width=1350, railY=652, released=read(b,'released');
  const downloading=on(b,'download',25)*(1-on(b,'experiment',29));
  ink(g,'5T tokens',x0+width,577,52,P.cyan,read(b,'full'),'right');
  g.rect([x0,railY,width,46],P.cyan,2,count,true);
  g.data([x0,railY,width,46],P.cyan,.86*read(b,'full')*lit(1-downloading));
  const subset=on(b,'released',44);
  if(subset>0)g.data([x0,railY,width*(600/5000)*subset,46],P.green,.86);
  span(g,x0,x0+width*(600/5000),714,16,released);
  ink(g,'≈600B',x0+width*.06,777,43,P.gold,released);
  term(g,'公开部分','Released subset',x0+212,778,28,released);
  g.path([[x0+width,702],[x0+width,774],[1484,774]],P.cyan,2.4,read(b,'full'),true);
  g.line([1521,774,1485,774],P.cyan,2.4,read(b,'full'),true);
  ink(g,'Falcon',1452,774,36,P.white,read(b,'full'),'right');
};

function probability(g: Stage, a: number, value: number) {
  const x=850,w=613,y=573,threshold=x+w*.65;
  ink(g,'p(en)',488,540,53,P.white,a,'left');
  ink(g,'> 0.65',488,618,45,P.white,a*value,'left');
  g.line([x,y,x+w,y],P.axis,2,a,false,true);
  if(value>0)g.data([threshold,y-11,(x+w-threshold)*value,22],P.green,.86*a*value);
  g.line([threshold,y-40,threshold,y+30],P.gold,2.5,a*value);
  ink(g,'0',x,y+65,26,P.white,a);
  ink(g,'0.65',threshold,y+65,27,P.white,a*value);
  ink(g,'1',x+w,y+65,26,P.white,a);
}
function privacy(g: Stage, a: number, email: number, ip: number) {
  const data=[['email',email],['public IP',ip]] as const;
  data.forEach(([field,t],i)=>{
    const y=521+82*i, visible=a*lit(t);
    ink(g,field,490,y,31,P.white,visible,'left',true);
    g.line([740,y,953,y],P.cyan,2.4,visible,true,true);
    g.rect([1008,y-27,390,54],P.cyan,2,visible,true);
    const maskWidth=285*t;
    if(maskWidth>0)g.data([1061,y-5,maskWidth,10],P.cyan,.86*visible);
  });
}
export const fineweb: Scene = (g,b) => {
  const arrive=read(b,'snapshots'), url=on(b,'url'), lang=on(b,'english',41,-36);
  const rule=on(b,'rules'), hash=on(b,'hash'), anon=on(b,'anonymize');
  const result=on(b,'result'), gathered=on(b,'extend',165), inventory=lit(1-on(b,'left',80));
  term(g,'抓取快照','Common Crawl',259,126,33);
  ink(g,'95 snapshots',1661,126,43,P.gold,arrive,'right');
  // Every snapshot has one tooth at the input. The fan converges in date order,
  // keeping a separate input comb and a single aperture for the processing window.
  for(let i=0;i<95;i++){
    const x=263+i*14.72, dest=810+i*3.05;
    const live=on(b,'snapshots',40,i*1.9);
    g.data([x,188,6,43],P.cyan,.86*lit(live)*inventory);
    const feed=on(b,'snapshots',93,i*2.05);
    binding(g,x+3,237,dest,368,P.cyan,.23*feed*gathered*inventory,1,1.1);
  }
  g.glass([388,369,1144,321],P.blue);
  const front=1-on(b,'english',25,-65);
  ink(g,'FineWeb',437,437,44,P.white,1,'left');
  ink(g,'RefinedWeb',961,566,61,P.white,front*(1-on(b,'url',28,-26)));
  ink(g,'URL',961,566,57,P.white,front*url,'center',true);
  const language=lang*(1-on(b,'rules',26,-27));
  term(g,'语言概率','Language probability',1484,436,28,language,'right');
  probability(g,language,read(b,'threshold'));
  const checks=rule*(1-on(b,'hash',29,-30));
  ink(g,'Gopher',600,568,47,P.white,checks);
  ink(g,'+',795,568,37,P.white,checks);
  ink(g,'C4',930,568,47,P.white,checks);
  ink(g,'+',1073,568,37,P.white,checks);
  ink(g,'checks',1280,568,44,P.white,checks);
  const duplicates=hash*(1-on(b,'anonymize',28,-29));
  ink(g,'MinHash',1480,437,37,P.white,duplicates,'right');
  // A shared title prefix is visible in both strings; the suffix stays distinct.
  ink(g,'The Pile: An 800GB Dataset',490,532,37,P.white,duplicates,'left');
  ink(g,'The Pile: An 800GB Dataset',490,607,37,P.white,duplicates,'left');
  ink(g,'of Diverse Text',1027,607,33,P.white,duplicates,'left');
  brackets(g,[466,500,530,141],duplicates*on(b,'near'),P.gold);
  const privacyA=anon*lit(1-result);
  term(g,'匿名化','Anonymization',1484,436,29,privacyA,'right');
  privacy(g,privacyA,on(b,'email'),on(b,'ip'));
  const out=read(b,'tokens');
  g.path([[960,692],[960,771],[1110,771]],P.green,2.7,result,true);
  g.line([1061,771,1111,771],P.green,2.7,result,true);
  ink(g,'15T tokens',1160,771,53,P.gold,out,'left');
};
