import {P, caption, number, headings, mix, ring, node, person, tick, boxText,
  type Scene} from './geometry';

export const experts: Scene = (g,b) => {
  headings(g,b,[['opening','格式检出 · Formatting +3.1'],['inconsistency','逻辑漏检 · Inconsistency -10.6'],
    ['factuality','事实漏检 · Factuality -16.2']]);
  const sheet=b.fade('paper',1.1)*(1-b.fade('retreat',1.45));
  g.paper([218,195,1484,598],sheet);
  const ink=(value:string,x:number,y:number,size:number,a=1,align:'center'|'left'|'right'='center')=>{
    const onPaper=sheet>.36;
    const opacity=onPaper?(sheet-.36)/.64:1-sheet/.36;
    caption(g,value,x,y,size,a*opacity,align,onPaper?P.bg:P.white);
  };
  ink('众包检出率 − 作者检出率',282,258,34,1,'left');
  ink('剔除拒答样本',1638,258,26,b.fade('sample'),'right');
  g.line([282,309,1638,309],P.axis,1,1,false,true);
  const origin=1270, unit=37;
  g.line([origin,340,origin,664],P.axis,2,1,false,true);
  for(const t of [-15,-10,-5,0,5]) {
    const x=origin+t*unit;
    g.line([x,349,x,668],P.axis,1,.34,false,true,true);
    ink(String(t),x,702,24);
  }
  ink('百分点',1588,702,23);
  const rows = [
    ['格式','Formatting',3.1,'positive'],['逻辑矛盾','Inconsistency',-10.6,'negative'],
    ['事实错误','Factuality',-16.2,'miss']
  ] as const;
  rows.forEach(([zh,en,d,cue],i)=>{
    const y=394+i*108, k=b.fade(cue,.85), end=origin+d*unit*k;
    ink(zh,282,y-16,29,1,'left');
    ink(en,282,y+24,23,1,'left');
    const color=d>0?P.green:P.coral;
    g.data([Math.min(origin,end),y-15,Math.abs(end-origin),30],color,.88*k);
    ink((d>0?'+':'')+d.toFixed(1)+' pp',end+(d>0?26:-26),y,28,k,d>0?'left':'right');
  });
  ink('Hosking et al., 2024',1638,751,20,b.fade('paper'),'right');
  g.line([282,734,590,734],P.axis,1,.65,false,true);
};

const voterY=(i:number)=>302+i*92;

export const unanimous: Scene = (g,b) => {
  headings(g,b,[['opening','评审一致率 · Inter-Annotator Agreement'],['consensus','100% 一致 · 100% Consensus'],
    ['hidden','真实准确 · True Accuracy']]);
  caption(g,'同一条提示',259,212,28,1,'left');
  caption(g,'标注员',587,212,28);
  caption(g,'胜出回答',1390,212,28);
  g.line([245,251,1660,251],P.axis,1,1,false,true);
  const panel=b.fade('panel'), votes=b.fade('vote',(b.row.cues.consensus-b.row.cues.vote)/60), consensus=b.fade('consensus');
  g.glass([244,410,167,144],P.cyan,.86);
  number(g,'x',327,482,50);
  for(let i=0;i<5;i++) {
    const y=voterY(i);
    g.path([[411,482],[462,482],[514,y],[551,y]],P.cyan,1.5,.25+.55*panel);
    person(g,588,y,P.cyan,.57+.43*panel);
    g.path([[630,y],[796,y],[1020,486],[1180,486]],P.green,2,.22+.78*votes,true);
    const x=mix(630,1180,votes);
    const py=mix(y,486,Math.min(1,Math.max(0,(x-796)/224)));
    g.dot(x,py,5,P.green,votes*(1-consensus));
    tick(g,659,y-23,P.green,votes);
  }
  g.glass([1210,410,371,152],P.green,.68+.32*votes);
  g.tex('y_1', 1395, 486, 56, 'formula', {color: P.white});
  g.line([1180,486,1192,486],P.green,3,votes,true);
  caption(g,'Agreement',1010,284,26,b.fade('agreement'));
  number(g,Math.round(100*votes)+'%',1010,343,54,b.fade('agreement'),P.gold);
  g.line([1395,563,1395,598],P.axis,2);
  g.rect([1192,621,406,113],P.gold,2,.65,false,true);
  caption(g,'真实准确率',1223,678,28,1,'left');
  number(g,'?',1533,678,48,.6+.4*b.fade('accuracy'),P.gold);
  // The shared post-voice layer freezes this pose and draws the ring on the centreline.
};

const tight: [number,number][]=[[-7,-5],[6,-8],[1,4],[-9,9],[10,8]];
const wide: [number,number][]=[[-38,-27],[32,-33],[5,5],[-22,37],[41,24]];

export const accuracy: Scene = (g,b) => {
  headings(g,b,[['opening','方差与偏差 · Variance vs. Bias'],['rubric','细则合规 · Rubric Compliance'],
    ['proxy','隐形代打 · Hidden LLM Proxy']]);
  const zoom=b.fade('variance',1.1), bias=b.fade('bias',1.05);
  caption(g,'共同偏差',447,226,27);
  caption(g,'靠近靶心',770,226,27);
  [0,1].forEach(row=>{
    caption(g,row?'分散':'集中',259,384+row*266,25);
    [0,1].forEach(col=>{
      const cx=450+col*320,cy=384+row*266;
      const a=col===0 && row===0?1:.40+.29*zoom;
      for(const r of [29,66,105]) ring(g,cx,cy,r,r,P.gloss,1.4,a);
      g.line([cx-115,cy,cx+115,cy],P.axis,1,a,false,true);
      g.line([cx,cy-115,cx,cy+115],P.axis,1,a,false,true);
      g.dot(cx,cy,5,P.green,a,true);
      const shifts=row?wide:tight;
      shifts.forEach(([dx,dy],i)=>{
        const x=cx+dx-(col===0?45:0)*bias, y=cy+dy-(col===0?40:0)*bias;
        if(row===0 && col===0) {
          const q=b.fade('variance',1.35);
          g.dot(mix(351+i*48,x,q),mix(313,y,q),4.4,P.green,a,true);
        } else g.dot(x,y,4.4,P.cyan,a,true);
      });
    });
  });
  g.line([960,246,960,762],P.axis,1,.8,false,true);
  const rubric=b.fade('rubric'), agree=b.fade('agreement'), proxy=b.fade('proxy',1.2);
  caption(g,'细则合规',1030,276,31,1,'left');
  caption(g,'Google 前 3 页核查',1030,330,25,rubric,'left');
  g.line([1032,389,1638,389],P.green,2,.36+.64*rubric,false,true);
  for(let i=0;i<3;i++) {
    const x=1110+i*197;
    g.rect([x,372,25,34],P.green,2,b.fade('search'));
    tick(g,x+12,388,P.white,b.fade('search'),.6);
  }
  caption(g,'评审一致率',1030,469,31,1,'left');
  caption(g,'同一盲区',1628,469,25,b.fade('blind'),'right');
  g.line([1032,525,1638,525],P.cyan,2,.4+.6*agree,false,true);
  for(let i=0;i<5;i++) {
    const x=1080+i*124;
    node(g,x,525,8,P.cyan,.55+.45*agree);
    g.path([[x,548],[x,580],[1330,624],[1330,644]],P.purple,2,proxy,true);
  }
  boxText(g,1120,657,420,90,'ChatGPT',P.purple,33,proxy);
  caption(g,'靶心代表真实正确性',592,812,24);
};
