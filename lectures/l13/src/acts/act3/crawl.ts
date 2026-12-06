import {Stage, Clock, P, on, until, between, mix, type, anchor, bead, block, bracket, packet, loop,
  fingerprint, type Color, type Point} from './geometry';

export function sharedCrawl(g:Stage,b:Clock) {
  const raw=on(b,'raw'), own=on(b,'private'), common=on(b,'common'), open=on(b,'open');
  const privateInk=mix(1,.18,common), publicInk=mix(.18,1,on(b,'public'));
  const opening=until(b,'private'), specimen=opening*on(b,'opening');
  const inputs:Point[][]=[
    [[960,305],[960,349],[536,349],[536,404]],
    [[960,305],[960,349],[1368,349],[1368,404]],
  ];
  g.glass([718,177,484,128],P.blue,.7+.3*raw);
  type(g,'Web response',960,216,36,on(b,'opening'));
  type(g,'Content-Type: text/html',960,270,25,raw,'center',P.white,'mono');
  inputs.forEach((p,i)=>{
    g.path(p,i?P.blue:P.purple,3,i?publicInk:mix(.40,privateInk,own),true);
    packet(g,p,loop(b,i?'open':'raw',142),i?P.lightCyan:P.purple,i?open:raw*privateInk);
  });

  // The private crawl controls what enters and how recently a URL was visited.
  // Both indicators share a chassis; they are independent controls, not percentages.
  const shell=Math.max(.87*specimen,mix(.26,1,own)*privateInk);
  g.glass([218,404,636,204],P.purple,shell);
  type(g,'Live server',536,452,41,specimen);
  type(g,'GET /',536,533,35,specimen,'center',P.white,'mono');
  type(g,'In-House Private Crawlers',536,451,43,own);
  g.line([218,404,mix(218,854,on(b,'inhouse',43)),404],P.purple,3.1,own*privateInk,false,true);
  (['Selection','Freshness'] as const).forEach((label,i)=>{
    const x=275+291*i, a=on(b,'control');
    type(g,label,x+112,515,28,a);
    g.line([x,565,x+224,565],P.purple,3,shell*own,false,true);
    const u=i?on(b,'control',72):on(b,'selection',56);
    bead(g,x+mix(24,i?129:182,u),565,9,P.gold,shell*own);
  });
  bracket(g,218,854,647,shell);
  type(g,'Full Control',536,697,33,on(b,'control'));

  g.glass([1036,404,664,160],P.blue,Math.max(publicInk,.86*specimen));
  type(g,'Captured page',1368,447,39,specimen);
  type(g,'<h1>Pretraining</h1>',1368,512,30,raw*opening,'center',P.white,'mono');
  const response:Point[]=[[870,501],[1017,501]];
  g.line([870,501,1017,501],P.lightCyan,3,specimen,true,true);
  packet(g,response,between(b,'hood','raw'),P.gold,specimen);
  type(g,'Common Crawl',1368,452,53,common);
  type(g,'Nonprofit',1368,520,30,on(b,'public')*until(b,'founded'));
  type(g,'Nonprofit since 2007',1368,520,30,on(b,'founded'));
  const sockets=[{x:1024,w:310,name:'Research labs',cue:'research'},
    {x:1380,w:330,name:'Open-source teams',cue:'community'}];
  for (const s of sockets) {
    const a=on(b,s.cue), cx=s.x+s.w/2, p:Point[]=[[1368,564],[1368,618],[cx,618],[cx,665]];
    g.path(p,P.blue,2.8,mix(.24,1,a),true);
    packet(g,p,loop(b,s.cue,122),P.lightCyan,a);
    g.glass([s.x,665,s.w,82],P.blue,mix(.18,1,a));
    type(g,s.name,cx,706,28,a);
  }
  bracket(g,1024,1710,770,on(b,'shared'));
  const reach=between(b,'shared','planet');
  bead(g,mix(1024,1710,reach),770,5,P.gold,on(b,'shared'));
  anchor(g,b,'大厂多自建私有爬虫 · Frontier Labs Run Own Crawlers','private','founded');
  anchor(g,b,'公共抓取自 2007 开源共享 · Common Crawl Since 2007','founded','shared');
  anchor(g,b,'省去行星级爬虫基建成本 · Shared Open Web Foundation','shared',undefined);
}

