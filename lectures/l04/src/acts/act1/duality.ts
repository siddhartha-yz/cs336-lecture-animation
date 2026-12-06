import {Stage,type Bounds} from '../../stage';
import {expression} from './contraction';
import {P,at,during,phase,frac,mix,ease,clamp,math,label,matrix,cell,focus,trace,dimension,arrive,leave,fadeMarks,type Painter} from './ink';
import {tile,vectors,stateBox,prefix,rankOne} from './state';

function sum(g:Stage,x:number,y:number,a:number){
  g.tex('\\displaystyle\\sum_{j=1}^{t}',x,y,42,'formula',{color:P.white,a});
}
export const causal:Painter=(g,b)=>{
  const formula=at(b,'row',45), fy=227;
  expression(g,1,1,0,1-formula);
  const sharedExpression=g.items.length;
  const causal=during(b,'mask','upto'), factor=during(b,'factor','outside');
  const field:Bounds=[251,207,432,432], p=48;
  const scan=3.99*during(b,'token','row'), t=3+Math.floor(scan), r=t-1;
  // The mask still selects an integer row. The pointer crosses the cell edge
  // exactly when t changes, easing through the centres of rows 3, 4, 5 and 6.
  const travel=Math.max(0,Math.min(3,scan-.5));
  const pointerY=field[1]+(2.5+Math.floor(travel)+ease(frac(travel)))*p;
  const write=during(b,'row','outer'), j=Math.min(t-1,Math.floor(t*write));
  const rowOn=at(b,'token',50);
  // For row t, the forbidden cells never re-light when we take q outside.
  for(let y=0;y<9;y++)for(let x=0;x<9;x++){
    const live=x<=y?1:1-causal;
    const a=.16+.65*live*(y===r?1:1-.70*rowOn);
    cell(g,field,9,9,y,x,y===r&&x<=y?P.lightCyan:P.cyan,a);
  }
  label(g,'因果掩码 · Causal Mask',field[0],764,37,P.lightCyan,1,'left');
  g.line([field[0]-62,pointerY,field[0]-10,pointerY],P.gold,2.4,rowOn,true,true);
  math(g,'t',field[0]-79,pointerY,32,P.gold,rowOn);
  g.rect([field[0],field[1]+r*p,t*p,p],P.gold,2.9,rowOn);
  focus(g,[field[0]+j*p,field[1]+r*p,p,p],P.gold,at(b,'row'));
  dimension(g,field[0],672,t*p,'1 ≤ j ≤ t',rowOn);
  // Keep the query, the sum limits and the parentheses separate so that
  // the blue query can travel over the sum without ever striking a glyph.
  const arc=Math.sin(Math.PI*factor);
  const before=1-ease(factor/.16), after=ease((factor-.84)/.16);
  // The sigma and its limits are a single moving piece of type. Transform
  // the group; interpolating three text positions separately would trigger
  // the shared editor's hard-cut heuristic and double-print the summation.
  const sigma=new Stage();
  sum(sigma,1032,fy,formula*leave(b));
  sigma.camera(1,228*factor,0);
  g.tex('y_t^\\top =',904,fy,44,'formula',{color:P.white,a:formula});
  math(g,'(',1115,fy,57,P.white,formula*before);
  math(g,'(',1174,fy,57,P.white,formula*after);
  g.tex('q_t^\\top',mix(1193,1061,factor),fy-106*arc,48,'formula',{color:P.cyan,a:formula});
  g.tex('k_j',1360,fy,46,'formula',{color:P.lightCyan,a:formula});
  math(g,')',1424,fy,57,P.white,formula*before);
  g.tex('v_j^\\top',1513,fy,46,'formula',{color:P.green,a:formula});
  math(g,')',1588,fy,58,P.white,formula*after);
  label(g,'提出查询 · Factor Out',1124,337,28,P.cyan,
    at(b,'factor')*(1-at(b,'prefix',55)));

  // Each highlighted causal cell contributes exactly one outer product.
  const samples=at(b,'sum',60),u=frac(t*write);
  vectors(g,805,475,j,.48+.52*samples);
  g.tex('k_j',817,604,34,'formula',{color:P.lightCyan});g.tex('v_j^\\top',925,604,34,'formula',{color:P.green});
  math(g,'×',849,510,23,P.white,samples);
  g.line([981,512,1053,512],P.white,2,.3+.7*samples,true);
  tile(g,[1071,470,112,84],'outer',j,P.gold,.5+.5*samples);
  const pr=at(b,'prefix',44);
  g.line([1199,512,1360,512],P.gold,2,.28+.72*samples,true,true);
  const fly=Math.sin(Math.PI*u)*samples;
  tile(g,[mix(1191,1312,u),mix(494,469,u),42,32],'outer',j,P.gold,fly);
  const n=Math.min(t,Math.floor(t*write));
  const stateStart=g.items.length;
  tile(g,stateBox,'state',n,P.green,.46+.54*samples);
  g.tex('d_k \\times d_v',1510,663,32,'formula',{color:P.green});
  const stateEnd=g.items.length;
  label(g,'外积前缀和 · Prefix Sum',1356,761,39,P.gold,pr,'center',pr);
  fadeMarks(g,arrive(b),sharedExpression);
  fadeMarks(g,leave(b),0,stateStart);
  fadeMarks(g,leave(b),stateEnd);
  return [g.pose,sigma.pose];
};

