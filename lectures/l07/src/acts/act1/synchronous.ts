import {Stage,Clock,P,mix,on,between,ramp,label,pair,box,curve,stream,trace,type Pt} from './ink';

const left=182,right=1370,railY=482;
const tile=(i:number)=>({x:232+(i%4)*200,y:i<4?342:550,w:143,h:74});
function rail(g:Stage,a:number,band:number){
  g.line([303,railY,1017,railY],P.lightCyan,9,a);
  for(let j=0;j<4;j++){
    const x=303+j*200;
    g.line([x,416,x,550],P.lightCyan,4,a);
    g.dot(x,railY,6,P.white,a);
  }
  label(g,'1.8 TB/s',630,675,32,P.lightCyan,band);
}
function nodeOutlines(g:Stage,a:number,b:number){
  g.rect([left,284,887,430],P.cyan,2.1,a,true);
  g.rect([right,284,352,430],P.orange,2.1,b,true);
  label(g,'Node 1',left,241,36,P.white,a,'left');
  label(g,'Node 2',right,241,36,P.white,b,'left');
}
function localCards(g:Stage,a:number){
  for(let i=0;i<8;i++){
    const {x,y,w,h}=tile(i);
    box(g,[x,y,w,h],P.cyan,'GPU '+(i+1),25,a);
  }
}
function remoteGPU(g:Stage,a:number){
  box(g,[1467,445,158,74],P.orange,'GPU 9',27,a);
}
const cable:Pt[]=[[1017,482],[1467,482]];

export function question(g:Stage,b:Clock){
  const loc=on(b,'local'),link=on(b,'link'),rem=on(b,'remote'),nine=on(b,'nine'),sync=on(b,'sync');
  pair(g,'八加一不对称拓扑','Eight local, one remote',183,86,51);
  nodeOutlines(g,.62+.38*loc,.24+.76*rem);
  rail(g,.24+.76*link,on(b,'eight'));
  localCards(g,.39+.61*loc);
  g.path(cable,P.orange,2.1,rem*.92);
  const mystery=on(b,'asked')*(1-on(b,'nine',16));
  g.rect([1467,445,158,74],P.orange,2,mystery*.68,true,true);
  label(g,'?',1546,482,34,P.gold,mystery);
  remoteGPU(g,nine);
  stream(g,cable,b.frame,332,P.orange,on(b,'stranded'),0,6);
  label(g,'Inter-node',1210,436,26,P.orange,rem);
  label(g,'NVLink',392,675,27,P.lightCyan,link);
  label(g,'+12.5% compute',1549,675,29,P.gold,nine);
  const share=on(b,'even');
  for(let i=0;i<8;i++){
    const q=tile(i);
    g.data([q.x+25,i<4?316:631,93,6],P.gold,share*.89);
  }
  g.data([1500,418,93,6],P.gold,share*.89);
  // The sync signal is a step clock, not the study countdown. No timer
  // arc is authored here. story.ts freezes this pose once speech is over.
  const ticks:Pt[]=[[1020,123]];
  for(let i=0;i<5;i++){
    const x=1032+i*59;ticks.push([x,123],[x,95],[x+27,95],[x+27,123]);
  }
  g.path(ticks,P.gold,2.5,sync);
  label(g,'同步步钟 · Sync step',1173,170,25,P.gold,sync);
  label(g,'?',1576,131,100,P.gold,on(b,'why'));
  label(g,'为何更慢 · Why slower?',1487,776,29,P.gold,on(b,'slow'));
}

