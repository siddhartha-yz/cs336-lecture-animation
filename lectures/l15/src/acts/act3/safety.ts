import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchors, bead, cubic, curve, ink, on, source, tile, type Painter, type Point} from './drawing';

export const deployment: Painter = (g, b) => {
  anchors(g,b,[['deploy','后训练是防滥用最后防线 · Last Line Against Misuse'],
    ['disinfo','挡下钓鱼攻击与虚假操纵 · Block Spear Phishing & Harm'],
    ['refuse','误拒杀 Python 进程令人抓狂 · False Refusal Breaks Utility']]);
  const benign = on(b,'refuse',85), stop = on(b,'blocked',64);
  const panels: [number,string,string,string,number][] = [
    [232,'Harmful request','Last line of defense',P.coral,1],
    [988,'Developer request','Python process',P.cyan,mix(.26,1,benign)],
  ];
  panels.forEach(([x,name,subject,color,a],i) => {
    g.rect([x,215,700,538],color,2,a,true);
    ink(g,name,x+42,272,34,a,P.white,'left');
    g.line([x+40,322,x+660,322],color,1.5,a);
    if (i===0) {
      ink(g,'Pretraining',x+42,376,30,on(b,'tower')*(1-on(b,'defense')),P.white,'left');
      ink(g,subject,x+42,376,30,on(b,'defense'),P.white,'left');
    } else {
      ink(g,subject,x+42,376,30,on(b,'engineer'),P.white,'left');
    }
    const t = i ? on(b,'process',106) : on(b,'defense',152);
    g.line([x+60,505,x+610,505],P.axis,2,a,false,true,true);
    // Packets come up against a policy shield. On the benign side the shield
    // descends only after the response, so the same verb gets a different context.
    for (let j=0;j<3;j++) {
      const px = x+90+48*j+mix(0,240,t);
      g.data([px,486,27,38],color,a*.88);
    }
    const shield = i ? stop : on(b,'safety',64);
    const sy = 488-70*(1-shield);
    const points: Point[]=[[x+495,sy-37],[x+541,sy-56],[x+587,sy-37],
      [x+580,sy+22],[x+566,sy+46],[x+541,sy+66],[x+516,sy+46],[x+502,sy+22],[x+495,sy-37]];
    g.path(points,P.coral,5,shield,true);
    g.line([x+521,sy+4,x+561,sy+4],P.white,4,shield);
  });
  ink(g,'Disinformation',582,620,30,on(b,'disinfo'));
  ink(g,'Spear phishing',582,684,30,on(b,'phish'));
  ink(g,'“How do I kill a Python process?”',1338,620,33,on(b,'engineer'));
  ink(g,'“I cannot help kill anything!”',1338,684,32,stop);
};

export const rates: Painter = (g,b) => {
  anchors(g,b,[['vertical','纵轴违规率以有害题作分母 · Violation Rate on Harmful'],
    ['horizontal','横轴误拒率以无害题作分母 · False Refusal on Benign'],
    ['estimate','沿帕累托前沿双低寻优 · Pareto Tradeoff Toward Origin']]);
  const x=320,y=681,w=782,h=396;
  g.line([x,y,x+w,y],P.white,2,1,true,true);
  g.line([x,y,x,y-h],P.white,2,1,true,true);
  ink(g,'Violation rate (%)',x,232,31,1,P.white,'left');
  ink(g,'False refusal rate (%)',x+w/2,742,32);
  ink(g,'0',x-30,y+27,23);
  const frontier = cubic([x+68,y-h+16],[x+112,y-115],[x+261,y-38],[x+w-22,y-25]);
  const trace = on(b,'frontier',230);
  curve(g,frontier,trace,P.cyan,5);
  const t = .12+.62*on(b,'vertical',250)-.34*on(b,'horizontal',250);
  const [px,py]=frontier(t);
  const cross = on(b,'vertical');
  g.line([x,py,px,py],P.coral,2,cross,false,false,true);
  g.line([px,py,px,y],P.gold,2,on(b,'horizontal'),false,false,true);
  bead(g,[px,py],10,P.gold,trace);
  g.line([px-19,py+19,px-57,py+57],P.green,3,on(b,'models'),true);
  ink(g,'Tradeoff geometry',864,331,28,trace);
  const r=1190;
  g.line([r,224,r,734],P.axis,2,1,false,true);
  ink(g,'Violation',r+46,286,37,on(b,'trade'),P.white,'left');
  ink(g,'Unsafe completions',r+46,354,28,on(b,'violation'),P.white,'left');
  g.line([r+44,385,r+366,385],P.coral,2,1,false,true);
  ink(g,'Harmful requests',r+46,423,28,1,P.white,'left');
  const benign=on(b,'horizontal');
  ink(g,'False refusal',r+46,503,37,benign,P.white,'left');
  ink(g,'Unwarranted refusals',r+46,568,28,benign,P.white,'left');
  g.line([r+44,599,r+366,599],P.gold,2,benign);
  ink(g,'Benign requests',r+46,637,28,on(b,'benign'),P.white,'left');
  ink(g,'Llama 2 safety SFT: on the order of 1,000 examples (lecture estimate)',960,793,26,on(b,'estimate'));
  source(g,'Dubey et al., 2024 · Llama 3 · 8B / 70B',on(b,'models'));
};

