import {type Painter, type Pt, Stage, P, beat, between, math, code, name, line, pulse, brace,
  axisGrid, cite, mix, ease, clamp, tick} from './marks';

// Every arrow here carries G backward. Destinations differ by the index that disappears.
export const chainRule:Painter=(g,b)=>{
  const up=beat(b,'upstream',17), fork=beat(b,'fork'), top=beat(b,'first'), bot=beat(b,'second');
  const sumO=beat(b,'contractOut',14),sumB=beat(b,'contractBatch',14);
  name(g,'链式法则','Chain rule',184,107,39);
  g.tex('h_2 = h_1 W_2',1736,107,40,'formula',{color:P.lightCyan,a:beat(b,'equation'),align:'right'});
  const forward=1-ease((b.frame-b.row.cues.upstream+25)/28);
  if(forward>0){
    // See the forward operands before the adjoint arrives from the right.
    axisGrid(g,[214,401,163,120],2,3,P.lightCyan,forward);
    g.tex('h_1',295,343,50,'formula',{color:P.lightCyan,a:forward,align:'center'});
    g.glass([503,383,170,156],P.cyan,forward);
    g.tex('W_2',588,461,56,'formula',{color:P.white,a:forward,align:'center'});
    axisGrid(g,[792,401,185,120],2,4,P.blue,forward);
    g.tex('h_2',885,343,50,'formula',{color:P.lightCyan,a:forward,align:'center'});
    line(g,383,461,493,461,P.cyan,forward,3,true);
    line(g,679,461,782,461,P.cyan,forward,3,true);
    pulse(g,[[383,461],[493,461]],between(b,'layer','equation'),P.lightCyan,forward);
    pulse(g,[[679,461],[782,461]],between(b,'equation','einsum'),P.lightCyan,forward);
    math(g,'(batch, in)',295,582,28,P.white,forward);
    math(g,'(in, out)',588,582,28,P.white,forward);
    math(g,'(batch, out)',885,582,28,P.white,forward);
    const en=beat(b,'einsum',15)*forward;
    code(g,'h2 = einsum(h1, W2,',1055,424,28,P.white,en);
    code(g,'  "batch in, in out -> batch out")',1055,485,27,P.cyan,en);
  }
  const branchStart=g.items.length;
  const junction:Pt=[590,461];
  const input:Pt[]=[[896,461],junction];
  const topWay:Pt[]=[junction,[530,461],[480,405],[480,294],[407,294]];
  const botWay:Pt[]=[junction,[530,461],[480,517],[480,645],[407,645]];
  const cT=P.green, cB=P.purple;
  g.path(input,P.gold,3,.38+.62*up,true);
  pulse(g,input,between(b,'upstream','fork'),P.gold);
  g.dot(...junction,10,P.gold,.5+.5*up,true);
  g.tex('G = \\nabla h_2',743,395,36,'formula',{color:P.gold,a:up,align:'center'});
  math(g,'(batch, out)',743,516,29,P.white,beat(b,'shape'));
  for(const [i,pts] of [topWay,botWay].entries()){
    const c=i?cB:cT,on=i?bot:top, y=i?645:294;
    g.path(pts,c,3,.16+.30*fork+.54*on,true);
    line(g,457,y,401,y,c,.35+.65*on,3,true);
    axisGrid(g,[206,y-52,180,104],i?3:2,i?4:3,c,.18+.82*on);
    g.tex(i?'\\nabla W_2':'\\nabla h_1',296,y-100,39,'formula',{color:c,a:.35+.65*on,align:'center'});
    math(g,i?'(in, out)':'(batch, in)',296,y+92,28,P.white,.32+.68*on);
    pulse(g,pts,i?between(b,'second','wgrad'):between(b,'first','hgrad'),c);
  }
  // Separate the operand and subscript lines instead of squeezing two einsums into one line.
  for(const [i,y] of [274,620].entries()){
    const on=i?bot:top,c=i?cB:cT, contracted=i?sumB:sumO;
    const pre=.18+.82*on;
    name(g,i?'权重梯度':'误差回传',i?'Weight gradient':'Input gradient',997,y-87,34,pre);
    line(g,999,y-39,999,y+123,c,pre,3);
    code(g,i?'W2.grad = einsum(h2.grad, h1,':'h1.grad = einsum(h2.grad, W2,',1027,y,27,P.white,pre);
    code(g,i?'  "batch out, batch in -> in out")':'  "batch out, in out -> batch in")',1027,y+49,26,c,pre);
    // Underline the two occurrences of the summed index; the result lacks it.
    const axes=i?'  "batch out, batch in':'  "batch out, in out', key=i?'batch':'out';
    const advance=26*.602, first=axes.indexOf(key), last=axes.lastIndexOf(key);
    for(const j of [first,last])
      line(g,1027+advance*j,y+70,1027+advance*(j+key.length),y+70,c,.20+.80*contracted,2.5);
    math(g,i?'Σ over batch':'Σ over out',1030,y+111,31,c,contracted,'left');
    if(i)code(g,'cached h1',1585,y+111,23,P.lightCyan,beat(b,'cache'),'center');
  }
  const split=between(b,'fork','first');
  pulse(g,topWay,split,P.gold,fork*.68);
  pulse(g,botWay,split,P.gold,fork*.68);
  if(up<1)for(let i=branchStart;i<g.items.length;i++)g.items[i].a*=up;
};

