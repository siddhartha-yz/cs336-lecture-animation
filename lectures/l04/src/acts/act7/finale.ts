import type {Pose} from '../../stage';
import {P,Stage,Clock,at,span,cue,low,clamp,ease,mix,txt,term,line,mesh,packet,sum,dim,type Pt} from './ink';
import {bank} from './experts';

interface Exposure{state:number;index:number;cache:number;channel:number;shared:number;gate:number;bias:number;blocks:number;selection:number}
const developed:Exposure={state:1,index:1,cache:1,channel:1,shared:1,gate:1,bias:1,blocks:1,selection:1};
function original(g:Stage,a:number){
  txt(g,'2017',179,116,49,P.white,a,'left');
  txt(g,'Vanilla Transformer',178,174,29,P.white,a,'left');
  line(g,[202,231],[202,757],P.white,3.5,a,true);
  for(const y of [328,592]){
    g.path([[202,y-56],[300,y-56],[300,y-18]],P.white,2.3,a,true);
    g.path([[300,y+82],[300,y+121],[202,y+121]],P.white,2.3,a,true);
    sum(g,202,y+121,11,P.white,a);
  }
  mesh(g,[257,323,130,76],6,5,P.cyan,a);mesh(g,[252,585,150,75],7,4,P.green,a);
  txt(g,'Self-attention',344,473,25,P.white,a);txt(g,'Dense FFN',347,759,25,P.white,a);
}

