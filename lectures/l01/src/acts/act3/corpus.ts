import {type Painter, type Point, Stage, P, at, span, tail, clamp, mix, label, term,
  code, math, seg, tick, arrow, track, samples, bracket} from './ink';

export const evaluation:Painter=(g,b)=>{
  const a=b.intro(.27)*tail(b,22), left=at(b,'internal'), right=at(b,'external');
  const seal=at(b,'seal',25), sweep=span(b,'ppl','external'), bins=span(b,'mmlu','utility');
  // Two readouts consume the same checkpoints. Heights on separate task axes
  // represent discrete pass counts, not published benchmark scores.
  const cx=948, y=296, branch=at(b,'lenses',52);
  math(g,'θ',cx,170,65,P.white,a,'center');label(g,'checkpoint',cx,227,28,P.white,a,'center');
  // Web navigation and article text really do sit side by side in lecture_01's page 4.
  // Feed them through the same checkpoint before opening the two evaluation readouts.
  const feed=a*(1-at(b,'lenses',42)),page=at(b,'garbage',30);
  for(const [i,s] of ['Throwback Thursday','Search for:'].entries()){
    const x=330+i*25, yy=155+i*58;
    code(g,s,x,yy,28,i?P.coral:P.lightCyan,feed*(i?.24+.76*page:1));
    track(g,[[710,yy],[768,yy],[815,183],[875,183]],at(b,i?'garbage':'open',50),i?P.coral:P.lightCyan,2.4,feed);
  }
  const fork=(x:number,t:number,ink:string)=>track(g,[[cx,258],[cx,y],[x,y],[x,328]],t,ink,2.6,a);
  fork(570,.40+.60*branch,P.lightCyan);fork(1350,.35+.65*branch,P.gold);
  const l=295,r=877,B=651,t=361;
  g.line([l,B,r,B],P.axis,2,a,true,true);g.line([l,B,l,t],P.axis,2,a,true,true);
  term(g,'留出集困惑度','Held-Out Perplexity',l+20,t,32,P.lightCyan,a*(.5+.5*left));
  const curve=samples(u=>[l+29+u*(r-l-61),t+69+161*(1-Math.exp(-3.6*u))],58);
  g.path(curve,P.lightCyan,2,a*.22,true);
  const tip=track(g,curve,.07+.93*sweep,P.lightCyan,4,a);g.dot(...tip,7,P.lightCyan,a,true);
  label(g,'scale',r,B+35,25,P.white,a,'right');
  g.glass([l,714,585,84],P.green,a*(.18+.82*left));
  code(g,'heldout.txt',l+22,757,28,P.white,a*(.36+.64*left));
  term(g,'去污染','Sealed',r-20,757,29,P.white,a*seal,'right',seal);
  const labels=['MMLU','GSM8K','Code'], colors=[P.gold,P.purple,P.orange];
  const shapes=[[1,1,2,3,3],[1,2,2,2,4],[1,1,3,2,4]];
  term(g,'生态效度','Ecological Validity',1325,361,32,P.gold,a*(.44+.56*right),'center');
  for(let j=0;j<3;j++){
    const x=1020+215*j,opacity=a*(.18+.82*at(b,['mmlu','gsm','code'][j],20));
    const end=x+164;
    seg(g,x,B,end,B,P.axis,2,a,true);
    for(let i=0;i<5;i++){
      const h=shapes[j][i]*44,w=30;
      g.rect([x+4+i*31,B-h,w,h],colors[j],1.3,a*.26);
      const u=clamp(bins*7-i-j*.4);
      if(u)g.data([x+4+i*31,B-h*u,w,h*u],colors[j],opacity);
    }
    label(g,labels[j],x+82,693,32,colors[j],a*(.42+.58*right),'center');
  }
  g.tex('\\operatorname{PPL} = \\exp(-\\operatorname{mean}\\log p)',l+41,407,30,'formula',{color:P.white,a:a*at(b,'ppl',25)*(1-right),align:'left'});
};

const crawlCode=['urls = get_common_crawl_urls()[:3]','documents = list(read_common_crawl(urls[1], limit=300))',
  'random.seed(40)','random.shuffle(documents)','documents = markdownify_documents(documents[:10])'];
// Exact fragments of the HTML at the first URL in Stanford's var/sample-documents.txt.
// This is the live page's markup, not Gao et al.'s code or a reconstruction of a WARC.
const html=['<meta content=\'blogger\' name=\'generator\'/>','<div id="navbar-iframe-container"></div>',
  "<div class='header-outer'>","<div class='blog-posts hfeed'>","<div class='post-footer'>"];
