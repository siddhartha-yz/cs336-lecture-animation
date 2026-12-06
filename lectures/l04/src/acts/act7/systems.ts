import {Stage,Clock,P,ease,clamp,mix,cue,at,span,low,leave,enter,txt,term,math,line,mesh,curve,packet,bracket,sum,type Pt} from './ink';

// A matrix stays intact when a token leaves its home GPU. Each arc terminates
// at a port, never in a die or a label. Combine runs the SAME permutation back.
const sockets=[995,1225,1455,1685];
function fabric(g:Stage,b:Clock,a:number){
  const die=at(b,'whole',82),fabricOn=at(b,'collective',48),send=span(b,'dispatch','chip');
  const ret=clamp((b.frame-cue(b,'combine'))/(b.row.frames-22-cue(b,'combine')));
  for(const [i,x] of sockets.entries()){
    g.rect([x-85,465,170,194],P.green,2.5,a*low(die),true);
    for(let k=0;k<6;k++){
      const xx=x-56+k*22;
      line(g,[xx,659],[xx,672],P.green,3,a*low(die));
    }
    mesh(g,[x-58,489,116,100],4,4,P.green,a*(.20+.80*die));
    g.tex(['E_0','E_1','E_2','E_3'][i],x,626,27,'formula',{color:P.green,a:a*die});
    txt(g,'GPU '+i,x,721,30,P.white,a*low(die));
    g.dot(x,451,6,P.cyan,a*low(fabricOn),true);
    const dest=sockets[[2,3,0,1][i]];
    const path=curve([x,442],[dest,442],(i<2?143:213)+i%2*18);
    g.path(path,P.cyan,2.8,a*fabricOn*(.38+.52*(i===0?1:0)),true);
    packet(g,path,send*1.15-i*.045,P.cyan,a,9);packet(g,[...path].reverse(),ret*1.15-i*.045,P.lightCyan,a,9);
  }
  const swap=at(b,'combine',24);
  term(g,'全对全','All-to-All',1335,107,35,P.lightCyan,a*fabricOn,'center');
  txt(g,'Dispatch',1335,172,37,P.white,a*fabricOn*leave(swap));
  txt(g,'Combine',1335,172,37,P.white,a*enter(swap));
  bracket(g,920,1760,771,-14,P.axis,a*die);
  term(g,'完整专家','Whole Experts',1340,821,29,P.green,a*die,'center');
}
export function parallel(g:Stage,b:Clock){
  const f=b.frame,end=cue(b,'chapterEnd'),ch=1-ease((f-end+40)/40),body=ease((f-end+22)/42);
  if(ch>0){
    term(g,'第七幕','ACT VII',202,285,37,P.gold,ch);
    txt(g,'专家并行与训练稳定性',198,414,75,P.white,ch,'left','format','serif',b.intro(.46));
    txt(g,'Expert Parallelism & Stability',206,532,44,P.lightCyan,ch,'left','format');
    // These four dies are the same ones the chapter opens onto.
    for(let j=0;j<2;j++)for(let i=0;i<2;i++)mesh(g,[1330+i*180,285+j*172,143,137],4,4,P.green,ch*b.intro(.65));
  }
  if(!body)return;
  const dp=at(b,'dp'),tp=at(b,'tensor'),ep=at(b,'orthogonal',85);
  term(g,'并行上限','DP / MP',182,113,32,P.white,body*low(dp)*(1-.82*ep));
  const O:Pt=[292,645],D:Pt=[720,645],T:Pt=[292,252],E:Pt=[650,318];
  // Three axes in an oblique projection; the caps are perpendicular to their axes.
  line(g,O,[788,645],P.white,3,body*low(dp),true);
  line(g,O,[292,170],P.white,3,body*low(tp),true);
  const dProg=ease(span(b,'dp','critical')),tProg=ease(span(b,'tensor','cut'));
  g.dot(mix(O[0],D[0],dProg),645,7,P.cyan,body*dp,true);
  g.dot(292,mix(O[1],T[1],tProg),7,P.lightCyan,body*tp,true);
  line(g,[732,605],[732,683],P.coral,5,body*at(b,'critical'));
  line(g,[247,238],[337,238],P.coral,5,body*at(b,'cut'));
  const tip:Pt=[mix(O[0],E[0],ep),mix(O[1],E[1],ep)];
  line(g,O,tip,P.gold,6,body*ep,true);g.dot(...O,7,P.white,body,true);
  txt(g,'Data Parallel',592,716,34,P.white,body*low(dp));
  txt(g,'Batch limit',686,575,25,P.coral,body*at(b,'batch'));
  txt(g,'Tensor / Pipeline',256,438,27,P.white,body*low(tp),'right');
  txt(g,'Layer cuts',220,196,26,P.coral,body*at(b,'cut'),'right');
  term(g,'专家并行','EP',665,264,38,P.gold,body*at(b,'ep'),'center');
  fabric(g,b,body);
}

