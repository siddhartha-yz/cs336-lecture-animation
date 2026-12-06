import {Clock, Stage, P, bracket, drawRoute, ink, legends, mix, on, packet,
  phase, travel, until, type Point} from './drawing';
import type {Shot} from '../../timeline';

const rackLeft=171,rackRight=660,diskLeft=1260,diskRight=1749;

// The same service and disk ports occupy the same coordinates on both sides of
// the question. An HTTP response can change; bytes already written to disk cannot.
function service(g:Stage,a:number,activity:number,time:number,lamps:number[]) {
  g.glass([rackLeft,194,489,87],P.blue,a);
  ink(g,'Live Internet Servers & Apps',416,238,33,a);
  const rows=['HTTP','Apps','Login'];
  for(const [i,name] of rows.entries()){
    const y=319+i*83;
    g.glass([rackLeft,y-3,489,71],P.blue,a);
    ink(g,name,203,y+32,30,a,'left');
    const l=348,r=598,level=[.31,.72,.49][i];
    const positions:Point[]=[];
    for(let j=0;j<=44;j++){
      const u=j/44, wave=2*Math.PI*(2*u-time*(1+.14*i));
      const dy=Math.sin(wave)*(.34+.66*Math.sin(Math.PI*u)**2)+.22*Math.sin(2*wave+i);
      positions.push([mix(l,r,u),y+32+dy*(6+9*level)*activity]);
    }
    g.path(positions,P.lightCyan,2.6,a,true);
    g.dot(634,y+32,5,P.green,lamps[i],true);
  }
  g.path([[rackLeft,591],[rackLeft,642],[rackRight,642],[rackRight,591]],P.blue,2.5,a,true);
}
function disk(g:Stage,a:number,bytes:number,read:number,ascii=0) {
  g.glass([diskLeft,194,489,87],P.green,a);
  ink(g,'GPU Training Loop',1505,239,38,a);
  g.rect([diskLeft,319,489,228],P.green,2,a,true);
  ink(g,'Disk files',diskLeft+33,365,32,a,'left');
  const cells=['57','65','62'];
  for(const [i,hex] of cells.entries()){
    const x=diskLeft+41+143*i;
    g.glass([x,417,120,70],P.blue,a);
    ink(g,'Web'[i],x+60,452,34,ascii,'center',P.white,'sample','mono');
    ink(g,hex,x+60,452,32,bytes,'center',P.white,'sample','mono');
  }
  const head=diskLeft+48+286*read;
  bracket(g,head,head+108,518,a);
  g.path([[diskLeft,591],[diskLeft,642],[diskRight,642],[diskRight,591]],P.green,2.5,a,true);
}

export function question(g:Stage,b:Clock) {
  const a=on(b,'opening'), slogan=on(b,'slogan'), examine=on(b,'stop');
  const march=travel(b,'static','disk'), live=on(b,'live');
  service(g,a,mix(.30,1,live),Math.max(0,b.frame-b.row.cues.opening)/160,
    ['servers','apps','logins'].map(cue=>on(b,cue)));
  disk(g,a,on(b,'static'),march,a*until(b,'static'));
  ink(g,'Pretraining data',174,115,45,a*until(b,'slogan'),'left');
  ink(g,'"Train on the Entire Internet"',960,118,49,slogan*until(b,'why'));
  ink(g,'Why Doesn\'t "Train on the Entire Internet" Type-Check?',960,120,48,on(b,'why'),'center',P.gold,'question');
  ink(g,'GET /',202,608,25,on(b,'servers'),'left',P.white,'sample','mono');
  ink(g,'Interactive apps',628,608,27,on(b,'apps'),'right');
  ink(g,'Sequential read',1504,608,28,on(b,'loop'));
  // Both buses terminate at an open contact. There is never a packet across
  // the missing segment, including when the speaker tests the hallway slogan.
  const ly=441,lp=813,rp=1107,gap=travel(b,'stop','engineer');
  g.line([rackRight+22,ly,lp,ly],P.blue,3.5,a,false,true);
  g.line([rp,ly,diskLeft-22,ly],P.green,3.5,a,true,true);
  g.path([[lp-15,ly-48],[lp,ly-48],[lp,ly+48],[lp-15,ly+48]],P.gold,2.5,a,true);
  g.path([[rp+15,ly-48],[rp,ly-48],[rp,ly+48],[rp+15,ly+48]],P.gold,2.5,a,true);
  g.line([lp+24,ly,rp-24,ly],P.white,1.6,slogan*until(b,'stop'),false,true,true);
  ink(g,'?',960,451,112,examine,'center',P.gold,'question');
  packet(g,[[rackRight+26,ly],[lp-11,ly]],phase(b,'live',92),P.lightCyan,live,7);
  ink(g,'Live requests',rackLeft,685,28,live,'left');
  ink(g,'Static bytes',diskRight,685,28,on(b,'disk'),'right');
  const test=on(b,'type');
  drawRoute(g,[[lp,ly+70],[lp,ly+83],[lp+58,ly+83]],test,P.gold,test);
  drawRoute(g,[[rp,ly+70],[rp,ly+83],[rp-58,ly+83]],test,P.gold,test);
  const focus=travel(b,'scratch','data');
  bracket(g,171,171+489*focus,746,a*until(b,'loop'));
  bracket(g,1260,1749,746,on(b,'loop')*until(b,'live'));
  bracket(g,mix(171,lp,travel(b,'barriers','separates')),mix(660,rp,travel(b,'barriers','separates')),
    746,live,13+4*gap+5*on(b,'corpus',15));
  legends(g,b,[
    ['hallway','走廊口号训遍整个互联网 · "Trained on Entire Internet"'],
    ['loop','活服务器对静态磁盘文件 · Live Servers vs Static Disk'],
    ['why','中间究竟横亘哪些环节？ · What Bridges Web to Files?'],
  ],171,800,28);
  // story.ts holds the final pose through all 180 silent frames and attaches
  // its gold timer at (960,831). The entire central sweep is clear of ink.
}