export function overlappingMonths(g:Stage,b:Clock) {
  const overlap=on(b,'overlap',65), fresh=on(b,'fresh'), sample=on(b,'example'), bytes=on(b,'bytes');
  const xs=[220,mix(541,504,overlap),mix(862,788,overlap)];
  const ys=[233,275,317], colors=[P.blue,P.cyan,P.purple] as const;
  // The common strip intersects two independent snapshot boundaries. Unique
  // paths live in the wide central column of each sheet, outside either seam.
  xs.forEach((x,i)=>{
    const y=ys[i], a=.46+.54*on(b,'month'), center=x+174;
    g.glass([x,y,348,249],colors[i],a);
    type(g,['Month  t − 1','Month  t','Month  t + 1'][i],center,y+50,31,a);
    const path=['/wiki/Graph','/wiki/Graph','/news'][i], active=i===2?fresh:on(b,'crawl');
    type(g,path,center,y+122,23,active,'center',P.white,'mono');
    fingerprint(g,center-57,y+179,i===2?P.green:P.lightCyan,active,1,i===2?P.green:undefined);
  });
  for(let i=1;i<3;i++){
    const a=on(b,'overlap'), l=xs[i]+7, r=xs[i-1]+341;
    // Hatching is restricted to the physical intersection, never across type.
    for(let j=0;j<6;j++){
      const y=ys[i]+21+27*j;
      g.line([l,y+13,r,y],P.lightCyan,2.1,a,false,true);
    }
  }
  const first=xs[0]+174,next=xs[1]+174;
  const recapture:Point[]=[[first,ys[0]],[first,189],[next,189],[next,ys[1]]];
  g.path(recapture,P.lightCyan,2.2,on(b,'monthly'),true);
  packet(g,recapture,between(b,'repeat','unique'),P.gold);
  bracket(g,xs[1],xs[1]+348,598,sample);
  type(g,'Recent monthly crawl',1434,210,31,on(b,'crawl'));
  type(g,'~3–5B pages',1434,278,54,on(b,'recent'));
  type(g,'Representative snapshot',1434,374,30,sample);
  type(g,'~2B pages',1434,433,48,sample);
  type(g,'372 TB text',1434,502,49,bytes,'center',P.gold);
  type(g,'Excludes images',1434,559,24,on(b,'exclude'));

  // Two rulers with separate units and no common length encoding.
  const total=on(b,'total'), google=on(b,'index');
  const fields=on(b,'month')*until(b,'caution');
  bracket(g,222,976,740,.32+.68*on(b,'caution'));
  bracket(g,1135,1699,740,.32+.68*google);
  type(g,'Target URI',599,649,30,fields);
  type(g,'/wiki/Graph',599,703,28,fields,'center',P.white,'mono');
  type(g,'Capture time',1417,649,30,fields);
  type(g,'t − 1',1340,705,33,fields);
  type(g,'t',1483,705,33,fields*overlap);
  type(g,'300B cumulative pages',599,652,38,total);
  type(g,'≠ unique URLs',599,705,29,on(b,'unique'));
  type(g,'Google search index',1417,649,29,google);
  type(g,'≥ 100 PB',1417,702,43,on(b,'pb'));
  anchor(g,b,'单份代表快照 372 TB · ~2B Pages / 372 TB Text','bytes','overlap');
  anchor(g,b,'跨月快照存在大量重叠 · Monthly Crawls Overlap','overlap','total');
  anchor(g,b,'3000 亿累计非独立网址数 · 300B Total ≠ Unique URLs','unique',undefined);
}