export const rawWeb:Painter=(g,b)=>{
  const a=b.intro(.24)*tail(b,22), fold=at(b,'mix',56), x=mix(421,231,fold), w=mix(1078,1458,fold), y=141;
  g.paper([x,y,w,622],a);
  const left=x+43, py=y+63;
  term(g,'网络荒原','Common Crawl',left,py,37,P.bg,a);
  code(g,'lecture_01.py',left+813,py,22,P.bg,a,'right');
  const inspect=at(b,'script',28), limit=at(b,'pages',22), noise=at(b,'waste',38);
  for(let i=0;i<crawlCode.length;i++){
    const op=i===1?.65+.35*inspect:.65+.35*inspect-.45*limit;
    code(g,crawlCode[i],left,264+i*36,24,P.bg,a*op);
    if(i===1)seg(g,left-14,288,left-14,313,P.blue,4,a*limit);
  }
  seg(g,left,438,left+818,438,P.axis,1.2,a);
  code(g,'blog.guym.jp/2018/04/',left,475,23,P.bg,a);
  html.forEach((s,i)=>{
    const select=i===1?at(b,'menu',12):i===2||i===4?at(b,'boiler',18):0;
    const op=mix(.67,.20,noise)*(1-select)+select;
    if(select)seg(g,left-14,520+i*40-12,left-14,520+i*40+12,P.coral,4,a*select);
    code(g,s,left,520+i*40,23,P.bg,a*op);
  });
  if(!fold)return;
  // Effective byte mixture, Table 1 of Gao et al. (2021), not the raw GiB column.
  const rx=x+935, c=at(b,'mix',32,25)*a;
  seg(g,rx-30,190,rx-30,710,P.axis,1.2,c*.65);
  term(g,'多源语料','The Pile',rx,217,36,P.bg,c);
  label(g,'Effective byte share',rx,278,25,P.bg,c);
  const groups=[['Pile-CC',18.11,P.blue],['arXiv',8.96,P.purple],['Books3',12.07,P.gold],['GitHub',7.59,P.green]] as const;
  groups.forEach(([s,num,col],i)=>{
    const yy=331+i*64, u=at(b,['mix','arxiv','books','github'][i],30);
    label(g,s,rx,yy,25,P.bg,c);g.data([rx+102,yy-9,num*10.1,18],col,c*u);
    code(g,num.toFixed(2)+'%',rx+401,yy,21,P.bg,c*u,'right');
  });
  const law=at(b,'legal',25);
  term(g,'版权与授权','Licensing',rx,619,30,P.bg,c*law);
  seg(g,rx,651,rx,688,P.coral,6,c*law);
  const note=at(b,'unlicensed')?'No license':at(b,'reddit')?'Reddit licensing':'Fair use?';
  label(g,note,rx+18,668,26,P.bg,c*law);
  g.text('Gao et al., 2021',x+w-33,736,21,'source',{align:'right',font:'serif',color:P.bg,a:c*at(b,'pile',22)});
};