const blocks=[P.cyan,P.green,P.purple] as const;
// A tile is the same index set each time: b bands, i rows, o columns. Only the
// grouping of products into reductions changes. No perspective projection hides cells.
function indexTile(g:Stage,x:number,y:number,w:number,h:number,color:string,a:number,axis:number,scan:number,detail:number){
  g.data([x,y,w,h],color,.88*a);
  const ny=6,nx=6;
  for(let i=1;i<nx;i++)line(g,x+w*i/nx,y,x+w*i/nx,y+h,P.white,a*.64*detail,1);
  for(let j=1;j<ny;j++)line(g,x,y+h*j/ny,x+w,y+h*j/ny,P.white,a*(j%2===0?.95:.55)*detail,j%2===0?2:1);
  if(scan<=0||detail<=0)return;
  // For a fixed output index, light precisely the coordinates being summed.
  const u=scan*.999, n=axis===2?12:axis===1?6:18, group=Math.floor(u*n);
  const indices: [number,number][]=[];
  if(axis===0){const batch=Math.floor(group/nx), col=group%nx; for(let j=0;j<2;j++)indices.push([batch*2+j,col]);}
  if(axis===1){for(let c=0;c<nx;c++)indices.push([group,c]);}
  if(axis===2){const row=Math.floor(group/nx),col=group%nx; for(let b=0;b<3;b++)indices.push([b*2+row,col]);}
  for(const [j,i] of indices){
    g.rect([x+i*w/nx+2,y+j*h/ny+2,w/nx-4,h/ny-4],P.gold,3,detail,true);
    g.dot(x+(i+.5)*w/nx,y+(j+.5)*h/ny,4,P.gold,detail,true);
  }
}
export const proof:Painter=(g,b)=>{
  const merge=between(b,'merge','two'), counted=beat(b,'six',19);
  const oldLabels=1-ease(merge/.40), joined=ease((merge-.46)/.54);
  const colors=blocks, phase=['forward','activation','weight'], sums=['sumIn','sumOut','sumBatch'], costs=['costF','costA','costW'];
  const W=452, gap=74*(1-merge), left=(1920-(3*W+2*gap))/2, y=mix(337,423,merge), h=mix(216,84,merge);
  name(g,'缩并','Contractions',184,109,39);
  math(g,'(b, i, o) :  1 mul + 1 add',1736,109,32,P.white,beat(b,'triples'),'right');
  for(let i=0;i<3;i++){
    const x=left+i*(W+gap), a=.18+.82*beat(b,phase[i],17), detail=1-merge;
    const active=between(b,['visit','scanA','scanW'][i],costs[i]);
    g.tex(['h_1 W_2','\\nabla h_1','\\nabla W_2'][i],x+W/2,mix(259,228,merge),44,'formula',{color:colors[i],a,align:'center'});
    g.tex(['\\sum_{\\text{in}}','\\sum_{\\text{out}}','\\sum_{\\text{batch}}'][i],x+W/2,y-30,26,'formula',{color:P.white,a:beat(b,sums[i],12)*oldLabels,align:'center'});
    indexTile(g,x,y,W,h,colors[i],a,i,active,detail);
    line(g,x+W/2,276,x+W/2,y-16,colors[i],joined,2.5,true);
    if(counted)g.data([x,y,W,h],P.gold,.88*counted);
    g.tex('2 B d_{\\mathrm{in}} d_{\\mathrm{out}}',x+W/2,y+h+75,40,'formula',{color:colors[i],a:beat(b,costs[i],14)*oldLabels,align:'center'});
    if(!i)brace(g,x,x+W,y+h+20,11,P.cyan,joined);
  }
  brace(g,left+W,left+3*W,527,11,P.purple,joined);
  // Growing numerical equalities share a baseline; no digit appears before its spoken factor.
  const two=beat(b,'two',12),four=beat(b,'four',12);
  g.tex('2 N D',left+W/2,610,55,'formula',{color:P.cyan,a:two,align:'center'});
  g.tex('4 N D',left+2*W,610,55,'formula',{color:P.purple,a:four,align:'center'});
  name(g,'前向','Forward',left+W/2,666,28,two,'center');
  name(g,'反向','Backward',left+2*W,666,28,four,'center');
  if(four) {
    g.path([[left+W/2,692],[left+W/2,709],[960,709],[960,734]],P.gold,2,four,true);
    g.path([[left+2*W,692],[left+2*W,709],[960,709]],P.gold,2,four,true);
  }
  g.tex(`\\textcolor{${P.cyan}}{2 N D} + \\textcolor{${P.purple}}{4 N D} = \\textcolor{${P.gold}}{6 N D}`,960,772,58,'formula',{color:P.white,a:counted,align:'center',write:beat(b,'six',36)});
  cite(g,'Bahdanau, 2022',1738,823,P.white,.28+.72*counted);
  // Under each grid, name the coordinates that survive its sum. In the
  // forward tile it is the two i rows within a single b-band that combine.
  const old=oldLabels;
  for(let i=0;i<3;i++){
    const X=left+i*(W+gap),a=(.20+.80*beat(b,phase[i]))*old;
    brace(g,X+30,X+W-30,692,10,colors[i],a);
    math(g,['h₂[b, o]','h₁.grad[b, i]','W₂.grad[i, o]'][i],X+W/2,760,33,colors[i],a);
  }
};

