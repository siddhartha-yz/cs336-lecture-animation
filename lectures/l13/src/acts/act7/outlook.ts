import {PALETTE as P} from '../../theme/palette';
import {bracket, label, leaf, legend, pane, reveal, route, type Scene} from './drawing';

export const synthetic: Scene = (g,b) => {
  legend(g,b,'Common Pile   /   Trace the teacher',[
    ['skip','主动放弃合成文本 · Deliberately Skips Synthetic Data'],
    ['weights','权重许可无法证明上游授权 · MIT Weights Hide Upstream'],
    ['barrier','拒绝间接洗白，守住端到端溯源 · Rejects Indirect Laundering']
  ]);
  const upstream=reveal(b,'upstream'), weights=reveal(b,'weights');
  const distill=reveal(b,'distill',86), block=reveal(b,'barrier',62);
  label(g,'Training corpus',398,235,32);
  label(g,'Open-weight teacher',871,235,32);
  label(g,'Synthetic outputs',1271,235,32,reveal(b,'synthetic'));
  for(let i=0;i<3;i++) leaf(g,277+54*i,342+19*i,99,135,P.coral,.34+.66*upstream);
  route(g,[[496,431],[670,431]],reveal(b,'teacher',80),P.coral,.45+.55*upstream);
  g.glass([678,324,360,215],P.blue,.38+.62*weights);
  // Weight license physically attaches to the teacher alone.
  for(const [i,n] of [3,4,2].entries()) {
    for(let j=0;j<n;j++){
      const x=741+i*105, y=431+(j-(n-1)/2)*38;
      if(i<2) {
        const next=i===0?4:2;
        for(let k=0;k<next;k++)
          g.line([x,y,x+105,431+(k-(next-1)/2)*38],P.lightCyan,1.4,.55);
      }
      g.dot(x,y,6,P.white,.85);
    }
  }
  pane(g,[743,578,230,74],P.green,'MIT weights',reveal(b,'mit'),30);
  g.line([858,540,858,577],P.green,2,reveal(b,'mit'));
  route(g,[[1039,431],[1169,431]],reveal(b,'outputs',78),P.lightCyan,.75);
  for(let i=0;i<2;i++) leaf(g,1179+i*53,353+i*25,102,132,P.lightCyan,.3+.7*distill);
  route(g,[[1347,431],[1463,431]],distill,P.gold,.35+.65*distill);
  g.data([1480,262,16,304],P.gold,.4+.6*block);
  for(const d of [-1,1]) {
    g.line([1488,434,1488+85*block,434+d*95],P.gold,3,block);
  }
  label(g,'Unlicensed works',400,612,30,upstream);
  label(g,'Admission blocked',1484,613,31,block);
  bracket(g,259,692,1317,.2+.8*reveal(b,'provenance'));
};

export const results: Scene = (g,b) => {
  legend(g,b,'Common Pile   /   Benchmark comparisons',[
    ['old','达到或超过初代 LLaMA 1 与 MPT 水平 · Competitive with LLaMA 1 & MPT'],
    ['trail','仍落后于训练词元更多的 Qwen · Still Trails Qwen'],
    ['frontier','开放许可语料仍有潜力 · Not the Final Word Yet']
  ]);
  const old=reveal(b,'old'), current=reveal(b,'corpus'), rival=reveal(b,'qwen');
  // Rungs encode the reported ordering only. There is no score axis or
  // interpolated benchmark value in the source.
  const rungs=[
    {x:262,y:506,w:420,c:P.gloss,a:old,title:'LLaMA 1 / MPT',note:'2023 open models'},
    {x:718,y:381,w:455,c:P.blue,a:current,title:'Common Pile model',note:'Openly licensed text'},
    {x:1210,y:256,w:434,c:P.purple,a:rival,title:'Qwen',note:'More training tokens'}
  ];
  rungs.forEach(({x,y,w,c,a,title,note},i)=>{
    const t=.24+.76*a;
    g.glass([x,y,w,104],c,t);
    label(g,title,x+w/2,y+52,36,t);
    g.line([x,y+125,x+w,y+125],c,2.5,t,false,true);
    label(g,note,x+w/2,y+171,26,i===2?reveal(b,'tokens'):a);
    if(i<2) {
      const next=rungs[i+1], mid=(x+w+next.x)/2;
      route(g,[[x+w,y+52],[mid,y+52],[mid,next.y+52],[next.x,next.y+52]],
        reveal(b,i===0?'capable':'trail',96),P.gold,.68);
    }
  });
  bracket(g,271,713,402,.25+.75*old);
  bracket(g,721,594,448,reveal(b,'capable'));
  label(g,'More open mileage ahead',1242,681,39,reveal(b,'curation'));
};

