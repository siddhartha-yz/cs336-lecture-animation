import {P, arc, axes, between, bit, candidate, check, curve, ease, label, mix,
  on, probe, trace, type Point, type Scene} from './ink';
import type {Bounds} from '../../stage';

const bandColors = [P.lightCyan,P.purple,P.green];

export const hundredSeeds: Scene = (g,b) => {
  label(g,'100 个种子命中 60 次 · 60 / 100 seeds match',467,151,22);
  g.glass([241,206,455,472],P.blue);
  const progress = between(b,'run','estimate')*100;
  let matches=0;
  for(let i=0;i<100;i++){
    const x=276+(i%10)*43, y=246+Math.floor(i/10)*43;
    // Interleave exactly 60 hits and 40 misses. Only the aggregate is a measured value.
    const hit=(37*i+13)%100<60, u=ease(progress-i);
    if(hit && progress>=i+1) matches++;
    g.rect([x-15,y-15,30,30],P.axis,1.4,.8,true);
    if(hit){
      g.data([x-15,y-15,30,30],P.green,u);
      check(g,x,y,9,P.bg,u);
    } else {
      g.line([x-6,y,x+6,y],P.gloss,2.5,u);
    }
  }
  label(g,matches+' / 100',401,749,50,P.green,1,'number');
  label(g,'= 0.60',616,749,35,P.gold,on(b,'estimate'),'number');

  label(g,'每篇文档独立计算 · Linear per-doc signatures',1234,151,22);
  g.glass([821,206,829,190],P.purple);
  for(const [i,tag] of ['A','B'].entries()){
    const y=260+i*83,c=i===0?P.cyan:P.purple;
    g.rect([867,y-24,64,48],c,2,1,true);
    label(g,tag,899,y,30);
    const road: Point[]=[[931,y],[1126,y]];
    g.path(road,P.axis,2);
    trace(g,road,on(b,'doc',64),c);
    for(let j=0;j<8;j++) g.data([1140+j*55,y-13,38,26],c,mix(.28,1,on(b,'signature',92)));
    g.path([[1138,y+24],[1138,y+28],[1566,y+28],[1566,y+24]],c,1.5,on(b,'linear'));
  }
  label(g,'单次碰撞噪声大 · Single hash too noisy',1234,457,26);
  const box: Bounds=[914,523,616,208];
  axes(g,box);
  curve(g,box,s=>s,P.coral,mix(.06,1,on(b,'noise',120)));
  probe(g,box,.3,.3,P.gold,on(b,'low',45));
  label(g,'s = 0.3',1380,635,26,P.gloss,on(b,'low'),'formula');
  label(g,'P = 30%',1380,684,32,P.gold,on(b,'chance'),'number');
};

export const threeBands: Scene = (g,b) => {
  label(g,'局部敏感哈希收紧阈值 · LSH sharpens the cutoff',498,172,22);
  label(g,'独立种子生成各行 · Independent MinHash rows',1248,172,22);
  const box: Bounds=[272,285,453,333];
  axes(g,box);
  curve(g,box,s=>s,P.gloss,1,.75);
  curve(g,box,s=>candidate(s,3,4),P.gold,on(b,'lsh',108));
  label(g,'LSH',594,380,34,P.gold,on(b,'lsh'));
  label(g,'y = s',411,566,25,P.gloss,on(b,'diagonal'),'formula');
  const spread=on(b,'partition',110);
  const y0=257,pitch=35;
  for(let band=0;band<3;band++){
    const y=y0+4*band*pitch+(band-1)*26*spread,c=bandColors[band];
    g.glass([866,y-13,442,4*pitch-2],c);
    for(let j=0;j<4;j++){
      const n=4*band+j+1,cy=y+j*pitch+3;
      label(g,'h'+n,934,cy,22,P.white);
      for(let m=0;m<6;m++){
        // A barcode stands for an opaque hash value. Each complete row stays intact.
        const width=10+(n*7+m*11)%19;
        g.data([1006+43*m,cy-8,width,16],c,mix(.42,1,on(b,'hash',92)));
      }
    }
    const mid=y+53;
    g.path([[1328,y-10],[1346,y-10],[1346,y+122],[1328,y+122]],c,2.5,spread);
    label(g,'Band '+(band+1),1500,mid-18,36,c,mix(.24,1,spread));
    label(g,'h'+(band*4+1)+' – h'+(band*4+4),1500,mid+27,24,P.gloss,on(b,'slice'));
    const u=on(b,['first','second','third'][band],24);
    g.data([874,y-8,5,124],c,u);
    if(band<2){
      const cut=y+4*pitch-1+13*spread;
      g.line([847,cut,mix(847,1326,on(b,'slice',58)),cut],P.gold,3,on(b,'slice'));
    }
  }
  label(g,'12 行签名切成 3 带 · n = 12 → b = 3 bands × r = 4 rows',960,787,30);
  label(g,'Indyk & Motwani, 1998 · MMDS Ch. 3',1515,847,18,P.gloss,1,'source');
};