// Width is geometric: one fibre per channel. The local branch never enters the
// interconnect. The down/up maps touch only the routed branch, not the trunk.
export function latent(g:Stage,b:Clock){
  const s=at(b,'shared',38),compress=ease(span(b,'down','compact')),wide=1-compress;
  const up=at(b,'up',48),link=at(b,'saturate'),end=at(b,'residual');
  const x0=314,x1=483,x2=681,x3=1360,x4=1536,center=342;
  term(g,'跨网带宽','Interconnect',210,107,39,P.white);
  txt(g,'Nemotron 3',1690,107,40,P.gold,at(b,'nemotron'),'right');
  const trunkY=724,send=span(b,'down','collective'),ret=span(b,'collective','residual');
  // Unroll dispatch and combine from left to right. The remote expert sits
  // BETWEEN the two link traversals, both paid at the smaller width.
  for(let i=0;i<7;i++){
    const v=i-3,y=center+v*19,net=center+v*mix(19,5.3,compress);
    const out=center+v*mix(19,5.3,compress*(1-up));
    const going:Pt[]=[[x0,y],[x1,y],[x2,net],[910,net]];
    const coming:Pt[]=[[1104,net],[x3,net],[x4,out],[1642,out]];
    for(const path of [going,coming])g.path(path,P.cyan,3.4,low(at(b,'wide')),true);
    const plain=span(b,'wide','saturate')*2.42-i*.05;
    packet(g,going,plain,P.lightCyan,wide,7);packet(g,coming,plain-1.16,P.lightCyan,wide,7);
    packet(g,going,send*1.38-i*.053,P.lightCyan,1,5.5);
    packet(g,coming,ret*1.40-i*.053,P.lightCyan,1,5.5);
  }
  const top=center-82,bot=center+82,ntop=center-mix(82,32,compress),nbot=center+mix(82,32,compress);
  g.path([[x1,top],[x2,ntop],[x2,nbot],[x1,bot],[x1,top]],P.gold,3.2,at(b,'down'),true);
  g.path([[x3,ntop],[x4,center-mix(32,82,up)],[x4,center+mix(32,82,up)],[x3,nbot],[x3,ntop]],P.gold,3.2,up,true);
  for(const x of [781,1242]){
    g.path([[x-17,259],[x,259],[x,425],[x-17,425]],P.white,2.5,1,true);
    for(let k=0;k<4;k++)line(g,[x+7,269+k*46],[x+19,269+k*46],P.axis,2.5,.8);
  }
  bracket(g,705,874,244,10,P.coral,link*wide);
  bracket(g,1156,1325,244,10,P.coral,link*wide);
  txt(g,'Dispatch',781,201,29,P.lightCyan);
  txt(g,'Combine',1242,201,29,P.lightCyan);
  txt(g,'All-to-All',1010,141,34,P.white);
  mesh(g,[932,275,150,134],6,5,P.green,.75+.25*compress);
  txt(g,'Routed expert',1007,451,28,P.green);
  math(g,'r < d',781,474,32,P.cyan,enter(compress));
  txt(g,'Down-project',581,482,30,P.gold,compress);
  txt(g,'Up-project',1451,482,30,P.gold,up);
  term(g,'潜在路由','Latent MoE',1010,518,30,P.cyan,at(b,'latent'),'center');
  const localPath:Pt[]=[[392,701],[392,589],[512,589]];
  g.path(localPath,P.green,3,low(s),true);
  mesh(g,[524,548,144,81],7,4,P.green,low(s));
  g.path([[680,589],[795,589],[795,701]],P.green,3,low(s),true);
  term(g,'本地共享','Shared Expert',596,672,28,P.green,s,'center');
  g.path([[248,701],[248,342],[x0-20,342]],P.cyan,3,1,true);
  g.path([[1660,342],[1700,342],[1700,701]],P.cyan,3,low(up),true);
  for(let j=-2;j<=2;j++)line(g,[192,trunkY+j*5],[1768,trunkY+j*5],P.white,2.5,.8);
  sum(g,795,trunkY,12,P.green,low(s));sum(g,1700,trunkY,12,P.cyan,low(up));
  term(g,'全宽残差','Full Residual Width',228,804,35,P.white,.79+.21*end);
}