const gates=[339,653,957,1261,1569];
const colors=[P.coral,P.blue,P.purple,P.gold,P.green] as const;
const names=['Extract','Filter','MinHash','Mix','Rewrite'];
const gateY=430;
function tool(g:Stage,j:number,x:number,y:number,u:number,a:number){
  const col=colors[j];
  if(j===0){
    // HTML brackets slide apart; the text goes through the opening.
    const dx=12*u;
    g.path([[x-35-dx,y-47],[x-65-dx,y],[x-35-dx,y+47]],col,4,a,true);
    g.path([[x+35+dx,y-47],[x+65+dx,y],[x+35+dx,y+47]],col,4,a,true);
    seg(g,x-15,y+26,x+15,y-26,col,2,a);
  }else if(j===1){
    g.path([[x-65,y-48],[x-18,y-18],[x+18,y-18],[x+65,y-48]],col,3.5,a,true);
    g.path([[x-65,y+48],[x-18,y+18],[x+18,y+18],[x+65,y+48]],col,3.5,a,true);
    g.dot(x-33+u*65,y,6,P.white,a);
  }else if(j===2){
    for(let r=0;r<2;r++)for(let k=0;k<4;k++)
      g.data([x-66+k*34,y-30+33*r,28,24],k===3&&r?P.coral:col,a);
  }else if(j===3){
    for(let r=0;r<3;r++){
      const Y=y-33+r*31, X=x-60+[.72,.40+.30*u,.34+.30*u][r]*120;
      seg(g,x-63,Y,x+63,Y,col,2,a,true);g.data([X-4,Y-9,8,18],col,a);
    }
  }else{
    for(let r=0;r<3;r++){
      const Y=y-32+r*32;
      g.path([[x-66,Y],[x-25,Y],[x+7,y],[x+67,y]],col,2.8,a,true);
    }
  }
}
const phases=['extract','filter','dedup','mix','rewrite'];
export const refinery:Painter=(g,b)=>{
  const a=b.intro(.27), age=tail(b,40), active=phases.filter(k=>b.frame>=b.row.cues[k]).length-1;
  const take=active<0?0:active, k=phases[take], change=active<0?0:at(b,k,27);
  const nx=active<0?gates[0]:mix(gates[Math.max(0,take-1)],gates[take],change);
  seg(g,237,gateY,1678,gateY,P.axis,2,a,true);
  const assemble=at(b,'refinery',58);
  const step=(i:number)=>active<0?.22+.78*assemble:active===i?1:.20;
  for(let j=0;j<5;j++){
    const x=gates[j],col=colors[j],op=a*step(j);
    // Each head has a different operation, not a numbered process badge.
    label(g,names[j],x,335,35,col,op*age,'center');
    tool(g,j,x,gateY,j===take?change:0,op*age);
  }
  const termNames=[['文本提取','HTML / PDF Extraction'],['质量过滤','Quality Filter'],['模糊去重','MinHash Dedup'],['领域混合','Domain Mixing'],['合成改写','Synthetic Rewriting']];
  term(g,...termNames[take] as [string,string],240,160,41,colors[take],a*age);
  // The read head carries an actual field from each stage's enlarged specimen.
  const tags=['<h1>','FAQFAQ','dd31','wᵢ','6ND'];
  const hcol=colors[take],tag=take&&change<.5?tags[take-1]:tags[take];
  const tagW=154;
  g.glass([nx-tagW/2,222,tagW,57],hcol,a*age);
  code(g,tag,nx,250,30,P.white,a*age,'center');
  g.path([[nx+tagW/2,250],[nx+94,250],[nx+94,gateY],[nx+75,gateY]],hcol,2,a*age,true);
  // A traveling tap feeds a large, readable view of the current document below the line.
  g.dot(nx,gateY+72,7,colors[take],a*age,true);
  seg(g,nx,gateY+72,nx,548,colors[take],2,a*age,true);
  seg(g,257,548,1665,548,colors[take],2,a*age,true);
  const t=a*age*(active<=0?1:Math.max(.26,change));
  if(take===0){
    // Stanford Assignment 4, tests/fixtures/moby.html (and low_quality_cc.txt below).
    const strip=at(b,'strip',50), tags=t*(1-.8*strip);
    code(g,'<h1>',293-17*strip,622,30,P.coral,tags);
    code(g,'Herman Melville - Moby-Dick',367,622,30,P.white,t);
    code(g,'</h1>',860+17*strip,622,30,P.coral,tags);
    arrow(g,317,656,317,717,P.lightCyan,t*strip,true);
    code(g,'Herman Melville - Moby-Dick',355,730,36,P.white,t*strip);
  }else if(take===1){
    code(g,'Moby-Dick',297,631,35,P.white,t);
    code(g,'FAQFAQ   SearchSearch   MemberlistMemberlist',297,720,27,P.white,t);
    arrow(g,1070,631,1328,631,P.green,t,true); label(g,'keep',1371,631,34,P.green,t);
    arrow(g,1070,720,1328,720,P.coral,t,true);label(g,'reject',1371,720,34,P.coral,t*at(b,'spam'));
  }else if(take===2){
    // Assignment 4 fixtures: Rails/React MIT licenses, lowercase [a-z]+ five-shingles.
    // Low 16 bits of the CRC32 minima for the four prefixes "0:", "1:", "2:", "13:".
    const sigs=[['dd31','8be3','da82','f0ed'],['dd31','8be3','da82','15a7']];
    for(let r=0;r<2;r++){
      const yy=624+87*r,opacity=t*(r?1-.72*at(b,'duplicate',44):1);
      label(g,r?'React / MIT':'Rails / MIT',288,yy,31,P.white,opacity);
      sigs[r].forEach((s,i)=>{g.glass([538+115*i,yy-23,102,46],r&&i===3?P.coral:P.purple,opacity);code(g,s,589+115*i,yy,22,P.white,opacity,'center');});
    }
    math(g,'J = 159 / 173',1128,664,42,P.purple,t*at(b,'duplicate'));
  }else if(take===3){
    const w=at(b,'weights',66),width=839;
    const widths=[.69-.22*w,.19+.10*w,.12+.12*w],inks=[P.blue,P.purple,P.gold],keys=['web','math','code'];
    let x=347;
    widths.forEach((f,i)=>{g.data([x,634,width*f,42],inks[i],t);label(g,keys[i],x+f*width/2,730,30,inks[i],t,'center');x+=f*width;});
    g.tex('\\sum w_i = 1',1308,656,42,'formula',{color:P.white,a:t,align:'left'});
  }else{
    code(g,'raw   C ~ 6*N*D',295,623,30,P.white,t);
    arrow(g,315,657,315,705,P.green,t,true);
    code(g,'For fixed N, doubling D doubles compute.',353,724,32,P.green,t*at(b,'recast',48));
  }
};