export const context:Painter=(g,b)=>{
  const short=beat(b,'short',17), move32=between(b,'stretch','k32'),
    move128=between(b,'k32','k128'), quadratic=beat(b,'scores',62), add=beat(b,'add',22);
  const S=2+30*move32+96*move128,z=S/128;
  name(g,'上下文','Context length',185,109,39);
  g.tex('D = B \\cdot S',1736,109,38,'formula',{color:P.lightCyan,a:beat(b,'sequence'),align:'right'});
  const x0=802,y0=722,dx=885;
  line(g,x0,y0,x0,y0-503,P.axis,1,2,true);
  line(g,x0,y0,x0+dx+45,y0,P.axis,1,2,true);
  math(g,'FLOPs / batch',x0,177,28,P.white,1,'left');
  g.tex('S',1755,722,28,'formula',{color:P.white,a:1,align:'center'});
  // Fixed B, L and d: the dense bill is linear in S (D = B*S); the extra
  // work rides above it as S². Vertical units are relative, not hardware measurements.
  const dense=(q:number)=>y0-205*q, extra=(q:number)=>232*q*q;
  const X=(q:number)=>x0+dx*q;
  line(g,x0,y0,X(1),dense(1),P.gold,1,4.5);
  g.tex('6 N D',X(1)+18,dense(1)+38,39,'formula',{color:P.gold,a:beat(b,'base',15),align:'left'});
  const att:Pt[]=Array.from({length:73},(_,i)=>{const q=i/72;return [X(q),dense(q)-extra(q)*quadratic];});
  g.path(att,P.orange,5,quadratic,true);
  const xp=X(z),yd=dense(z),yt=yd-extra(z)*quadratic;
  line(g,xp,y0,xp,yt,P.lightCyan,.35+.5*short,1.5,false,true);
  g.dot(xp,yd,8,P.gold,1,true);
  if(quadratic)g.dot(xp,yt,8,P.orange,quadratic,true);
  for(const [v,lab] of [[2,'2K'],[32,'32K'],[128,'128K']] as const)tick(g,X(v/128),y0,lab);
  if(add){
    const x=X(1)+25;
    line(g,x,yt+2,x,yd-2,P.orange,add,2.5);
    for(const yy of [yt,yd])line(g,x-7,yy,x+7,yy,P.orange,add,2);
  }
  g.tex('6 N D + O(B L S^2 d)',1271,249,39,'formula',{color:P.orange,a:beat(b,'square'),align:'center'});
  // The square is the S-by-S score array. The paired QKV/MLP rail denotes
  // learned weights; the score matrix contains no additional parameters.
  const size=mix(104,292,.43*move32+.57*move128),sx=341-size/2,sy=278;
  g.tex('Q K^\\top',341,sy-54,42,'formula',{color:P.lightCyan,a:.6+.4*quadratic,align:'center'});
  axisGrid(g,[sx,sy,size,size],6,6,P.orange,.32+.68*quadratic);
  brace(g,sx,sx+size,sy+size+10,9,P.lightCyan,.8);
  g.tex('S',sx+size+27,sy+size/2,28,'formula',{color:P.lightCyan,a:1,align:'center'});
  g.tex('S',341,sy+size+59,28,'formula',{color:P.lightCyan,a:1,align:'center'});
  math(g,'Attn @ V',186,687,32,P.orange,quadratic,'left');
  g.tex('S \\ll d',188,751,42,'formula',{color:P.gold,a:short*(1-move32),align:'left'});
  math(g,'S = '+Math.round(S)+'K',188,751,41,P.lightCyan,move32,'left');
  code(g,'QKV / MLP',1070,565,24,P.gold,beat(b,'projections')*(1-quadratic),'left');
};