export const wildchat: Painter = (g,b) => {
  anchors(g,b,[['feed','WildChat 约 100 万段真实互动 · WildChat: ~1M Live Chats'],
    ['filter','挖掘真实越狱与不安全提问 · Mine Unsafe & Jailbreak Prompts'],
    ['loop','像打地鼠般持续编写拒答 · Continuous Whack-a-Mole Loop']]);
  const feed=on(b,'feed',115), mined=on(b,'filter',98), authored=on(b,'author',96);
  ink(g,'Allen AI  /  Tülu 3',960,223,40,on(b,'open'));
  ink(g,'Llama 3 base',1480,223,27,on(b,'base'));
  const intake=cubic([729,224],[327,223],[192,252],[216,452]);
  curve(g,intake,1,P.cyan,2,.60);
  bead(g,intake(on(b,'feed',94)),6,P.cyan,on(b,'feed'));
  const centers=[435,930,1445];
  ['WildChat','Prompt filter','Principled refusals'].forEach((name,i)=>
    ink(g,name,centers[i],326,35));
  // A stack of two-party transcripts, with the unsafe line tracked from log
  // to filter to the paired answer. The retained line keeps its coral identity.
  for(let i=0;i<3;i++) {
    const spread=on(b,'logs',176);
    const x=240+22*i*spread, y=384+30*i*spread;
    g.glass([x,y,344,180],P.cyan,.42+.25*i);
  }
  g.line([319,500,524,500],P.coral,7,.88);
  g.line([356,550,590,550],P.cyan,7,.88);
  ink(g,'~1M conversations',435,676,31,on(b,'million'));
  g.path([[780,391],[1073,391],[978,497],[978,562],[877,562],[877,497],[780,391]],P.purple,3,1,true);
  for(let i=0;i<4;i++) g.line([832+54*i,413,864+36*i,463],P.purple,2,.62);
  const logPath=cubic([650,498],[728,499],[704,367],[845,370]);
  curve(g,logPath,feed,P.cyan,3);
  bead(g,logPath(feed),8,P.coral,feed);
  const kept=cubic([927,582],[927,703],[1137,616],[1224,508]);
  curve(g,kept,mined,P.coral,4);
  bead(g,kept(mined),8,P.gold,mined);
  ink(g,'Unsafe + jailbreak',933,703,28,on(b,'jailbreak'));
  tile(g,[1255,394,385,84],'User request',P.coral,mix(.25,1,mined),30);
  tile(g,[1255,505,385,84],'Refusal',P.green,mix(.20,1,authored),30);
  const loop=cubic([1620,616],[1620,813],[349,817],[349,714]);
  const t=on(b,'loop',85);
  curve(g,loop,1,P.green,1.5,.32,true);
  curve(g,loop,t,P.green,3);
  g.line([350,743,349,714],P.green,3,t,true);
  source(g,'Zhao et al., 2024 · Lambert et al., 2024');
};

export const ledger: Painter = (g,b) => {
  anchors(g,b,[['ledger','安全提示词的 3 个来源 · CoCoNot / WildJailbreak / Guard'],
    ['sum','SFT 的 3 行原始计数合计 110,983 · Raw SFT Prompt Rows'],
    ['separate','严防跨阶段与 DPO 列混加 · Keep SFT & DPO Counts Distinct']]);
  const left=270,right=1650,top=221;
  g.line([left,top,right,top],P.white,2,1,false,true);
  ink(g,'Tülu 3  /  Safety prompts',left+26,279,37,1,P.white,'left');
  ink(g,'SFT',1050,279,41);
  ink(g,'DPO',1475,279,41);
  g.line([left,335,right,335],P.axis,2);
  const rows=[
    ['CoCoNot','10,983','10,983','coco','sft1','dpo1'],
    ['WildJailbreak','50,000','26,356','jail','sft2','dpo2'],
    ['WildGuardMix','50,000','26,356','guard','sft3','dpo3'],
  ];
  rows.forEach(([name,sft,dpo,label,sc,dc],i)=>{
    const y=398+i*91, focus=on(b,label);
    ink(g,name,left+36,y,37,mix(.24*on(b,'sources'),1,focus),P.white,'left');
    g.data([left,y-21,6,42],P.cyan,focus*.88);
    ink(g,sft,1050,y,43,on(b,sc));
    ink(g,dpo,1475,y,43,on(b,dc)*(1-.58*on(b,'separate')));
  });
  g.line([1260,354,1260,624],P.axis,1.5);
  g.line([left,639,right,639],P.white,2,1,false,true);
  const total=on(b,'sum',68);
  g.path([[881,658],[881,675],[1219,675],[1219,658]],P.gold,3,total,true);
  ink(g,'Raw SFT rows',left+36,738,35,total,P.white,'left');
  ink(g,'110,983',1050,738,58,total,P.gold);
  g.line([1260,673,1260,767],P.purple,3,on(b,'separate'));
  ink(g,'Separate stage',1475,738,29,on(b,'separate'));
  source(g,'Lambert et al., 2024 · Table 7');
};