export function snapshot(g:Stage,b:Clock,previous:Shot) {
  const a=on(b,'opening'), http=on(b,'http'), crawler=on(b,'crawler'), parse=on(b,'parse');
  const bridge=travel(b,'build','frozen'), copy=travel(b,'download','disk');
  const heldTime=(previous.frames-1-previous.cues.opening)/160;
  const moving=heldTime+Math.max(0,b.frame-b.row.cues.opening)/160;
  service(g,1,1-.23*on(b,'instead')*(1-on(b,'mutate')),moving,[1,1,1]);
  const old=until(b,'frozen',22);
  disk(g,old,old,1);
  ink(g,'Live web servers',171,117,46,a,'left');
  ink(g,'Frozen static snapshot',1749,117,41,on(b,'frozen'),'right');
  ink(g,'HTTP responses',203,609,29,http,'left');
  ink(g,'200 OK',628,609,26,http,'right',P.white,'sample','mono');
  // The web interaction has a return path. The crawler below instead commits
  // a particular response; removing the tags leaves the literal same three bytes.
  const rl=on(b,'rl')*until(b,'build');
  const loop:Point[]=[[688,344],[803,344],[847,392],[803,440],[688,440]];
  drawRoute(g,loop,travel(b,'rl','real'),P.purple,rl,3.2);
  packet(g,loop,phase(b,'click',128),P.purple,rl);
  ink(g,'RL agent',987,392,37,rl);
  ink(g,'Live Web Training = RL Agent ≠ Standard Pretraining',960,686,32,on(b,'pretrain'),'center');
  const build=on(b,'build'), deckY=572;
  const piers=travel(b,'opening','live');
  for(const [x,dir] of [[rackRight,1],[diskLeft,-1]]){
    g.path([[x,deckY+55],[x+67*dir*piers,deckY],[x,deckY]],P.gold,2.2,piers,true);
  }
  // The diagonal braces land on the same two piers used by the question.
  drawRoute(g,[[rackRight,deckY],[diskLeft,deckY]],bridge,P.gold,build,5);
  drawRoute(g,[[rackRight,deckY+55],[diskLeft,deckY+55]],bridge,P.gold,build,2.4);
  const truss:Point[]=[];
  for(let i=0;i<=8;i++)truss.push([mix(rackRight,diskLeft,i/8),deckY+(i%2?54:0)]);
  drawRoute(g,truss,bridge,P.gold,build,2.6);
  const y=mix(223,281,crawler);
  g.glass([748,y,424,136],P.gold,crawler);
  ink(g,'Web Crawler',960,y+40,39,crawler);
  ink(g,'Seed links → Fetch',960,y+95,28,on(b,'seed'));
  g.line([960,y+136,960,546],P.gold,2.4,crawler,true,true);
  ink(g,'HTTP',811,515,29,http*until(b,'download'));
  const reply:Point[]=[[688,344],[803,344],[847,392]];
  packet(g,reply,travel(b,'query','train'),P.lightCyan,on(b,'query'));
  const packetPath:Point[]=[[rackRight+8,543],[955,543],[diskLeft-15,543]];
  packet(g,packetPath,copy,P.gold,on(b,'download'),9);

  const frozen=on(b,'frozen');
  g.glass([diskLeft,194,489,87],P.blue,frozen);
  ink(g,'Snapshot on disk',1504,238,36,frozen);
  g.rect([diskLeft,319,489,228],P.blue,2,frozen,true);
  ink(g,'HTML response',1292,361,28,frozen*until(b,'parse'),'left');
  ink(g,'Clean text file',1292,361,28,parse,'left');
  const tags=frozen*until(b,'clean',24);
  ink(g,'<p>',1430,433,32,tags,'right',P.white,'sample','mono');
  ink(g,'Web',1503,433,36,frozen,'center',P.white,'sample','mono');
  ink(g,'</p>',1576,433,32,tags,'left',P.white,'sample','mono');
  const strip=travel(b,'frozen','clean');
  bracket(g,mix(1333,1456,strip),mix(1672,1550,strip),501,frozen);
  g.glass([diskLeft,581,489,61],P.blue,frozen);
  ink(g,'57   65   62',1505,612,26,on(b,'text'),'center',P.white,'sample','mono');
  const target=travel(b,'crawler','disk');
  const xx=mix(171,1260,target);
  bracket(g,xx,xx+489,750,a);
  legends(g,b,[
    ['live','活网交互属于强化学习 · Live Web = RL, Not Pretrain'],
    ['crawler','爬虫先将活网定格快照 · Crawler Freezes Snapshot'],
    ['parse','再经清洗化作静态语料 · Parse Snapshot Into Text'],
  ]);
}
