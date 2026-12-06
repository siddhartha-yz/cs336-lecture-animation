import {Clock, Stage, P, anchor, axes, between, ease, label, logUnit, mix, on,
  pathPart, point, ring, sample, source, trace, until, xTick, yTick, type Plot, type XY} from './geometry';
import {billion, sweep1, sweep2} from './measurements';
import {basin, landscape, section} from './terrain';

const citation='Li et al., 2025 · Step Law';
const frame:Plot={left:313,right:1199,top:232,bottom:731};
const field:Plot={left:347,right:1163,top:264,bottom:698};

export function inputs(g:Stage,b:Clock) {
  const start=on(b,'open'),table=on(b,'table'),study=on(b,'study');
  const labs=on(b,'labs');
  anchor(g,'三家输入变量各异 · Different Input Variables',210,142,start*until(b,'exponents'));
  anchor(g,'分歧早于具体指数 · Disagreement Before Exponents',210,142,on(b,'exponents')*until(b,'kaplan'));
  anchor(g,'损失算力数据三岔路 · L vs C vs D',210,142,on(b,'kaplan'));
  // The three empty right-hand slots already have a common output. What changes is
  // the argument that each group would put into B(·).
  const profiles=[
    ['Kaplan (2020)','Target Loss L',P.blue,'kaplan','loss'],
    ['DeepSeek (2024)','Compute C',P.purple,'deepseek','compute'],
    ['Step Law (2025)','Tokens D',P.gold,'step','tokens'],
  ] as const;
  for(const [i,[name,input,c,who,what]] of profiles.entries()){
    const y=242+216*i,identify=on(b,who),value=on(b,what);
    const light=i===1?on(b,'empirical')*until(b,'study'):i===2?study:0;
    g.line([784,y+80,1694,y+80],c,1.5,start*(.38+.50*identify),false,true);
    g.glass([1302,y-33,391,87],c,start*(.40+.60*value));
    const reveal=Math.max(table,light);
    label(g,name,787,y+9,39,reveal,'left');
    g.line([1099,y+10,mix(1140,1268,Math.max(light,identify)),y+10],c,3.4,start*(.65+.35*identify),true,true);
    label(g,'?',1497,y+8,37,start*until(b,what)*.72);
    label(g,input,1497,y+9,42,value);
    sample(g,766,y+80,6,c,start);
  }
  const brace:XY[]=[[749,198],[731,204],[721,222],[717,252],[717,408],[711,432],
    [697,451],[676,458],[697,465],[711,484],[717,512],[717,665],[721,692],[731,711],[749,720]];
  pathPart(g,brace,start,P.white,start,2.6);
  label(g,'B( · )',405,329,102,start,'center',P.gold);
  const pair=on(b,'pair')*until(b,'labs');
  g.path([[405,408],[405,421],[343,435]],P.blue,2.4,pair,true);
  g.path([[405,421],[492,435]],P.purple,2.4,pair,true);
  label(g,'Empirical scaling',405,474,40,on(b,'empirical')*until(b,'labs'));
  label(g,'μP',405,559,52,on(b,'mu')*until(b,'labs'),'center',P.lightCyan);
  label(g,"Labs Don’t Even Agree",405,475,42,labs);
  label(g,'on the Input Variable!',405,547,42,labs);
  g.path([[213,685],[213,696],[607,696],[607,685]],P.gold,2.3,start,true);
  label(g,'Optimal batch size',410,746,30,start);
  source(g,citation,study);
}

