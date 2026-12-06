import {Clock, Stage, P, bracket, clamp, drawRoute, ink, legends, mix, on, packet,
  phase, route, source, travel, until, type Point} from './drawing';

// Approximate readings of the News series, Longpre et al. (2024), Fig. 2b.
// Each point is (decimal year, fraction of news tokens in the head sample).
// The text identifies the roughly 3% and 45% endpoints of the final year.
const news:Point[]=[
  [2016,.045],[2017,.045],[2018,.04],[2019,.03],[2020,.03],
  [2021,.03],[2022,.035],[2023.25,.03],[2023.50,.035],
  [2023.66,.095],[2023.75,.22],[2023.87,.32],[2024,.41],[2024.25,.45],
];

export function restrictions(g:Stage,b:Clock) {
  const a=on(b,'opening',48), history=travel(b,'opening','flat'), rise=travel(b,'mid','fifty');
  const L=282,R=1250,T=232,B=678;
  const year=(n:number)=>mix(L,R,(n-2016)/(2024.25-2016));
  const pct=(v:number)=>mix(B,T,v/.50);
  const turn=year(2023.5),yEnd=pct(.45);
  ink(g,'Web access over time',169,113,45,a*until(b,'study'),'left');
  ink(g,'Consent in Crisis',169,113,49,on(b,'study'),'left');
  ink(g,'2016 – 2024',1748,117,39,a,'right');
  ink(g,'Fully restricted tokens',L,179,32,a,'left');
  ink(g,'robots.txt',R,179,29,on(b,'robots'),'right',P.white,'sample','mono');
  g.line([L,B,L,T-12],P.white,2.2,a,true,true);
  g.line([L,B,R+15,B],P.white,2.2,a,true,true);
  for(const v of [0,.25,.5]){
    const y=pct(v);
    g.line([L-11,y,L,y],P.white,1.8,a);
    ink(g,Math.round(100*v)+'%',L-32,y,28,a,'right');
  }
  for(const yr of [2016,2018,2020,2022,2024]){
    const x=year(yr);
    g.line([x,B,x,B+10],P.white,1.8,a);
    ink(g,String(yr),x,B+48,27,a);
  }
  const series=news.map(([date,value]):Point=>[year(date),pct(value)]);
  const epoch=news.findIndex(([date])=>date===2023.5);
  const before=route(series.slice(0,epoch+1),history);
  const after=route(series.slice(epoch),rise);
  g.path(before,P.coral,5.1,a,true);
  const reveal=on(b,'mid',22);
  g.line([turn,T+62,turn,B-5],P.gold,2.3,reveal,false,true,true);
  ink(g,'Mid-2023',turn-36,T+90,26,reveal,'right',P.gold);
  g.path(after,P.coral,5.1,reveal,true);
  const f=on(b,'fifty',20), [xx,yy]=(reveal>0?after:before).at(-1)!;
  g.dot(xx,yy,8.5,P.white,a,true);
  g.dot(xx,yy,7,P.coral,a,true);
  ink(g,'≈45%',R-18,yEnd-39,41,f,'right',P.coral,'number');
  g.path([[R+24,yy],[R+36,yy],[R+36,B],[R+24,B]],P.gold,2.4,on(b,'approaching'),true);
  ink(g,'News · Head sample',L+28,T+38,32,on(b,'tracked'),'left',P.white);
  g.line([L+30,T+82,L+186,T+82],P.coral,4.8,on(b,'full'),false,true);
  bracket(g,L,R,771,a);
  const alert=on(b,'bots'), slice=a*until(b,'bots');
  g.glass([1357,213,393,91],P.blue,slice);
  ink(g,'Token sample',1553,258,35,slice);
  g.path([[1357,340],[1357,687],[1750,687],[1750,340]],P.blue,2,slice,true);
  ink(g,'News domains',1553,385,31,on(b,'barriers')*slice);
  ink(g,'robots.txt',1553,579,28,slice,'center',P.white,'sample','mono');
  for(let i=0;i<7;i++){
    const x=1391+i*48;
    const focus=on(b,'slice')*(1-i/7);
    g.data([x,459,34,48],P.blue,.84*slice);
    const restricted=clamp(7*.5*(B-yy)/(B-T)-i);
    if(restricted>0)g.data([x,459,34*restricted,48],P.coral,.90*on(b,'early')*slice);
    g.line([x,453,x+34,453],P.gold,2.3,focus*slice);
    g.line([x+17,508,x+17,530],P.blue,1.4,slice);
  }
  ink(g,'Terms of service',1553,641,24,on(b,'terms')*slice);
  g.line([1417,673,1689,673],P.gold,2.3,on(b,'policy')*slice);
  g.glass([1357,213,393,91],P.orange,alert);
  ink(g,'Read the Docs',1553,258,36,on(b,'docs'));
  g.path([[1357,340],[1357,687],[1750,687],[1750,340]],P.orange,2.3,alert,true);
  ink(g,'Request load',1553,386,30,alert);
  const load=travel(b,'bots','requests');
  const traffic:Point[]=[];
  for(let i=0;i<=112;i++){
    const u=i/112, beat=(1+Math.cos(2*Math.PI*(7*u-phase(b,'bots',100))))/2;
    traffic.push([1384+337*u,509-80*beat**6*mix(.20,1,load)]);
  }
  g.path(traffic,P.coral,3.3,alert,true);
  ink(g,'Hosting costs ↑',1553,578,31,on(b,'bills'));
  ink(g,'Reader access ↓',1553,638,28,on(b,'readers',12));
  legends(g,b,[
    ['spike','2023 年中起封禁骤然陡升 · Sharp Spike After Mid-2023'],
    ['fifty','追踪核心切片禁爬近 50% · Tracked Slices Near ~50%'],
    ['bots','狂刷服务器推高站长成本 · Bots Hammer Site Hosts'],
  ]);
  source(g,'Longpre et al., 2024',on(b,'author'));
}

