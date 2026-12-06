import {P, Stage, type Scene, type Pt, beat, between, text, term, bar, bracket,
  trace, vector, mix, clamp, ease, node, circle, causalTiles} from './ink';

// A row is one key direction; its six bars are the components of the associated value.
// Reusing a basis key adds into its existing row instead of creating a new direction.
const X=648, Y=252, W=612, H=390, rows=4, cols=6;
const values=[
  [.72,.38,.57,.30,.63,.41], [.34,.64,.40,.72,.26,.49],
  [.42,.29,.71,.46,.32,.60], [.58,.48,.26,.59,.68,.36],
];
const incoming=[.32,.47,.27,.54,.30,.42];

function matrix(g:Stage, old:number[], fresh:number[], marks:number, a:number, stripes=0, oldAlpha=1) {
  const cw=W/cols, rh=H/rows;
  bracket(g,X-10,Y-9,W+20,H+18,a,P.lightCyan);
  for(let j=1;j<cols;j++) g.line([X+j*cw,Y,X+j*cw,Y+H],P.axis,1,a*.70);
  for(let i=1;i<rows;i++) g.line([X,Y+i*rh,X+W,Y+i*rh],P.axis,1,a*.82);
  for(let i=0;i<rows;i++) for(let j=0;j<cols;j++) {
    const x=X+j*cw+13, bottom=Y+(i+1)*rh-10, unit=66;
    const h=unit*values[i][j]*old[i], add=unit*incoming[j]*fresh[i];
    bar(g,x,bottom-h,cw-26,h,P.green,a*oldAlpha);
    bar(g,x,bottom-h-add,cw-26,add,P.cyan,a);
    if (stripes>0 && old[i]>0 && add>1) {
      // The hatch sits on the seam between old and new contributions.
      for(let k=0;k<3;k++){
        const d=x+9+k*20,sh=Math.min(h,add,9);
        g.line([d,bottom-h+sh,d+2*sh,bottom-h-sh],P.coral,3,a*stripes);
      }
    }
  }
  g.tex('d_k \\times d_v',X+W/2,Y-46,33,'formula',{color:P.lightCyan,a:marks*a});
}
function profile(g:Stage,x:number,y:number,vals:number[],scale:number,col:string,a:number,base?:number[]){
  const w=32;
  vals.forEach((v,i)=>bar(g,x+i*43,y-(v+(base?.[i]??0))*scale,w,v*scale,col,a));
  g.line([x-9,y+2,x+5*43+w+9,y+2],P.axis,1.5,a,false,true);
}

export const crosstalk:Scene=(g,b)=>{
  const toBody=beat(b,'chapterOut',46);
  if(toBody<1){
    const a=1-toBody, lettering=1-beat(b,'chapterOut',23,-23), t=b.intro(.65), ox=540,oy=485;
    vector(g,ox,oy,220*t,0,P.gold,a,7);
    vector(g,ox,oy,0,-210*t,P.green,a,7);
    g.path([[ox,oy-25],[ox+25,oy-25],[ox+25,oy]],P.white,2,a*t,true);
    text(g,'第二幕',890,284,37,P.gold,lettering,'left','anchor',t);
    text(g,'状态空间与在线记忆手术',884,412,76,P.white,lettering,'left','anchor',t);
    text(g,'State Space Duality & Memory Erasure',890,520,39,P.lightCyan,lettering*t,'left','anchor');
  }
  if(!toBody)return;
  const a=toBody,slot=beat(b,'slots',65),stream=between(b,'stream','stale'),cross=beat(b,'overlap',90),noisy=beat(b,'noise',86);
  const old=values.map((_,i)=>ease((b.frame-b.row.cues.matrix-85*i)/67));
  const fresh=[cross,.77*noisy,.65*noisy,.51*noisy];
  const eq=beat(b,'sum'),end=beat(b,'forget',42);
  g.tex('S_t',960,128,60,'formula',{color:P.white,a:a*(1-eq)});
  g.tex('S_t = S_{t-1} + k_t v_t^\\top',960,128,52,'formula',{color:P.white,a:a*eq});
  matrix(g,old,fresh,slot,a,cross);
  term(g,'写入','Write',230,275,33,a);
  const key=beat(b,'stale');
  g.tex('k_i v_i^\\top',342,411,50,'formula',{color:P.cyan,a:a*(1-key)});
  g.tex('k_j v_j^\\top',342,411,50,'formula',{color:P.cyan,a:a*key});
  g.tex('\\times 1.0',340,520,38,'formula',{color:P.gold,a:a*beat(b,'unit',20)});
  // Point at the actual row being written. Returning to the first row is
  // what turns an independent association into a superposition.
  const keyRow=old.slice(1).reduce((n,weight)=>n+weight,0)*(1-cross);
  const rowY=Y+(keyRow+.50)*H/rows;
  g.path([[223,466],[550,466],[550,rowY],[612,rowY]],P.lightCyan,2.6,a*.85,true);
  vector(g,610,rowY,24,0,P.lightCyan,a*.85,2.6);
  g.tex('k_j = k_1',342,606,36,'formula',{color:P.coral,a:a*cross});
  for(let i=0;i<5;i++){
    const u=((b.frame-b.row.cues.matrix)/140+i/5)%1;
    if(u>=0)g.dot(224+317*u,466,4+3*stream,P.cyan,a*clamp(5*u)*clamp(5-5*u)*(.36+.64*stream),true);
  }
  vector(g,1286,444,92,0,P.lightCyan,a,2.6);
  g.tex('k_1^\\top S_t',1523,304,44,'formula',{color:P.white,a});
  profile(g,1398,544,values[0].map(x=>x*old[0]),122,P.green,a);
  profile(g,1398,544,incoming.map(x=>x*cross),122,P.cyan,a,values[0].map(x=>x*old[0]));
  g.tex('v_1^\\top + v_j^\\top',1525,600,36,'formula',{color:P.coral,a:a*cross});
  term(g,'正交容量','Orthogonal Slots',960,741,38,a*(1-cross),'center',P.green,slot);
  term(g,'历史串扰','Superposition Noise',960,741,38,a*cross*(1-end),'center',P.coral,cross);
  term(g,'遗忘需求','Need to Forget',960,741,38,a*end,'center',P.gold,end);
};

