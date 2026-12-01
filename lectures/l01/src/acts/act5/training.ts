import {rounds,rawText,countPairs,alphabet} from '../../data/bpe';
import {Stage,Clock,P,title,mono,math,chip,brace,tape,tapeAt,bank,ease,mix,clamp,motion,between} from './bench';

const base=rounds[0], freq=[...countPairs(base).keys()];
const handInk=(s:string):string=>s==='X'?P.gold:s==='Y'?P.green:s==='Z'?P.lightCyan:P.cyan;

export function idea(g:Stage,b:Clock){
  const c=b.row.cues,f=b.frame, x=200, pitch=93,y=302;
  const name=motion(b,'bpe'),count=motion(b,'count',15),winner=motion(b,'winner',12),allocate=motion(b,'mint',19),mint=motion(b,'winner',19);
  const replace=motion(b,'replace',42);
  title(g,name?'字节对编码 · Byte Pair Encoding (BPE)':'原始字节 · Raw bytes',x,131,43,name?P.gold:P.white);
  if(!name||f<c.grow){
    const unknown=motion(b,'unknown',16)*(1-motion(b,'grow',20));
    mono(g,'<UNK>',1484,198,41,P.coral,unknown);
    g.line([1406,218,1556,178],P.coral,3,unknown);
  }
  g.line([x,220,x+11*pitch-6,220],P.axis,1.5,1,false,true);
  base.forEach((t,i)=>{
    const xx=x+(i+.5)*pitch-3;
    mono(g,t.symbol.charCodeAt(0),xx,194,24,P.lightCyan,.8);
    g.line([xx,216,xx,228],P.axis,2);
  });
  tape(g,base,rounds[1],replace,{x,y,pitch,h:78,size:43,ink:s=>s==='Z'?P.green:P.cyan,show:t=>t.symbol==='Z'?'aa':t.symbol});
  const length=motion(b,'length',24)*(1-motion(b,'grow',23)),hint=name*(1-motion(b,'grow',22));
  if(length){
    brace(g,x,x+11*pitch-6,357,16,P.lightCyan,length);
    math(g,'L = 11',x+10*pitch,415,29,P.lightCyan,length);
  }
  if(hint)g.rect([x-4,y-47,2*pitch+1,94],P.gold,3.3,hint,true);
  const scan=clamp((f-c.count)/(c.mint-c.count))*10, ix=Math.min(9,Math.floor(scan)), frac=scan-Math.floor(scan);
  const scanX=x+pitch*(ix+(ix<9?ease((frac-.58)/.42):0));
  g.rect([scanX-4,y-47,2*pitch+1,94],P.gold,3.5,count*(1-winner),true);
  for(const t of rounds[1].filter(t=>t.symbol==='Z')){
    brace(g,x+t.lo*pitch+1,x+t.hi*pitch-7,359,15,P.gold,winner*(1-replace));
  }
  const baseY=741,barX=x+12,step=151;
  const phase=motion(b,'grow',26);
  title(g,winner?'最高频对 · Most frequent pair':'相邻对 · Pair counts',x,482,30,winner?P.gold:P.white,.62+.38*phase);
  const n0=countPairs(base,Math.min(10,Math.floor(scan)));
  const hot=ix<10?base[ix].symbol+base[ix+1].symbol:'';
  for(const [i,key] of freq.entries()){
    const xx=barX+i*step,hit=key===hot&&scan<10, level=(n0.get(key)??0)+(hit?ease((frac-.08)/.42):0);
    const n=(n0.get(key)??0)+Number(hit&&frac>.38),a=key==='aa'?1:1-.82*winner;
    g.line([xx,baseY,xx+83,baseY],P.axis,2,1,false,true);
    if(level>0)g.data([xx+8,baseY-41*level,68,41*level],key==='aa'&&winner?P.gold:P.cyan,a);
    if(count)mono(g,n,xx+42,baseY-41*level-28,31,key==='aa'&&winner?P.gold:P.white,a*count);
    mono(g,key,xx+42,794,32,P.white,a*(.46+.54*phase));
  }
  title(g,phase?'自底向上 · Bottom-up vocab':'词表 · Vocabulary',1310,405,29,P.white);
  bank(g,1310,607,383,152,.44,[97,98,99,100]);
  mono(g,0,1311,791,24,P.lightCyan,1,'left');mono(g,255,1693,791,24,P.lightCyan,1,'right');
  const yy=mix(552,492,mint);
  if(mint){
    g.glass([1310,yy-41,383,82],P.green,mint);
    mono(g,256,1367,yy,34,P.white,mint);mono(g,'aa',1557,yy,42,P.white,mint);
    g.line([1427,yy-25,1427,yy+25],P.green,1.6,mint);
  }else g.rect([1310,451,383,82],P.green,1.7,phase*(.42+.58*allocate),true,true);
  const send=between(b,'winner','replace');
  if(send>0&&send<1){
    const y0=568,x0=barX+43;
    g.path([[x0,y0],[x0,540],[1258,540],[1258,492],[1298,492]],P.gold,1.8,mint,false);
    g.dot(mix(x0,1258,send),540,6,P.gold,mint);
  }
  if(f>=c.rare)brace(g,x+7*pitch+1,x+9*pitch-7,360,17,P.lightCyan,motion(b,'rare'));
}

