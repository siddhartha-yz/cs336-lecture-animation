import {P, Clock, Stage, anchor, glassLabel, disk, enter, mix, sheet, text, wire, type Point} from './ink';

export function sandbox(g:Stage,b:Clock){
  const scale=enter(b,'instances',92),snapshot=enter(b,'snapshot'),tests=enter(b,'tests');
  anchor(g,'800K 个任务 · ~800K SWE Instances',920,174,42,mix(.64,1,scale));
  glassLabel(g,[228,252,340,66],'SWE-bench',P.gold,31);
  text(g,'真实 issue 修复',398,361,24,enter(b,'benchmark'),P.gold);
  const x0=244,y0=426,dx=81,dy=66;
  // Each cell is one runnable task instance. The highlighted cell opens to the right.
  for(let r=0;r<4;r++)for(let c=0;c<7;c++){
    const x=x0+c*dx,y=y0+r*dy,selected=r===1&&c===6;
    const color=selected ? P.gold : P.cyan;
    const a=mix(.32+.18*(1-c/7),.95,scale);
    g.glass([x,y,66,50],color,a);
    g.data([x+9,y+10,16,24],color,a);
    g.line([x+33,y+17,x+55,y+17],color,2,a);
    g.line([x+33,y+28,x+48,y+28],color,2,a);
  }
  anchor(g,'可执行世界 · Executable Sandbox',519,745,29);
  g.path([[797,492],[872,492],[952,305]],P.gold,2.5,.86,true);
  g.path([[797,542],[872,542],[952,688]],P.gold,2.5,.86,true);
  g.glass([952,286,724,419],P.blue);
  text(g,'1 个任务实例',1314,340,31);
  const parts=[['修复前仓库快照',P.lightCyan],['可交互终端',P.gold],['自动化验收测试',P.green]] as const;
  parts.forEach(([name,color],i)=>{
    const x=1081+i*231;
    if(i===0)sheet(g,x-43,414,86,105,color,mix(.7,1,snapshot));
    if(i===1){
      g.rect([x-66,417,132,90],color,3,1,true);
      g.path([[x-40,443],[x-24,458],[x-40,473]],color,4,1);
      g.line([x-11,477,x+29,477],color,3,1);
    }
    if(i===2)for(let j=0;j<3;j++){
      const y=431+j*31;
      g.rect([x-54,y-9,17,17],color,2,1);
      g.path([[x-52,y],[x-47,y+5],[x-36,y-8]],color,3,tests);
      g.data([x-22,y-4,69-j*7,8],color,.9);
    }
    text(g,name,x,570,23);
    if(i!==2)wire(g,[[x+71,467],[x+151,467]],color,b.frame,enter(b,'run'),i*.4);
  });
  text(g,'按任务计数，同库可有多个实例',1314,640,25,enter(b,'unit'),P.gloss);
  anchor(g,'真实单测 · Unit-Test Verifier',1314,757,29);
}

// Only the two reported endpoints are quantitative. The path between them is schematic.
function trace(g:Stage,points:Point[],u:number,color:string){
  const cursor=u*(points.length-1);
  const i=Math.min(points.length-2,Math.floor(cursor));
  const end:Point=[mix(points[i][0],points[i+1][0],cursor-i),mix(points[i][1],points[i+1][1],cursor-i)];
  g.path([...points.slice(0,i+1),end],color,5,1,true);
  disk(g,...end,7,color);
}

export function jump(g:Stage,b:Clock){
  const early=enter(b,'climb',80),jump=enter(b,'jump',66),finish=enter(b,'peak',55);
  const guarded=enter(b,'guard',195),history=enter(b,'history'),remote=enter(b,'remote');
  text(g,'Coder-Next   Fig. 7',492,192,38);
  text(g,'研究曲线示意',936,192,26,1,P.gloss);
  g.line([278,643,278,275],P.gloss,2.5,1,true,true);
  g.line([278,643,1103,643],P.gloss,2.5,1,true,true);
  text(g,'训练步数',994,702,24);
  for(let i=0;i<4;i++)g.line([284,337+i*72,1080,337+i*72],P.axis,1,.56,false,false,true);
  const stem:Point[]=[[300,608],[401,577],[527,549],[649,518]];
  const leaky:Point[]=[...stem,[711,505],[715,337],[800,322],[927,306],[1074,300]];
  const clean:Point[]=[[649,518],[754,498],[846,482],[960,472],[1074,470]];
  trace(g,leaky,(3*early+2*jump+3*finish)/8,P.coral);
  if(guarded>0)trace(g,clean,guarded,P.green);
  text(g,'84.6',1141,300,34,finish,P.coral,'number');
  text(g,'75.1',1141,470,34,enter(b,'honest'),P.green,'number');
  anchor(g,'异常跳升 · Leak Jump to 84.6',667,254,28);
  anchor(g,'防护诚实 · Guarded Curve 75.1',661,763,29);
  // The inspection pane follows the jump to its cause, then seals the history boundary.
  g.glass([1226,303,456,333],P.coral);
  text(g,'轨迹回查',1454,357,31);
  g.line([1280,455,1620,455],P.gloss,3,1,false,true);
  [1295,1396,1500,1598].forEach((x,i)=>disk(g,x,455,10,i<2 ? P.lightCyan : P.coral));
  text(g,'当前快照',1326,516,23);
  text(g,'未来补丁',1575,516,23,mix(.50,1,history),P.coral);
  const gate=enter(b,'guard');
  g.line([1450,413,1450,487],P.green,6,gate);
  text(g,'远端历史也可泄漏',1454,584,25,remote,P.gold);
  anchor(g,'窃看历史 · Git History Hack',1454,696,27);
}

export function leaderboard(g:Stage,b:Clock){
  const lean=enter(b,'strings'),table=enter(b,'table'),params=enter(b,'active');
  g.glass([236,167,1448,95],P.coral);
  anchor(g,'编译器非铁板 · Lean Mode Exploit',555,215,22);
  text(g,'输入字符串',984,215,23,mix(.62,1,lean));
  wire(g,[[1088,215],[1195,215]],P.coral,b.frame,lean);
  text(g,'特定模式下误判通过',1420,215,24,mix(.60,1,lean),P.coral);
  g.line([236,293,1684,293],P.axis,2);
  text(g,'Coder-Next  /  Table 3',510,360,32);
  text(g,'SWE-bench Verified',510,414,28,mix(.6,1,table),P.lightCyan);
  // The active segment occupies exactly 3/80 of the parameter strip.
  g.rect([288,493,442,47],P.lightCyan,2,1,true);
  g.data([288,493,442*3/80,47],P.gold,mix(.55,1,params));
  anchor(g,'3B 激活 · 80B Total / 3B Active',512,605,27);
  const baseline=669,scale=3.22;
  for(const [i,[name,value,cue]] of ([
    ['SWE-Agent',70.6,'swe'],['MiniSWE-Agent',71.1,'mini'],['OpenHands',71.3,'open'],
  ] as const).entries()){
    const x=937+i*272,k=enter(b,cue,63);
    const h=value*scale*k;
    g.rect([x-52,baseline-100*scale,104,100*scale],P.axis,1.5,.75,true);
    if(h>0)g.data([x-52,baseline-h,104,h],P.green);
    text(g,value+'%',x,baseline-value*scale-40,33,k,P.green,'number');
    text(g,name,x,714,23);
  }
  g.line([820,baseline,1618,baseline],P.gloss,2.5);
  anchor(g,'正式战绩 · 70.6% / 71.1% / 71.3%',1220,782,29);
  text(g,'单域榜单，跨域待验',511,726,26,enter(b,'limits'),P.gloss);
}
