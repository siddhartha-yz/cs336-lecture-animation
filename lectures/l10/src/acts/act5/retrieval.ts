import {Clock, Stage, P, anchor, bead, before, bracket, clamp, ease, glass, ink, mix, on,
  pulse, span, tile, type Point} from './geometry';

// A short document with an identifiable, source-checked fact. Both memory
// mechanisms receive this exact stream. The number is not repeated near its end.
const words=['An','H100','has','80','GB','of','HBM','for','weights','and','KV','cache'];
const docX=228,pitch=124,cell=118,slots=4;
const needle=3;

function documentStream(g:Stage,first:number,key:number){
  ink(g,'Source document',docX,141,33,1,P.white,'left');
  ink(g,'Needle  /  80 GB',docX+(needle+.5)*pitch,141,27,key,P.gold);
  for(const [i,word] of words.entries()){
    const x=docX+i*pitch,important=i===needle;
    const col=important?P.gold:P.blue;
    glass(g,[x,226,cell,63],col);
    ink(g,word,x+cell/2,257,word.length>6?20:24,1,P.white,'center','sample');
    if(important){
      const xx=x+cell/2;
      g.path([[xx,179],[xx+7,187],[xx,195],[xx-7,187],[xx,179]],P.gold,2.2,key,true);
      g.line([xx,196,xx,218],P.gold,1.7,key);
    }
  }
  const x=docX+first*pitch;
  // A caliper slides outside the letters. No vertical edge sweeps through a word.
  bracket(g,x,x+(slots-1)*pitch+cell,315,-12,P.cyan);
}

function localBuffer(g:Stage,first:number,lit:number) {
  const start=Math.floor(first),part=first-start;
  for(let j=0;j<slots;j++){
    const x=237+j*155;
    glass(g,[x,444,147,71],P.cyan);
    for(const next of [0,1]){
      const word=words[start+j+next],alpha=next?ease(2*part-1):ease(1-2*part);
      if(!word||alpha<=0)continue;
      ink(g,word,x+73.5,479,24,alpha,P.white,'center','sample');
      if(start+j+next===needle)g.line([x+20,504,x+127,504],P.gold,2.6,alpha);
    }
  }
  bracket(g,236,850,535,-8,P.cyan,lit);
}

// Each document position injects a signature into the same fixed register.
// Interpolating adjacent accumulated states changes the entries, never the footprint.
const channels=12;
const signatures:number[][]=[Array(channels).fill(0)];
for(const [i,word] of words.entries()){
  const prev=signatures[i];
  signatures.push(prev.map((v,c)=>{
    const feature=(word.charCodeAt(c%word.length)*(c+3)+i*7)%29/28;
    return .62*v+.38*feature;
  }));
}
function register(g:Stage,progress:number,light:number){
  const count=clamp(progress)*words.length,at=Math.floor(count),part=count-at;
  const a=signatures[at],b=signatures[Math.min(at+1,words.length)];
  const x=1203,y=435,w=433,h=92;
  g.rect([x,y,w,h],P.purple,2,1,true);
  for(let j=0;j<channels;j++){
    const xx=x+14+j*34.1, level=mix(a[j],b[j],part);
    g.rect([xx,y+12,25,h-24],P.axis,1,.65,true);
    const barH=8+(h-33)*level;
    tile(g,[xx,y+h-12-barH,25,barH],P.purple,mix(.56,1,light));
  }
  const loop:Point[]=[[x+w,y+24],[1688,y+24],[1688,403],[1145,403],[1145,y+47],[x-9,y+47]];
  g.path(loop,P.purple,2.1,light,true);
  g.line([x-33,y+47,x-9,y+47],P.purple,2.1,light,true);
  pulse(g,loop,progress,P.gold,light);
}

function balance(g:Stage,a:number) {
  const cy=675;
  g.line([703,cy,1217,cy],P.white,2.2,a,false,true);
  for(const x of [723,1197]){
    g.line([x,cy,x,cy+18],P.white,1.4,a);
    g.path([[x-39,cy+40],[x,cy+18],[x+39,cy+40],[x-39,cy+40]],P.lightCyan,1.5,a,true);
  }
  g.path([[934,714],[960,679],[986,714],[934,714]],P.gold,2.3,a,true);
  bead(g,960,675,5,P.gold,a);
}

export function windowQuestion(g:Stage,b:Clock) {
  const slide=span(b,'sharp','distant'),end=(words.length-slots)*slide;
  const linear=on(b,'linear'), fixed=on(b,'fixed',35), needleLight=on(b,'needle');
  const feed=.32*span(b,'fixed','constant')+.68*span(b,'compress','needle');
  documentStream(g,end,needleLight);
  localBuffer(g,end,on(b,'window'));
  register(g,feed,fixed);
  ink(g,'Last w tokens',543,582,31,on(b,'window'),P.lightCyan);
  ink(g,'Linear attention / SSM',1417,574,28,linear*before(b,'fixed'));
  ink(g,'hₜ = F(hₜ₋₁, xₜ)',1417,574,35,on(b,'summary'),P.purple);
  ink(g,'State space',1417,625,24,on(b,'ssm')*before(b,'mamba'));
  ink(g,'Mamba',1417,625,24,on(b,'mamba')*before(b,'delta'));
  ink(g,'Mamba   /   Gated DeltaNet',1417,625,23,on(b,'delta'));
  const replace=on(b,'replace')*before(b,'fixed');
  g.line([1129,532,1129,439],P.purple,2.5,replace,true);
  g.line([237,435,848,435],P.cyan,2.2,on(b,'verbatim')*before(b,'recent'));
  g.line([1203,535,1636,535],P.purple,2.1,on(b,'global'));
  const ask=on(b,'choice');
  balance(g,on(b,'question')*mix(.50,.83,on(b,'retrieval'))+.17*ask);
  anchor(g,'近处高清原字窗口 · Verbatim Sliding Window',224,364,29,
    on(b,'window')*before(b,'choice'),'left');
  anchor(g,'固定尺寸递推状态 · Fixed-Size SSM State',1682,360,30,fixed,'right');
  anchor(g,'大海捞针谁更占优？ · Needle Retrieval Tradeoff?',960,758,33,ask);
  // The shared compositor holds this exact pose and owns the 180-frame timer at y=831.
}

