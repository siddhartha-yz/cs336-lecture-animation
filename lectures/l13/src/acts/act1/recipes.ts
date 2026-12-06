import {Clock, Stage, P, bracket, drawRoute, ease, ink, legends, lock, mix, on, packet,
  phase, source, travel, until, type Point} from './drawing';

export function report(g:Stage,b:Clock) {
  const a=on(b,'opening'), open=on(b,'report',42), headings=a*mix(.78,1,open);
  const left=165,right=1755,top=164,bottom=758,division=[686,1209];
  // One ruled report spread. The black third column shares its folio and baseline
  // with the two disclosed sections; its absence is visible even before the quote.
  g.rect([left,top,right-left,bottom-top],P.lightCyan,1.8,a,true);
  g.line([left,337,right,337],P.blue,2,a,false,true);
  for(const x of division)g.line([x,top,x,626],P.blue,1.8,a,false,true);
  g.line([left,626,division[1],626],P.blue,1.8,a,false,true);
  ink(g,'Stanford CS336',left,112,43,on(b,'opening')*until(b,'report'),'left');
  ink(g,'Lecture 13',right,114,32,on(b,'lecture')*until(b,'report'),'right');
  ink(g,'Llama 3 Technical Report',left,112,48,open,'left');
  ink(g,'Meta',right,114,30,on(b,'weights'),'right');
  const fields=['Architecture','Training Procedures','Training Data'];
  const centers=[426,947,1482], lights=[on(b,'architecture'),on(b,'training'),on(b,'omission')];
  for(const [i,name] of fields.entries()){
    const x=centers[i],c=i===2?P.gold:P.green;
    ink(g,name,x,239,i===1?39:43,headings);
    g.line([x-144,299,x+144,299],c,2,a*.33);
    g.line([x-144,299,x-144+288*lights[i],299],c,4,lights[i]);
  }
  const blocks=['Attention','Feed-forward'];
  const architecture=a*mix(.72,1,lights[0]), training=a*mix(.72,1,lights[1]);
  for(const [i,block] of blocks.entries()){
    const y=395+136*i;
    g.glass([270,y,279,70],P.green,architecture);
    ink(g,block,409,y+35,29,a);
    const path:Point[]=[[551,y+35],[602,y+35],[602,498],[558,498]];
    g.path(path,P.green,2,architecture,true);
  }
  g.line([409,467,409,510],P.green,2.6,architecture,true);
  const steps=['Pretraining','Post-training'];
  for(const [i,step] of steps.entries()){
    const y=398+i*124;
    g.glass([786,y,316,76],P.green,training);
    ink(g,step,944,y+38,33,a);
  }
  g.line([944,476,944,504],P.green,2.6,training,true);
  for(const [i,x] of centers.slice(0,2).entries()){
    const t=lights[i];
    drawRoute(g,[[x-26,690],[x-7,709],[x+30,672]],t,P.green,t,8);
  }
  const missing=on(b,'data');
  g.rect([1253,376,454,139],P.gold,2,a*mix(.30,1,missing),true,true);
  const question=a*until(b,'vague');
  ink(g,'?',1480,446,88,question,'center',P.gold);
  ink(g,'"a variety of data sources"',1480,446,32,on(b,'vague'));
  const k=on(b,'secrecy');
  for(const [i,[name,cue]] of [['Competitive Edge','competitive'],['Copyright Liability','copyright']].entries()){
    const x=1349+257*i, t=on(b,cue,16);
    lock(g,x,606,1.27,P.gold,k,mix(.35,1,t));
    ink(g,name,x,710,24,t);
  }
  const scan=travel(b,'recap','evaluation'), target=travel(b,'next','ingredient');
  const column=mix(mix(0,1,scan),2,target);
  const lo=202+526*column;
  bracket(g,lo,lo+437,312,a*until(b,'architecture'));
  const reading=travel(b,'architecture','omission');
  bracket(g,202+1052*reading,639+1052*reading,312,on(b,'architecture'));
  legends(g,b,[
    ['weights','架构流程公开数据成谜 · Open Weights, Opaque Data'],
    ['variety','一句多种来源含糊带过 · "A Variety of Data Sources"'],
    ['secrecy','商业壁垒与版权诉讼风险 · Competition & Legal Risk'],
  ]);
  source(g,'Dubey et al., 2024 · Llama 3',open);
}

