import {mix, type Stage, type Bounds} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchor, exposure, math, on, progressBetween, ring, wire, type Painter, type Point} from './objects';

// Use the budgets already established in this act for the pictured table and chart.
const budgets=[
  {name:'单图',value:7290,print:'7,290'},
  {name:'多图',value:4*729,print:'2,916'},
  {name:'视频',value:32*196,print:'6,272'},
];
function budgetTable(g:Stage,box:Bounds,a:number,select=0){
  const [x,y,w,h]=box;
  g.rect(box,P.cyan,2,a,true);
  const row=h/4;
  g.text('输入',x+w*.24,y+row/2,22,'anchor',{a});
  math(g,x+w*.74,y+row/2,'tokens',24,a);
  g.line([x+w*.47,y+12,x+w*.47,y+h-12],P.axis,1.5,a);
  for (let i=0;i<3;i++){
    const top=y+(i+1)*row;
    g.line([x+10,top,x+w-10,top],P.axis,1,a);
    if(i===2)g.glass([x+3,top+2,w-6,row-4],P.gold,select*.85);
    g.text(budgets[i].name,x+w*.24,top+row/2,23,'anchor',{a});
    math(g,x+w*.74,top+row/2,budgets[i].print,25,a);
  }
}
export const chartTransfer:Painter=(g,b)=>{
  const train=on(b,'training'),test=on(b,'test');
  anchor(g,440,117,'训练未见 · Single-Image Charts Only');
  anchor(g,1283,117,'跨图联读 · Table + Chart Transfer');
  const inspect=progressBetween(b,'evidence','training');
  g.dot(683,mix(228,753,inspect),5,P.gold,Math.sin(Math.PI*inspect));
  g.text('训练期',435,204,34,'anchor');
  math(g,1264,204,'S1',45,.45+.55*test);
  budgetTable(g,[275,269,321,183],.48+.52*on(b,'tables'));
  g.text('或',435,499,25,'anchor',{a:.65+.35*on(b,'separate')});
  g.rect([275,548,321,171],P.purple,2,.53+.47*train,true);
  const bar=on(b,'charts',66);
  budgets.forEach(({value},i)=>{
    const h=103*value/7290;
    g.data([327+87*i,686-h,36,h],P.purple,.45+.44*bar);
  });
  g.line([303,687,566,687],P.white,1.5,.95);
  g.line([683,228,683,753],P.axis,1.5,1,false,true,true);
  const tab=on(b,'tableImage'),chart=on(b,'chartImage'),match=on(b,'compare',80);
  budgetTable(g,[751,319,313,258],.37+.63*tab,match);
  const chartBox:Bounds=[1188,283,482,332];
  g.rect(chartBox,P.purple,2,.50+.50*chart,true);
  g.line([1237,328,1237,549],P.white,2,.55+.45*chart);
  g.line([1237,549,1637,549],P.white,2,.55+.45*chart);
  const points:Point[]=budgets.map(({value},i)=>[1295+i*151,549-194*value/7290]);
  g.path(points,P.cyan,4,.28+.72*chart,true);
  points.forEach(([x,y],i)=>{
    g.dot(x,y,7,P.white,.45+.55*chart,true);
    g.text(budgets[i].name,x,583,22,'anchor',{a:.65+.35*chart});
  });
  const [px,py]=points[2], selectedY=319+258*7/8;
  // Route the lookup over the figures so it never crosses the values or axis labels.
  wire(g,[[1085,selectedY],[1128,selectedY],[1128,254],[px,254],[px,py-19]],P.gold,match,match);
  ring(g,px,py,13,P.gold,match);
  g.text('以词元预算演示联读',1214,685,25,'gloss',{a:tab});
  math(g,1214,752,'video  =  6,272 tokens',39,on(b,'answer',32),P.gold);
  anchor(g,1214,824,'组合涌现 · Zero-Shot Composition',.4+.6*match);
};