// The same cross-section is reused at its original world coordinates in the
// next shot. A separate camera fits it into the fourth socket, after stripping
// the lettering. No raster miniature, no shrunken text.
// Spread the two banks across 68% of the safety width. Text and stroke sizes
// stay in screen units, unlike stretching a raster image or a font.
function spreadCutaway(g:Stage,start:number){
  const x=(v:number)=>493+(v-629)*1.25;
  for(const m of g.items.slice(start)){
    if(m.kind==='text'||m.kind==='dot')m.x=x(m.x);
    else if(m.kind==='rect')m.box=[x(m.box[0]),m.box[1],m.box[2]*1.25,m.box[3]];
    else if(m.kind==='line')m.dots=[x(m.dots[0]),m.dots[1],x(m.dots[2]),m.dots[3]];
    else if(m.kind==='path')m.points=m.points.map(([px,py])=>[x(px),py]);
  }
}
function crossSection(g:Stage,e:Exposure,letter:number){
  const {state,index,cache,channel,shared,gate,bias,blocks,selection}=e;
  const spine=629;
  txt(g,'2026',590,105,51,P.gold,letter,'left');
  txt(g,'Frontier Block',765,106,40,P.white,letter,'left');
  line(g,[spine,191],[spine,779],P.white,4,1,true);
  // The three sequence mechanisms are branches from a common mixing socket,
  // not a claim that any one deployed model stacks all three.
  term(g,'序列混合','Sequence Mixing',699,212,31,P.lightCyan,letter);
  line(g,[spine,265],[1581,265],P.lightCyan,2.3,.82);
  for(const [x,s] of [[872,state],[1201,index],[1540,cache]]){
    line(g,[x,265],[x,305],P.cyan,2.8,low(s),true);
  }
  mesh(g,[808,325,134,79],5,3,P.blue,low(state));
  g.path([[960,397],[981,397],[981,316],[912,316]],P.cyan,2,low(state),true);
  txt(g,'Mamba-2 / Gated DeltaNet',884,456,25,P.white,letter*low(state));
  // A sparse causal history: selected keys, then a slim shared latent+RoPE column.
  for(let i=0;i<8;i++){
    const hot=[1,4,6].includes(i);g.data([1089+i*29,342,21,48],hot?P.cyan:P.blue,low(index)*(hot?1:.18));
  }
  txt(g,'DSA Top-K',1200,456,27,P.lightCyan,letter*low(index));
  for(let j=0;j<4;j++){
    mesh(g,[1505,324+j*20,42,16],2,1,P.cyan,low(cache));
    g.data([1561,324+j*20,17,16],P.gold,low(cache));
  }
  txt(g,'MLA cache',1544,456,27,P.lightCyan,letter*low(cache));
  for(const [x,from,hot] of [[872,407,state],[1201,393,index],[1540,403,cache]])
    line(g,[x,from],[x,423],P.lightCyan,2,low(hot));
  g.path([[1540,423],[671,423],[671,460],[645,460]],P.lightCyan,2,.76,true);
  sum(g,spine,460,11,P.white);
  term(g,'通道混合','Channel Mixing',699,529,31,P.green,letter*low(channel));
  line(g,[spine,565],[1007,565],P.green,2.3,low(channel));
  line(g,[846,565],[846,582],P.green,2.5,low(shared),true);
  line(g,[1007,565],[1007,597],P.gold,2.5,low(gate),true);
  mesh(g,[804,586,85,94],4,5,P.green,low(shared));
  txt(g,'Shared',845,744,26,P.white,letter*low(shared));
  const a=low(gate);
  // Sigmoid (not softmax): independent scores select with bias; bias is
  // not multiplied into the expert outputs.
  const sigmoid:Pt[]=Array.from({length:29},(_,i)=>[954+107*i/28,675-76/(1+Math.exp(-9*(i/28-.5)))]);
  g.path(sigmoid,P.gold,4,a,true);line(g,[950,687],[1074,687],P.axis,1.8,a,true);
  txt(g,'FP32 sigmoid',1007,744,25,P.white,letter*a);
  line(g,[1081,628],[1178,628],P.gold,2.6,low(bias),true);
  g.tex('+ b_i',1131,586,27,'formula',{color:P.gold,a:letter*low(bias)});
  bank(g,1203,581,222,116,16,low(channel),selection);
  txt(g,'256  /  Top-8',1314,744,26,P.green,letter*low(selection));
  line(g,[1444,636],[1491,636],P.green,2.4,low(blocks),true);
  for(let j=0;j<3;j++)mesh(g,[1510+j*43,586+j*35,38,32],2,2,P.green,low(blocks));
  txt(g,'MegaBlocks',1583,744,26,P.white,letter*low(blocks));
  line(g,[846,683],[846,710],P.green,2.3,low(shared));
  g.path([[1642,673],[1674,673],[1674,710],[669,710],[669,747],[645,747]],P.green,2.3,low(blocks),true);
  sum(g,spine,747,11,P.white);
}
export function anatomy(g:Stage,b:Clock){
  original(g,.18+.82*at(b,'old',36)*(1-at(b,'hardware',48)));
  const first=g.items.length;
  crossSection(g,{state:at(b,'state'),index:at(b,'dsa'),cache:at(b,'mla'),channel:at(b,'channel'),shared:at(b,'shared'),
    gate:at(b,'precision'),bias:at(b,'bias'),blocks:at(b,'blocks'),selection:at(b,'fine')},1);
  packet(g,[[958,397],[981,397],[981,316],[912,316]],span(b,'state','dsa'),P.lightCyan,1,5);
  packet(g,[[1201,265],[1201,309],[1201,333]],span(b,'dsa','context'),P.gold,1,5);
  packet(g,[[1081,628],[1178,628]],span(b,'bias','blocks'),P.gold,1,6);
  const trace:Pt[]=[[629,191],[629,779]];
  packet(g,trace,span(b,'modern','old'),P.lightCyan,1,8);
  packet(g,trace,span(b,'channel','active'),P.gold,1,8);
  spreadCutaway(g,first);
}

