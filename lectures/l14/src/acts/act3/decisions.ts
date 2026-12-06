import {Stage, Clock, P, mix, on, text, anchor, tag, tile, lines, page, packet, type Point} from './ink';

export function shields(g: Stage,b: Clock) {
  const centers=[465,960,1455], colors=[P.green,P.gold,P.blue];
  const activation=[on(b,'strip',84),on(b,'curb',85),on(b,'scrub',86)];
  const names=['Save GPU FLOPs','Curb Memorization','Decontamination'];
  const labels=['去冗余省算力 · Strip Redundancy','压低逐字背诵 · Curb Verbatim Recall','清除评测题 · Decontaminate Training'];
  centers.forEach((x,i)=>{
    const c=colors[i], a=activation[i];
    const rim: Point[]=[[x,225],[x+181,287],[x+164,473],[x+125,552],
      [x+64,611],[x,659],[x-64,611],[x-125,552],[x-164,473],[x-181,287],[x,225]];
    g.path(rim,c,5,mix(.58,1,a),true);
    g.path(rim.map(([px,py])=>[mix(x,px,.95),mix(435,py,.95)]),c,1.4,.68,true);
    text(g,names[i],x,175,39,c);
    anchor(g,labels[i],[430,960,1490][i],733,25);
  });
  // The full set of distinct data survives; redundant passes through the chip recede.
  const [gpu,recall,exam]=activation;
  for(let i=0;i<4;i++){
    const y=343+38*i, keep=i===0||i===3, c=i===3?P.blue:P.green;
    tile(g,383,y,54,20,c,keep?1:mix(.97,.14,gpu));
    g.line([413,y,483,y],c,2,keep?1:mix(.84,.12,gpu));
  }
  g.glass([486,316,100,167],P.green);
  text(g,'GPU',536,399,28);
  for(let i=0;i<6;i++) g.line([500+14*i,484,500+14*i,497],P.green,3);
  // Rows of identical quoted text fade down to one retained copy.
  for(let i=0;i<3;i++){
    const a=i?mix(1,.2,recall):1;
    g.glass([854,328+i*61,212,47],P.gold,a);
    lines(g,877,351+i*61,163,0,[.92],P.gold,a);
  }
  text(g,'Copyright / Privacy',960,534,24,P.gold);
  g.rect([1332,330,246,162],P.blue,2,.95,true);
  for(let i=0;i<4;i++) tile(g,1371+i*55,374,37,34,P.blue);
  const y=mix(450,552,exam);
  tag(g,'Held-out exam',1455,y,193,P.orange,1,24,49);
  g.line([1349,501,1561,501],P.blue,2,exam,false,false,true);
}

export function decisions(g: Stage,b: Clock) {
  const settings=[
    {x:466,title:'Unit', choices:['Doc','Para','Sent'],color:P.lightCyan,cue:'unit'},
    {x:960,title:'Match',choices:['Exact','Sub-span','Overlap'],color:P.gold,cue:'match'},
    {x:1454,title:'Action',choices:['Drop all','Keep 1'],color:P.green,cue:'action'},
  ];
  anchor(g,'去重的单位、匹配与动作 · Unit, Match & Action',960,159,40);
  settings.forEach(({x,title,choices,color,cue})=>{
    g.glass([x-218,219,436,185],color);
    text(g,title,x,264,39,color);
    const w=choices.length===2?150:121, left=x-(choices.length-1)*(w+9)/2;
    choices.forEach((s,i)=>tag(g,s,left+i*(w+9),343,w,color,mix(.59,1,on(b,cue)),25,54));
  });
  // One lane per document versus the strict upper triangle of all unordered pairs.
  const filter=on(b,'linear'), pairs=on(b,'pairs',85);
  for(let i=0;i<7;i++) {
    const y=475+i*30;
    tile(g,312,y,43,17,P.green);
    g.line([347,y,684,y],P.green,2.5,mix(.52,.92,filter),true);
    packet(g,[357,y],[658,y],b.frame+i*19,128,P.lightCyan,filter);
  }
  g.tex('O(N)', 781, 565, 52, 'formula', {color: P.green});
  g.tex('O(N^2)', 1114, 565, 52, 'formula', {color: P.orange});
  for(let r=0;r<8;r++) for(let c=r+1;c<9;c++)
    tile(g,1255+c*40,474+r*26,29,18,P.orange,mix(.41,.99,pairs));
  anchor(g,'单页过滤 · Filtering Is Linear',546,756,32);
  anchor(g,'文档两两比对 · Quadratic Pairwise Checks',1355,756,31);
}

export function fingerprints(g: Stage,b: Clock) {
  anchor(g,'长串压成短键 · Hash Maps a String to a Short Key',960,154,39);
  const compact=on(b,'compact',75), lock=on(b,'crypto'), fast=on(b,'fast');
  for(let i=0;i<16;i++) {
    const x=420+i*35;
    tile(g,x,246,26,24,i%5===1?P.gold:P.blue);
  }
  g.path([[1006,221],[1072,238],[1072,256],[1006,273]],P.blue,2.8,1,true);
  g.line([1082,246,1196,246],P.lightCyan,3,1,true);
  for(let i=0;i<4;i++) tile(g,1247+42*i,246,32,30,P.gold,mix(.56,1,compact));
  const arch=Array.from({length:35},(_,i):Point=>{
    const t=Math.PI*i/34;
    return [557-99*Math.cos(t),448-102*Math.sin(t)];
  });
  g.path([[458,490],[458,448],...arch,[656,490]],P.lightCyan,15,mix(.68,1,lock),true);
  g.glass([385,478,344,147],P.blue);
  text(g,'SHA-256',557,549,52,P.white);
  text(g,'Bitcoin  /  Collision resistance',557,675,29,P.lightCyan);
  anchor(g,'加密哈希抗碰撞 · Cryptographic Hash',557,763,31);
  g.line([958,335,958,711],P.axis,2);
  text(g,'MurmurHash3',1353,379,47,P.gold);
  tag(g,'"hello"',1175,467,193,P.gold,1,36,72);
  for(let i=0;i<3;i++) {
    const y=449+i*18;
    g.line([1297,y,1558,y],P.gold,i===1?3:1.6,.8,i===1);
    packet(g,[1300,y],[1535,y],b.frame+i*21,87,P.gold,fast);
  }
  g.glass([1116,550,474,96],P.green);
  text(g,'613153351',1353,598,54,P.white,mix(.35,1,on(b,'hello')),'number');
  text(g,'Distributed hash tables',1353,691,29,P.green);
  anchor(g,'极速表哈希 · Fast Table Hash',1353,763,32);
}
