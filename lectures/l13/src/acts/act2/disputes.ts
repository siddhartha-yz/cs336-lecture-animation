import {Clock,Stage,P,before,book,caliper,curve,enter,ink,legend,mix,oval,pulse,seed,through,tick} from './engraving';

export function strings(g:Stage,b:Clock) {
  const a=enter(b,'open'),raw=enter(b,'word'),semantics=enter(b,'semantics'),parody=enter(b,'parody');
  // Aligned columns count literal matches. The red cross rejects this as the
  // entire test, without denying that a copied paragraph may infringe.
  g.glass([208,201,612,462],P.blue,a);
  ink(g,'Verbatim n-grams',514,259,39,a);
  const tokens=['Harry','at','Hogwarts'],reworded=['the','scarred','wizard'];
  const same=before(b,'character'),retold=enter(b,'character'),match=enter(b,'matches');
  tokens.forEach((s,i)=>{
    const x=235+i*190,w=165,mat=i===1?P.gold:P.cyan;
    for(const [j,y] of [336,462].entries()){
      g.glass([x,y,w,77],mat,a*mix(.59,1,raw));
      ink(g,s,x+w/2,y+38,25,j?a*same:a,P.white,'center','sample');
      if(j)ink(g,reworded[i],x+w/2,y+38,25,retold,P.white,'center','sample');
      if(!j)g.line([x+w/2,y+77,x+w/2,y+126],mat,2.4,enter(b,'memorize')*same,false,true);
    }
  });
  ink(g,'Verbatim overlap',514,600,31,enter(b,'ngram')*before(b,'infringe'));
  ink(g,'A copied passage can infringe',514,600,30,enter(b,'infringe')*before(b,'only'));
  ink(g,'Copyright ≠ n-gram overlap',514,600,30,enter(b,'only')*before(b,'matches'));
  ink(g,'No matching words',514,600,31,match);
  const cross=enter(b,'misconception')*mix(.26,1,enter(b,'only'));
  g.path([[854,380],[913,441]],P.coral,6,cross,true);
  g.path([[913,380],[854,441]],P.coral,6,cross,true);
  g.glass([951,201,758,224],P.purple,a*mix(.59,1,semantics));
  ink(g,'Characters & Plots',998,254,38,semantics,P.white,'left');
  const chr=enter(b,'character'),plot=enter(b,'plot');
  ink(g,'Harry Potter',998,349,32,enter(b,'harry'),P.white,'left');
  // A narrative relation can survive a change of every token.
  const chain=[[1300,348],[1410,309],[1519,350],[1622,308]] as const;
  for(let i=0;i<chain.length-1;i++)
    g.line([...chain[i],...chain[i+1]],P.purple,2.7,a*mix(.54,1,plot),false,true);
  for(const [i,[x,y]] of chain.entries())seed(g,x,y,i===0?10:8,P.purple,a*mix(.62,1,chr));
  g.glass([951,477,758,186],P.green,a*mix(.55,1,parody));
  ink(g,'Creative Parody',998,525,36,parody,P.white,'left');
  ink(g,'Close mimicry',998,605,28,parody,P.white,'left');
  // The second contour deliberately keeps the metre of the first and changes
  // its ending. Neither curve is an empirical degree of textual similarity.
  for(const [i,c] of [P.lightCyan,P.green].entries())
    curve(g,u=>[1324+330*u,550+52*i-15*Math.sin(u*4*Math.PI)+i*16*u*u],c,2.6,a*mix(.60,1,parody),
      i?mix(.14,1,enter(b,'mimic',52)):1);
  const focus=through(b,'semantics','character'),last=through(b,'reverse','parody');
  caliper(g,mix(208,951,focus*(1-through(b,'economics','overlap'))),mix(820,1709,focus),710,a);
  ink(g,'A protected story can survive new wording',1330,762,27,semantics*before(b,'reverse'));
  ink(g,'Meaning and market effect',958,762,32,enter(b,'economics'));
  tick(g,1654,521,P.green,last*enter(b,'fair'),18);
  legend(g,b,[['open','版权绝非单纯逐字重叠 · Not Just N-Gram Overlap'],['character','角色与剧情同样受保护 · Plots & Characters Protected'],['parody','戏仿虽近却偏合理使用 · Parody Favors Fair Use']],960,105);
}