// The original C listings and the OOV example, not a facsimile of a paper:
// Gage, listings 3–4: https://www.derczynski.com/papers/archive/BPE_Gage.pdf
// Sennrich et al., §3.2: https://aclanthology.org/P16-1162/
export function origins(g:Stage,b:Clock){
  const c=b.row.cues,f=b.frame, centers=[442,960,1478],years=['1994','2016','2019'],
    tones=[P.cyan,P.green,P.gold], starts=['gage','sennrich','radford'];
  const ticks=starts.map(k=>motion(b,k,26));
  const life=[1-.82*ticks[1],(.18+.82*ticks[1])*(1-.82*ticks[2]),.18+.82*ticks[2]];
  const axisY=662;
  g.line([209,axisY,1712,axisY],P.axis,2,1,true,true);
  const cursor=f<c.sennrich?mix(212,442,motion(b,'gage',36)):
    f<c.radford?mix(442,960,motion(b,'sennrich',36)):mix(960,1478,motion(b,'radford',36));
  g.line([208,axisY,cursor,axisY],f<c.sennrich?P.cyan:f<c.radford?P.green:P.gold,3.2,.94);
  centers.forEach((cx,i)=>{
    const a=life[i],col=tones[i];
    g.line([cx,548,cx,649],col,1.7,a,false,true);
    g.data([cx-6,axisY-6,12,12],col,a);
    math(g,years[i],cx,729,66,col,a);
    g.text(['Gage','Sennrich et al.','Radford et al.'][i],cx,794,27,'source',{font:'math',a});
    title(g,['数据压缩 · Compression','子词翻译 · Subwords','字节级 BPE · GPT-2'][i],cx,165,31,P.white,a,'center');
  });
  const ga=life[0],page=ga*(.25+.75*motion(b,'pages')),gx=212,gy=236;
  const snippets=[
    ['compress.c','buffer[w++]','  = code;','r++; size--;'],
    ['expand.c','stack[i++]','  = right[c];','stack[i++]','  = left[c];'],
  ];
  snippets.forEach(([file,...lines],i)=>{
    const xx=gx+i*240;
    g.rect([xx,gy,218,206],P.cyan,1.8,page,true);
    mono(g,file,xx+14,gy+28,23,P.lightCyan,page,'left');
    g.line([xx+12,gy+54,xx+204,gy+54],P.cyan,1,page*.75);
    lines.forEach((s,j)=>mono(g,s,xx+13,gy+80+32*j,21,P.white,page,'left'));
  });
  chip(g,'A B',279,510,137,65,P.cyan,ga,33);
  const sub=motion(b,'swap');
  g.line([427,510,489,510],P.cyan,2.8,ga*(.3+.7*sub),true,true);
  chip(g,'X',500,510,84,65,P.lightCyan,ga*(.26+.74*sub),38);
  const sa=life[1],split=motion(b,'split',32);
  mono(g,'lower',960,307,52,P.white,sa);
  brace(g,847,1073,355,21,P.green,sa);
  g.line([960,378,960,407],P.green,2,sa,true);
  chip(g,'low',817-12*split,465,142,77,P.green,sa,40);chip(g,'er·',964+12*split,465,137,77,P.green,sa,40);
  mono(g,'<UNK>',960,566,28,P.coral,sa);
  g.line([901,582,1018,550],P.coral,3,sa*split);
  const ra=life[2],raw=motion(b,'raw',18),bytes=new TextEncoder().encode('谢');
  g.text('谢',1478,265,65,'sample',{a:ra});
  bytes.forEach((n,j)=>{
    const xx=1322+j*106;chip(g,n.toString(16).toUpperCase(),xx,373,98,65,P.lightCyan,ra,32);
    g.line([xx+49,419,xx+49,458],P.gold,2,ra*raw,true);
    chip(g,[164,108,95][j],xx,509,98,68,P.gold,ra*(.24+.76*raw),30);
  });
}