function gear(g:Stage,cx:number,cy:number,r:number,n:number,phase:number,color:string,a:number) {
  const points:Point[]=[];
  for(let i=0;i<n;i++)for(const [fraction,length] of [[0,.94],[.18,.94],[.30,1.045],[.62,1.045],[.75,.94]]){
    const angle=(i+fraction)*2*Math.PI/n+phase;
    points.push([cx+r*length*Math.cos(angle),cy+r*length*Math.sin(angle)]);
  }
  g.path([...points,points[0]],color,3,a,true);
  ring(g,cx,cy,r*.69,color,a*.78,1,2);
  ring(g,cx,cy,r*.19,P.white,a,1,2.5);
  for(let k=0;k<5;k++){
    const angle=k*2*Math.PI/5+phase;
    g.line([cx+.27*r*Math.cos(angle),cy+.27*r*Math.sin(angle),cx+.61*r*Math.cos(angle),cy+.61*r*Math.sin(angle)],color,5,a);
  }
}
const screenActions=['图库','打开','放大'];
function phone(g:Stage,x:number,y:number,i:number,a:number,focus:number){
  const w=210,h=364;
  g.rect([x,y,w,h],P.lightCyan,3,a,true);
  g.line([x+82,y+18,x+128,y+18],P.gloss,3,a);
  g.text(['照片','图库','原图'][i],x+w/2,y+62,25,'anchor',{a});
  if(i===0){
    for(let j=0;j<4;j++)exposure(g,[x+23+85*(j%2),y+104+65*(j-j%2)/2,76,55],j*.21,a);
  }else if(i===1){
    exposure(g,[x+24,y+104,162,89],.42,a);
    for(let j=0;j<2;j++)g.line([x+25,y+220+18*j,x+152-32*j,y+220+18*j],P.gloss,2,a);
  }else{
    exposure(g,[x+24,y+104,162,138],.42,a);
  }
  g.glass([x+24,y+274,162,60],i===2?P.green:P.cyan,a);
  g.text(screenActions[i],x+w/2,y+304,26,'anchor',{a});
  g.rect([x+24,y+274,162,60],P.gold,2.5,focus,true);
}

export const screenshotSequence:Painter=(g,b)=>{
  const ocr=on(b,'ocr'),pair=on(b,'pairs'),snap=on(b,'combine',76);
  anchor(g,473,127,'技能咬合 · Single OCR + Multi Relation',1,26);
  anchor(g,1329,127,'界面序列 · App Screenshot Chain');
  const cx=mix(360,402,snap),sx=mix(696,608,snap);
  const spin=.38*progressBetween(b,'example','agent')+.40*progressBetween(b,'train','ocr')+
    1.8*progressBetween(b,'ocr','navigate');
  gear(g,cx,426,124,18,spin,P.cyan,.45+.55*ocr);
  gear(g,sx,426,82.5,12,-1.5*spin+.31,P.purple,.45+.55*pair);
  g.text('单图识字',cx,615,29,'anchor');
  g.text('跨图比较',sx,615,29,'anchor');
  g.path([[221,251],[221,227],[786,227],[786,251]],P.axis,2,1,true);
  wire(g,[[795,426],[902,426]],P.green,snap);
  const sequence=on(b,'phones'),read=on(b,'button');
  for(let i=0;i<3;i++){
    const x=949+i*277;
    phone(g,x,261,i,.19+.11*on(b,'agent')+.70*sequence,read);
    if(i<2)g.line([x+230,443,x+256,443],P.green,2,sequence,true);
  }
  const nav=on(b,'navigate',82);
  g.path([[950,666],[950,690],[1712,690],[1712,666]],P.green,2,.42+.58*nav,true);
  g.text('进入图库，打开照片，放大查看。',1331,749,30,'anchor',{a:nav});
  anchor(g,473,744,'赋能代理 · Powering GUI Agents',.54+.46*on(b,'agent'));
};