function verdict(g:Stage,x:number,y:number,text:string,yes:boolean,a:number){
  const inkColor=yes?P.green:P.coral;
  if(yes)
    g.path([[x-9,y],[x-2,y+8],[x+13,y-10]],inkColor,3.3,a,true);
  else{
    g.line([x-8,y-8,x+8,y+8],inkColor,3,a);
    g.line([x-8,y+8,x+8,y-8],inkColor,3,a);
  }
  ink(g,text,x+44,y,28,a,P.white,'left');
}
export function needleAndState(g:Stage,b:Clock){
  documentStream(g,words.length-slots,1);
  localBuffer(g,words.length-slots,1);
  register(g,1,1);
  const exact=on(b,'exact'),edge=on(b,'forgets'),summary=on(b,'summary'),loss=on(b,'loses');
  const heading=ease((b.frame-25)/20);
  ink(g,'Sliding window',236,365,34,heading,P.white,'left');
  ink(g,'Linear attention / SSM',1684,359,34,heading,P.white,'right');
  g.line([1203,535,1636,535],P.purple,2.1,before(b,'both')+on(b,'linear')*before(b,'summary'));
  const audit=on(b,'both');
  glass(g,[228,541,623,117],P.blue,audit);
  glass(g,[1064,541,617,117],P.purple,audit);
  ink(g,'min(S, w) token slots',539,599,31,audit*before(b,'exact'));
  ink(g,'hₜ = F(hₜ₋₁, xₜ)',1372,599,33,audit*before(b,'summary'));
  verdict(g,256,572,'Exact local detail',true,exact);
  verdict(g,256,632,'Zero memory past w',false,edge);
  verdict(g,1098,572,'Global summary',true,summary);
  verdict(g,1098,632,'Compression can drop the needle',false,loss);
  // The read-back strip exposes which original addresses can still be retrieved.
  const addresses=on(b,'slices');
  for(let j=0;j<words.length;j++){
    const box:[number,number,number,number]=[237+j*51.5,687,41,20];
    g.rect(box,P.axis,1.3,addresses,true);
    if(j>=words.length-slots)tile(g,box,P.cyan,addresses);
  }
  const localCue=on(b,'edge'), drop=on(b,'needle');
  const read=span(b,'exact','recall');
  g.line([mix(237,849,read),436,mix(237,849,read),425],P.lightCyan,2,Math.sin(Math.PI*read));
  const compress=on(b,'compress')*before(b,'loses');
  g.line([1199,533,1639,533],P.purple,2,compress*mix(.55,1,on(b,'fixed')));
  bracket(g,docX+needle*pitch,docX+needle*pitch+cell,207,-8,P.coral,localCue);
  bead(g,docX+needle*pitch+cell-13,190,5,P.coral,drop);
  anchor(g,'两派各守不同记忆 · No Free Lunch Tradeoff',1684,128,31,
    on(b,'both')*before(b,'learn'),'right');
  anchor(g,'压缩状态难保精准捞针 · Compression Risks Needle',1674,695,28,loss,'right');
  const learn=on(b,'learn',24),remember=on(b,'remember'),forget=on(b,'forget');
  ink(g,'Mamba',1020,762,26,on(b,'mamba')*before(b,'delta'),P.white,'left');
  ink(g,'Mamba / DeltaNet',1020,762,26,on(b,'delta')*before(b,'learn'),P.white,'left');
  ink(g,'Fixed shift',238,745,25,learn,P.lightCyan,'left');
  for(let i=0;i<4;i++){
    const xx=421+i*85;
    tile(g,[xx,735,38,21],P.cyan,learn);
    g.line([xx+42,746,xx+75,746],P.lightCyan,1.6,learn,true);
  }
  ink(g,'Learned gates',1020,762,26,learn,P.purple,'left');
  for(const [i,col,active] of [[0,P.green,remember],[1,P.coral,forget]] as const){
    const y=754+i*35,gate=1488;
    g.line([1240,y,gate-13,y],P.purple,2.1,learn);
    g.line([gate-10,y-10,gate+10,y+10],col,2.8,active);
    const gain=i?1-forget*.85:mix(.22,1,remember);
    g.line([gate+16,y,1658,y],col,2.6,learn*gain,true,true);
    pulse(g,[[1240,y],[1471,y]],active,col,learn);
  }
  anchor(g,'动态门控潜力更大 · Mamba / DeltaNet Room',1684,844,29,on(b,'room'),'right');
}
