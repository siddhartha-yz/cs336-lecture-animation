import {Clock, Stage, P, type Point, anchor, circuit, file, ink, mix, on, token, wire} from './ink';

function candidate(g: Stage,x: number,y: number,name: string,s: number,col: string,a: number) {
  circuit(g,x,y,s,col,a);
  ink(g,name,x,y+60*s+38,34,col,a);
}

export function question(g: Stage,b: Clock) {
  const face=on(b,'teachers',75), choose=on(b,'student',80), ask=on(b,'automatic',60);
  const f=Math.min(b.frame,b.row.frames-1);
  anchor(g,'选择蒸馏轨迹的教师 · Choosing a Distillation Teacher',960,128);
  anchor(g,'解题冠军与小模型 · Top Solver vs Smaller Model',960,226,.78+.22*face,26);
  // Both teacher packages sit in sockets on the same comparison bench.
  g.rect([246,204,368,381],P.gold,2,.71,true);
  g.rect([1310,246,360,339],P.blue,2,.71,true);
  g.glass([800,601,320,65],P.green,.78);
  candidate(g,430,365,'DeepSeek-R1',1.75,P.gold,1);
  candidate(g,1490,386,'QwQ-32B',1.08,P.blue,1);
  ink(g,'Strongest benchmark solver',430,552,25,P.gloss);
  ink(g,'Smaller model',1490,552,25,P.gloss);
  ink(g,'?',960,367,115,P.gold,.68+.32*ask,'question');
  for (const side of [-1,1]) {
    const path:Point[]=[[960+side*366,407],[960+side*278,407],[960+side*133,538],[960+side*70,538]];
    wire(g,path,f,side<0?P.gold:P.blue,.44+.56*choose,148);
  }
  circuit(g,960,538,.81,P.green,.68+.32*choose);
  ink(g,'Student model',960,629,29,P.green);
  anchor(g,'独立解题最强的模型，必然能教出最强的学生吗？ · Best Solver = Best Teacher?',960,730,.72+.28*ask,29);
  // The shared composition holds this pose and owns the countdown under the question.
}

export function verdict(g: Stage,b: Clock) {
  const win=on(b,'win',68);
  anchor(g,'解题能力更强未必教得更好 · Stronger Solver ≠ Better Teacher',960,133);
  const xs=[410,830], cols=[P.gold,P.blue];
  for(let i=0;i<2;i++) {
    candidate(g,xs[i],315,['DeepSeek-R1','QwQ-32B'][i],i===0?.99:.77,cols[i],1);
    const path:Point[]=[[xs[i],456],[xs[i],548]];
    wire(g,path,b.frame,cols[i],1,105);
    circuit(g,xs[i],608,.84,i===0?P.gloss:P.green);
    ink(g,'Student',xs[i],697,25);
  }
  ink(g,'<',620,608,68,P.green,win,'formula');
  const cy=mix(540,564,win);
  g.path([[786,cy-23],[805,cy-12],[830,cy-35],[853,cy-12],[874,cy-23],[865,cy],[795,cy],[786,cy-23]],P.green,4,win,true);
  anchor(g,'QwQ-32B 的学生胜出 · QwQ-32B Beat DeepSeek-R1',620,772,.64+.36*win,24);
  anchor(g,'精选题源，每题多采 · Fewer Sources, Multi-Sample',1380,224,1,24);
  const details=[
    ['Fewer, sharper sources',P.green,'curate'],
    ['Multiple samples per question',P.blue,'multiple'],
    ['Basic filtering: no gain',P.gloss,'filter'],
  ];
  details.forEach(([name,col,cue],i)=>{
    const y=284+i*145, u=on(b,cue,55), a=.60+.40*u;
    g.glass([1091,y,578,106],col,a);
    if(i===0){
      for(let k=0;k<5;k++)token(g,1132+k*13,y+55,8,24,col,k%2===0?a:a*(1-.79*u));
    } else if(i===1) {
      for(let k=-1;k<=1;k++) g.path([[1124,y+53],[1148,y+53],[1188,y+53+21*k]],col,2.5,a,true);
    } else {
      g.path([[1123,y+33],[1186,y+33],[1164,y+58],[1164,y+74],[1148,y+74],[1148,y+58],[1123,y+33]],col,2.4,a,true);
    }
    ink(g,name,1425,y+53,25,P.white,a);
  });
}

export function responseTree(g: Stage,b: Clock) {
  const sample=on(b,'dedup',70), answers=on(b,'responses',110), product=on(b,'product',65);
  const cols=[P.blue,P.purple,P.green];
  anchor(g,'75K 道独立题目 · 75K Distinct Questions',522,174);
  ink(g,'27 sources',375,285,32,P.lightCyan);
  for(let i=0;i<3;i++) file(g,247+i*27,374-i*19,74,86,cols[i],.95,i);
  g.path([[424,375],[544,375],[507,421],[507,444],[475,444],[475,421],[424,375]],P.gloss,3,1,true);
  wire(g,[[377,418],[407,418]],b.frame,P.lightCyan);
  ink(g,'Deduplicate & sample',500,511,23,P.gloss);
  g.path([[696,445],[696,546],[491,546],[491,591]],P.lightCyan,2,.74,true);
  g.path([[1524,603],[1524,682],[1346,682],[1346,710]],P.gold,2,.65+.35*product,true);
  g.line([235,262,515,262],P.lightCyan,2,.6,false,true);
  const nums=[53,16,6], names=['53K Math','16K Code','6K Science'];
  let x=218;
  nums.forEach((n,i)=>{
    const width=546*n/75;
    g.data([x,591,width-2,48],cols[i],.69+.31*sample);
    x+=width;
    ink(g,names[i],303+i*181,690,22,cols[i],.69+.31*sample);
  });
  ink(g,'75K',696,399,48,P.white,1,'number');
  anchor(g,'每题独立采样 16 答 · 16 Responses per Question',1110,265,1,26);
  const hub:Point=[863,503];
  wire(g,[[771,615],[800,615],hub],b.frame,P.lightCyan,1);
  for(let i=0;i<16;i++){
    const y=333+i*22.5;
    const path:Point[]=[hub,[909,503],[1020,y],[1122,y]];
    const col=cols[i%3],a=.52+.48*answers;
    g.path(path,col,1.65,a,true);
    // Each answer has its own internal sequence of reasoning steps.
    for(let j=0;j<3;j++)token(g,1135+j*23,y,13+(i+j)%5,7+(i+2*j)%4,col,a);
    g.path([[1202,y],[1258,y],[1330,503],[1370,503]],P.gold,1.2,a*.65,true);
  }
  g.dot(...hub,9,P.white,1,true);
  g.glass([1370,402,308,201],P.gold,.71+.29*product);
  ink(g,'1.2M',1524,479,65,P.gold,.62+.38*product,'number');
  ink(g,'Training examples',1524,552,25,P.white);
  anchor(g,'训练样本数 · 75K × 16 = 1.2M Examples',1346,759,.65+.35*product,27);
}