export function labor(g:Stage,b:Clock) {
  const a=on(b,'opening'), before=on(b,'before'), now=on(b,'today',45);
  const left=a*mix(1,.18,now), team=on(b,'teams'), distributed=travel(b,'tail','teams');
  const xs=172,xr=878,end=1748;
  ink(g,'Pre-Foundation',xs,121,42,a,'left');
  ink(g,'Long-Tail Curation & Cleaning',xr,121,43,a,'left');
  // Three different supervised relations pass through a single annotator.
  // The same premise is sufficient for entailment, contradiction, or neither.
  g.glass([xs,188,622,366],P.blue,left);
  ink(g,'Hand-Labeling Examples',xs+34,238,32,a,'left');
  const rows=[['p \\land q \\to p','Entails'],['p \\land q \\to \\neg p','Contradicts'],['p \\to q','Neutral']];
  for(const [i,[pair,result]] of rows.entries()){
    const y=314+i*84, mark=ease((b.frame-b.row.cues.label-22*i)/24);
    g.tex(pair, 222, y, 30, 'formula', {align: 'left', color: P.white, a});
    g.line([440,y,487,y],P.lightCyan,2,left,true);
    ink(g,result,519,y,30,before*mix(.76,1,mark),'left');
    g.data([753,y-11,13,22],P.green,.87*mark*left);
  }
  const sequential=travel(b,'label','oneByOne');
  bracket(g,xs+35+340*sequential,xs+205+340*sequential,533,left);
  ink(g,'Architecture / Kernels',xs,603,33,a,'left');
  g.path([[xs,664],[xs,742],[794,742],[794,664]],P.lightCyan,2.2,a,true);
  // Each pair of contacts works on the same codebase; the code cannot fan out.
  for(const [i,key] of ['architecture','kernels'].entries()){
    const x=225+i*191,active=on(b,key);
    g.glass([x,646,150,68],P.blue,a*mix(.55,1,active));
    ink(g,i?'Kernels':'Model',x+75,680,24,a);
    g.line([x+75,715,x+75,741],P.blue,2,a);
  }
  ink(g,'Shared code',742,684,24,on(b,'code'),'right');

  const names=['Web','Books','Papers','Code','Math'];
  const tracks=['Collect','Audit','Refine'];
  g.path([[xr,188],[xr,742],[end,742],[end,188]],P.blue,2.4,a,true);
  for(const [i,name] of tracks.entries()){
    const x=1196+212*i;
    ink(g,name,x,234,29,a);
    const action=on(b,['collecting','auditing','refining'][i],18);
    g.line([x-66,269,x+66,269],P.blue,2.2,a);
    g.line([x-66,269,x-66+132*action,269],P.gold,3.6,action);
  }
  for(const [row,name] of names.entries()){
    const y=321+84*row, unrack=ease((distributed-row*.095)/.61);
    ink(g,name,xr+35,y,28,a,'left');
    g.line([1060,y,1704,y],P.blue,2,a*mix(.32,.85,unrack));
    for(let col=0;col<3;col++){
      const x=1122+212*col;
      const inUse=on(b,['source','cleaning','parallel'][col]);
      const intake=on(b,'curation')*(col===0?.80:.42)*ease((5-row)/4);
      const strength=a*mix(.18,1,Math.max(unrack,intake,row===0?inUse:0));
      g.glass([x,y-26,150,52],P.blue,strength);
      // Individual work items and their output port live in dedicated bays.
      for(let j=0;j<3;j++){
        const h=13+6*((row+col+j)%3);
        g.data([x+24+22*j,y+14-h,12,h],P.lightCyan,.88*strength);
      }
      g.dot(x+122,y,5.5,P.green,strength,true);
      if(col<2)packet(g,[[x+151,y],[x+211,y]],phase(b,'parallel',100,row*.17),P.gold,team);
    }
  }
  const active=travel(b,'collecting','refining');
  bracket(g,1115+420*active,1277+420*active,715,now);
  legends(g,b,[
    ['before','从逐条标样转长尾治理 · From Labels to Curation'],
    ['parallel','数据清洗天然易并行摊开 · Long-Tail Effort Parallelizes'],
    ['frontier','实验室数据团队规模庞大 · Large Dedicated Data Teams'],
  ]);
}