function plinth(g:Stage,l:number,r:number,top:number,base:number,c:string,a:number,door=1){
  g.path([[l+14,top+10],[l+14,base-12],[r-14,base-12]],c,2.2,a,true);
  // The incoming fourth die passes through this opening; close it only after seating.
  line(g,[r-14,top+10],[r-14,mix(top+130,base-12,door)],c,2.2,a);
  line(g,[l,top],[r,top],c,4.5,a);
  line(g,[l-8,base],[r+8,base],c,4.5,a);
}
function pillars(g:Stage,b:Clock,a:number){
  if(!a)return;
  const next=at(b,'next',56),systems=at(b,'systems',35),gpu=at(b,'gpu'),mem=at(b,'memory'),kern=at(b,'kernels');
  const now=a*(1-.17*systems),second=a*low(next);
  const seated=ease((b.frame-cue(b,'flops'))/30);
  plinth(g,204,813,227,773,P.green,now,seated);plinth(g,913,1365,227,773,P.gold,second);
  term(g,'基础','I  /  Basics',219,151,40,P.green,now);
  term(g,'系统','II  /  Systems',920,151,40,P.gold,second);
  const names=['L01   Tokenization','L02   FLOPs','L03   Modern Dense','L04   Hybrid & MoE'];
  const acts=['bpe','flops','dense','sparse'];
  for(let i=0;i<4;i++){
    const y=309+i*128,lit=low(at(b,acts[i],32));
    g.dot(244,y,5,P.green,now*lit,true);
    txt(g,names[i],272,y,32,P.green,now*lit,'left');
    const inBay=now*lit*seated;
    if(i===0){
      txt(g,'b  p → bp',706,y,25,P.green,inBay,'center','sample','mono');
    }else if(i===1){
      for(let j=0;j<3;j++)for(let k=0;k<2;k++)g.data([654+23*j,y-15+k*18,15,13],P.green,inBay);
      line(g,[740,y-16],[740,y+16],P.green,2.5,inBay);line(g,[724,y],[756,y],P.green,2.5,inBay);
    }else if(i===2)mesh(g,[649,y-22,113,44],6,3,P.green,inBay);
  }
  term(g,'第五讲','L05',1136,322,35,P.gold,second,'center');
  for(let i=0;i<4;i++){
    const x=987+(i%2)*145,y=393+Math.floor(i/2)*100;
    mesh(g,[x,y,121,63],5,3,P.gold,second*low(gpu));
    g.data([x,y+71,121,10],P.cyan,second*low(mem));
  }
  txt(g,'GPU  /  SRAM',1137,629,30,P.lightCyan,second*low(mem));
  txt(g,'Kernels',1137,704,36,P.gold,second*low(kern));
  const split=at(b,'balance',32)*(1-next)*a,active=at(b,'decoupled',39);
  term(g,'稀疏性','Hardware-Aware Sparsity',202,825,24,P.green,split);
  g.rect([642,799,150,16],P.green,1.8,split,true);
  g.data([642,799,150*37/671,16],P.gold,split*active);
  txt(g,'37B / 671B',716,847,24,P.gold,split*active);
  const path:Pt[]=[[825,738],[862,738],[862,258],[900,258]];
  g.path(path,P.gold,2.5,a*next,true);
  packet(g,path,span(b,'next','systems'),P.gold,a,10);
  for(let j=0;j<3;j++){
    const x=1469+j*106,c=P.white,alpha=a*.18;
    const y=227+j*26;plinth(g,x,x+68,y,773,c,alpha);
    for(let k=0;k<2;k++)line(g,[x+27+k*15,y+26],[x+27+k*15,742],c,1.3,alpha);
    txt(g,['III','IV','V'][j],x+34,y-56,29,c,alpha);
  }
}

// Shared story currently freezes the last speaking pose during a non-question
// hold. Keep a legible title at that frame. With the full edit clock supplied,
// this same painter performs the post-speech push and final fade to pure black.
export function closing(g:Stage,b:Clock):Pose[]{
  const f=b.frame,last=b.row.frames-1,hold=b.row.holdFrames??0;
  const fold=ease(span(b,'four','flops')),inscriptions=1-ease(clamp((f-5)/67));
  const title=ease((f-cue(b,'endword')+19)/(last-cue(b,'endword')+19));
  const clear=1-ease((f-cue(b,'kernels')-4)/45);
  const miniature=new Stage(g.bilingual);
  original(g,.18*inscriptions*clear);
  const place=ease((fold-.60)/.39);
  term(g,'基础','I  /  Basics',219,151,40,P.green,at(b,'basics',34)*(1-place)*clear);
  pillars(g,b,place*clear);
  crossSection(miniature,developed,inscriptions);
  spreadCutaway(miniature,0);
  const cx=1140,cy=482;
  miniature.camera(mix(1,.115,fold),mix(0,706-cx,fold),mix(0,693-cy,fold),[cx,cy]);
  dim(miniature,0,clear);
  const end=new Stage(g.bilingual),after=clamp((f-last)/Math.max(1,hold));
  const fade=1-ease((after-.76)/.24);
  if(title>0&&fade>0){
    txt(end,'注意力变体与稀疏专家：Attention Alternatives & MoE',960,420,57,P.gold,title*fade,'center','format','serif',title);
    txt(end,'CS336 · L04',960,535,36,P.white,title*fade,'center','format');
    end.camera(1+.03*ease(after),0,0,[960,452]);
  }
  return [g.pose,miniature.pose,end.pose];
}