export const curriculum:Painter=(g,b)=>{
  const a=tail(b,25), x0=244,x1=944,x2=1341,x3=1675, y=430;
  // The output rail from the refinery becomes the curriculum axis in place.
  seg(g,x0,y,x3,y,P.axis,2,1,true);
  const sched=at(b,'schedule',55),pre=at(b,'pre',36),mid=at(b,'mid',35),post=at(b,'post',35);
  const cross=[x0,x1,x2,x3],cols=[P.cyan,P.gold,P.green],h=[62,46,30],focusOn=[pre,mid,post];
  const f=[.13*pre+.87*span(b,'pre','mid'),.13*mid+.87*span(b,'mid','post'),.13*post+.87*span(b,'post','solve')];
  const terms=[['预训练','Pre-Training'],['中期训练','Mid-Training'],['后训练','Post-Training']];
  for(let i=0;i<3;i++){
    const x=cross[i],w=cross[i+1]-x-5;
    const focus=i===0?1-.76*mid:i===1?1-.76*post:1;
    g.rect([x,y-h[i]/2,w,h[i]],cols[i],1.4,.22+.35*sched,true);
    if(f[i])g.data([x,y-h[i]/2,w*f[i],h[i]],cols[i],focus*a);
    term(g,terms[i][0],terms[i][1],x+6,y+91,32,cols[i],a*(.30+.70*focusOn[i]));
  }
  label(g,'η',x0+2,190,44,P.white,a);
  const lr:Point[]=[[x0+43,319],[x0+135,214],[x1-14,214],[x1+90,232],[x1+173,262],[x1+276,299],[x2-15,325]];
  g.path(lr,P.axis,2,.48*a,true);
  track(g,lr,mid?mix(.36,1,at(b,'anneal',106)):.36*pre,P.gold,3.7,a);
  const pw=1-.82*mid;
  const web=a*pw*(.55+.45*pre);
  g.glass([x0+6,605,610,128],P.blue,web);
  code(g,'bigben7.com/throwback-thursday-15/',x0+28,644,25,P.white,web);
  code(g,'Throwback Thursday',x0+28,698,29,P.white,web);
  label(g,'Trillions of tokens',x0+10,789,32,P.lightCyan,a*at(b,'trillions')*pw);
  label(g,'one pass →',x1-88,789,28,P.white,a*at(b,'pass')*pw,'right');
  const tree=at(b,'files',32), m=a*mid*(1-.74*post);
  label(g,'context window',x1+8,593,24,P.gold,m);
  const context=at(b,'long',68),len=125+245*context;
  bracket(g,x1+9,x1+9+len,624,P.gold,m);
  for(let j=0;j<Math.floor(len/24);j++)tick(g,x1+11+24*j,624,0,4,P.gold,m);
  code(g,'x₁',x1+10,662,25,P.white,m);
  code(g,'… xₜ',x1+9+len,662,25,P.white,m,'right');
  ['lecture_01.py','data.py','file_util.py'].forEach((n,i)=>{
    const yy=710+i*40;seg(g,x1+16,696,x1+16,yy,P.axis,1.5,m*tree);seg(g,x1+16,yy,x1+34,yy,P.gold,1.5,m*tree);
    code(g,n,x1+49,yy,22,P.white,m*tree);
  });
  const pp=a*post;
  for(let i=0;i<3;i++){
    const yy=606+i*70, op=i===0?pp:pp*at(b,'tool',28,i*8);
    g.glass([x2+8,yy-23,x3-x2-16,49],P.green,op);
    code(g,['user   1 + 1?','tool   add(1, 1)','reply  2'][i],x2+22,yy,23,P.white,op);
  }
};