function disk(g:Stage,x:number,y:number,a:number,read:number) {
  oval(g,x,y,66,66,P.lightCyan,a,2.8);
  oval(g,x,y,45,45,P.blue,a,1.8);
  seed(g,x,y,10,P.gold,a);
  const q=mix(-1.12,-2.42,read);
  const tipX=x+32*Math.cos(q),tipY=y+32*Math.sin(q);
  g.path([[x+82,y+55],[x+56,y+21],[tipX,tipY]],P.white,3,a,true);
  seed(g,x+82,y+55,5,P.cyan,a);
}
function newspaper(g:Stage,x:number,y:number,a:number,match:number) {
  // Original and alleged output. Only matched passages catch the same ink;
  // no disputed article text is presented as an established finding.
  for(const j of [0,1]){
    const xx=x-100+j*126;
    g.glass([xx,y-57,96,120],j?P.orange:P.cyan,a);
    g.line([xx+14,y-33,xx+80,y-33],P.white,3,a);
    for(let r=0;r<4;r++){
      const yy=y-10+r*14;
      g.line([xx+14,yy,xx+[65,77,49,72][r],yy],P.white,1.7,a);
      if(r===1||r===2)g.line([xx+14,yy,xx+(r===1?77:49),yy],P.gold,3.4,match);
    }
  }
}

export function pressure(g:Stage,b:Clock) {
  const a=enter(b,'open'),lamp=enter(b,'four');
  const xs=[365,762,1158,1555],labels=['Copy to disk','Writer’s market','Platform terms','NYT v. OpenAI'];
  const cues=['first','second','third','suit'],colors=[P.cyan,P.orange,P.purple,P.coral];
  // Independent lamps are connected in parallel. The fourth is a complaint,
  // never an appellate finding or a fourth prerequisite for liability.
  g.line([202,225,1718,225],P.blue,3.4,a,false,true);
  g.line([202,238,1718,238],P.blue,1.3,a,false,true);
  xs.forEach((x,i)=>{
    const t=enter(b,cues[i]),c=colors[i],material=a*mix(.56,1,t);
    g.line([x,238,x,273],P.lightCyan,2,a,false,true);
    oval(g,x,297,24,24,c,material,2.8);
    g.dot(x,297,13,c,lamp*mix(.18,1,t));
    g.glass([x-170,345,340,316],c,material);
    const named=enter(b,['first','second','terms','ai'][i]);
    ink(g,labels[i],x,392,32,named);
    for(const dx of [-1,1])g.line([x+dx*122,663,x+dx*122,707],c,2,material);
  });
  disk(g,xs[0]-10,513,a,through(b,'copy','disk'));
  ink(g,'Unauthorized copy',xs[0],620,25,enter(b,'risk'));
  const harm=through(b,'output','market'),model=enter(b,'transform');
  // One reader can go to the author or to a substitute. Routing a single
  // visit illustrates the economic question without inventing a market share.
  const x=xs[1];
  ink(g,'Reader',x-139,477,26,a,P.white,'left');
  ink(g,'Author',x+63,477,26,a,P.white,'left');
  g.line([x-37,477,x+39,477],P.green,2.6,a,true,true);
  ink(g,'Model',x+63,549,26,model,P.white,'left');
  g.path([[x-10,477],[x-10,549],[x+39,549]],P.orange,2.6,model,true);
  seed(g,x-10,477+72*harm,6,P.gold,enter(b,'output'));
  ink(g,'Factor 4',x,620,27,enter(b,'factor'));
  const block=enter(b,'block',48),xx=xs[2];
  ink(g,'GET /video',xx,474,26,enter(b,'terms'),P.white,'center','sample');
  g.line([xx-112,548,xx+104,548],P.lightCyan,2.4,a,true,true);
  const gate=xx+42;
  g.line([gate,516,gate,579],P.gold,4.5,a,false,true);
  for(let j=0;j<3;j++)g.data([xx-111+26*j+43*block,541,15,14],P.blue,.86*a);
  ink(g,'YouTube · No scraping',xx,620,25,enter(b,'youtube'));
  newspaper(g,xs[3]-10,513,a,enter(b,'verbatim'));
  ink(g,'The New York Times',xs[3],392,29,enter(b,'nyt')*before(b,'ai'));
  ink(g,'Prompted outputs',xs[3],620,25,enter(b,'prompts')*before(b,'verbatim'));
  ink(g,'Alleged near-verbatim output',xs[3],620,22,enter(b,'verbatim'));
  g.line([201,708,1719,708],P.blue,2.3,a,false,true);
  const center=xs[0]+(xs[1]-xs[0])*enter(b,'second',60)
    +(xs[2]-xs[1])*enter(b,'third',60)+(xs[3]-xs[2])*enter(b,'suit',60);
  caliper(g,center-169,center+169,741,a*lamp);
  ink(g,'2023',xs[3],787,27,enter(b,'suit')*before(b,'pending'));
  ink(g,'2023 · Pending at lecture',xs[3],787,27,enter(b,'pending',16));
  legend(g,b,[['open','落盘复制本身即涉权利 · Copying Itself Carries Risk'],['market','抢占原作市场触碰第四项 · Market Harm Weighs Heavily'],['suit','纽约时报诉 OpenAI 仍在推进 · NYT Suit (2023) Pending']],960,115);
}