function valve(g:Stage,x:number,y:number,i:number,active:number,assembly:number) {
  const a=assembly*(.18+.82*active), c=([P.gold,P.coral,P.lightCyan,P.green] as const)[i];
  const name=['Priority','robots.txt','Polite delay','Revisit cadence'][i];
  type(g,name,x,y,30,active);
  // Each policy controls something different: order, permission, spacing, rate.
  const base=y+98;
  if (i===0) {
    for(let j=0;j<4;j++){
      const h=18+13*(3-j)*active;
      block(g,[x-89+47*j,base-h,26,h],c,a);
    }
  } else if (i===1) {
    for(let j=0;j<2;j++){
      const cx=x-64+j*128;
      g.line([cx-38,base-28,cx+38,base-28],P.white,2,a,true,true);
      block(g,[cx-4,base-43-22*(j?0:active),8,38],c,a);
    }
  } else {
    const rails=i===2?1:2;
    for(let r=0;r<rails;r++){
      const yy=base-21-34*r;
      g.line([x-112,yy,x+112,yy],c,2.2,a,false,true);
      const n=i===2?4:r?7:3;
      for(let j=0;j<n;j++){
        const step=i===2?mix(18,59,active):(186/(n-1));
        bead(g,x-93+j*step,yy,5.8,c,a);
      }
    }
  }
}

export function frontierQueue(g:Stage,b:Clock) {
  const seed=on(b,'seed'), pop=between(b,'pop','fetch'), refill=between(b,'push','parallel');
  const rack=on(b,'parallel',40);
  type(g,'Seed URLs',320,199,38,on(b,'web'));
  type(g,'Frontier queue',668,295,35,on(b,'frontier'));
  type(g,'Parallel fetch workers',1447,182,37,on(b,'fetch'));
  const feeder:Point[]=[[219,244],[375,244],[375,315],[375,344]];
  g.path(feeder,P.cyan,2.5,.68,true);
  packet(g,feeder,between(b,'seed','frontier'),P.gold,seed);

  g.glass([220,344,746,122],P.blue,.68+.32*seed);
  // Queue head is on the right. The vacated slot is filled by a discovered link
  // entering from the left, while the original remaining addresses advance.
  const names=['/wiki','/docs','/news'], start=333, pitch=246;
  names.forEach((name,i)=>{
    const x=start+pitch*i+pitch*(i===2?0:pop);
    const a=i===2?seed*(1-on(b,'pop',18)):seed;
    type(g,name,x,401,33,a,'center',P.white,'mono');
  });
  type(g,'/about',333,401,31,refill,'center',P.white,'mono');
  const fetch:Point[]=[[966,405],[1053,405],[1053,337],[1218,337]];
  g.path(fetch,P.lightCyan,3,.78,true);
  packet(g,fetch,between(b,'pop','fetch'),P.gold);
  const rX=1218,rY=238;
  // Ten by ten machines show the scale of a historical crawl, not its throughput.
  for(let r=0;r<10;r++)for(let c=0;c<10;c++){
    const x=rX+49*c, y=rY+20*r;
    const fan=on(b,'fetch')*(1-rack)*(r===5?.8:.20)+rack;
    block(g,[x,y,33,13],r===5?P.lightCyan:P.cyan,.18+.82*fan);
  }
  const back:Point[]=[[1456,438],[1456,538],[333,538],[333,466]];
  g.path(back,P.green,3,.34+.66*on(b,'parse'),true);
  type(g,'href="/about"',887,498,25,on(b,'links'),'center',P.white,'mono');
  packet(g,back,between(b,'push','parallel'),P.green);
  packet(g,back,loop(b,'parallel',195),P.green,rack);
  packet(g,fetch,loop(b,'parallel',132),P.gold,rack);

  // Before zooming out to the policies, read the small hyperlink graph that
  // supplied the new queue entry. Each label sits above its own graph vertex.
  const graph=on(b,'web')*until(b,'policy',24);
  const vertices:Point[]=[[316,716],[691,663],[691,759],[1115,718],[1574,685]];
  const pairs=[[0,1],[0,2],[1,3],[2,3],[3,4]];
  pairs.forEach(([i,j])=>{
    const p=vertices[i],q=vertices[j];
    g.line([...p,...q],P.blue,2.7,graph,false,true);
    packet(g,[p,q],between(b,'seed','parallel'),P.cyan,graph);
  });
  vertices.forEach(([x,y],i)=>bead(g,x,y,9,i===3?P.gold:P.cyan,graph));
  type(g,'/news',316,668,29,graph,'center',P.white,'mono');
  type(g,'/about',1115,663,29,graph*on(b,'links'),'center',P.white,'mono');
  const knobs=['priority','robots','delay','revisit'],assembly=on(b,'policy');
  knobs.forEach((cue,i)=>valve(g,374+389*i,632,i,on(b,cue,36),assembly));
  bracket(g,224,1697,765,.24+.76*on(b,'policy'));
  type(g,'News',1390,675,22,on(b,'news'),'right');
  type(g,'Static',1390,709,22,on(b,'static'),'right');
  anchor(g,b,'种子队列驱动广度遍历 · Seed Queue Graph Traversal','graph','parallel',850,103);
  anchor(g,b,'跨上百台机器并行抓取 · Parallel Multi-Machine Crawl','parallel','policy',850,103);
  anchor(g,b,'策略管礼貌优先级与重访 · Priority, Politeness & Revisit','policy',undefined,850,103);
}

