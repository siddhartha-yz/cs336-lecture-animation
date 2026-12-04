import {Clock,Stage,P,label,mix,on,port,route,sheet,source} from './ink';

export function mathGate(g:Stage,b:Clock){
  label(g,'3 级数学过滤 · 3-Stage OpenWebMath Pipeline',960,153,40);
  const rule=on(b,'rule'),ppl=on(b,'perplexity'),math=on(b,'classifier');
  const y=448;
  for(let i=0;i<3;i++)sheet(g,226+i*10,389-i*8,91,126,P.blue);
  label(g,'Common Crawl',285,588,26);
  const chambers=[
    {x:411,c:P.lightCyan,name:'LaTeX markup'},
    {x:843,c:P.purple,name:'Proof-Pile KenLM'},
    {x:1275,c:P.green,name:'fastText'},
  ];
  for(const {x,c,name} of chambers){
    g.glass([x,220,337,477],c);
    label(g,name,x+168.5,322,34);
    g.line([x+27,365,x+310,365],c,2,.6);
    route(g,[[x-76,y],[x,y]],c,b.frame+x,112);
    port(g,x,y,c);
    port(g,x+337,y,c);
  }
  // A movable reading head crosses the markup in the source document.
  label(g,'\\frac{a}{b}',579,460,34,P.lightCyan);
  const scan=459+237*rule;
  g.line([scan,392,scan,507],P.gold,3);
  label(g,'规则扫描 · Rule Check for LaTeX',576,751,28,P.lightCyan);
  // PPL is a ceiling: the accepted segment extends to the left of the stop.
  g.rect([880,420,259,30],P.axis,2,1,true);
  g.data([881,421,mix(27,174,ppl),28],P.purple);
  g.line([1058,401,1058,469],P.gold,3);
  label(g,'PPL < 15,000',1011,533,34,P.white);
  label(g,'困惑度上限 · Perplexity Ceiling',1010,751,30,P.purple);
  const paths=[{yy:412,c:P.green},{yy:511,c:P.axis}];
  for(const {yy,c} of paths){
    route(g,[[1316,458],[1383,458],[1438,yy],[1557,yy]],c,b.frame,119,mix(.43,1,math));
    port(g,1557,yy,c);
  }
  label(g,'Math prose',1489,751,28,P.green,math);
  source(g,'Paster et al., 2023 · OpenWebMath');
}

export function mathThresholds(g:Stage,b:Clock){
  const low=on(b,'latex',100),high=on(b,'strict',100),harvest=on(b,'tokens',80);
  label(g,'门槛随标记切换 · 0.17 With LaTeX vs 0.80 Without',674,163,35);
  const rails=[
    {y:291,value:.17,text:'Has LaTeX cues',n:'0.17',p:low,c:P.lightCyan},
    {y:579,value:.80,text:'No markup',n:'0.80',p:high,c:P.purple},
  ];
  for(const {y,value,text,n,p,c} of rails){
    label(g,text,238,y-67,29,P.white,1,'sample','left');
    g.rect([240,y,554,29],P.axis,2,1,true);
    const gate=mix(240,240+554*value,p);
    g.data([gate,y+3,794-gate,23],c);
    g.line([gate,y-14,gate,y+45],P.white,3);
    label(g,n,gate,y+79,32,c,p,'number');
    route(g,[[795,y+15],[833,y+15],[899,441],[944,441]],c,b.frame+y,178);
  }
  g.glass([944,347,254,188],P.green);
  label(g,'Clean math',1071,392,28);
  label(g,'14.7B',1071,464,50,P.green,harvest,'number');
  const win=on(b,'outperformed',90);
  route(g,[[1198,441],[1258,441]],P.green,b.frame,107,harvest);
  g.glass([1258,214,436,477],P.gold);
  label(g,'Math benchmarks',1476,308,34);
  label(g,'1.4B model',1476,363,27,P.gloss,on(b,'model'));
  // Ordering on the benchmark is known; no numerical scores were reported.
  label(g,'Filtered math',1294,426,27,P.green,1,'sample','left');
  g.data([1295,456,mix(49,350,win),23],P.green);
  label(g,'Unfiltered general',1294,523,26,P.gloss,1,'sample','left');
  g.data([1295,551,218,23],P.blue);
  label(g,'14.7B 数学词元胜出 · Beats >20× Unfiltered Data',1330,737,29,P.green,win);
  label(g,'按目标能力定义质量 · No Universal Quality Notion',954,812,35,P.gold,on(b,'quality'));
}