function runner(g:Stage,x:number,y:number,h:number,phase:number,a:number,kit:string) {
  const s=Math.sin(phase),c=Math.cos(phase);
  const limb=(points:Point[],ink:string,width:number)=>
    g.path(points.map(([u,v])=>[x+u*h,y+v*h]),ink,width*h,a,true);
  g.dot(x+.09*h,y-.35*h,.095*h,P.white,a,true);
  limb([[.05,-.23],[-.06,.06]],kit,.12);
  limb([[.03,-.17],[-.14*s,-.02],[-.14*s+.11,-.13+.07*c]],kit,.063);
  limb([[.03,-.17],[.16*s,-.01],[.16*s+.08,-.09-.05*c]],P.white,.050);
  limb([[-.06,.05],[.21*s,.24],[.28*s-.08,.45-.13*Math.max(0,-c)]],P.white,.070);
  limb([[-.06,.05],[-.21*s,.24],[-.28*s-.08,.45-.13*Math.max(0,c)]],kit,.075);
}
function playFrame(g:Stage,box:Bounds,t:number,phase:number,a:number,highlight:number) {
  const [x,y,w,h]=box;
  g.glass(box,P.green,.65*a);
  g.rect([x+w*.06,y+h*.09,w*.88,h*.82],P.gloss,1.5,.70*a);
  g.line([x+w*.56,y+h*.09,x+w*.56,y+h*.91],P.lightCyan,1.5,.70*a);
  ring(g,x+w*.56,y+h*.50,Math.min(w,h)*.13,P.lightCyan,.60*a,1,1.5);
  const px=x+w*(.27+.45*t),py=y+h*(.59-.16*t),size=Math.min(w*.32,h*.37);
  runner(g,x+w*(.75-.15*t),y+h*.67,size*.75,phase+1.7,a*.86,P.purple);
  runner(g,px,py,size,phase,a,P.cyan);
  ring(g,px,py,size*.66,P.coral,highlight*a,1,4);
  return [px,py] as Point;
}
export const trackPlayer:Painter=(g,b)=>{
  const prompt=on(b,'circle',55),test=on(b,'test'),track=on(b,'track',85);
  anchor(g,391,123,'视觉提示 · Red-Circle Prompting');
  anchor(g,1187,123,'静图入片 · Single Image → Video Track');
  math(g,381,175,'S8',48,.4+.6*on(b,'example'));
  const source=playFrame(g,[217,235,319,426],.25,1.0,.62+.38*on(b,'static'),prompt);
  g.text('单图训练',377,709,30,'anchor',{a:.48+.52*on(b,'train')});
  const motion=progressBetween(b,'athlete','describe');
  const preview=progressBetween(b,'video','prompt');
  const targets:Point[]=[];
  for(let i=0;i<5;i++){
    const x=666+i*211,t=(i+motion*.55)/4.55;
    const frame:Bounds=[x,352,189,196];
    targets.push(playFrame(g,frame,t,i*1.52+motion*2,.46+.54*test,track));
    g.line([x,318,x+189,318],P.gloss,2,.8,false,true);
    g.line([x,583,x+189,583],P.gloss,2,.8,false,true);
    const pulse=Math.max(0,1-Math.abs(5*preview-i-.45));
    g.line([x,583,x+189,583],P.lightCyan,3,pulse*(1-preview));
  }
  const [firstX,firstY]=targets[0];
  wire(g,[[source[0],source[1]-83],[source[0],212],[firstX,212],[firstX,firstY-50]],P.coral,
    progressBetween(b,'test','track'),test);
  g.text('圈中球员向前跑动',1182,646,31,'anchor',{a:on(b,'describe')});
  const open=on(b,'open');
  anchor(g,485,798,'权数双开 · Open Weights & Data',.45+.55*open);
  for(const [i,label,cue] of [[0,'Open Weights','weights'],[1,'Open Data','data']] as const){
    const x=899+i*364, a=on(b,cue,40);
    g.glass([x,748,325,89],P.green,a);
    math(g,x+162.5,792,label,34,a);
  }
};
