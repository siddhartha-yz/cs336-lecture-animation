import {Stage,Clock,P,title,mono,math,chip,brace,tapeAt,bank,ease,mix,clamp,motion,between,
  study,training,fresh,unseen,ids,bytesOf,idOf,inkOf,view,tick} from './bench';

// Excerpts from Stanford CS336, lecture_01.py (spring 2025). Original line
// numbers survive the edit; long lines wrap within their Python delimiters.
type SourceLine=[number|string,string,string];
const train:SourceLine[]=[
  [724,'indices = list(map(int, string.encode("utf-8")))','encode'],
  [726,'vocab: dict[int, bytes] = {','base'],
  ['','    x: bytes([x]) for x in range(256)}','base'],
  [728,'for i in range(num_merges):','round'],
  [730,'    counts = defaultdict(int)','round'],
  [731,'    for index1, index2 in zip(indices, indices[1:]):','zip'],
  [732,'        counts[(index1, index2)] += 1','count'],
  [735,'    pair = max(counts, key=counts.get)','max'],
  [736,'    index1, index2 = pair','max'],
  [739,'    new_index = 256 + i','mint'],
  [741,'    vocab[new_index] = vocab[index1] + vocab[index2]','concat'],
  [742,'    indices = merge(indices, pair, new_index)','scan'],
];
const merge:SourceLine[]=[
  [535,'new_indices = []','scan'],[536,'i = 0','scan'],
  [537,'while i < len(indices):','scan'],
  [538,'    if (i + 1 < len(indices) and','scan'],
  ['','        indices[i] == pair[0] and','scan'],
  ['','        indices[i + 1] == pair[1]):','scan'],
  [539,'        new_indices.append(new_index)','append'],
  [540,'        i += 2','step'],
  [541,'    else:','other'],[542,'        new_indices.append(indices[i])','other'],
  [543,'        i += 1','other'],[544,'return new_indices','other'],
];
const timings=['encode','base','round','zip','count','max','mint','concat','scan','step'];

export function codeWalk(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  // Append the matched pair's ID just before the locked two-step beat.
  const appendFrames=8,appendStart=c.step-appendFrames;
  const active=f>=appendStart&&f<c.step?'append':timings.filter(k=>f>=c[k]).at(-1)??'encode';
  const turn=motion(b,'scan',14),lite=turn<.5?1-turn*2:(turn-.5)*2;
  const source=turn<.5?train:merge,fn=turn<.5?'train_bpe':'merge';
  g.paper([195,139,930,638]);
  mono(g,'lecture_01.py',230,179,25,P.bg,.84,'left');
  math(g,fn,1084,179,32,P.bg,lite,'right');
  g.line([227,213,1091,213],P.axis,1.1);
  source.forEach(([num,s,key],i)=>{
    const y=255+i*38,hot=key===active,on=hot?1:.67;
    if(hot)g.line([221,y-12,221,y+12],P.bg,4,lite);
    mono(g,num,272,y,20,P.bg,.66*lite,'right');
    mono(g,s,288,y,23,P.bg,on*lite,'left');
  });
  g.text('Liang, CS336, 2025',1090,745,20,'source',{font:'serif',align:'right',color:P.bg});
  const x=1185, pitch=120,xx=(j:number)=>x+j*pitch;
  const zoom=training[0].slice(0,4),asBytes=motion(b,'encode',24);
  title(g,f>=c.scan?'双步指针 · Pointer':'字节窗口 · Byte window',x,166,30);
  zoom.forEach((t,j)=>{
    mono(g,view(t.symbol),xx(j)+51,252,43,P.white);
    chip(g,t.symbol.charCodeAt(0),xx(j),347,103,68,P.cyan,.3+.7*asBytes,30);
  });
  const second=motion(b,'zip',28),seal=motion(b,'mint',19);
  if(f<c.round){
    title(g,'初始词表 · Base vocab',x,481,28,P.lightCyan);
    bank(g,x,536,456,163,.4+.6*motion(b,'base'),[116,104,101,32]);
    mono(g,0,x,738,25,P.white,1,'left');mono(g,255,x+456,738,25,P.white,1,'right');
  }else if(f<c.scan){
    const winner=motion(b,'max',16),rowY=483,show=motion(b,'round',24);
    mono(g,'indices[1:]',x,416,24,P.lightCyan,show,'left');
    zoom.forEach((_,j)=>{
      const val=study.charCodeAt(j+1),dx=mix(15,0,second);
      chip(g,val,xx(j)+dx,rowY,103,65,P.cyan,show*(.3+.7*second),30);
      g.line([xx(j)+51,386,xx(j)+51,397],P.lightCyan,2,second);
    });
    const move=between(b,'zip','max'),slot=Math.min(2,Math.floor(move*3));
    const selected=f>=c.max?0:slot;
    g.rect([xx(selected)-7,307,118,77],P.gold,3,second,true);
    g.rect([xx(selected)-7,444,118,78],P.gold,3,second,true);
    if(f<c.mint){
      mono(g,'(116, 104)',x,611,39,P.gold,winner,'left');
      math(g,'count = 2',x,680,41,P.white,winner,'left');
    }else{
      mono(g,'256 + i',x,595,35,P.gold,seal,'left');
      const join=motion(b,'concat',24);
      mono(g,"b't' + b'h'",x,674,28,P.white,join,'left');
      g.line([1402,674,1450,674],P.green,2.6,join,true);
      chip(g,"b'th'",1469,674,174,65,P.green,join,32);
    }
  }else{
    const p=motion(b,'step',25),i=2*p,xx0=xx(0)+51,px=xx0+pitch*i;
    brace(g,xx0,xx(2)+51,446,16,P.gold,.7*p);
    g.line([px,436,px,389],P.gold,3.3,1,true,true);
    mono(g,p===0?'i = 0':p===1?'i = 2':'i += 2',px,501,30,P.gold);
    mono(g,'new_indices',x,603,27,P.lightCyan,turn,'left');
    chip(g,256,x,691,178,76,P.green,ease((f-appendStart)/appendFrames),40);
  }
}