function sliceAxes(g:Stage,p:Plot,a:number) {
  axes(g,p,a);
  label(g,'Learning Rate η',p.left,p.top-42,28,a,'left');
  label(g,'Batch Size B',p.right,p.bottom+74,30,a,'right');
}
export function grid(g:Stage,b:Clock) {
  const a=on(b,'open'),first=between(b,'grid','evidence'),dense=between(b,'mirror','train');
  const next=between(b,'rates','budgets'),last=between(b,'budgets','tokens');
  const x=(value:number)=>mix(field.left,field.right,logUnit(value,65536,8388608));
  const y=(value:number)=>mix(field.bottom,field.top,logUnit(value,.0001221,.0221));
  sliceAxes(g,frame,a);
  anchor(g,'谨防迷信单一公式 · Learn Phenomena, Not Gospel',216,128,a*until(b,'grid'));
  anchor(g,'高密度实训超参网格 · Dense Real-Run Grid',216,128,on(b,'grid')*until(b,'budgets'));
  anchor(g,'横跨多档规模与数据 · Across N & D Budgets',216,128,on(b,'budgets'));
  for(const [v,s] of [[131072,'128k'],[524288,'512k'],[2097152,'2M'],[8388608,'8M']] as const)xTick(g,x(v),frame.bottom,s,a);
  for(const [v,s] of [[.0002,'2 × 10⁻⁴'],[.001,'10⁻³'],[.01,'10⁻²']] as const)yTick(g,frame.left,y(v),s,a);
  const columns=sweep1.batch.map((v,i)=>mix(mix(x(v),x(sweep2.batch[i]),next),x(billion.batch[i]),last));
  const rows=sweep1.rate.map((v,j)=>mix(mix(y(v),y(sweep2.rate[j]),next),y(billion.rate[j]),last));
  for(const px of columns)g.line([px,rows[0],px,rows[11]],P.blue,1,a*.43);
  for(const py of rows)g.line([columns[0],py,columns[9],py],P.blue,1,a*.43);
  for(const [i,px] of columns.entries()){
    for(const [j,py] of rows.entries()){
      const delay=.52*(i/9+j/11)/2;
      const ink=ease(Math.max(first*.57,dense)*1.52-delay);
      ring(g,px,py,5.8,P.lightCyan,a*(.50+.30*ink),1.3);
      sample(g,px,py,5.8,P.cyan,a*ink);
    }
  }
  const scan=between(b,'grid','resolution'),scanning=on(b,'grid')*until(b,'train');
  const sx=mix(columns[0],columns[9],scan);
  g.line([sx,rows[0],sx,rows[11]],P.cyan,2.9,scanning,false,true);
  const cache=between(b,'contours','finished');
  for(const line of basin.lines.filter(s=>s.level===.005||s.level===.02)){
    const vertices:XY[]=line.points.map(([u,v])=>[mix(columns[0],columns[9],u),mix(rows[0],rows[11],v)]);
    pathPart(g,vertices,cache,line.color,cache,2.8);
  }
  label(g,'StepFun',1322,227,50,on(b,'formula'),'left');
  label(g,'N',1382,326,32,a,'left',P.lightCyan);
  label(g,'D',1593,326,32,a,'left',P.gold);
  const weights=[1-next,next*(1-last),last];
  for(const [i,{n,d}] of [sweep1,sweep2,{n:1073741824,d:100e9}].entries()){
    const cy=387+i*91,light=weights[i];
    g.glass([1309,cy-31,400,62],i===2?P.gold:P.blue,a*(.34+.66*light));
    label(g,n>=1e9?(n/1e9).toFixed(2)+'B':(n/1e6).toFixed(0)+'M',1416,cy,29,a*(.72+.28*light));
    label(g,(d/1e9)+'B',1612,cy,29,a*(.72+.28*light));
  }
  label(g,'Real Completed Runs',1509,665,32,on(b,'train'));
  label(g,'Huge Compute',1509,722,29,on(b,'train'),'center',P.gold);
  label(g,'Fragile Across Recipes · Rich Phenomena Inside',682,845,26,on(b,'brittle'));
}

function basinTicks(g:Stage,p:Plot,field:Plot,a:number) {
  for(const [v,s] of [[131072,'128k'],[1048576,'1M'],[8388608,'8M']] as const)
    xTick(g,point(field,logUnit(v,131072,8388608),0)[0],p.bottom,s,a);
  for(const [v,s] of [[.0002,'2 × 10⁻⁴'],[.001,'10⁻³'],[.004,'4 × 10⁻³']] as const)
    yTick(g,p.left,point(field,0,logUnit(v,billion.rate[0],billion.rate[11]))[1],s,a);
}
export function slice(g:Stage,b:Clock) {
  const a=on(b,'open'),params=on(b,'params'),tokens=on(b,'tokens');
  const drop=between(b,'runs','plane'),grow=between(b,'carve','smooth');
  sliceAxes(g,frame,a);basinTicks(g,frame,field,a);
  anchor(g,'1B 参数 100B 词元切片 · 1B Params, 100B Tokens',215,127,tokens*until(b,'plane'));
  anchor(g,'百廿次实训构碗盆地 · 120 Runs Form Clean Basin',215,127,on(b,'plane')*until(b,'smooth'));
  anchor(g,'平滑地形证实可搜索 · Smooth & Tractable Space',215,127,on(b,'smooth'));
  for(const col of basin.grid)for(const node of col){
    const [x,y]=point(field,node.u,node.v);
    g.dot(x,y,3.5,P.lightCyan,a*(1-drop)*.72,true);
  }
  landscape(g,basin,field,a,drop,grow,1);
  const scanB=on(b,'batch')*until(b,'rate'),scanRate=on(b,'rate')*until(b,'bowl');
  g.line([frame.left,frame.bottom,frame.right,frame.bottom],P.gold,3.2,scanB,true,true);
  g.line([frame.left,frame.bottom,frame.left,frame.top],P.cyan,3.2,scanRate,true,true);
  const seek=between(b,'search','tractable'),sx=mix(.12,basin.best.u,seek);
  const [probeX,probeY]=point(field,sx,basin.best.v);
  ring(g,probeX,probeY,13,P.gold,on(b,'search'),2.7);
  g.glass([1286,216,426,172],P.blue,on(b,'slice'));
  label(g,'Non-embedding N',1311,259,26,a,'left');
  label(g,'1B',1683,259,38,params,'right');
  label(g,'Training tokens D',1311,344,26,a,'left');
  label(g,'100B',1683,344,36,tokens,'right');
  label(g,'120',1494,487,81,on(b,'runs'),'center',P.gold);
  label(g,'Independent Runs',1486,567,34,on(b,'independent'));
  const colors=[P.gold,P.green,P.lightCyan,P.blue,P.purple,P.orange,P.coral];
  colors.forEach((c,i)=>g.data([1293+i*60,643,53,26],c,.88*a));
  label(g,'Low loss',1290,710,26,a,'left');
  label(g,'High loss',1709,710,26,a,'right');
  ring(g,1311,778,7,P.white,on(b,'smooth'),1.5);
  label(g,'Loss unreported',1343,778,24,on(b,'smooth'),'left');
  source(g,citation,a);
}