export function twoCases(g:Stage,b:Clock) {
  const a=enter(b,'open'),left=enter(b,'bartz'),right=enter(b,'kadrey');
  const split=enter(b,'distinguish'),fair=enter(b,'fair'),illegal=enter(b,'illegal');
  // Two dockets, each with a separately traceable origin and use. Spines and
  // corner folds are part of the files, not a third layer of caption boxes.
  for(const [x,c,lit] of [[204,P.blue,left],[1000,P.purple,right]] as const){
    g.glass([x,175,714,505],c,a*mix(.46,1,lit));
    g.line([x+22,177,x+22,677],c,2,a);
    g.path([[x+660,176],[x+660,227],[x+713,227]],c,2,a,true);
    g.line([x+54,277,x+659,277],c,1.8,a);
    g.line([x+54,450,x+659,450],c,1.8,a);
  }
  const heading=enter(b,'year');
  ink(g,'Acquisition & training',258,232,38,heading*before(b,'bartz'),P.white,'left');
  ink(g,'Training & distribution',1054,232,36,heading*before(b,'kadrey'),P.white,'left');
  ink(g,'2025 · Federal rulings',960,104,38,heading*before(b,'fair'));
  ink(g,'Bartz v. Anthropic',258,232,41,left,P.white,'left');
  ink(g,'Kadrey v. Meta',1054,232,41,right,P.white,'left');
  const train=enter(b,'claude');
  // One cut across the binding separates a purchased book into scan leaves.
  const x=266;
  book(g,x,401,53,86,P.green,a*mix(.38,1,enter(b,'acquire')));
  const cut=through(b,'slice','scan');
  for(let i=0;i<3;i++)
    g.glass([x+61+mix(0,8*i,cut),316+6*i,26,78],P.green,a*mix(.60,1,cut));
  ink(g,'Bought books → scans',388,331,30,enter(b,'buy'),P.white,'left');
  ink(g,'Training Claude',388,398,29,train,P.white,'left');
  tick(g,842,360,P.green,fair,31);
  ink(g,'Fair use',740,402,26,fair);
  ink(g,'Acquisition',259,500,32,enter(b,'however')*before(b,'library'),P.white,'left');
  ink(g,'Shadow library copies',259,500,32,enter(b,'library'),P.white,'left');
  ink(g,'Pirated',727,500,27,enter(b,'piracy'));
  g.path([[829,486],[854,512]],P.coral,4,illegal,true);
  g.path([[854,486],[829,512]],P.coral,4,illegal,true);
  const money=enter(b,'billion'),rate=enter(b,'bookRate');
  ink(g,'$1.5B',259,572,55,money,P.white,'left','number');
  ink(g,'settlement',450,575,29,enter(b,'settle'),P.white,'left');
  ink(g,'~$3,000 / book',259,635,33,rate,P.white,'left','number');
  // The finding rests on this plaintiffs’ record. The propagation graph lives
  // on the separate row, away from the check on the training row.
  ink(g,'Model training',1054,332,32,enter(b,'train'),P.white,'left');
  ink(g,'On plaintiffs’ record',1054,399,28,right,P.white,'left');
  tick(g,1637,360,P.green,enter(b,'record'),29);
  ink(g,'Distribution',1054,506,32,split*before(b,'torrent'),P.white,'left');
  ink(g,'Torrent distribution',1054,506,32,enter(b,'torrent'),P.white,'left');
  ink(g,'Separate issue',1054,601,28,enter(b,'separate'),P.white,'left');
  const swarm=enter(b,'torrent'),netX=1510,netY=574;
  for(const [dx,dy] of [[104,-56],[110,43],[-24,56]]){
    const t=split*mix(.52,1,swarm);
    g.line([netX,netY,netX+dx,netY+dy],P.purple,2.5,a*t,false,true);
    seed(g,netX+dx,netY+dy,7,P.purple,a*t);
    pulse(g,b,'torrent',108,.16,u=>[netX+dx*u,netY+dy*u],P.gold,swarm);
  }
  seed(g,netX,netY,10,P.purple,a);
  const measure=through(b,'kadrey','narrow');
  caliper(g,204,mix(918,1714,measure),715,a);
  ink(g,'Narrow Rulings ≠ Blanket License',960,771,39,enter(b,'narrow'));
  ink(g,'Bartz v. Anthropic · Kadrey v. Meta (2025)',1714,848,18,left,P.white,'right','source');
  legend(g,b,[['fair','购书扫描与训练获认可 · Training & Bought Scans Upheld'],['bookRate','盗版入库引发 15 亿美元和解 · Piracy → $1.5B (~$3K/Book)'],['narrow','现有判例窄化非万能免责 · Narrow Rulings, Not Blanket']],960,103);
}