export const bandLogic: Scene = (g,b) => {
  label(g,'带内要求全行相等 · Inside each band: strict AND',567,161,22);
  label(g,'跨带任意命中即可 · Across bands: forgiving OR',1386,161,22);
  const every=between(b,'every','equal'), merged=on(b,'or',90);
  // Equality flags for a pair of signatures. Only the middle tuple is identical.
  const flags=[[true,false,true,true],[true,true,true,true],[false,true,false,true]];
  flags.forEach((rows,i)=>{
    const y=291+148*i, c=bandColors[i];
    g.glass([232,y-54,472,108],c);
    label(g,'Band '+(i+1),312,y,25,c);
    rows.forEach((hit,j)=>{
      const x=410+j*78, a=ease(every*4-j);
      g.rect([x-26,y-25,52,50],P.gloss,1.4,.72,true);
      g.data([x-26,y-25,52,50],hit?P.green:P.coral,a);
      label(g,hit?'=':'≠',x,y,30,P.white,1-a,'formula');
      label(g,hit?'=':'≠',x,y,30,P.bg,a,'formula');
    });
    const left=786, cap=850;
    g.line([704,y,left,y],P.cyan,2.5);
    g.path([[cap,y-40],[left,y-40],[left,y+40],[cap,y+40],...arc(cap,y,40,Math.PI/2,-Math.PI/2)],P.cyan,3,1,true);
    label(g,'AND',831,y,23,P.lightCyan);
    const py=439+(i-1)*24;
    const path:Point[]=[[890,y],[963,y],[1064,py],[1156,py]];
    g.path(path,P.axis,2.5,.85);
    const match=i===1;
    trace(g,path,on(b,'and',64),match?P.green:P.coral,2.8,mix(.2,1,every));
    label(g,match?'1':'0',964,y-31,24,match?P.green:P.gloss,every,'number');
  });
  // Curved OR gate with three input ports and a single candidate port.
  const outline:Point[]=[[1144,377],[1199,378],[1242,389],[1284,411],[1312,439],
    [1284,467],[1242,489],[1199,500],[1144,501],[1156,475],[1162,439],[1156,403],[1144,377]];
  g.path(outline,P.gold,4,1,true);
  label(g,'OR',1222,439,33,P.gold);
  const out:Point[]=[[1313,439],[1480,439]];
  g.path(out,P.axis,2);
  trace(g,out,merged,P.gold,5);
  g.glass([1480,380,207,118],P.gold);
  label(g,'Candidate',1584,415,25,P.gold);
  bit(g,1556,462,11,true,P.cyan,on(b,'candidate'));
  bit(g,1611,462,11,true,P.purple,on(b,'candidate'));

  label(g,'每带元组分别入桶 · Band tuple hashes to bucket',960,701,28);
  label(g,'r-tuple',545,784,30,P.lightCyan);
  g.line([633,784,812,784],P.axis,2,1,true);
  label(g,'hash',960,784,31,P.white);
  g.line([1064,784,1250,784],P.gold,3,on(b,'tuple'),true);
  g.path([[1295,752],[1295,812],[1429,812],[1429,752]],P.gold,3,1,true);
  g.data([1321,773,82,19],P.green,on(b,'tuple',75));
};
