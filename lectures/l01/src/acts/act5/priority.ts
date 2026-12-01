import {atoms,merge,type Rule,type Token} from '../../data/bpe';
import {Stage,Clock,P,title,mono,math,chip,brace,tapeAt,tick,cross,ease,clamp,mix,motion,between,
  trainHistory,byteRules,late,idOf,inkOf} from './bench';

// https://openaipublic.blob.core.windows.net/gpt-2/encodings/main/vocab.bpe
// Actual zero-based GPT-2 rows. Keep this table
// distinct from the *classroom* th→256 model used in the following shot.
// ␣ is the displayed ASCII space (Ġ in GPT-2's reversible byte alphabet).
const rows=[
  [0,'␣','t'],[2,'h','e'],[6,'␣t','he'],[38,'␣t','h'],[144,'t','h'],[49999,'␣g','azed'],
] as const;
const hues=[P.lightCyan,P.magenta,P.green,P.lightCyan,P.purple,P.cyan];
const ys=[276,351,426,501,576,720];
function mergeTable(g:Stage,focus:number|undefined,size:number,material=1,scan?:number){
  const x=1164,w=548;
  title(g,'合并表 · Merge Table',x,134,35);
  mono(g,'GPT-2',x+w,138,23,P.lightCyan,1,'right');
  mono(g,'rank',x+28,211,23,P.white,material,'left');
  mono(g,'pair',x+252,211,23,P.white,material);
  mono(g,'ID',x+w-65,211,23,P.white,material);
  rows.forEach(([rank,left,right],i)=>{
    const selected=rank===focus,a=material*(focus===undefined||selected?1:.18),col=selected?P.gold:hues[i];
    const y=ys[i];
    g.glass([x,y-30,w,60],col,a);
    mono(g,rank,x+25,y,28,P.white,a,'left');
    mono(g,left+' + '+right,x+257,y,27,P.white,a);
    mono(g,rank+256,x+w-64,y,28,P.white,a);
  });
  mono(g,'⋮',x+45,648,28,P.gloss,material);
  math(g,'50,000',x+w-8,796,38,P.gold,size,'right');
  if(scan!==undefined){
    g.line([x-15,scan,x-15,scan+28],P.gold,5,1,true);
    g.line([x-9,scan+14,x+2,scan+14],P.gold,3);
  }
}

const xQ=237,qPitch=150,qY=367;
function fork(g:Stage,pairs:number,q:number,active:number,input:number){
  title(g,'输入 · Input',xQ,145,32,P.white,input);
  mono(g,'␣the',xQ+245,145,40,P.lightCyan,input,'left');
  ['␣','t','h','e'].forEach((s,j)=>chip(g,s,xQ+j*qPitch,qY,qPitch-9,89,P.cyan,input,48));
  const edges=[
    {i:0,d:-22,y:qY-59,col:P.lightCyan},
    {i:1,d:15,y:qY+93,col:P.purple},
    {i:2,d:18,y:qY+59,col:P.magenta},
  ];
  const pulse=(i:number)=>.65+.35*(.5+.5*Math.cos(Math.PI*2*(active-i/3)));
  for(const [j,s] of edges.entries()){
    const a=pairs*pulse(j),x=xQ+s.i*qPitch+2,x2=x+2*qPitch-15;
    // The lower t+h bracket sits beneath h+e, clear of its outgoing stem.
    const inset=j===1?12:0,cx=(x+x2)/2,by=s.y+s.d;
    brace(g,x+inset,x2-inset,s.y,s.d,s.col,a);
    if(j===2){
      g.line([cx,by,cx,505],s.col,2.2,a,false,true);
      g.line([cx,505,875,505],s.col,2.2,a,true,true);
    }else{
      const to=j===0?246:607;
      g.path([[cx,by],[cx,to],[931,to]],s.col,2.2,a,true);
      g.line([931,to,931,j===0?419:565],s.col,2.2,a,true,true);
    }
  }
  math(g,'?',929,496,117,P.gold,q);
  title(g,'编码顺序 · Encode priority?',xQ,734,34,P.white,q);
}

