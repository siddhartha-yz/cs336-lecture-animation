import {Clock, Stage, P, arc, bead, between, bracket, ease, flow, glass, ink, mix, on, source,
  tile, until, type Color, type Point} from './geometry';

// GDPval Table 1 (arxiv.org/html/2510.04374v1#S2.T1), Q2 2024. A full turn is all US GDP. The unselected
// industries occupy the open arc. Concierge and estate agent share one sector.
const industries = [
  [13.8, P.green], [11.3, P.purple], [10.0, P.blue], [8.1, P.gold], [7.6, P.cyan],
  [7.4, P.magenta], [6.3, P.yellow], [5.8, P.orange], [5.4, P.lightCyan],
] as const;
const cx = 958, cy = 516;
const polar = (r: number, t: number): Point => [cx + r * Math.cos(t), cy + r * Math.sin(t)];
// Each sector is one continuous vector stroke sweeping concentric arcs. Its
// white outline follows the true inner radius, outer radius and two radial cuts.
let angle = -.59;
const sectors = industries.map(([share, color]) => {
  const start = angle + .012;
  angle += share * 2 * Math.PI / 100;
  const end = angle - .012, fill: Point[] = [], edge: Point[] = [];
  for (let j = 0; j < 32; j++) {
    const radius = 118 + 1.55 * j;
    for (let k = 0; k <= 16; k++) fill.push(polar(radius, mix(start, end, (j % 2 ? 16-k : k) / 16)));
  }
  for (let k = 0; k <= 20; k++) edge.push(polar(166.7, mix(start, end, k / 20)));
  for (let k = 0; k <= 20; k++) edge.push(polar(117.3, mix(end, start, k / 20)));
  return {color, fill, edge: [...edge, edge[0]], mid: (start + end) / 2};
});

function fourPrinciples(g: Stage, b: Clock, a: number) {
  const cues = ['validity', 'contamination', 'quality', 'purpose'];
  const names = ['Work sample', 'Train / test overlap', 'Item quality', 'Intended use'];
  for (const [i, cue] of cues.entries()) {
    const x = 351 + 403 * i, y = 493, c = [P.cyan, P.orange, P.purple, P.gold][i];
    const lit = on(b, cue), active = a * mix(.50, 1, lit);
    if (i === 0) {
      glass(g, [x-129, y-96, 258, 192], c, active);
      ink(g, 'Work request', x, y-50, 28, active);
      g.line([x-93,y-6,x+93,y-6], c, 1.5, active);
      ink(g, 'Deliverable', x, y+43, 29, active);
    } else if (i === 1) {
      for (let j = 0; j < 7; j++) {
        tile(g, x-123+j*29, y-58, 25, 40, P.blue, active);
        tile(g, x-70+j*29, y+18, 25, 40, j<4?P.orange:P.green, active);
      }
      bracket(g, x-68, x+39, y+86, c, active);
    } else if (i === 2) {
      g.rect([x-111,y-88,222,176], c, 2, active, true);
      g.path([[x-82,y-52],[x-82,y+53],[x+82,y+53]], P.white, 2, active, true);
      ink(g, '?', x+13, y-7, 58, active, c);
    } else {
      bead(g, x-105, y, 10, c, active);
      for (const sign of [-1, 1]) {
        g.path([[x-84,y],[x-32,y],[x+30,y+sign*58],[x+105,y+sign*58]], c, 2.5, active, true);
        bead(g, x+105, y+sign*58, 8, sign>0?P.green:P.purple, active);
      }
    }
    ink(g, names[i], x, 661, 32, active);
  }
}

function examToWork(g: Stage, b: Clock, a: number) {
  // A quiz has a pre-existing key. A working professional needs a deliverable.
  // GDPval names a nursing care plan as an example of an actual work product.
  glass(g,[217,335,477,258],P.blue,a);
  ink(g,'Exam item',455,385,37,a);
  g.line([243,426,669,426],P.lightCyan,1.6,a);
  for (const [i,key] of ['A','B','C','D'].entries()) {
    const x=297+i*105;
    arc(g,x,503,38,38,P.lightCyan,1.75,a);
    ink(g,key,x,503,26,a);
  }
  bracket(g,245,668,631,P.blue,a);
  ink(g,'Known answer',456,680,31,a);
  const sample=mix(.72,1,on(b,'distance'))*a;
  glass(g,[1116,335,588,258],P.green,sample);
  ink(g,'Nursing care plan',1410,385,37,sample);
  g.line([1144,426,1676,426],P.green,1.6,sample);
  for (const [i,name] of ['Assessment','Follow-up'].entries()) {
    const y=476+i*74;
    g.rect([1161,y-11,22,22],P.green,1.5,sample,true);
    ink(g,name,1210,y,28,sample,P.white,'left');
  }
  bracket(g,1143,1676,631,P.green,sample);
  ink(g,'Work product',1409,680,31,sample);
}

