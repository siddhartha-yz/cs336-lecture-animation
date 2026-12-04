import {ease, mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, between, bracket, folio, label, number, signal, trace, type Painter, type Point} from './drafting';

export const choosePositive: Painter = (g,b) => {
  anchors(g,b,[
    ['train','训练极速线性质量分类器','Train fastText Classifier'],
    ['prior','超越传统维基词条与外链','Beyond Wikipedia Proxies'],
    ['question','DCLM 究竟选了哪对奇兵正例？','What Positive Pair Won?'],
  ]);
  const ask=b.fade('question',.75), old=b.fade('prior');
  const retired=.45*between(b,'challenge','heuristic')+.55*between(b,'heuristic','question');
  const fullQuestion=b.row.captions.filter(([f])=>f>=b.row.cues.challenge).map(c=>c[2]).join('');
  g.rect([204,132,1512,68],P.gold,1.5,ask);
  g.text(fullQuestion,960,166,24,'question',{a:ask});

  // Both class sockets feed the same linear training head.
  g.glass([247,284,373,308],P.blue,.47);
  label(g,'此前的正例',433,326,31,.87);
  const past=[['Wikipedia articles','article'],['Wikipedia citations','citations']];
  past.forEach(([name,cue],i)=>{
    const x=284-13*retired, y=395+100*i-17*retired, a=b.fade(cue,.58)*(1-.37*retired);
    folio(g,x,y-23,39,50,[1,.7],P.lightCyan,a);
    label(g,name,x+65,y+1,25,a,'left');
  });
  g.glass([1300,284,373,308],P.blue,.22+.78*b.fade('negative',.72));
  label(g,'普通网页负例',1486,326,31,.75+.25*b.fade('negative'));
  for(let i=0;i<3;i++){
    const drop=(1-b.fade('negative',.72))*(26+i*7);
    folio(g,1341+i*97,396-drop,75,93,[.82,1,.54],P.lightCyan,b.fade('negative',.72));
  }
  label(g,'Generic web pages',1486,540,27,b.fade('negative'));
  g.rect([699,261,522,354],P.gold,2.8,.30+.70*b.fade('positive'),true);
  label(g,'DCLM 正例槽',960,313,31,.3+.7*b.fade('positive'));
  const jaw=23+13*b.fade('pair',.85);
  for(const [x,dir] of [[720,1],[1200,-1]]) {
    g.path([[x+dir*jaw,357],[x,357],[x,490],[x+dir*jaw,490]],P.gold,3,.28+.72*ask,true);
  }
  g.text('?',960,424,115,'question',{font:'math',a:.14+.86*ask});
  label(g,'What unexpected pair of positive sources',960,533,23,ask);
  label(g,'did DCLM pick to beat every heuristic?',960,577,23,ask);

  const left:Point[]=[[435,611],[435,705],[684,705]];
  const right:Point[]=[[1486,611],[1486,705],[1236,705]];
  for (const wire of [left,right]) g.path(wire,P.blue,2,.76,true);
  signal(g,left,between(b,'article','citations'),P.lightCyan,old);
  signal(g,right,between(b,'negative','article'),P.lightCyan);
  g.line([960,633,960,655],P.gold,2,ask,true);
  g.glass([704,668,512,74],P.green,.32+.68*b.fade('fast'));
  label(g,'fastText Classifier',960,705,37,.45+.55*b.fade('train'));
  // The join compositor freezes this drawing, then places the dial at (960,831).
};