export const mamba:Scene=(g,b)=>{
  const gate=beat(b,'scale',92),s=beat(b,'gamma',90),fresh=beat(b,'outer',85);
  const res=beat(b,'skip',95),out=beat(b,'output',55),v=1-.66*s;
  const a=1,old=[v,v,v,v];
  text(g,'Mamba-2',960,126,52,P.white,1-beat(b,'update'));
  g.tex('S_t = \\gamma_t S_{t-1} + k_t v_t^\\top',960,126,50,'formula',{color:P.white,a:beat(b,'update')});
  matrix(g,old,[fresh,0,0,0],1,a,0,1-.39*s);
  // A real dial position and all four row amplitudes share the same scalar.
  const cx=358,cy=452,r=102,start=Math.PI*.78,sweep=Math.PI*1.44;
  const arc:Pt[]=Array.from({length:61},(_,i)=>[cx+r*Math.cos(start+sweep*i/60),cy+r*Math.sin(start+sweep*i/60)]);
  g.path(arc,P.axis,3,1,true);trace(g,arc,v,P.gold,5,1);
  for(let i=0;i<=10;i++){
    const q=start+sweep*i/10,c=Math.cos(q),z=Math.sin(q);
    g.line([cx+(r+7)*c,cy+(r+7)*z,cx+(r+17)*c,cy+(r+17)*z],P.axis,1.8,1);
  }
  const ang=start+sweep*v;
  vector(g,cx,cy,(r-12)*Math.cos(ang),(r-12)*Math.sin(ang),P.gold,.4+.6*gate,5);
  g.dot(cx,cy,7,P.gold,1,true);
  text(g,'0',cx-94,cy+86,24);text(g,'1',cx+96,cy+86,24);
  g.tex('\\gamma_t',cx,cy+40,42,'formula',{color:P.gold,a:.35+.65*gate});
  term(g,'衰减门','Forget Gate',cx,268,32,1,'center');
  vector(g,494,451,90,0,P.gold,1,2.4);
  g.tex('\\gamma_t \\in (0, 1)',cx,611,35,'formula',{color:P.gold,a:beat(b,'gate')});
  const continuous=beat(b,'ssm',38)*(1-beat(b,'scale',45)), discrete=beat(b,'state',65);
  if(continuous>0) {
    const decay:Pt[]=Array.from({length:48},(_,i)=>[1320+i*7,474-151*Math.exp(-i/16)]);
    g.tex('\\frac{ds}{d\\tau} = a s',1490,257,30,'formula',{color:P.lightCyan,a:continuous});
    trace(g,decay,beat(b,'ssm',84),P.lightCyan,2.6,continuous);
    for(let i=8;i<48;i+=8)g.dot(...decay[i],5,P.gold,continuous*discrete,true);
  }
  g.tex('q_t^\\top S_t',1477,380,42,'formula',{color:P.white,a:1-continuous});
  vector(g,1284,452,266,0,P.white,1-.90*continuous,2.6);
  const sx=1582,sy=452;
  circle(g,sx,sy,21,P.lightCyan,(.4+.6*res)*(1-continuous),2.3);
  text(g,'+',sx,sy,32,P.white,(.45+.55*res)*(1-continuous));
  vector(g,sx+25,sy,106,0,P.lightCyan,1-continuous,3);g.tex('y_t^\\top',1710,392,40,'formula',{color:P.lightCyan,a:1-continuous});
  const by=725;
  g.tex('v_t',468,649,38,'formula',{color:P.cyan,a:fresh});
  vector(g,499,650,54,0,P.cyan,fresh,2.7);
  g.dot(560,650,5,P.cyan,fresh,true);
  trace(g,[[560,650],[600,650],[600,298],[635,298]],fresh,P.cyan,2.6,fresh,4);
  const bypass:Pt[]=[[560,650],[560,by],[sx,by],[sx,sy+25]];
  trace(g,bypass,res,P.lightCyan,3,res,4);
  const signal=beat(b,'through',84);
  trace(g,bypass,signal,P.lightCyan,4.5,1-signal,8);
  term(g,'直通','Skip',745,by-36,29,res,'center',P.lightCyan);
  g.tex('D_t v_t^\\top',973,by-38,38,'formula',{color:P.lightCyan,a:res});
  g.tex('y_t^\\top = q_t^\\top S_t + D_t v_t^\\top',965,806,38,'formula',{color:P.white,a:out});
  text(g,'Dao & Gu, 2024',1738,822,20,P.white,beat(b,'mamba'), 'right','source');
};