export function nineSectors(g: Stage, b: Clock) {
  const field = on(b, 'gdpval', 55), ruler = mix(.67, 1, on(b, 'exams'));
  const reach = mix(.19, 1, between(b, 'asking', 'distance'));
  ink(g, '生态效度紧扣真实用法 · Ecological Validity', 960, 113, 37,
    mix(.6, 1, on(b, 'validity')) * until(b, 'nine'));
  ink(g, 'Exams', 214, 175, 34, ruler, P.white, 'left');
  ink(g, 'Real-world use', 1706, 175, 34, ruler, P.white, 'right');
  g.line([215,222,1704,222], P.axis, 2, 1, false, true);
  for (let i = 0; i <= 32; i++) {
    const x = 215 + i * 1489/32, h = i % 4 === 0 ? 12 : 6;
    g.line([x,222-h,x,222+h], P.lightCyan, 1.4, ruler, false, true);
  }
  const x = mix(217, 1703, reach);
  g.line([217,222,x,222], P.lightCyan, 3, ruler, false, true);
  bead(g, x, 222, 8, P.gold, ruler);
  const visitor = on(b, 'arena') * until(b, 'gdpval');
  bead(g, 874, 222, 8, P.purple, visitor);
  ink(g, 'Arena visitors', 874, 276, 29, visitor*until(b,'site'), P.white);
  ink(g, 'One website', 874, 276, 29, on(b,'site')*until(b,'gdpval'), P.white);
  fourPrinciples(g, b, mix(.65,1,on(b,'principles'))*until(b,'asking',30));
  examToWork(g,b,on(b,'asking',38)*until(b,'gdpval',38));

  const nine = on(b, 'nine', 16), years = on(b, 'years', 13);
  arc(g, cx, cy, 142, 142, P.axis, 1.5, field);
  for (const [i, sector] of sectors.entries()) {
    const a = field * mix(.18, 1, ease((nine - i*.035)/.72));
    g.path(sector.fill, sector.color, 1.7, .86*a, true);
    g.path(sector.edge, P.white, 1.25, a, true);
  }
  const names=['Real estate & leasing','Government','Manufacturing','Professional services','Health care',
    'Finance & insurance','Retail trade','Wholesale trade','Information'];
  const legend=field*until(b,'nurse',26);
  for (const [i,name] of names.entries()) {
    const x=i<5?220:1272, y=354+(i%5)*67;
    tile(g,x,y-9,30,18,sectors[i].color,legend);
    ink(g,name,x+59,y,29,legend,P.white,'left');
  }
  ink(g, 'GDPval', cx, cy-49, 36, field*until(b,'veterans'));
  ink(g, 'Professionals', cx, cy-49, 25, on(b,'veterans'));
  ink(g, 'US GDP', cx, cy+11, 31, on(b,'gdp')*until(b,'veterans'));
  ink(g, 'Task authors', cx, cy+11, 26, on(b,'veterans')*until(b,'years'));
  ink(g, '~14 years', cx, cy+8, 40, years, P.gold, 'center', 'number');
  ink(g, 'on average', cx, cy+63, 21, years);
  const jobs = [
    {name:'Nurse', sector:4, cue:'nurse', x:216, y:575, side:-1},
    {name:'Film Editor', sector:8, cue:'film', x:216, y:369, side:-1},
    {name:'Concierge', sector:0, cue:'concierge', x:1323, y:369, side:1},
    {name:'Real Estate Agent', sector:0, cue:'estate', x:1323, y:575, side:1},
  ];
  for (const job of jobs) {
    const label = on(b, job.cue, 18), a = label;
    const s = sectors[job.sector], p = polar(173, s.mid), elbow = cx+job.side*262;
    const port = job.side<0 ? job.x+383 : job.x;
    const route: Point[] = [p,[elbow,p[1]],[elbow,job.y+43],[port,job.y+43]];
    g.path(route, s.color, 2, a, true);
    glass(g, [job.x,job.y,383,108], s.color, a);
    ink(g, job.name, job.x+191.5, job.y+32, 34, label);
    ink(g, names[job.sector],job.x+191.5,job.y+83,22,label);
    flow(g, route, (b.frame-b.row.cues[job.cue])/135, s.color, label*on(b,'author'));
  }
  ink(g, '美国 GDP 九大支柱行业 · 9 Top US GDP Sectors', 215, 754, 30, nine, P.white, 'left');
  ink(g, '14 年老兵命制实战任务 · ~14-Yr Veterans Author Tasks', 1705, 754, 29,
    years, P.gold, 'right');
  source(g, 'OpenAI · GDPval', field);
}