export function rights(g:Stage,b:Clock) {
  const a=on(b,'opening'), mirror=on(b,'mirror'), check=on(b,'file');
  const lx=175,rx=1745;
  ink(g,'Web archives',lx,116,44,a*until(b,'shadow'),'left');
  ink(g,'Shadow libraries',lx,116,45,on(b,'shadow'),'left');
  ink(g,'Per-work permission',rx,116,37,a,'right');
  const shelves=[
    {name:'LibGen',cue:'libgen',y:210,color:P.coral},
    {name:"Anna's Archive",cue:'archive',y:387,color:P.orange},
  ] as const;
  const shelfLight=a*mix(.70,1,on(b,'dark'))*mix(1,.60,on(b,'messy'));
  for(const s of shelves){
    g.glass([lx,s.y,407,118],s.color,shelfLight);
    ink(g,s.name,lx+32,s.y+59,34,on(b,s.cue),'left');
    // Book spines represent files on a shelf, not a count of library holdings.
    for(let j=0;j<3;j++){
      const h=[49,61,43][j];
      g.data([lx+298+27*j,s.y+83-h,17,h],s.color,.85*a);
    }
    const y=s.y+59;
    const path:Point[]=[[583,y],[617,y],[668,365],[705,365]];
    g.path(path,P.coral,2.5,a,true);
    packet(g,path,phase(b,'mirror',126,s.y===210?0:.5),P.orange,mirror);
  }
  g.glass([705,306,159,118],P.coral,a);
  ink(g,'Copies',784,365,29,a);
  const hostPath:Point[]=[[784,426],[784,565],[722,565],[722,597]];
  g.path(hostPath,P.coral,2.3,a,true);
  packet(g,hostPath,travel(b,'host','offshore'),P.coral,on(b,'host'));
  const ports=[376,555,735];
  for(const [i,x] of ports.entries()){
    g.rect([x-54,600,108,48],P.coral,1.9,a*mix(.53,1,mirror),true);
    for(let j=0;j<3;j++)g.data([x-30+j*23,615,14,17],P.coral,.83*a*mix(.32,1,mirror));
    if(i<2){
      const route:Point[]=[[x+55,623],[ports[i+1]-56,623]];
      g.line([route[0][0],623,route[1][0],623],P.coral,2.2,mirror,true);
      packet(g,route,phase(b,'takedown',102,i*.36),P.gold,mirror);
    }
  }
  ink(g,'Offshore mirrors',lx,550,28,on(b,'mirror'),'left');
  ink(g,'Books / Articles',lx+24,697,29,on(b,'books'),'left');
  ink(g,'Paywalls',827,698,29,on(b,'paywall'),'right');
  // A copied file crosses no rights boundary. The work-to-owner record and the
  // empty permission field stay pinned on their original side throughout.
  g.line([958,177,958,365],P.gold,3.2,a,false,true);
  g.line([958,479,958,744],P.gold,3.2,a,false,true);
  ink(g,'≠',958,421,77,check,'center',P.gold,'formula');
  g.glass([1065,208,680,99],P.blue,a);
  ink(g,'Work',1101,258,35,a,'left');
  ink(g,'Rights holder',1708,258,35,a,'right');
  const docX=1089;
  for(const [i,s] of ['Book','Article'].entries()){
    const y=358+i*104, t=on(b,i?'articles':'books');
    g.glass([docX,y,207,65],P.blue,a);
    ink(g,s,docX+103,y+33,30,a);
    g.line([1320,y+32,1428,y+32],P.lightCyan,2.4,t,true);
    g.glass([1453,y,269,65],P.green,a);
    ink(g,'Author',1587,y+33,30,a);
  }
  g.rect([1089,583,633,76],P.gold,2.1,a,true,true);
  ink(g,'Training license?',1405,621,36,on(b,'rights')*until(b,'law'));
  ink(g,'Copyright law',1405,621,37,on(b,'law',19));
  const refer=travel(b,'messy','law');
  drawRoute(g,[[1405,566],[1405,551],[1587,551],[1587,533]],refer,P.gold,check);
  const l=travel(b,'file','rights');
  bracket(g,mix(lx,1065,l),mix(864,rx,l),745,a);
  ink(g,'Technically Downloadable',lx,787,32,on(b,'download'),'left');
  ink(g,'Legally Cleared for Training',rx,787,32,on(b,'rights'),'right');
  legends(g,b,[
    ['shadow','影子图书馆绕开付费墙 · Shadow Libraries Bypass Paywalls'],
    ['mirror','海外镜像躲避下架禁令 · Offshore Mirror Evasion'],
    ['file','免费下得到不等合法用 · Downloadable ≠ Legally Free'],
  ],lx,852,30);
}