export const duality:Scene=(g,b)=>{
  const feedback=beat(b,'feedback',64),serial=between(b,'serial','chain');
  const input=beat(b,'input',48),par=between(b,'linear','parallel'),low=.22+.78*beat(b,'mamba',40);
  term(g,'经典循环','Classic LSTM',222,138,38,1);
  term(g,'状态空间对偶','Mamba-2 / SSD',222,468,38,.55+.45*beat(b,'ssd'),'left',P.lightCyan,1);
  const left=240, gateX=645, right=930;
  for (const [cy,old,next,ink,alpha] of [[287,'h_{t-1}','h_t',P.coral,1],[597,'S_{t-1}','S_t',P.green,low]] as const) {
    g.glass([left,cy-39,156,78],ink,alpha);
    g.tex(old,left+78,cy,38,'formula',{color:P.white,a:alpha});
    if(old==='h_{t-1}'){
      vector(g,400,cy,168,0,ink,alpha,3);
      node(g,577,cy-31,136,62,'LSTM',ink,alpha,33);
      vector(g,718,cy,200,0,ink,alpha,3);
    }else{
      vector(g,400,cy,219,0,ink,alpha,3);
      circle(g,gateX,cy,24,ink,alpha,3);text(g,'×',gateX,cy,31,P.white,alpha);
      vector(g,674,cy,244,0,ink,alpha,3);
    }
    g.glass([right,cy-39,136,78],ink,alpha);
    g.tex(next,right+68,cy,38,'formula',{color:P.white,a:alpha});
  }
  const fb:Pt[]=[[439,287],[439,189],[645,189],[645,251]];
  g.path(fb,P.coral,2.8,.24+.76*feedback,true);
  trace(g,fb,feedback,P.coral,4,feedback,5);
  vector(g,645,233,0,18,P.coral,feedback,3);
  g.tex('\\sigma(W_x x_t + W_h h_{t-1})',865,195,31,'formula',{color:P.coral,a:beat(b,'lstm')});
  g.tex('x_t',645,760,42,'formula',{color:P.gold,a:low});g.tex('\\gamma_t(x_t)',730,686,34,'formula',{color:P.gold,a:input});
  vector(g,645,725,0,-98,P.gold,.22+.78*input,4);
  term(g,'仅看输入','Input Only',261,732,30,input,'left',P.gold);
  const start=1192, top=241,n=6, step=77, head=serial*(n-1);
  text(g,'GPU',start,151,30,P.white,1,'left');
  for(let i=0;i<n;i++){
    const focus=clamp(1-Math.abs(head-i));
    g.glass([start+i*step,top,64,88],P.coral,.16+.84*focus);
    text(g,String(i+1),start+i*step+32,top+44,28,P.white,.24+.76*focus);
    if(i<n-1)g.line([start+i*step+65,top+44,start+(i+1)*step-2,top+44],P.coral,2,.6);
  }
  const gx=1321,gy=486,side=240;
  bracket(g,gx-14,gy-9,side+28,side+18,.6+.4*input,P.lightCyan);
  causalTiles(g,gx,gy,side,4,par,.53+.47*low);
  g.tex('L_{ij} = \\gamma_i \\cdots \\gamma_{j+1}',1440,424,30,'formula',{color:P.lightCyan,a:beat(b,'chunks')});
  trace(g,[[1085,597],[1213,597],[1279,597]],input,P.green,3,input,5);
  term(g,'分块并行','Chunk Parallel',1440,781,34,par,'center',P.green,par);
};