export function trace(g:Stage,b:Clock){
  const times=['z','y','x'],intro=['first','second','third'],c=b.row.cues, f=b.frame;
  const x=204,pitch=76, ys=[223,384,545,706],n=times.filter(k=>f>=c[k]).length;
  title(g,'字母表 · Alphabet',x,133,34);
  mono(g,'{a, b, c, d}',677,134,30,P.lightCyan,motion(b,'alphabet'));
  const col=handInk;
  tape(g,base,base,1,{x,y:ys[0],pitch,h:66,size:35,ink:col,a:n?.22:1});
  const data=(i:number,a:number)=>{
    const len=i?motion(b,['nine','seven','lastFive'][i-1],8):1;
    const size=i?motion(b,['five','six','lastSeven'][i-1],8):motion(b,'alphabet',10);
    mono(g,'L = '+rounds[i].length,1080,ys[i]-16,26,P.white,a*len,'left');
    mono(g,'V = '+(alphabet.length+i),1080,ys[i]+20,26,P.lightCyan,a*size,'left');
  };
  data(0,n?.44:1);
  for(let j=0;j<3;j++){
    const s=rounds[j+1],prev=rounds[j],on=motion(b,intro[j],18),p=motion(b,times[j],28),a=(n>j+1?.38:1)*on;
    if(!on)continue;
    const name=['Z','Y','X'][j];
    const hits=s.filter(t=>t.symbol===name);
    for(const t of hits){
      const i=prev.findIndex(v=>v.lo===t.lo),a0=x+i*pitch+2;
      brace(g,a0,a0+2*pitch-11,ys[j]+40,13,col(name),a*(1-.53*p));
      // Connections occupy the gap between ribbons, never their type.
      const dst=x+(s.indexOf(t)+.5)*pitch;
      g.path([[a0+pitch-5,ys[j]+55],[a0+pitch-5,ys[j]+68],[dst,ys[j+1]-56],[dst,ys[j+1]-42]],col(name),2.2,a*p,true);
    }
    if(p||f>=c[times[j]]){
      tapeAt(g,rounds,j+1,p,{x,y:ys[j+1],pitch,h:66,size:35,ink:col,a});
      if(p>.8)data(j+1,a);
    }
  }
  const rx=1480,levels=[250,422,621];
  title(g,'合并树 · Merge tree',rx,133,34,P.white,1,'center');
  const tree=motion(b,'tree',29),shape=.18+.82*tree;
  const xs=[[rx],[rx-110,rx+110],[rx-160,rx-63,rx+63,rx+160]];
  const vals=[['X'],['Z','Y'],[...rawText.slice(0,4)]];
  for(let layer=0;layer<3;layer++)xs[layer].forEach((xx,j)=>{
    const symbol=vals[layer][j],on=layer===0?(n===3?1:.17):layer===1?(n>=j+1?1:.17):1;
    if(layer>0){
      const parent=xs[layer-1][Math.floor(j/2)],a=.21+.79*tree;
      g.line([parent,levels[layer-1]+43,xx,levels[layer]-42],col(vals[layer-1][Math.floor(j/2)]),2.5,a,false,true);
    }
    chip(g,on===1?symbol:'',xx-42,levels[layer],84,72,col(symbol),on*(.38+.62*shape),39);
  });
  if(tree)mono(g,'X = aaab',rx,744,39,P.gold,tree);
}
