import {ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, between, bracket, cubic, folio, label, number, signal, trace, type Painter, type Point} from './drafting';

export const controlledTraining: Painter = (g,b) => {
  anchors(g,b,[
    ['learned','模型式质量筛选终成主流','Learned Filtering Becomes Norm'],
    ['bench','锁死架构与算力公平比数据','Hold Model & Compute Fixed'],
    ['baseline','DCLM 基线语料广为采用','Widely Adopted Open Baseline'],
  ]);
  const rig = b.fade('bench',1.3);
  const oldInk = 1-ease(rig/.48), newInk = ease((rig-.52)/.48);
  const swap = between(b,'compare','baseline');
  const lock = b.fade('budget',.95);
  const patch = between(b,'swap','baseline');
  const narrow = b.fade('doubt',1.2)*(1-b.fade('turn',1.2));

  label(g,'DataComp-LM',1384,198,42,b.fade('dclm'));
  const histories = ['RefinedWeb','FineWeb','Dolma'];
  const alternatives = ['规则管线','学习式管线','候选管线'];
  const rack = ['refined','fine','dolma'];
  for (let i=0;i<3;i++) {
    const y = 249+151*i;
    const inserted = i===0 ? rig*(1-swap) : i===1 ? swap : 0;
    const x = 250+52*inserted;
    const seen = b.fade(rack[i],.56);
    const color = [P.blue,P.green,P.purple][i];
    g.line([246,y+104,857,y+104],P.axis,2,.67,false,true);
    g.glass([x,y,515,82],color,.16+.84*seen);
    label(g,histories[i],x+28,y+41,34,seen*oldInk,'left');
    label(g,alternatives[i],x+28,y+41,31,newInk,'left');
    // Different filter combs slide along the same pair of guide rails.
    for (let k=0;k<6;k++) {
      const px=x+321+k*26, span=(12+((k+i*2)%4)*4)*(1-.52*narrow);
      g.line([px,y+41-span,px,y+41+span],color,5,.20+.80*seen);
    }
    g.path([[x+515,y+28],[x+538,y+28],[x+538,y+54],[x+515,y+54]],color,2,seen,true);
  }

  const pinY=mix(290,441,swap);
  g.path([[878,290],[909,290],[909,592],[878,592]],P.axis,2,.7,true);
  g.line([878,441,909,441],P.axis,2,.7);
  g.data([898,pinY-7,22,14],P.gold,.84*rig);
  const lead: Point[]=[[923,pinY],[989,pinY],[989,435],[1067,435]];
  g.path(lead,P.gold,2.5,rig,true);
  signal(g,lead,patch,P.white);

  g.glass([1089,259,569,340],P.blue,.23+.77*b.fade('dclm'));
  g.line([1114,426,1633,426],P.lightCyan,1.5,.65);
  label(g,'模型架构',1126,312,30,.4+.6*rig,'left');
  label(g,'Model architecture',1126,368,28,.4+.6*rig,'left');
  label(g,'训练预算',1126,476,30,.4+.6*rig,'left');
  label(g,'Training budget',1126,533,28,.4+.6*rig,'left');
  const layers = [[1461,330],[1522,306],[1522,358],[1583,330]] as Point[];
  for (const [i,j] of [[0,1],[0,2],[1,3],[2,3]])
    g.line([...layers[i],...layers[j]],P.lightCyan,2,.7);
  layers.forEach(([x,y])=>g.dot(x,y,7,P.white,.35+.65*b.fade('architecture')));
  for (let i=0;i<5;i++) g.data([1442+i*30,492,19,42],P.gold,.25+.62*lock);
  g.path([[1607,470],[1621,470],[1621,554],[1607,554]],P.gold,3,lock,true);
  for (const x of [1089,1658]) {
    const dir=x===1089?1:-1;
    g.path([[x+dir*35,237],[x-dir*12,237],[x-dir*12,621],[x+dir*35,621]],P.gold,3,lock,true);
  }

  bracket(g,249,856,727,newInk);
  label(g,'可替换的数据管线',553,774,27,newInk);
  const released = b.fade('baseline',.8);
  g.line([1376,622,1376,654],P.gold,2.5,released,true);
  folio(g,1136,677,63,81,[.9,1,.64],P.lightCyan,released);
  label(g,'DCLM-Baseline',1414,716,40,released);
  bracket(g,1235,1604,763,b.fade('adopt'));
  g.text('Li et al., 2024 · DCLM',1658,849,20,'source',{align:'right',font:'serif'});
};