export function clinicalTasks(g: Stage, b: Clock) {
  const exam = on(b, 'standard'), practice = on(b, 'clinicians', 14), count = on(b, 'count', 14);
  const sheet = mix(.86, 1, exam) * mix(1, .20, on(b, 'recruited'));
  ink(g, '医考笔试不等临床胜任 · Med Exams ≠ Clinical Ready', 215, 119, 32,
    until(b, 'count'), P.white, 'left');
  glass(g, [215,211,466,352], P.purple, sheet);
  ink(g, 'Licensing exam', 448, 267, 39, sheet);
  g.line([247,314,649,314], P.purple, 1.8, sheet);
  ink(g, 'Select one', 448, 360, 27, sheet);
  const options=sheet*mix(.72,1,on(b,'exams'))+.48*on(b,'trivia');
  for (const [i, option] of ['A','B','C','D'].entries()) {
    const x = 290+i*104;
    arc(g, x, 464, 39, 39, P.lightCyan, 1.8, options);
    ink(g, option, x, 464, 28, options);
  }
  g.path([[610,267],[620,277],[638,254]],P.green,3,on(b,'passing')*sheet,true);
  const surgery = on(b, 'theatre');
  g.line([448,563,448,591], P.purple, 2.5, sheet);
  g.line([448,623,448,647], P.purple, 2.5, sheet);
  g.line([435,595,461,619], P.coral, 3, surgery);
  g.line([435,619,461,595], P.coral, 3, surgery);
  glass(g, [258,648,380,78], P.blue, mix(.32, 1, surgery)*mix(1,.30,practice));
  ink(g, 'Operating room', 448, 687, 33, mix(.55,1,surgery)*mix(1,.45,practice));

  ink(g, 'MedHELM', 1010, 174, 44, mix(.38,.71,on(b,'medicine'))+.29*on(b,'medhelm'), P.lightCyan);
  ink(g, 'Clinical training',655,605,25,on(b,'training')*until(b,'recruited'));
  ink(g, '29', 934, 303, 65, practice, P.gold, 'center', 'number');
  ink(g, '121', 1481, 241, 65, count, P.lightCyan, 'center', 'number');
  // One bead per practicing clinician, one square per task. The rows have
  // no invented specialty labels or implied clinician-to-task assignments.
  for (let i = 0; i < 29; i++) {
    const col = i%5, row = (i-col)/5, x = 832+51*col, y = 385+42*row;
    bead(g, x, y, 10, P.gold, mix(.18,1,practice));
  }
  const spine: Point[] = [[1066,490],[1215,490],[1215,360],[1260,360]];
  g.path(spine, P.blue, 3, mix(.27,1,on(b,'define')), true);
  flow(g, spine, (b.frame-b.row.cues.define)/150, P.gold, practice);
  const assembled=between(b,'count','tasks');
  for (let r = 0; r < 11; r++) for (let c = 0; c < 11; c++) {
    const x = 1280+c*37, y = 316+r*34;
    tile(g, x, y, 26, 23, P.blue, mix(.16,1,ease((assembled-.023*(r+c))/.52)));
  }
  bracket(g, 1280, 1676, 699, P.lightCyan, mix(.25,1,count));
  ink(g, 'On-shift workflows', 1478, 748, 29, on(b,'shift'));
  ink(g, 'Practicing clinicians',934,680,29,count);
  ink(g, '29 位一线医生共建 · 29 Practicing Clinicians', 914, 763, 28, practice*until(b,'count'),
    P.white);
  ink(g, '121 项真实临床活 · 121 Clinical Workflow Tasks', 1704, 110, 30, count,
    P.white, 'right');
  source(g, 'Stanford CRFM · MedHELM', on(b,'medhelm'));
}

