import {Clock, Stage, P, anchor, bracket, check, credit, cross, glass, ink, lead, mix, on,
  signal, solid, travel, until, type Point} from './drawing';

// The bytes-valued HTTP method and both expressions are from psf/requests issue 2316
// and its merged fix: https://github.com/psf/requests/pull/2317/files
export function repository(g: Stage, b: Clock) {
  const repo = on(b,'repo'), issue = on(b,'issue'), patch = on(b,'patch');
  const original = on(b,'original'), issues = on(b,'issues'), repos = on(b,'repos');
  ink(g,'SWE-bench',216,146,51,1,'left');
  glass(g,[216,208,447,495],P.blue);
  ink(g,'psf/requests',251,255,36,1,'left',P.white,'sample');
  g.line([242,297,637,297],P.blue,1.6,1);
  ink(g,'requests/',253,336,29,1,'left',P.white,'sample');
  g.line([273,383,273,601],P.lightCyan,2,mix(.45,1,repo));
  for (const [i,file] of ['sessions.py','compat.py','utils.py','models.py'].entries()) {
    const y = 403+i*66;
    g.line([273,y,310,y],P.lightCyan,2,mix(.45,1,repo));
    if (!i) glass(g,[320,y-33,283,66],P.cyan,mix(.25,1,repo));
    ink(g,file,343,y,26,i ? .80 : 1,'left',P.white,'sample');
  }

  const fileY=mix(596,403,travel(b,'codebase','fix'));
  g.line([628,fileY-12,628,fileY+12],P.gold,2.3,on(b,'codebase'),false,true);

  glass(g,[780,208,917,158],P.gold,mix(.48,1,issue));
  ink(g,'GitHub issue',818,256,35,1,'left');
  ink(g,"b'GET'",821,318,31,mix(.45,1,issue),'left',P.white,'sample');
  lead(g,[[959,318],[1052,318]],P.gold,mix(.40,1,issue));
  ink(g,'"b\'GET\'"',1089,318,31,mix(.45,1,issue),'left',P.white,'sample');
  ink(g,'bytes method',1660,258,26,mix(.5,1,issue),'right',P.gold);

  const input: Point[] = [[675,479],[762,479]];
  const report: Point[] = [[922,379],[922,432]];
  lead(g,input,P.lightCyan,mix(.44,1,repo));
  signal(g,input,travel(b,'repo','issue'),P.cyan);
  lead(g,report,P.gold,mix(.4,1,issue));
  signal(g,report,travel(b,'issue','submit'),P.gold);
  glass(g,[780,445,222,138],P.gold,mix(.5,1,on(b,'submit')));
  ink(g,'Agent',891,514,45);
  const output: Point[] = [[1014,514],[1062,514]];
  lead(g,output,P.green,mix(.40,1,patch));
  signal(g,output,travel(b,'submit','patch'),P.green);
  glass(g,[1077,407,620,220],P.green,mix(.40,1,patch));
  ink(g,'Git patch',1108,448,37,mix(.62,1,patch),'left');
  g.line([1103,484,1671,484],P.green,1.6,mix(.5,1,patch));
  ink(g,'- method = builtin_str(method)',1121,525,24,patch,'left',P.white,'sample');
  ink(g,'+ method = to_native_string(method)',1121,585,24,patch,'left',P.white,'sample');
  g.line([1094,507,1094,543],P.coral,4,patch);
  g.line([1094,566,1094,603],P.green,4,patch);
  check(g,1653,450,13,on(b,'fix',18));

  // The hunk belongs to one issue. These two counts belong to the original collection.
  ink(g,'Original collection',782,683,28,original,'left');
  ink(g,'12 repos',1115,683,38,repos,'left',P.lightCyan);
  ink(g,'2,294 issues',1697,683,38,issues,'right',P.gold);
  bracket(g,782,1697,735,-15,original);
  anchor(g,'交付可运行代码补丁','Submit Working Code Patch',1698,772,31,
    on(b,'submit')*until(b,'original'),'right');
  anchor(g,'2,294 条问题单','2,294 Original Issues',1698,775,31,
    issues*until(b,'repos'),'right');
  anchor(g,'12 个 Python 真实仓库','12 Python Repositories',216,782,31,repos);
  credit(g,'Jimenez et al., 2023 · SWE-bench',on(b,'bench'));
}

function status(g: Stage, x: number, y: number, pass: number, fail: number, w = 62) {
  g.rect([x-w/2,y-26,w,52],P.axis,1.6,.9,true);
  check(g,x,y,13,pass);
  cross(g,x,y,11,fail);
}