export const positivePair: Painter = (g,b) => {
  anchors(g,b,[
    ['total','20 万正例双源奇兵合璧','200K Positives Combined'],
    ['hermes','指令集配通俗科普问答','OpenHermes 2.5 + Reddit ELI5'],
    ['wins','受控评测横扫旧手工管线','Crushes Earlier Heuristics'],
  ]);
  const pairing=b.fade('pair');
  label(g,'正例来源',602,207,32,pairing);
  const colors=[P.blue,P.gold];
  const dies=[
    {x:249, cue:'hermes', tag:'OpenHermes 2.5', detail:'GPT-4 指令回复', detailCue:'gpt'},
    {x:619, cue:'reddit', tag:'Reddit ELI5', detail:'通俗科普问答', detailCue:'explain'},
  ];
  for(const [i,{x,cue,tag,detail,detailCue}] of dies.entries()){
    const dock=b.fade(cue,.9), y=mix(272,250,dock), ink=.17+.83*dock;
    const color=colors[i], cx=x+161;
    g.glass([x,y,322,325],color,ink);
    // The engraved images show instruction → response and a branching discussion.
    if(i===0){
      folio(g,cx-88,y+51,67,86,[1,.57,.77],P.lightCyan,dock);
      g.line([cx-4,y+92,cx+17,y+92],P.white,2,dock,true);
      signal(g,[[cx-4,y+92],[cx+17,y+92]],between(b,'instruction','gpt'),P.white);
      folio(g,cx+37,y+51,67,86,[.69,1,.85,.64],P.lightCyan,dock);
    } else {
      g.path([[cx-88,y+51],[cx-88,y+114],[cx-53,y+114]],color,2,dock);
      const lens=[112,92,69];
      lens.forEach((w,k)=>{
        const inset=k===0?0:32, yy=y+46+k*38;
        g.line([cx-62+inset,yy,cx-62+inset+w,yy],P.white,3,dock);
        g.line([cx-62+inset,yy+12,cx-62+inset+w*.68,yy+12],color,2,dock);
      });
    }
    g.line([x+25,y+174,x+297,y+174],color,1.5,ink);
    label(g,tag,cx,y+218,34,dock);
    label(g,detail,cx,y+279,26,b.fade(detailCue));
  }
  bracket(g,249,941,633,pairing,30);
  number(g,'200K',499,710,62,b.fade('total'));
  label(g,'正例合计',711,710,31,b.fade('total'));
  const mixCue=between(b,'mixture','eval');
  const bus:Point[]=[[968,408],[1030,408],[1030,472],[1076,472]];
  g.path(bus,P.gold,2,.32+.54*b.fade('mixture'),true);
  signal(g,bus,mixCue,P.gold);

  const evalInk=b.fade('eval'), win=b.fade('wins',1.1);
  label(g,'受控下游评测',1386,206,32,.38+.62*evalInk);
  // Equal spacings denote ordinal positions, without inventing benchmark scores.
  label(g,'参照',1382,286,23,evalInk);
  label(g,'领先',1601,286,23,evalInk);
  for(const x of [1382,1601]) g.line([x,320,x,629],P.axis,1.5,.3+.5*evalInk,false,true,true);
  const origin=1105;
  for(const [i,name] of ['既有手工管线','fastText'].entries()){
    const y=377+i*169;
    label(g,name,origin,y,28,.38+.62*(i?b.fade('student'):evalInk),'left');
    g.line([origin,y+54,1652,y+54],P.axis,1.6,.53,false,true);
    const w=i?mix(0,496,win):277*evalInk;
    const ink=i?win:evalInk;
    g.data([origin,y+41,w,26],i?P.gold:P.blue,.85*ink);
  }
  bracket(g,1105,1652,681,b.fade('standard'));
  label(g,'相对名次',1378,732,26,evalInk);
};

export const relativeBoundary: Painter = (g,b) => {
  anchors(g,b,[
    ['sample','负例随机抽自精洗 RefinedWeb','200K RefinedWeb Negatives'],
    ['baseline','并非把网页当成劣质垃圾','Not Trash, Just Baseline'],
    ['boundary','分类器学的是相对质量边界','Learns Relative Boundary'],
  ]);
  const blue=b.fade('web',1.15), gold=b.fade('binary',1.05);
  const frame:[number,number,number,number]=[255,230,1410,444];
  g.rect(frame,P.blue,2,.78,true);
  for(const x of [455,655,855,1055,1255,1455])
    g.line([x,303,x,647],P.axis,1,.25);
  for(const y of [371,452,533,614]) g.line([280,y,1640,y],P.axis,1,.25);
  label(g,'OpenHermes + ELI5',599,266,31,.60+.40*gold);
  label(g,'RefinedWeb',1345,266,31,.36+.64*b.fade('refined'));
  for (let side=0;side<2;side++) {
    const color=side?P.lightCyan:P.gold;
    const active=side?blue:gold;
    const cx=side?1174:735, cy=side?466:477;
    for(let i=0;i<39;i++){
      const angle=i*2.39996323+side*.83;
      const radius=Math.sqrt((i+.6)/39);
      const dx=radius*(side?282:270)*Math.cos(angle);
      const dy=radius*107*Math.sin(angle)-.13*dx;
      const spread=.81+.19*active;
      g.dot(cx+dx*spread,cy+dy*spread,i%6===0?5.8:4.3,color,.16+.72*active,true);
    }
    // The same group stays in place while the classifier learns its separator.
    const contour:Point[]=Array.from({length:65},(_,i)=>{
      const theta=i*Math.PI/32;
      const x=(side?300:283)*Math.cos(theta);
      return [cx+x,cy+123*Math.sin(theta)-.13*x];
    });
    g.path(contour,color,1.6,.16+.36*active,false,true);
  }
  const boundary:Point[]=[[1083,303],[877,647]];
  const draw=b.fade('boundary',1.5);
  trace(g,boundary,draw,P.gold,3.6);
  const start:Point=[932,555], end:Point=[753,448];
  const aim=between(b,'steer','instruction');
  g.line([...start,mix(start[0],end[0],aim),mix(start[1],end[1],aim)],P.white,3,aim,true);
  trace(g,[[1174,466],[1002,466]],b.fade('average',.85),P.lightCyan,2.1);
  bracket(g,267,932,718,gold);
  label(g,'清晰指令与通俗解说',599,767,29,gold);
  bracket(g,988,1653,718,.32+.68*blue);
  label(g,'200K 随机网页',1321,767,31,b.fade('sample')*(1-ease(b.fade('cleaned')/.48)));
  label(g,'精洗网页参照池',1321,767,29,ease((b.fade('cleaned')-.52)/.48));
};
