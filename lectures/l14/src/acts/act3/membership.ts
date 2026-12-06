import {Stage, Clock, P, mix, on, phase, text, anchor, tile, tag, page, lines, packet} from './ink';

const words=['Hello!','hello','hello there','hello','hi','bye'];
// Sorted by signed MurmurHash3 key. Both copies of "hello" use bucket 2.
const buckets=[
  {key:'−948991206',value:'hi',color:P.lightCyan},
  {key:'−431532868',value:'bye',color:P.purple},
  {key:'+613153351',value:'hello',color:P.gold},
  {key:'+1681954381',value:'hello there',color:P.blue},
  {key:'+2116455968',value:'Hello!',color:P.green},
];

export function groups(g: Stage,b: Clock) {
  const group=on(b,'shuffle',80), keep=on(b,'keep',70), verify=on(b,'verify');
  anchor(g,'6 串输入 · 6 Inputs',392,184,36);
  anchor(g,'并行按键归桶 · MapReduce Shuffle',954,184,33);
  anchor(g,'每组留首项 · 6 In → 5 Out',1491,184,34);
  const sourceY=(i:number)=>285+i*73, targetY=(j:number)=>302+j*82;
  words.forEach((value,i)=>{
    const index=[4,2,3,2,0,1][i], {color}=buckets[index];
    const sy=sourceY(i), ty=targetY(index), entry=on(b,['helloCaps','lower','there','again','hi','bye'][i]);
    tag(g,value,392,sy,279,color,mix(.57,1,entry),31,55);
    g.path([[533,sy],[580,sy],[762,ty],[797,ty]],color,2.4,mix(.32,.86,group));
    packet(g,[580,sy],[762,ty],b.frame+i*22,160,color,group);
  });
  buckets.forEach(({key,value,color},j)=>{
    const y=targetY(j);
    g.glass([800,y-28,335,56],color);
    text(g,key,942,y,31,P.white,mix(.59,1,group),'number');
    tile(g,1090,y,14,20,color);
    if(j===2) tile(g,1113,y,14,20,color,1-.85*keep);
    g.line([1144,y,1319,y],color,2.5,mix(.32,.91,keep),true);
    packet(g,[1151,y],[1296,y],b.frame+j*17,127,color,keep);
    tag(g,value,1491,y,286,color,mix(.53,1,keep),32,56);
  });
  text(g,'Compare original strings inside each bucket',960,774,34,P.gold,verify);
}

export function question(g: Stage,b: Clock) {
  const frame=Math.min(b.frame,b.row.frames-1), stream=on(b,'stream');
  const query=on(b,'seen'), bits=on(b,'bits');
  text(g,'How does a tiny shared bit array answer membership queries,',960,157,38,P.gold,1,'question');
  text(g,'and what error tradeoff does it accept?',960,208,38,P.gold,1,'question');
  // Each arriving paragraph has a different line measure, while the memory footprint stays fixed.
  for(let i=0;i<4;i++) {
    const x=241+77*i, y=318+i*41;
    page(g,x,y,116,149,P.lightCyan);
    lines(g,x+16,y+47,79,17,[.94,.65+i*.06,.86,.57],P.lightCyan);
  }
  g.line([602,472,773,472],P.blue,3,1,true);
  packet(g,[615,472],[747,472],frame,115,P.lightCyan,stream);
  g.glass([797,296,338,344],P.blue);
  for(let i=0;i<8;i++){
    const x=840+i*36;
    g.line([x,265,x,294],P.lightCyan,5,1,false,true);
    g.line([x,642,x,688],P.lightCyan,5,1,false,true);
  }
  text(g,'?',966,411,90,P.gold);
  for(let i=0;i<8;i++) {
    const x=839+i*36;
    g.rect([x-13,509,26,47],P.lightCyan,2,mix(.52,1,bits),true);
  }
  g.line([1157,472,1275,472],P.lightCyan,3,1,true);
  g.glass([1296,374,373,190],P.lightCyan,mix(.62,1,query));
  text(g,'Have I Seen This',1482,438,38,P.white,mix(.57,1,query),'question');
  text(g,'Paragraph Before?',1482,500,38,P.white,mix(.57,1,query),'question');
  anchor(g,'海量段落流 · Billions of Paragraphs',395,748,22);
  anchor(g,'定长共享位表 · Tiny Shared Bit Array',955,748,22);
  anchor(g,'单边误差？ · What One-Sided Tradeoff?',1525,748,22);
}

const inserts=[
  {word:'the',bits:[2,5]}, {word:'cat',bits:[7,7]}, {word:'in',bits:[1,6]},
  {word:'the',bits:[2,5]}, {word:'hat',bits:[4,6]},
];
export function bloomDemo(g: Stage,b: Clock) {
  const absent=on(b,'absent'), fp=on(b,'possible');
  const lit=Array<number>(8).fill(0);
  anchor(g,'8 位实演 · 8-Bit Bloom Filter',960,151,40);
  g.tex('m = 8, \\quad k = 2', 960, 208, 31, 'formula', {color: P.lightCyan});
  inserts.forEach(({word,bits},i)=>{
    const x=510+i*225, p=phase(b,'insert',i*33,42);
    tag(g,word,x,289,165,P.gold,1,32,55);
    text(g,'('+bits.join(', ')+')',x,350,25,P.gold,p,'formula');
    bits.forEach(bit=>{lit[bit]=Math.max(lit[bit],p);});
  });
  const who=[4,0], what=[1,4];
  const bitX=(i:number)=>485+i*142;
  for(let i=0;i<8;i++){
    const x=bitX(i);
    text(g,String(i),x,419,27,P.gloss,1,'number');
    g.glass([x-50,451,100,78],P.blue);
    tile(g,x-32,490,12,41,P.green,lit[i]);
    text(g,'0',x+7,490,40,P.gloss,1-lit[i],'number');
    text(g,'1',x+7,490,40,P.white,lit[i],'number');
  }
  // The two independent probe buses terminate below the same indexed bit array.
  function probe(indices:number[], x:number, y:number, color:string, a:number) {
    indices.forEach((i,j)=>{
      const bend=y-37-j*13;
      g.path([[bitX(i)+j*8,536],[bitX(i)+j*8,bend],[x,bend],[x,y]],color,2.4,a);
    });
  }
  probe(who,575,609,P.green,absent);
  probe(what,1352,656,P.orange,fp);
  tag(g,'who → (4, 0)',575,649,320,P.green,mix(.56,1,absent),33,65);
  tag(g,'what → (1, 4)',1352,695,320,P.orange,mix(.56,1,fp),33,65);
  anchor(g,'见 0 必未出现 · 100% Absent',575,746,31,mix(.62,1,absent));
  anchor(g,'全 1 可能误报 · False Positive!',1352,764,31,mix(.62,1,fp));
  text(g,'Bloom, 1970',1596,821,18,P.gloss,1,'source');
}