export function testGates(g: Stage, b: Clock) {
  const change = on(b,'pass',42), retained = on(b,'green'), repeat = on(b,'repeat');
  ink(g,'SWE-bench',219,145,41,1,'left');
  anchor(g,'原失败测试必须翻绿','Failing Bug Tests → Pass',1689,151,31,
    on(b,'before')*until(b,'keep'),'right');
  glass(g,[218,212,1086,432],P.blue);
  ink(g,'Test set',250,257,28,1,'left');
  ink(g,'Before patch',698,257,29);
  ink(g,'After patch',1098,257,29);
  g.line([243,297,1280,297],P.blue,1.8);
  g.line([242,453,1280,453],P.blue,1.5);
  g.line([897,319,897,616],P.gold,1.8,mix(.45,1,on(b,'both')),false,true,true);
  ink(g,'Target bug',248,354,36,1,'left');
  ink(g,"method = b'GET'",248,411,24,1,'left',P.white,'sample');
  ink(g,'Existing suite',248,518,35,1,'left');
  ink(g,'passing tests',248,574,24,1,'left',P.white,'sample');

  status(g,698,374,0,mix(.53,1,on(b,'fail')),94);
  const test: Point[] = [[760,374],[1025,374]];
  lead(g,test,P.lightCyan,.84);
  signal(g,test,travel(b,'unit','before'),P.cyan);
  signal(g,test,travel(b,'both','pass'),P.gold);
  status(g,1098,374,change,mix(.42,1,on(b,'fail'))*until(b,'pass',22),94);
  for (const x of [597,661,725,789,997,1061,1125,1189]) status(g,x,545,1,0,46);
  lead(g,[[829,545],[957,545]],P.green,mix(.45,1,retained));

  const joinX = 1415, upper: Point[] = [[1317,374],[joinX,374],[joinX,414]],
    lower: Point[] = [[1317,545],[joinX,545],[joinX,507]];
  lead(g,upper,P.green,mix(.35,1,change));
  lead(g,lower,P.green,mix(.55,1,on(b,'keep')));
  glass(g,[1357,427,116,68],P.gold);
  ink(g,'AND',1415,461,24);
  lead(g,[[1484,461],[1525,461]],P.gold,mix(.40,1,on(b,'regress')));
  glass(g,[1538,419,158,84],P.green,mix(.4,1,on(b,'regress')));
  ink(g,'PASS',1617,461,31,on(b,'regress'));
  anchor(g,'原通过测试零回归破损','Zero Regressions Allowed',249,685,32,
    on(b,'keep')*until(b,'repeat'));
  bracket(g,219,1696,746,-22,mix(.4,1,repeat));
  anchor(g,'自动化单测客观可复现','Objective Automated Grading',950,793,33,repeat,'center');
}

export function verified(g: Stage, b: Clock) {
  const base = 655, height = 383;
  const low = on(b,'low',37), high = on(b,'high',35);
  const audited = on(b,'audit'), separate = on(b,'separate');
  ink(g,'SWE-bench Verified',219,146,48,1,'left');
  anchor(g,'Verified 复核榜单飙升','SWE-bench Verified Leap',1697,148,30,
    on(b,'verified')*until(b,'yearB'),'right');
  ink(g,'Issues resolved',260,214,29,1,'left');
  g.line([306,base,1036,base],P.white,2.1,1,false,true);
  g.line([306,base,306,251],P.axis,2,1,true,true);
  for (const tick of [0,50,100]) {
    const y = base-height*tick/100;
    g.line([296,y,316,y],P.white,1.6);
    ink(g,tick+'%',274,y,24,1,'right');
  }
  for (const [x,year,fraction,value,a,color] of [
    [463,'2024',.16,'~16%',low,P.cyan], [840,'2026',.93,'~93%',high,P.green],
  ] as const) {
    const top = base-height*fraction;
    solid(g,[x-77,mix(base,top,a),154,height*fraction*a],color,a);
    ink(g,year,x,705,39,year==='2024'?mix(.52,1,on(b,'yearA')):mix(.52,1,on(b,'yearB')));
    ink(g,value,x,top-42,46,a,'center',color,'number');
  }
  // Only the two observed annual snapshots are encoded. No interpolated scores or dated observations.
  const climb = travel(b,'climb','high'), y1 = base-height*.16, y2 = base-height*.93;
  g.path([[561,y1],[677,y1],[677,mix(y1,y2,climb)]],P.gold,2.3,on(b,'climb'),true,true);
  g.line([677,y2,744,y2],P.gold,2.2,high,true,true);
  for (const y of [y1,y2]) g.line([665,y,689,y],P.gold,3,on(b,'leap'),false,true);

  glass(g,[1117,236,580,382],P.blue);
  ink(g,'Verified solve rate',1407,287,40);
  g.line([1152,330,1662,330],P.blue,1.7);
  ink(g,'resolved Verified issues',1407,389,34,mix(.52,1,audited));
  g.line([1188,441,1626,441],P.white,2.6);
  ink(g,'all Verified issues',1407,500,34,mix(.52,1,on(b,'subset')));
  bracket(g,1204,1609,568,-16,mix(.35,1,on(b,'curated')),P.green);
  glass(g,[1117,647,580,87],P.coral,mix(.36,1,separate));
  ink(g,'≠  2,294 original issues',1407,691,37,on(b,'original'));
  anchor(g,'两年从 16% 冲到 93%','~16% (2024) → ~93% (2026)',218,783,30,
    high*until(b,'curated'));
  anchor(g,'复核子集独立计算分母','Separate Curated Subset',1697,783,32,
    on(b,'curated'),'right');
  credit(g,'OpenAI, 2024 · SWE-bench Verified',audited);
}