export function privacyPatterns(g: Stage, b: Clock) {
  const live = on(b,'traffic'), privacy = on(b,'privacy'), lm = on(b,'lm');
  const patterns = on(b,'patterns'), tension = on(b,'tension');
  ink(g, '模型总结实时对话流 · LM Summarizes Live Traffic', 216, 134, 32,
    mix(.72,1,lm)*until(b,'tension'), P.white, 'left');
  ink(g, '脱敏呈现真实使用分布 · Privacy-Preserving Patterns', 1704, 191, 30,
    on(b,'anonymize')*until(b,'tension'), P.lightCyan, 'right');
  ink(g, 'Private conversations', 224, 244, 31, mix(.67,1,on(b,'providers')), P.white, 'left');
  // No excerpt of a user's conversation leaves the shield. Packet lengths
  // and word boundaries survive only on the private side of the aperture.
  for (let i = 0; i < 4; i++) {
    const x = 218 + (i%2)*34, y = 297+i*77, w = [312,345,300,332][i];
    const a = mix(.43,.7,on(b,'use'))+.3*live;
    glass(g, [x,y,w,52], P.blue, a);
    for (let j = 0; j < 7; j++) tile(g, x+25+36*j, y+16, 15+(i+j)%3*4, 19, P.lightCyan, a);
    const read=between(b,'scan','anonymize'), beam=x+15+(w-30)*read;
    g.line([beam,y+7,beam,y+45],P.gold,2,Math.sin(Math.PI*read),false,true);
    const route: Point[] = [[x+w,y+26],[616+i*8,y+26],[664,430]];
    g.path(route, P.cyan, 1.6, a*.64, true);
    flow(g, route, b.frame/147+i*.23, P.cyan, live);
  }
  const shield: Point[] = [[680,357],[733,333],[786,357],[782,425],[767,469],[733,499],
    [699,469],[684,425],[680,357]];
  g.path(shield, P.gold, 3, mix(.38,1,privacy), true);
  arc(g,733,403,15,20,P.gold,3,privacy,Math.PI,2*Math.PI);
  glass(g,[709,404,48,37],P.gold,privacy);
  bead(g,733,421,4,P.gold,privacy);
  g.line([797,418,842,418],P.lightCyan,2.4,lm,true,true);
  const restricted=on(b,'forbidden');
  g.path([[633,489],[633,602],[743,602]],P.coral,1.9,restricted,true);
  g.line([756,592,776,612],P.coral,2.7,restricted);
  g.line([756,612,776,592],P.coral,2.7,restricted);
  ink(g,'Raw human access',803,602,26,restricted,P.white,'left');
  glass(g,[856,343,235,150],P.blue,mix(.47,1,lm));
  ink(g,'Clio',974,392,49,mix(.7,1,on(b,'clio')));
  ink(g,'LM summarizer',974,451,25,lm);
  const branches = ['Software','Writing','Learning'];
  for (const [i,name] of branches.entries()) {
    const y=302+i*119, c: Color=[P.cyan,P.green,P.purple][i];
    const route: Point[]=[[1091,418],[1178,418],[1245,y],[1331,y]];
    const a=mix(.19,1,patterns);
    g.path(route,c,2.4,a,true);
    flow(g,route,b.frame/175+i*.28,c,on(b,'summarize'));
    bead(g,1332,y,9,c,a);
    ink(g,name,1373,y,30,patterns,P.white,'left');
    g.path([[1332,y],[1352,y],[1352,y-37],[1519,y-37],[1550,y]],c,1.5,a,true);
    for (let j=0;j<2;j++) {
      const yy=y+(j?24:-24);
      g.path([[1550,y],[1587,y],[1634,yy],[1684,yy]],c,1.8,a,true);
      bead(g,1687,yy,5,c,a);
    }
  }
  const pull=.45*between(b,'locked','errors')+.55*between(b,'errors','raw'), left=690-58*pull, right=1230+58*pull;
  const spring: Point[]=[[left,710],[left+31,710]];
  for (let i=0;i<=28;i++) spring.push([mix(left+52,right-52,i/28),710+(i%2?15:-15)]);
  spring.push([right-31,710],[right,710]);
  g.path(spring,P.gold,2.8,mix(.25,1,tension),true);
  bead(g,left,710,7,P.cyan,mix(.3,1,tension));
  bead(g,right,710,7,P.purple,mix(.3,1,tension));
  ink(g,'Error diagnosis',left-34,710,31,tension,P.white,'right');
  ink(g,'User privacy',right+34,710,31,tension,P.white,'left');
  ink(g,'真实诊断与隐私拉扯张力 · Realism vs Privacy Tension',960,790,31,tension);
  source(g,'Tamkin et al., 2024 · Clio',on(b,'clio'));
}