export function diets(g:Stage,b:Clock) {
  const a=on(b,'opening'), stages=on(b,'stages'), quality=travel(b,'enormous','quality');
  const edges=[168,702,1225,1750],center=447;
  const heights=[182,133,89,45],colors=[P.blue,P.green,P.gold] as const;
  const stagesData=[
    {name:'1. Pretraining', cue:'pre', labels:['Web','Papers','Proofs'], spoken:['web','papers','proofs'], recipe:'OLMo 2', ref:'olmo'},
    {name:'2. Mid-Training', cue:'mid', labels:['High-Quality','Synthetic','Long Context'], spoken:['mid','synthetic','long'], recipe:'Dolmino', ref:'dolmino'},
    {name:'3. Post-Training', cue:'post', labels:['Chat / Code','Reasoning','Safety / RL'], spoken:['chat','reasoning','safety'], recipe:'Tulu 3', ref:'tulu'},
  ];
  ink(g,'Training mixture',edges[0],110,43,a,'left');
  ink(g,'Corpus volume',edges[3],111,31,a,'right');
  for(const [i,s] of stagesData.entries()){
    const l=edges[i]+(i?17:0),r=edges[i+1]-(i===2?0:17),width=r-l;
    const cx=(l+r)/2, h0=heights[i],h1=heights[i+1], color=colors[i];
    const awake=on(b,s.cue), intensity=a*mix(.70,1,awake);
    ink(g,s.name,cx,211,36,stages);
    const half=(t:number)=>mix(h0,h1,t)*mix(.79,1,quality);
    // Orthographic cross-sections of a narrowing flow. The strands represent
    // document streams; their spacing carries volume, without a fictitious ratio.
    for(const sign of [-1,1]){
      g.line([l,center+sign*half(0),r,center+sign*half(1)],color,2.5,intensity,false,true);
    }
    for(let lane=0;lane<7;lane++){
      const level=(lane-3)/3.7, y0=center+level*half(0),y1=center+level*half(1);
      const path:Point[]=[[l,y0],[r,y1]];
      // Thick sheets of documents at the intake taper to fine threads at
      // the output. The white edges stay one pixel wide on either side.
      const thickness=[16,10,5][i];
      g.path(path,P.white,thickness+2.4,intensity*.90,true);
      g.path(path,color,thickness,intensity,true);
      const t=phase(b,'opening',250+13*i,lane*.136+.21*i);
      packet(g,path,t,color,.9*intensity,6);
    }
    if(i<2){
      const x=edges[i+1],blur=on(b,'blurry');
      g.line([x,262,x,631],P.white,1.7,a*mix(.51,.9,blur),false,true,true);
    }
    s.labels.forEach((label,j)=>{
      const positions=[l+14,cx,r-12],align=(['left','center','right'] as const)[j];
      if(i===2&&j!==1){
        const second=j===0?'code':'rl';
        ink(g,j===0?'Chat':'Safety',positions[j],665,25,on(b,s.spoken[j])*until(b,second),align);
        ink(g,label,positions[j],665,25,on(b,second),align);
      }else{
        ink(g,label,positions[j],665,25,on(b,s.spoken[j]),align);
      }
    });
    const ledger=on(b,s.ref);
    g.line([l,744,r,744],color,2.2,a,false,true);
    ink(g,s.recipe,cx,711,29,ledger);
    const review=on(b,'inspect');
    g.data([l,741,width*review,5],color,.86*review);
  }
  const inspect=travel(b,'olmo','tulu');
  const centerX=435+1045*inspect;
  bracket(g,centerX-207,centerX+207,764,on(b,'open'));
  const compare=travel(b,'enormous','smaller'),later=travel(b,'pre','post');
  // The first pass follows volume; when the narrated tour starts, follow the
  // three diets in their reading order on a separate, cleared index rail.
  bracket(g,359+1070*compare-155,359+1070*compare+155,169,a*until(b,'pre'));
  const guide=426+1060*later;
  bracket(g,guide-155,guide+155,169,on(b,'pre')*until(b,'open'));
  legends(g,b,[
    ['enormous','三大阶段体量缩纯度升 · Volume Shrinks, Quality Rises'],
    ['pre','预训中训后训三段食谱 · Pre / Mid / Post-Training'],
    ['open','全开源 OLMo 2 透视全链 · Full Transparency in OLMo 2'],
  ]);
  source(g,'OLMo 2 · Dolmino · Tulu 3',on(b,'olmo'));
}
