import {Clock, Stage, P, arc, bead, between, bracket, flow, glass, ink, mix, on, source,
  tile, until, type Point} from './geometry';

function cropCorners(g: Stage, x: number, y: number, w: number, h: number, a: number) {
  for (const [dx,sx] of [[0,1],[w,-1]]) for (const [dy,sy] of [[0,1],[h,-1]]) {
    g.path([[x+dx+sx*24,y+dy],[x+dx,y+dy],[x+dx,y+dy+sy*24]],P.lightCyan,2.5,a,true);
  }
}

// Only the part of the child inside the photograph is drawn. In particular
// there is no drawing of either foot, even while the crop edge is moving.
function croppedPortrait(g: Stage, edge: number, a: number) {
  const x=1389, head=428;
  cropCorners(g,1193,352,392,edge-352,a);
  arc(g,x,head,47,52,P.lightCyan,2.8,a,.08*Math.PI,.92*Math.PI);
  arc(g,x,head-6,47,46,P.lightCyan,2.8,a,Math.PI,2*Math.PI);
  for (const s of [-1,1]) {
    arc(g,x+47*s,head+1,6,12,P.lightCyan,2.2,a);
    g.dot(x+16*s,head-3,2.8,P.white,a,true);
    arc(g,x+16*s,head-10,8,3,P.lightCyan,1.7,a,Math.PI,2*Math.PI);
  }
  arc(g,x+2,head+17,13,7,P.lightCyan,2.2,a,.08*Math.PI,.87*Math.PI);
  arc(g,x-3,head-45,11,8,P.lightCyan,2.2,a,-1.1*Math.PI,.55*Math.PI);
  g.path([[x-19,476],[x-47,485],[x-77,512],[x-59,529],[x-42,514],[x-50,edge]],
    P.lightCyan,2.8,a,true);
  g.path([[x+19,476],[x+47,485],[x+77,512],[x+59,529],[x+42,514],[x+50,edge]],
    P.lightCyan,2.8,a,true);
  arc(g,x,475,21,13,P.lightCyan,2.6,a,0,Math.PI);
  // Two stitched seams terminate at the lower photographic edge.
  g.line([x-8,521,x-13,edge],P.blue,1.8,a);
  g.line([x+8,521,x+13,edge],P.blue,1.8,a);
  g.line([1194,edge,1584,edge],P.coral,2.8,a,false,true);
}

export function brokenItems(g: Stage, b: Clock) {
  const audit=on(b,'audit'), missing=on(b,'missing'), crop=on(b,'crop',42), cap=on(b,'ceiling');
  ink(g,'无污染考卷仍藏坏题 · Clean Split Still Has Bugs',215,119,33,
    mix(.65,1,on(b,'clean'))*until(b,'curve'),P.white,'left');
  const names=['SWE-bench','GAIA','GSM8K','MMLU'], cues=['swe','gaia','gsm','mmlu'];
  for (const [i,name] of names.entries()) {
    const x=374+393*i, active=on(b,cues[i]);
    g.line([x-144,232,x+144,232],P.blue,2,mix(.37,1,active),false,true);
    bead(g,x,232,7,i?P.lightCyan:P.gold,mix(.40,1,active));
    ink(g,name,x,187,32,mix(.50,1,active));
  }
  const left=215, right=1015, top=287, w=688, h=374;
  glass(g,[left,top,w,h],P.blue,.86);
  glass(g,[right,top,w,h],P.purple,.86);
  const math=on(b,'curve'), baby=on(b,'baby');
  const first=until(b,'curve'), second=until(b,'baby');
  ink(g,'Prompt specification',559,337,34,first*mix(.66,1,on(b,'bugs')));
  ink(g,'Read the referenced curve',559,337,32,math);
  ink(g,'Test coverage',1359,337,34,second);
  // Two independent audit findings precede the two unanswerable specimens.
  const leftTest=mix(.47,1,on(b,'underspecified'))*first;
  cropCorners(g,321,395,477,177,leftTest);
  ink(g,'Requirements',559,443,31,leftTest);
  ink(g,'Underspecified',559,517,33,audit*first,P.gold);
  const rightTest=mix(.52,1,on(b,'tests'))*second;
  for (let j=0;j<5;j++) {
    const x=1180+j*78;
    g.rect([x,436,44,44],P.purple,1.7,rightTest,true);
    if (j<3) g.path([[x+8,458],[x+17,468],[x+35,446]],P.green,2.5,rightTest,true);
  }
  ink(g,'Weak unit tests',1359,556,31,audit*second);
  cropCorners(g,323,390,473,178,math);
  g.rect([347,413,425,131],P.lightCyan,1.4,math,true,true);
  ink(g,'Figure missing',559,478,34,missing,P.gold);
  ink(g,'No figure in the prompt',559,616,27,missing);
  ink(g,'Does the baby wear socks?',1191,320,28,on(b,'socks',18),P.white,'left');
  croppedPortrait(g,mix(590,551,crop),baby);
  ink(g,'Feet outside the frame',1388,616,27,on(b,'feet'),P.gold);
  ink(g,'题面缺图或拍不到婴儿脚 · Missing Curve / Cropped Feet',217,739,30,
    math*until(b,'ceiling'),P.white,'left');
  const score: Point[]=[[1152,742],[1201,728],[1259,703],[1326,693],[1462,685],[1687,685]];
  g.path(score,P.lightCyan,3,cap,true);
  g.line([1149,675,1704,675],P.coral,1.8,cap,false,true,true);
  ink(g,'脏题制造虚假分数天花板 · Broken Items Cap Scores',1704,787,29,cap,P.white,'right');
  source(g,'SWE-bench Verified',on(b,'verified')*until(b,'platinum'));
  source(g,'Platinum Benchmarks · SWE-bench Verified',on(b,'platinum'));
}

