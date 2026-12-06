import {Clock,Stage,P,between,label,mix,on,port,ring,type XY} from './ink';

const left=316,right=1187,base=669;
const logX=(tokens:number)=>left+(right-left)*Math.log(tokens/1e7)/Math.log(442);
// The brief supplies pool sizes and the ordering of losses, but no sampled
// losses. Draw the qualitative trajectories without manufacturing y ticks.
function lossY(u:number,wide:boolean){
  if(wide)return 302+344*(1-Math.exp(-1.52*u))/(1-Math.exp(-1.52));
  return 316+324*(1-Math.exp(-6*u))-(648*Math.exp(-6*.475)/(.475*.475))*Math.pow(u,3);
}
function trace(g:Stage,u:number,wide:boolean,color:string){
  const points:XY[]=Array.from({length:81},(_,i)=>{
    const t=u*i/80;
    return [mix(left,right,t),lossY(t,wide)];
  });
  g.path(points,color,5,1,true);
  port(g,...points[80],color);
}
function axes(g:Stage){
  label(g,'eval/lima/loss',287,238,32,P.gloss,1,'formula','left');
  g.line([left,base,left,284],P.gloss,2,1,true,true);
  g.line([left,base,right+24,base],P.gloss,2,1,true,true);
  for(const [n,name] of [[1e7,'10M'],[1e8,'100M'],[1e9,'1B']] as const){
    const x=logX(n);
    g.line([x,base,x,base+10],P.axis,2);
    label(g,name,x,base+37,25,P.gloss);
  }
  label(g,'Training tokens (log scale)',757,770,29,P.gloss);
  for(const [i,multiple] of [1,2].entries()){
    const x=logX(97.6e6*multiple);
    g.line([x,327,x,base],P.axis,2,.86,false,false,true);
    label(g,i===0?'1 epoch':'2 epochs',x,299,23,P.lightCyan);
  }
}
export function epochTurn(g:Stage,b:Clock){
  axes(g);
  label(g,'有限池课堂实测 · 157M Model / 100 WARCs',763,149,38);
  const setup=between(b,'tightening','experiment'),drop=between(b,'loss','pass'),
    repeat=between(b,'pass','bottom'),up=on(b,'bottom',119);
  trace(g,.12*setup+.28*drop+.20*repeat+.40*up,false,P.cyan);
  g.glass([1264,202,437,210],P.blue);
  label(g,'Michael Ryan',1482,290,34);
  label(g,'157M   /   100 WARCs',1482,357,30,P.lightCyan);
  const stock=on(b,'dclm');
  label(g,'严筛切片 · DCLM Slice',1482,483,31);
  label(g,'97.6M tokens',1482,546,39,P.cyan,stock,'number');
  const x=1444;
  for(let i=0;i<5;i++)g.data([x+i*18,586,12,39],P.cyan);
  g.path([[1549,607],[1581,607],[1581,650],[1410,650],[1410,607],[1425,607]],P.cyan,2,repeat,true);
  label(g,'重复训练后过拟合 · Repeated Epochs Overfit',1419,733,29,P.cyan,on(b,'bottom',55));
}
export function broaderPool(g:Stage,b:Clock){
  axes(g);
  trace(g,1,false,P.cyan);
  label(g,'未严筛宽池 · Resiliparse Pool: 4.42B Tokens',799,149,38);
  g.glass([1264,202,437,250],P.gold);
  label(g,'No quality filter',1482,290,31);
  label(g,'4.42B tokens',1482,352,43,P.gold);
  label(g,'>45× DCLM',1482,412,29,P.gold,on(b,'larger'));
  const u=.18*between(b,'resiliparse','larger')+.20*between(b,'larger','lags')
    +.44*between(b,'yet','fresh')+.18*between(b,'fresh','best');
  trace(g,u,true,P.gold);
  // Show the previous best level after the wider pool has crossed the blue
  // curve. The line is a reference level, independent of the current x value.
  const reference=lossY(.475,false),below=on(b,'below');
  g.line([left+390,reference,right,reference],P.cyan,1.8,below,false,false,true);
  label(g,'DCLM',1317,522,27,P.cyan,1,'sample','left');
  g.line([1267,522,1294,522],P.cyan,4);
  label(g,'Resiliparse',1317,576,27,P.gold,1,'sample','left');
  g.line([1267,576,1294,576],P.gold,4);
  label(g,'早期落后 · Lags Early, Keeps Dropping',1481,646,28,P.gold,on(b,'lags'));
  label(g,'跌破严筛最低损失 · Beats DCLM Best at Scale',1411,733,29,P.white,below);
}
export function confidenceAndCost(g:Stage,b:Clock){
  const zoom=on(b,'dot',86),training=on(b,'run'),stable=on(b,'stable'),
    fresh=on(b,'unlimited'),extension=between(b,'unlimited','diminishing');
  label(g,'单点即 1 次完整训练 · 1 Point = 1 Full Run',571,166,34);
  label(g,'新优质数据使损失续降 · Fresh Quality Keeps Loss Falling',1347,166,30);
  g.glass([229,218,684,483],P.blue);
  g.glass([1001,218,693,483],P.green);
  label(g,'Independent runs',272,283,29,P.lightCyan,1,'sample','left');
  const pts:XY[]=[[286,380],[360,415],[441,437],[527,463],[610,471]];
  g.path(pts,P.blue,3,1,true);
  for(const p of pts)port(g,...p,P.cyan);
  ring(g,527,463,16+6*zoom,P.gold,zoom);
  g.path([[545,448],[625,374],[673,374]],P.gold,2,zoom);
  ring(g,744,374,65,P.gold,zoom,3);
  g.dot(744,374,16,P.cyan,zoom,true);
  g.dot(744,374,5,P.white,zoom);
  label(g,'1 dot = 1 expensive training run',571,553,30,P.white,training);
  label(g,'Rarely replicated, usually stable',571,613,25,P.gloss,stable);
  label(g,'Unlimited fresh high-quality data',1347,284,31,P.green);
  const x0=1071,y0=589;
  g.line([x0,y0,x0,341],P.axis,2,1,true);
  g.line([x0,y0,1629,y0],P.axis,2,1,true);
  const locus=(t:number):XY=>[mix(x0,1601,t),355+201*(1-Math.exp(-3.2*t))];
  const segment=(a:number,z:number):XY[]=>Array.from({length:37},(_,i)=>locus(mix(a,z,i/36)));
  g.path(segment(0,.34),P.cyan,4,1,true);
  const end=mix(.34,1,extension);
  g.path(segment(.34,end),P.green,4,fresh,true,true);
  port(g,...locus(end),P.green,fresh);
  label(g,'Diminishing returns',1432,626,25,P.gloss,on(b,'diminishing'));
  label(g,'依预算调阈值 · Tune Threshold to Horizon',960,760,39,P.gold,on(b,'tune',44));
}