// One plane of a torus. The U-shaped return paths connect actual boundary
// ports. There is no central switch and the planar view does not invent a z edge.
function torus(g:Stage,b:Clock){
  const a=on(b,'tpu',58,12),edges=on(b,'direct',45),wrap=on(b,'twoD',30);
  if(a<=0)return;
  pair(g,'芯片直连','Google TPU  /  ICI',1080,159,38,a,'left',P.purple);
  const xs=[1196,1338,1480,1622],ys=[356,487,618],d=46;
  for(let r=0;r<3;r++)for(let c=0;c<4;c++){
    const x=xs[c],y=ys[r];
    if(c<3)g.line([x+d/2,y,xs[c+1]-d/2,y],P.lightCyan,3.4,a*(.28+.72*edges));
    if(r<2)g.line([x,y+d/2,x,ys[r+1]-d/2],P.lightCyan,3.4,a*(.28+.72*edges));
  }
  for(const [r,y] of ys.entries()){
    const x0=xs[0]-d/2,x1=xs[3]+d/2;
    const seg:Pt[]=[...curve([x0,y],[x0-86,y],[x0-86,y-61],[x0,y-61]),[x1,y-61],
      ...curve([x1,y-61],[x1+86,y-61],[x1+86,y],[x1,y])];
    g.path(seg,P.lightCyan,2,wrap*(r===1?.92:.41));
    if(r===1)stream(g,seg,b.frame,246,P.gold,wrap,0,5);
  }
  for(const [c,x] of xs.entries()){
    const y0=ys[0]-d/2,y1=ys[2]+d/2;
    const seg:Pt[]=[...curve([x,y0],[x,y0-74],[x+52,y0-74],[x+52,y0]),[x+52,y1],
      ...curve([x+52,y1],[x+52,y1+74],[x,y1+74],[x,y1])];
    g.path(seg,P.purple,2,wrap*(c===1?.95:.41));
  }
  for(const [r,y] of ys.entries())for(const [c,x] of xs.entries()){
    const focus=(c===1&&r===1)?1:.65;
    g.data([x-d/2,y-d/2,d,d],P.purple,a*(.36+focus*.58));
    for(let k=0;k<3;k++)g.line([x-12+k*12,y-11,x-12+k*12,y+11],P.white,1.2,.57*a);
  }
  const neighbours=on(b,'neighbor')*(1-.63*wrap);
  const paths:Pt[][]=[
    [[xs[1]-23,ys[1]],[xs[0]+23,ys[1]]],[[xs[1]+23,ys[1]],[xs[2]-23,ys[1]]],
    [[xs[1],ys[1]-23],[xs[1],ys[0]+23]],[[xs[1],ys[1]+23],[xs[1],ys[2]-23]],
  ];
  paths.forEach((p,i)=>{
    trace(g,p,on(b,'neighbor',30,i*3),P.lightCyan,4,neighbours);
    stream(g,p,b.frame-b.row.cues.ici,109,P.gold,on(b,'ici')*neighbours,i/4,5);
  });
  label(g,'2D torus',1182,746,34,P.lightCyan,wrap,'left');
  label(g,'3D: ±z',1605,746,34,P.purple,on(b,'threeD'),'right');
}

export function reveal(g:Stage,b:Clock){
  const retireText=1-ramp(b.frame,0,18),flatten=ramp(b.frame,34,74),unfold=on(b,'tpu',30);
  const go=between(b,'step','slow'),wait=on(b,'slow',33),cross=between(b,'collective','wait');
  pair(g,'最慢链路','Waiting for GPU 9',181,85,50);
  nodeOutlines(g,1-flatten,(1-unfold)*.67);
  rail(g,1-flatten,1-flatten);
  const delta=1-unfold;
  g.path(cable,P.orange,2.2,(1-flatten)*delta);
  remoteGPU(g,delta);
  label(g,'跨机链路 · Inter-node',1548,578,27,P.orange,delta);
  label(g,'+12.5% compute',1548,662,29,P.gold,on(b,'gain')*delta);
  const X=249,stop=540,end8=665,end9=891;
  for(let i=0;i<8;i++){
    const row=tile(i),y=266+i*40;
    const x=mix(row.x,X,flatten),yy=mix(row.y,y,flatten),
      w=mix(row.w,25+(stop-X-25)*go,flatten),h=mix(row.h,19,flatten);
    g.glass([x,yy,w,h],P.cyan,1-flatten);
    label(g,'GPU '+(i+1),row.x+row.w/2,row.y+row.h/2,25,P.white,retireText);
    g.data([x,yy,w,h],P.green,flatten*.92);
    label(g,String(i+1),X-28,y+10,21,P.gloss,flatten,'right');
    if(cross>0){
      g.line([stop+2,y+9,mix(stop+2,end9,cross),y+9],P.coral,2.1,cross*.79,false,false,true);
    }
  }
  g.line([stop,235,stop,586],P.coral,4,wait,false,true);
  label(g,'Link 8 ↔ 9',stop,200,29,P.coral,wait);
  g.line([end9,246,end9,589],P.gold,2,on(b,'wait'),false,true);
  label(g,'Barrier',end9,201,28,P.gold,on(b,'wait'));
  // A baseline for the same step: the ninth GPU shortens compute, but
  // stretches the collective past the original eight-device finish.
  label(g,'8 GPUs',X,647,25,P.white,flatten,'left');
  const compute8=X+(stop-X)*9/8;
  g.line([X,683,compute8,683],P.green,6,flatten);
  g.line([compute8,683,end8,683],P.lightCyan,6,flatten);
  g.line([end8,671,end8,695],P.lightCyan,2,flatten);
  label(g,'8 + 1',X,736,25,P.white,wait,'left');
  g.line([X,773,stop,773],P.green,6,wait);
  g.line([stop,773,mix(stop,end9,cross),773],P.coral,6,cross);
  label(g,'t',973,816,29,P.white,wait);
  g.line([X,816,945,816],P.axis,1.8,flatten,true,true);
  const slow:Pt[]=[[1467,482],[1361,482],[1361,635],[947,635],[947,580],[end9,580]];
  trace(g,slow,cross,P.orange,2.8,delta);
  stream(g,slow,b.frame,324,P.orange,on(b,'cross')*delta);
  torus(g,b);
}