export const rawPool: Painter = (g,b) => {
  anchors(g,b,[
    ['raw','原始未筛大池达 240T 词元','DCLM-pool: 240T Raw Tokens'],
    ['bottleneck','原始体量早已不是瓶颈','Raw Volume Not the Bottleneck'],
    ['carve','核心决战精准淘出高质金沙','Carving Out Valuable Slice'],
  ]);
  const fill = between(b,'assemble','raw');
  const sift = between(b,'bottleneck','noise');
  const picked = between(b,'carve','gpu');
  label(g,'DCLM-pool',260,196,43,b.fade('reservoir'), 'left');
  number(g,'240T',1514,192,62,b.fade('raw',.75));
  g.glass([248,254,1424,429],P.blue,.88);
  // Horizontal bands are repetitions of the same page furniture across crawls.
  const keepRow=3, keepStart=9, keepEnd=11;
  for (let r=0;r<7;r++) {
    const y=300+52*r;
    for (let c=0;c<14;c++) {
      const x=279+c*100, motif=(c+2*r)%5;
      const k=ease((fill-(.018*c+.046*r))/.42);
      const selected=r===keepRow && c>=keepStart && c<=keepEnd;
      const color=selected ? P.gold : motif===0 ? P.lightCyan : P.gloss;
      const ink=selected ? .34+.55*picked : (.44+.08*(motif%3))*(1-.47*picked);
      const width=selected ? [83,71,58][c-keepStart] : [63,48,73,55,70][motif];
      g.data([x,y,width*k,6],color,ink*k);
      g.line([x,y+15,x+width*.72*k,y+15],color,2.6,.67*ink*k);
      if (motif===1 || motif===3) g.line([x,y+24,x+width*.52*k,y+24],color,2,ink*k);
    }
  }
  const scanX=mix(278,1585,sift);
  g.line([scanX,277,scanX,657],P.lightCyan,2,.66*Math.sin(Math.PI*sift));
  // The jaws close on a printed passage; the inventory ruler still spans the entire bin.
  const x0=mix(275,1158,picked), x1=mix(1645,1474,picked);
  const y0=mix(270,433,picked), y1=mix(668,503,picked);
  for (const [x,sign] of [[x0,1],[x1,-1]]) {
    g.path([[x+sign*18,y0],[x,y0],[x,y1],[x+sign*18,y1]],P.gold,2.7,b.fade('carve',.65),true);
  }
  bracket(g,248,1672,725,.85);
  label(g,'未筛选的原始词元',248,779,29,b.fade('raw'),'left');
  label(g,'模型训练读入量另计',1475,779,29,b.fade('model')*(1-b.fade('bottleneck')));
  label(g,'重复模板与广告',948,779,27,b.fade('spam')*(1-picked));
  label(g,'可训练正文',1475,779,29,b.fade('carve'));
};

export const prefilters: Painter = (g,b) => {
  anchors(g,b,[
    ['extract','WARC 抽取先清底层结构','Clean WARC Text First'],
    ['language','语种、规则、去重 3 级前置筛选','Lang-ID, Rules & Near-Dedup'],
    ['classifier','清完显性垃圾再进分类器','Classifier Cuts Final Layer'],
  ]);
  const xs=[363,654,945,1236,1527];
  const names=['WARC','English','Rules','Near-dedup','Classifier'];
  const captions=['抽取正文','识别英语','清理格式','折叠副本','学习式评分'];
  const cues=['extract','language','rules','dedup','classifier'];
  const colors=[P.blue,P.lightCyan,P.green,P.purple,P.gold];
  const middle=465;
  const stations=[248,...xs,1671];
  const heights=[174,153,127,101,74,50,43];
  const hi:Point[]=stations.map((x,i)=>[x,middle-heights[i]]);
  const lo:Point[]=stations.map((x,i)=>[x,middle+heights[i]]);
  g.path(hi,P.lightCyan,2,.74,true);
  g.path(lo,P.lightCyan,2,.74,true);
  for (let i=0;i<13;i++) {
    const offset=(i-6)/6;
    // Outer streams end at a specific sieve; only the central family reaches the scorer.
    const last=Math.abs(i-6)>=5 ? 1 : Math.abs(i-6)===4 ? 2 : Math.abs(i-6)===3 ? 3 : Math.abs(i-6)===2 ? 4 : 6;
    const stream:Point[]=stations.slice(0,last+1).map((x,j)=>[x,middle+offset*(heights[j]-14)]);
    const ink=.28+.42*b.fade('pool');
    g.path(stream,i===6?P.gold:P.blue,i===6?3:1.6,ink,true);
    const pass=between(b,'funnel',cues[Math.min(last-1,4)]);
    signal(g,stream,ease((pass-.035*(i%3))/.92),i===6?P.gold:P.lightCyan);
  }
  const english:Point[]=[[654,middle],[945,middle]];
  signal(g,english,between(b,'english','rules'),P.white);
  const scrub=between(b,'rules','trash');
  const template:Point[]=[[776,418],[818,418],[832,437],[864,437],[877,427],[931,427]];
  trace(g,template,scrub,P.coral,3,1-b.fade('trash'));
  const fold=between(b,'dedup','collapse');
  for(const d of [-27,0,27]) {
    const y=middle+d*(1-fold);
    g.line([1094,y,1221,y],P.lightCyan,2.5,b.fade('dedup')*(1-b.fade('clean')));
  }
  xs.forEach((x,i)=>{
    const height=heights[i+1], a=b.fade(cues[i],.7);
    const color=colors[i];
    const ink=.20+.67*a;
    // Rails and jaws straddle the stream, leaving its paper fibres visible.
    label(g,names[i],x,215,33,.52+.48*a);
    g.line([x,252,x,middle-height-22],P.axis,1.5,.69,false,true);
    for(const k of [-1,1]){
      const y=middle+k*(height+9);
      g.data([x-21,y-7,42,14],color,ink);
    }
    g.line([x,middle-height+5,x,middle+height-5],color,2,ink);
    g.line([x,middle+height+22,x,648],P.axis,1.5,.69);
    label(g,captions[i],x,679,27,.45+.55*a);
    label(g,String(i+1),x,748,25,.42+.58*a);
  });
  let carriage=xs[0];
  for(let i=1;i<xs.length;i++) carriage+=(xs[i]-xs[i-1])*b.fade(cues[i],.9);
  bracket(g,carriage-39,carriage+39,779,.92);
  const wet=b.fade('warc')*(1-b.fade('language'));
  label(g,'HTML → 正文',379,825,24,wet);
  label(g,'跳过 WET',683,825,24,b.fade('wet')*(1-b.fade('language')));
  const clean=b.fade('clean');
  const nose=cubic([1527,middle],[1570,middle],[1620,middle],[1671,middle]);
  trace(g,nose,between(b,'classifier','cut'),P.gold,4,clean);
};