export const closing: Scene = (g,b) => {
  legend(g,b,'Training data   /   From live services to the model',[
    ['data','训练数据从不凭空而来 · Data Does Not Fall from the Sky'],
    ['messy','数据工程仍依赖经验与直觉 · Still Messy & Vibe-Driven'],
    ['next','下讲深挖后训练、过滤与去重 · Next: Data II & Deduplication']
  ]);
  const stages=[
    ['Live services','services'],['Crawlers','crawlers'],['Rights','law'],['Extraction','parse'],
    ['Filtering','filter'],['Dedup','dedup'],['Model','research']
  ];
  stages.forEach(([name,cue],i)=>{
    const x=321+213*i, t=reveal(b,cue,30);
    const c=i===2?P.gold:i===6?P.green:P.lightCyan;
    const a=.25+.75*t;
    if(i<6) route(g,[[x+72,322],[x+139,322]],reveal(b,stages[i+1][1],50),c,.72);
    if(i===0) {
      for(const dy of [-32,5]){
        g.glass([x-52,322+dy,104,27],c,a);
        g.dot(x+33,335+dy,3,P.white,a);
      }
    } else if(i===1) {
      for(const dy of [-31,0,31]){
        g.line([x-42,322,x+35,322+dy],c,2,a,false,true);
        g.dot(x+35,322+dy,7,c,a,true);
      }
      g.dot(x-42,322,9,c,a,true);
    } else if(i===2) {
      leaf(g,x-30,278,61,88,c,a);
    } else if(i===3) {
      g.rect([x-54,285,108,74],c,2,a,true);
      for(let j=0;j<3;j++) g.line([x-32,303+18*j,x+29-6*j,303+18*j],c,2,a);
    } else if(i===4) {
      g.path([[x-48,285],[x+48,285],[x+9,332],[x+9,356],[x-9,356],[x-9,332],[x-48,285]],c,2,a,true);
    } else if(i===5) {
      const fuse=reveal(b,'dedup',70);
      for(const d of [-1,0,1]) leaf(g,x-21+d*24*(1-fuse),294+d*10*(1-fuse),46,58,c,a*(d===0?1:1-fuse));
    } else {
      for(const dy of [-24,24]) {
        g.line([x-36,322+dy,x+34,322],c,2,a,false,true);
        g.dot(x-36,322+dy,8,c,a,true);
      }
      g.dot(x+34,322,10,c,a,true);
    }
    label(g,name,x,412,28,a);
  });
  const data=reveal(b,'data'), messy=reveal(b,'messy');
  route(g,[[269,316],[226,316],[226,663],[278,663]],reveal(b,'token',85),P.lightCyan,.35+.65*data);
  leaf(g,279,626,57,77,P.lightCyan,.24+.76*data);
  bracket(g,265,477,1390,.35+.65*data);
  label(g,'Data does not fall from the sky',960,543,45,data);
  label(g,'Still messy & vibe-driven',621,634,32,messy);
  const assignment=reveal(b,'assignment');
  label(g,'Assignment 4 · Research frontier',1265,634,32,assignment);
  const next=reveal(b,'next',42);
  g.path([[901,667],[901,707],[971,707]],P.gold,2,next,true);
  label(g,'Lecture 14 · Data II',1290,710,34,next);
  label(g,'Post-training data',1128,848,25,reveal(b,'post'));
  label(g,'Filtering',1375,848,25,reveal(b,'filtering'));
  label(g,'Deduplication',1584,848,25,reveal(b,'last',18));
  // The shared compositor holds this final, quiet pose for the signed 90 frames.
  const hush=1-.76*reveal(b,'last',39);
  for(const mark of g.items) mark.a*=hush;
};