function response(g:Stage,x:number,y:number,name:string,c:Color,a:number,changed?:Color) {
  g.glass([x,y,402,92],c,.18+.82*a);
  fingerprint(g,x+27,y+33,c,a,.86,changed);
  type(g,name,x+259,y+46,29,a);
}
export function addressCollisions(g:Stage,b:Clock) {
  const addr=on(b,'address'), diff=on(b,'different'), multi=on(b,'mirrors'), same=on(b,'identical');
  type(g,'1 URL',235,189,40,on(b,'web'),'left');
  type(g,'Many contents',1678,179,38,on(b,'dynamic'),'right');
  g.glass([234,293,426,110],P.blue,.56+.44*addr);
  type(g,'site.example/story',447,348,28,on(b,'web'),'center',P.white,'mono');
  bracket(g,234,660,440,on(b,'identity'));
  for(const [i,y] of [269,425].entries()){
    const c=i?P.purple:P.cyan, a=i?diff:on(b,'dynamic'), dest:Point[]=[[660,348],[786,348],[864,y],[1243,y]];
    g.path(dest,c,2.8,.44+.56*a,true);
    type(g,i?'Session: member':'Cookie: guest',1067,y-43,26,on(b,i?'login':'cookie'));
    packet(g,dest,loop(b,i?'different':'dynamic',188),c,a);
    if(i)packet(g,dest,between(b,'twice','different'),P.gold);
    response(g,1275,y-46,i?'Account':'Sign in',c,a,i?P.purple:undefined);
  }
  type(g,'Many URLs',234,506,37,multi,'left');
  type(g,'One article',1677,522,34,same,'right');
  const paths=['site.example/story','site.example/story?ref=home','mirror.example/story'];
  for(const [i,name] of paths.entries()){
    const y=553+i*90, a=on(b,['mirrors','tracking','copies'][i]);
    g.glass([234,y,563,68],P.blue,.18+.82*a);
    type(g,name,268,y+34,25,a,'left',P.white,'mono');
    const path:Point[]=[[797,y+34],[868,y+34],[1043,676],[1243,676]];
    g.path(path,P.green,2.5,.22+.78*a,true);
    packet(g,path,loop(b,'many',164,i*.19),P.gold,same);
  }
  response(g,1275,630,'Pretraining',P.green,same);
  bracket(g,1275,1677,756,.18+.82*same);
  type(g,'Hidden duplication starts at crawl time',1680,805,25,on(b,'disk'),'right');
  anchor(g,b,'网址只是投递地址非身份 · URL ≠ Content Identity','address','dynamic',960,106);
  anchor(g,b,'同址随状态回不同内容 · Same URL, Different State','dynamic','mirrors',960,106);
  anchor(g,b,'镜像多址指向同一正文 · Many URLs, Exact Duplicate','mirrors',undefined,960,106);
}