export const dual:Painter=(g,b)=>{
  const name=at(b,'state',32), sweep=during(b,'scan','out'), n=6+Math.floor(3.99*sweep);
  const update=at(b,'plus',36), read=at(b,'read',38);
  // Both paths really sum the same visible rank-one tiles (including the
  // current write). The matrix on the right is shared, not a second result.
  const start=188, dx=102, w=73,h=55, y=275;
  label(g,'并行 · Prefix Sum',start,214,34,P.lightCyan,1,'left');
  for(let j=0;j<9;j++){
    const xx=start+j*dx,a=j<n?.90:.16;
    tile(g,[xx,y,w,h],'outer',j,P.gold,a);
    if(j<8)math(g,'+',xx+w+14,y+h/2,24,P.white,.3+.7*(j+1<n?1:0));
  }
  g.path([[start,363],[start,390],[start+(n-1)*dx+w,390],[start+(n-1)*dx+w,363]],P.gold,2,.92,true);
  g.path([[1070,312],[1218,312],[1218,471],[1361,471]],P.gold,2.5,1,true);
  g.line([1345,471,1364,471],P.gold,2.5,1,true,true);

  g.tex('S_t = S_{t-1} + k_t v_t^\\top',700,128,50,'formula',{color:P.gold,write:.36+.64*at(b,'recurrence')});
  g.tex('y_t^\\top = q_t^\\top S_t',1480,128,46,'formula',{color:P.gold,a:.27+.73*read});
  label(g,'递推 · Recurrence',start,580,34,P.green,name,'left');
  const old:Bounds=[664,523,140,105], write:Bounds=[905,523,140,105];
  tile(g,old,'state',n-1,P.green,.3+.7*name);
  math(g,'+',855,576,36,P.white,.4+.6*update);
  tile(g,write,'outer',n-1,P.gold,.22+.78*update);
  g.tex('S_{t-1}',734,669,33,'formula',{color:P.green,a:name});
  g.tex('k_t v_t^\\top',975,669,33,'formula',{color:P.gold,a:update});
  trace(g,[[1066,576],[1218,576],[1218,556],[1360,556]],
    .16+.84*at(b,'outer',50),P.green,2.7,1,4);
  g.line([1340,556,1364,556],P.green,2.6,update,true,true);
  const stateStart=g.items.length;
  tile(g,stateBox,'state',n,P.green,1);
  const cellsEnd=g.items.length;
  // Trace one actual write. The selected cell displays old + 1 = new
  // in the three matrices rather than asking the viewer to trust the glow.
  const index=Array.from({length:12},(_,i)=>i).find(i=>rankOne(n-1,Math.floor(i/4),i%4))!;
  const rr=Math.floor(index/4), cc=index%4;
  for(const [box,value,isWrite] of [[old,prefix(n-1,rr,cc),false],[write,1,true],
                                     [stateBox,prefix(n,rr,cc),false]] as const){
    const [x,y,w,h]=box, cw=w/4,ch=h/3;
    g.rect([x+cc*cw,y+rr*ch,cw,ch],P.gold,2.8,update);
    math(g,String(value),x+(cc+.5)*cw,y+(rr+.5)*ch,box===stateBox?34:24,
      isWrite?P.bg:P.white,update);
  }
  focus(g,stateBox,P.green,name);
  g.tex('S_t',1510,334,48,'formula',{color:P.green,a:name});
  g.tex('d_k \\times d_v',1510,663,32,'formula',{color:P.green});
  // A read takes a row combination of the same state, never its entire history.
  const vector:Bounds=[1406,232,208,37];
  g.line([1648,475,1677,475],P.cyan,2,read);
  g.path([[1677,475],[1677,250],[1626,250]],P.cyan,2,read,true);
  matrix(g,vector,1,4,P.cyan,read,.2);
  for(let k=0;k<4;k++){
    const strength=(prefix(n,0,k)+prefix(n,2,k))/6;
    cell(g,vector,1,4,0,k,P.cyan,read*(.32+.58*strength));
  }
  const loss=at(b,'softmax'), eq=at(b,'equiv');
  label(g,'Softmax ≠ Linear',495,781,40,P.coral,loss*(1-.77*eq));
  label(g,'Parallel Linear',909,781,39,P.white,eq);
  math(g,'≡',1122,781,62,P.gold,eq);
  label(g,'Matrix-State RNN',1396,781,39,P.gold,at(b,'rnn'));
  label(g,'严格等价 · Exact Duality',1190,836,27,P.gold,at(b,'exact'),'center',at(b,'exact'));
  // The last 90 spoken frames are a settling push, not another inserted hold.
  const push=ease((b.frame-(b.row.frames-91))/90);
  fadeMarks(g,arrive(b),0,stateStart);
  fadeMarks(g,arrive(b),cellsEnd);
  fadeMarks(g,leave(b,25),0,stateStart);
  fadeMarks(g,leave(b,25),cellsEnd);
  if(push>0)g.camera(1+.016*push,0,0,[1200,540]);
};