const small:Plot={left:272,right:877,top:260,bottom:731};
const smallField:Plot={left:308,right:844,top:292,bottom:698};
function movePlot(p:Plot,q:Plot,t:number):Plot {
  return {left:mix(p.left,q.left,t),right:mix(p.right,q.right,t),top:mix(p.top,q.top,t),bottom:mix(p.bottom,q.bottom,t)};
}
const byRate:XY[]=basin.grid[4].map(s=>[s.v,s.z!]);
const byBatch:XY[]=basin.grid.map(col=>[col[7].u,col[7].z!]);
function crossSection(g:Stage,p:Plot,knots:XY[],caption:string,endLabel:string,
    a:number,draw:number,floor:number,selection:number) {
  axes(g,p,a);
  label(g,caption,p.left,p.top-39,28,a,'left');
  label(g,endLabel,p.right+25,p.bottom,25,a,'left');
  const lo=basin.best.z!,hi=Math.max(...knots.map(p=>p[1]));
  const at=(u:number):XY=>[mix(p.left+23,p.right-27,u),mix(p.bottom-22,p.top+16,(section(knots,u)-lo)/(hi-lo))];
  // Gold interval is the connected run of the actual slice within 0.25% of the minimum.
  const near=knots.filter(k=>k[1]<=lo*1.0025);
  if(near.length){
    const left=at(near[0][0])[0],right=at(near[near.length-1][0])[0];
    g.data([left,p.bottom-12,right-left,8],P.gold,.86*floor);
  }
  trace(g,at,draw,P.lightCyan,a,4.1);
  for(const [u] of knots){const [x,y]=at(u);sample(g,x,y,5,P.cyan,a*ease((draw-u)*12));}
  if(selection>0){const [x,y]=at(.51+.12*selection);ring(g,x,y,11,P.gold,selection,2.8);}
}
export function sections(g:Stage,b:Clock) {
  const shrink=between(b,'open','axis'),p=movePlot(frame,small,shrink),q=movePlot(field,smallField,shrink);
  sliceAxes(g,p,1);basinTicks(g,p,q,1);landscape(g,basin,q,1,1,1,.65,4.4);
  const v=on(b,'fixB'),h=on(b,'fixRate'),floor=on(b,'floor');
  const [x,y]=point(q,basin.best.u,basin.best.v);
  g.line([x,q.bottom,x,mix(q.bottom,q.top,between(b,'fixB','scanRate'))],P.gold,3.8,v,false,true);
  g.line([q.left,y,mix(q.left,q.right,between(b,'fixRate','scanB')),y],P.gold,3.8,h,false,true);
  anchor(g,'双正交一维剖面切线 · Orthogonal 1D Slices',215,128,on(b,'open')*until(b,'floor'));
  anchor(g,'谷底平缓具备容错带 · Broad Forgiving Floor',215,128,floor*until(b,'remember'));
  anchor(g,'超参平滑非权重凸性 · Not Weight Convexity',215,128,on(b,'remember'));
  const guide=.48+.52*on(b,'both'),win=between(b,'imperfect','optimum');
  crossSection(g,{left:1024,right:1664,top:258,bottom:437},byRate,'Loss   |   B = 1,048,576','η',
    shrink*guide,between(b,'fixB','fixRate'),floor,win);
  crossSection(g,{left:1024,right:1664,top:555,bottom:734},byBatch,'Loss   |   η = 0.001381','B',
    shrink*guide,between(b,'fixRate','both'),floor,win);
  label(g,'Hyperparameter Plane Smoothness ≠ Weight-Space Convexity',1070,858,30,on(b,'weights'));
}