export function orderQuestion(g:Stage,b:Clock){
  const table=motion(b,'table',22),candidate=motion(b,'pairs',28),question=motion(b,'ask',17);
  const a=.3+.7*motion(b,'input',26),c=b.row.cues;
  mergeTable(g,undefined,motion(b,'size'),.50+.5*table);
  fork(g,candidate,question,clamp((b.frame-c.pairs)/(c.ask-c.pairs))*2,a);
  if(!question){
    const lock=motion(b,'freeze');
    math(g,lock?'training  →  inference':'training',xQ,735,44,P.lightCyan,1,'left');
  }
  // The signed WAV contains 24 quiet frames after the question, not 270.
  // Give the eye a 270-frame decision arc without adding silence or frames.
  g.countdown(b.frame,{kind:'prediction',start:c.decision,frames:270},832);
}

const toRule=([rank,left,right]:typeof rows[number]):Rule=>({left,right,name:left+right,id:rank+256});
const liveRules=rows.map(toRule);
function gptTape(tail:boolean){
  const seq=atoms('␣the');
  // Same prefix in both words. The second word ends in the three UTF-8
  // bytes of 谢, none of whose current neighbors has a later GPT-2 merge.
  if(tail)for(const [i,s] of ['E8','B0','A2'].entries())seq.push({symbol:s,lo:4+i,hi:5+i});
  const hist=[seq],ranks:number[]=[];
  for(;;){
    const curr=hist.at(-1)!;
    const best=liveRules.find(r=>curr.some((t,i)=>t.symbol===r.left&&curr[i+1]?.symbol===r.right));
    if(!best)break;
    ranks.push(best.id-256);hist.push(merge(curr,best));
  }
  return {hist,ranks};
}
const windows=[gptTape(false),gptTape(true)];
export function minRank(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,change=motion(b,'history',27);
  if(change<1){
    mergeTable(g,undefined,1);
    const i=g.items.length;fork(g,1,1,.5,1);
    for(const m of g.items.slice(i))m.a*=1-change;
    return;
  }
  const keys=['lowest','minimum','replace'],n=keys.filter(k=>f>=c[k]).length;
  const end=motion(b,'stop',12),inf=motion(b,'infinity',15),p=n?motion(b,keys[n-1],23):0;
  const next=windows[0].ranks[Math.max(0,n-1)];
  const scan=(f<c.lowest?between(b,'inspect','lowest'):0);
  const scanY=n?mix(217,ys[rows.findIndex(r=>r[0]===next)]-14,motion(b,keys[n-1],13)):217+48*scan;
  mergeTable(g,n&&!end?next:undefined,1,1-.66*end,end?undefined:scanY);
  title(g,'最小秩优先 · Lowest rank first',222,145,36);
  const x=229,pitch=108,tones=(s:string)=>s==='␣t'||s==='he'||s==='␣the'?P.green:s.length===2?P.blue:P.cyan;
  windows.forEach(({hist},row)=>{
    const y=318+row*232;
    mono(g,row?'␣the谢':'␣the',x,y-76,27,P.lightCyan,1,'left');
    tapeAt(g,hist,n,p,{x,y,pitch,h:75,size:31,ink:tones});
    const on=motion(b,'inspect',26),rank=n?next:0,choice=liveRules.find(r=>r.id-256===rank)!;
    const from=hist[n? n-1:0],ix=from.findIndex((t,i)=>t.symbol===choice.left&&from[i+1]?.symbol===choice.right);
    if(ix>=0)brace(g,x+ix*pitch+2,x+(ix+2)*pitch-8,y-47,-15,P.gold,on*(n?1-p:1));
    if(n)hist[n].forEach((t,j)=>{
      const rule=liveRules.find(r=>r.name===t.symbol);
      if(rule)mono(g,'ID '+rule.id,x+(j+.5)*pitch-2,y+77,23,P.green,p);
    });
  });
  if(inf){
    const seq=windows[1].hist[n],i=seq.findIndex(t=>t.symbol==='E8');
    const xx=x+i*pitch+4;
    brace(g,xx,xx+2*pitch-13,599,16,P.gloss,inf);
    math(g,'∞',xx+pitch-5,650,43,P.gloss,inf);
  }
  if(!end)mono(g,'min(rank(pair))',x,756,35,P.gold,motion(b,'minimum',16),'left');
  else{
    title(g,'无可合对 · No eligible pair',x,756,32,P.white,end);
    tick(g,747,756,12,P.green,end);
  }
}

