import {P, caption, number, headings, mix, node, boxText, tick, type Scene} from './geometry';

export const lawyer: Scene = (g,b) => {
  headings(g,b,[['opening','隐性专长 · Tacit Expertise'],['bluebook','蓝皮书引证 · The Bluebook'],
    ['fraud','防作弊防线 · Anti-Fraud Verification']]);
  const cite=b.fade('cite'), rule=b.fade('bluebook'), error=b.fade('generalist');
  // Two facing leaves: reporter abbreviation and pinpoint page have distinct checks.
  g.path([[229,269],[527,238],[598,263],[656,237],[943,252],[943,506],[670,494],
    [598,521],[534,500],[229,525],[229,269]],P.lightCyan,2,1,true);
  g.line([598,264,598,520],P.lightCyan,2,.8,false,true);
  caption(g,'The Bluebook',405,320,32);
  caption(g,'法律引证',405,390,29);
  number(g,'v.',678,345,34);
  number(g,'U.S.',817,345,34);
  g.line([642,389,887,389],P.axis,2,1,false,true);
  caption(g,'案名',679,443,23);
  caption(g,'判例集缩写',827,443,23);
  caption(g,'核验位置',1076,239,26,1,'left');
  g.line([1082,340,1658,340],P.gloss,2,1,false,true);
  for(let i=0;i<17;i++) {
    const x=1087+35*i, length=i%4===0?28:12;
    g.line([x,340,x,340-length],P.gloss,1.5);
  }
  caption(g,'缩写',1227,389,25);
  caption(g,'页码',1507,389,25);
  const px=mix(1100,1227,cite);
  g.path([[px-8,303],[px,315],[px+8,303]],P.coral,3,cite);
  const pin=mix(1130,1507,rule);
  g.path([[pin-10,291],[pin,305],[pin+10,291]],P.green,4,rule);
  caption(g,'普通众包',1102,477,26,1,'left');
  g.path([[1250,466],[1270,486]],P.coral,3,error);
  g.path([[1250,486],[1270,466]],P.coral,3,error);
  caption(g,'执业律师',1368,477,26,1,'left');
  tick(g,1570,477,P.green,rule);
  g.line([229,567,1658,567],P.axis,1,1,false,true);
  const fraud=b.fade('fraud'), human=b.fade('human'), script=b.fade('script');
  boxText(g,229,644,306,96,'模型脚本',P.coral,31,.52+.48*script);
  for(let i=0;i<5;i++) {
    const x=575+i*48+24*script;
    g.line([x,692,x+20,692],P.coral,3,.32+.68*script,true);
  }
  g.path([[895,619],[951,639],[944,706],[924,736],[895,758],[866,736],
    [846,706],[839,639],[895,619]],P.green,3,.55+.45*fraud,true);
  tick(g,896,687,P.green,fraud,1.9);
  caption(g,'背景核验',895,804,25,.6+.4*b.fade('vetted'));
  g.line([990,689,1152,689],P.green,2,human,true);
  boxText(g,1190,644,468,96,'专家独立判断',P.green,30,.52+.48*human);
};

export const ranks: Scene = (g,b) => {
  headings(g,b,[['opening','成本约 1/10 · 1/10th Cost'],['spearman','系统秩相关 · Spearman ρ = 0.98'],
    ['pair','逐对判对率 · Per-Pair Accuracy']]);
  const comp=b.fade('compare',1.2), val=b.fade('value'), inspect=b.fade('inspect');
  caption(g,'模型评审胜率',265,231,27,1,'left');
  g.tex('\\rho = 0.98', 790, 226, 40, 'number', {color: P.gold, a: val});
  g.line([325,686,325,281],P.white,2,1,true,true);
  g.line([325,686,946,686],P.white,2,1,true,true);
  for(let i=1;i<5;i++) {
    g.line([325,686-i*78,931,686-i*78],P.axis,1,.56,false,true,true);
  }
  caption(g,'人类评审胜率',927,741,25,1,'right');
  const x0=378, y0=632, dx=70, dy=42;
  g.line([x0-15,y0+9,x0+dx*7+18,y0-dy*7-11],P.cyan,2.5,.35+.65*comp,false,true);
  const ranks=[0,1,2,4,3,5,6,7];
  ranks.forEach((r,i)=>{
    const x=x0+dx*i, y=y0-r*dy;
    node(g,x,y,9,P.cyan,.36+.64*comp);
  });
  // Select one system and expand its comparison records, not its rank coefficient.
  const sx=x0+dx*6, sy=y0-dy*6;
  g.rect([sx-18,sy-18,36,36],P.gold,2,inspect);
  g.path([[sx+20,sy],[974,sy],[1031,317],[1077,317]],P.gold,2,inspect,true,true);
  caption(g,'单个系统的逐对记录',1362,231,29);
  const pair=b.fade('pair',1.65);
  const x=1180,y=292,step=37;
  for(let r=0;r<10;r++) for(let c=0;c<10;c++) {
    const agree=(r*7+c*13+r*c)%11>=3;
    const cell=[x+c*step,y+r*step,29,29] as [number,number,number,number];
    g.rect(cell,P.axis,1,.62,true);
    g.data(cell,agree?P.green:P.coral,.87*pair);
  }
  g.path([[1180,675],[1180,690],[1542,690],[1542,675]],P.gloss,1,.65,true);
  node(g,1131,730,8,P.green,.4+.6*pair);
  caption(g,'一致',1192,730,26);
  node(g,1335,730,8,P.coral,.4+.6*pair);
  caption(g,'分歧',1394,730,26);
  caption(g,'AlpacaFarm  ·  Dubois et al., 2023',265,822,22,b.fade('cost'),'left');
  caption(g,'逐对记录为示例',1496,802,22,inspect,'right');
};