function dictionary(g:Stage,b:Clock){
  const x=1317,w=395;
  title(g,'字节词表 · Vocabulary',x,139,29);
  bank(g,x,549,w,175,.49,[116,104,101,32]);
  mono(g,'0',x,761,25,P.lightCyan,1,'left');
  mono(g,'255',x+w,761,25,P.lightCyan,1,'right');
  const keys=['th','the','space'], names=['th','the','the '];
  keys.forEach((k,i)=>{
    const cy=470-i*104,show=motion(b,k,24),ink=inkOf(names[i]);
    if(show){
      const yy=cy+12*(1-show);
      g.glass([x,yy-38,w,76],ink,show);
      mono(g,256+i,x+68,yy,38,P.white,show);
      g.line([x+144,yy-22,x+144,yy+22],ink,1.5,show);
      mono(g,view(names[i]),x+266,yy,37,P.white,show);
    }else g.line([x,cy+38,x+w,cy+38],P.axis,1.5,.42,false,true,true);
  });
}

export function byteBench(g:Stage,b:Clock){
  const x=204,pitch=54.5,f=b.frame,c=b.row.cues, keys=['th','the','space'];
  const stage=keys.filter(k=>f>=c[k]).length,finish=['len16','len14','len12'];
  const p=stage?between(b,keys[stage-1],finish[stage-1]):0;
  const n=stage&&p<1?training[stage-1].length:training[stage].length;
  title(g,'训练串 · Training text',x,139,31);
  mono(g,study,x,212,43,P.white,1,'left');
  // Fixed byte coordinates above a moving ruler measured in *tokens*.
  const lenOn=motion(b,'length',18);
  for(let j=0;j<18;j++)g.data([x+j*pitch,305,pitch-3,15],P.blue,.42+.45*lenOn);
  const len=(stage?mix(training[stage-1].length,training[stage].length,p):n)*pitch;
  g.line([x,345,x+len-3,345],P.gold,3,1,false,true);
  g.line([x+len-3,335,x+len-3,355],P.gold,2.8);
  math(g,String(n),x+len-4,273,38,P.gold,1,'right');
  tapeAt(g,training,stage,p,{x,y:433,pitch,h:73,size:24,show:t=>String(idOf(t.symbol)),gap:4});
  const kk=['pairTH','pairE','pairSpace'];
  const before=training[stage];
  if(stage<3){
    const focus=motion(b,kk[stage],16),r=['th','the','the '][stage];
    for(let j=0;j+1<before.length;j++)if(before[j].symbol+before[j+1].symbol===r)
      brace(g,x+j*pitch+2,x+(j+2)*pitch-6,478,12,inkOf(r),focus);
  }
  dictionary(g,b);
  const newA=motion(b,'newText',24),ratio=motion(b,'ratio',21);
  if(ratio)math(g,'18 / 12 = 1.5',1190,211,43,P.gold,ratio,'right');
  if(!newA){
    for(const [j,t] of training[stage].entries()){
      if(t.symbol.length>1)mono(g,view(t.symbol),x+(j+.5)*pitch-2,521,21,inkOf(t.symbol),p);
    }
    if(ratio){
      mono(g,'18 bytes',x,644,27,P.white,ratio,'left');
      mono(g,'12 tokens',x,725,27,P.white,ratio,'left');
      for(let i=0;i<18;i++)g.data([x+207+i*38,632,35,24],P.lightCyan,ratio);
      for(let i=0;i<12;i++)g.data([x+207+i*38,713,35,24],P.gold,ratio);
    }else{
      const base=motion(b,'length',25);
      title(g,'序列长度 · Length',x,624,30,P.white,base);
      math(g,'18  →  '+n,x,710,64,P.lightCyan,base,'left');
    }
  }else{
    title(g,'新句 · Unseen text',x,558,28,P.white,newA);
    mono(g,unseen,x+335,558,30,P.white,newA,'left');
    const p=motion(b,'encodeNew',37);
    tapeAt(g,[fresh[0],fresh[3]],p?1:0,p,{x,y:645,pitch:52,h:62,size:23,show:t=>String(idOf(t.symbol)),a:newA});
    math(g,'19 → '+(p>.68?'16':'19'),x,756,45,P.gold,newA,'left');
    const ok=motion(b,'decode',23);
    const roundtrip=new TextDecoder().decode(Uint8Array.from(ids.flatMap(bytesOf)));
    mono(g,roundtrip,x+304,756,30,P.white,ok,'left');
    if(roundtrip===unseen)tick(g,1007,756,13,P.green,ok);
  }
}