const testPrefix='the ',correct=trainHistory(testPrefix),incorrect=trainHistory(testPrefix,[late,byteRules[0]]);
const testString=testPrefix+'e '.repeat(10);
const pairCount=(s:string)=>[...testString].filter((_,i)=>testString.startsWith(s,i)).length;
function readout(g:Stage,seq:Token[][],n:number,p:number,y:number){
  tapeAt(g,seq,n,p,{x:604,y,pitch:112,h:68,size:30,show:t=>String(idOf(t.symbol)),ink:inkOf});
}
export function counterexample(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,rules=['th','the','space'];
  title(g,'课堂合并表 · train_bpe',205,135,33);
  const suffix=motion(b,'tail',21);
  mono(g,'[116, 104, 101, 32]',205,247,39,P.white,1,'left');
  mono(g,'+  [101, 32] × 10',770,247,36,P.orange,suffix,'left');
  mono(g,'t     h     e     ␣',205,309,27,P.lightCyan,1,'left');
  const k=rules.filter(s=>f>=c[s]).length,p=k?motion(b,rules[k-1],24):0;
  title(g,'最小秩 · Min rank',205,414,29,P.green);
  title(g,'新句频次 · Frequency',205,655,29,P.orange);
  readout(g,correct,k,p,414);
  const bad=f>=c.stolen?2:f>=c.wrong?1:0,bp=bad?motion(b,bad===2?'stolen':'wrong',26):0;
  readout(g,incorrect,bad,bp,655);
  const lateOn=motion(b,'late');
  if(suffix){
    const a=.3+.7*motion(b,'wrong',17);
    mono(g,'e␣ : '+pairCount('e '),211,729,27,P.orange,a,'left');
    mono(g,'th : '+pairCount('th'),408,729,27,P.lightCyan,a,'left');
  }
  const cx=[1195,1417,1639], col=[P.lightCyan,P.green,P.gold];
  const names=['th','the','the␣'];
  const dep=motion(b,'chain',24);
  for(let i=0;i<3;i++){
    const on=(i<k?1:.18)*(.6+.4*dep);
    chip(g,256+i,cx[i]-74,413,148,76,col[i],on,40);
    mono(g,names[i],cx[i],490,27,P.white,on);
    if(i<2){
      g.path([[cx[i],363],[cx[i],323],[cx[i+1],323],[cx[i+1],350]],P.green,2.8,i+1<k?1:.22,true);
      g.line([cx[i+1],342,cx[i+1],362],P.green,2.8,i+1<k?1:.22,true);
    }
  }
  const broken=motion(b,'broken',14);
  if(lateOn){
    chip(g,300,cx[0]-74,655,148,76,P.orange,lateOn,39);
    mono(g,'e␣',cx[0],732,29,P.orange,lateOn);
    for(let i=1;i<3;i++){
      const lx=cx[i-1],rx=cx[i],mid=(lx+rx)/2,by=563;
      g.path([[lx,602],[lx,by],[mid-14*broken,by]],P.gold,2,lateOn,true,true);
      g.path([[mid+14*broken,by],[rx,by],[rx,601]],P.gold,2,lateOn,true,true);
      if(broken)cross(g,mid,by,8,broken);
      g.rect([cx[i]-74,617,148,76],P.gold,2.2,.48+.48*broken,true,true);
      mono(g,256+i,cx[i],655,38,P.gold,.53);
      if(broken)cross(g,cx[i],731,13,broken);
    }
  }
  const complete=motion(b,'mismatch',21);
  if(complete){
    const ok=correct[3].map(t=>idOf(t.symbol)).join(', '),wrong=incorrect[2].map(t=>idOf(t.symbol)).join(', ');
    mono(g,'['+ok+'] + [300] × 10',605,498,24,P.green,complete,'left');
    mono(g,'['+wrong+'] + [300] × 10',605,755,24,P.coral,complete,'left');
  }
}