export function emptyOutput(g: Stage, b: Clock) {
  const broken=on(b,'patches'), empty=on(b,'empty',15), score=on(b,'score',14);
  const trace=on(b,'trace'), docent=on(b,'docent'), inspect=on(b,'open');
  ink(g,'评分器漏洞比坏题更隐蔽 · Incomplete Graders Cheat',215,126,33,
    mix(.75,1,on(b,'bugs'))*until(b,'score'),P.white,'left');

  glass(g,[215,236,438,183],P.blue);
  ink(g,'Agent output',248,281,34,mix(.76,1,on(b,'audit')),P.white,'left');
  g.line([239,319,628,319],P.lightCyan,1.5,.8);
  ink(g,'patch.diff',265,368,27,broken*until(b,'empty'),P.white,'left','sample');
  ink(g,'""',265,368,41,empty,P.white,'left','sample');
  g.line([353,349,353,387],P.cyan,2,empty);
  g.line([434,419,434,476],P.blue,2.5,1,true,true);
  glass(g,[215,488,438,175],P.purple);
  ink(g,'Automated grader',434,531,32);
  // The parallel branch reaches the output despite the open test contact.
  const bypass: Point[]=[[254,611],[305,611],[332,577],[528,577],[557,611],[613,611]];
  g.path(bypass,P.coral,2.3+.9*on(b,'flaws'),mix(.34,1,broken),true);
  g.line([254,611,388,611],P.green,2.1,.78);
  g.line([388,611,429,593],P.gold,2.5,on(b,'suite'));
  g.line([442,611,613,611],P.green,2.1,.78);
  for (const x of [388,442]) bead(g,x,611,4.7,P.green,.9);
  flow(g,bypass,b.frame/158,P.coral,on(b,'passing'));
  const readout: Point[]=[[653,594],[691,594],[691,501],[735,501]];
  g.path(readout,P.coral,2.7,mix(.38,1,score),true);
  flow(g,readout,b.frame/128,P.coral,score);
  ink(g,'Score',913,319,33,mix(.62,1,score));
  ink(g,'~38%',914,414,83,score,P.coral,'center','number');
  const x=748, w=330;
  g.rect([x,486,w,34],P.lightCyan,1.6,.8,true);
  tile(g,x,486,w*.38*score,34,P.coral,score);
  for (let i=0;i<=10;i++) g.line([x+w*i/10,530,x+w*i/10,537],P.axis,1.3,.9);
  ink(g,'Empty response',913,601,29,empty);
  ink(g,'空回答竟骗得约 38% · Empty Output Scores ~38%',216,744,31,score,P.white,'left');

  const cx=mix(1426,1461,between(b,'trajectory','anomaly')), cy=461;
  // The lens has its own rim and handle. Its enlarged contents are a trace
  // of the same empty output, independent of the unidentified benchmark.
  arc(g,cx,cy,151,151,P.lightCyan,3,mix(.25,1,trace));
  arc(g,cx,cy,142,142,P.blue,1.5,mix(.27,1,trace));
  g.path([[cx+108,cy+108],[cx+133,cy+133],[cx+143,cy+123],[cx+118,cy+98]],P.lightCyan,2.4,docent,true);
  g.path([[cx+131,cy+134],[cx+198,cy+201],[cx+210,cy+189],[cx+143,cy+122],[cx+131,cy+134]],
    P.lightCyan,2.7,mix(.30,1,docent),true);
  ink(g,'Docent',cx,225,46,docent);
  ink(g,'LM trace auditor',cx,273,27,docent);
  for (const [i,line] of ['agent','return ""','grader'].entries()) {
    const y=cy+(i-1)*73;
    ink(g,line,cx+8,y,i===1?29:26,docent,i===1?P.gold:P.white,'center','sample');
  }
  bracket(g,cx-105,cx+113,cy+36,P.gold,on(b,'anomaly'));
  ink(g,'Inspect actual outputs',1424,704,31,inspect*mix(.65,1,on(b,'eyes',16)),P.gold);
  ink(g,'借助 Docent 亲眼审计轨迹 · Inspect Real Traces (Docent)',1704,143,29,docent,P.white,'right');
}
