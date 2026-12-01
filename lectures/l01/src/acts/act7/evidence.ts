import {mix} from '../../stage';
import {fruit,sum,greeting,phrase,raw,visible} from '../../data/specimens';
import {P,Clock,Stage,left,right,inks,hit,ramp,term,mono,formula,rule,brace,chip} from './instruments';

const giant='.DefaultCellStyle';
const samples=[
  {s:raw(fruit),ids:fruit.map(x=>x[1]),weights:[2,3,5]},
  {s:giant,ids:[98518],weights:[17]},
  {s:raw(sum),ids:sum.map(x=>x[1]),weights:[3,2,2,2,2,2,2]},
  {s:'    for',ids:[220,220,220,220],weights:[1,1,1,1]},
  {s:'Thank you / 谢谢',ids:[...greeting.en,...greeting.zh],weights:[2,2,1,1,1,1,1,1]},
  {s:raw(phrase),ids:phrase.map(x=>x[1]),weights:[3,6,5]},
];

// Every item stays at its address as the slit passes. The slash in the fifth
// row separates two encodings; the little bracket selects just Python's indent.
export function evidence(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,board=hit(b,'board',80),scan=ramp(f,c.xray,Math.max(1,c.focus-c.xray));
  const x0=left+18,x1=905,x2=right,step=31;
  term(g,'字符标尺 · Characters',x0,104,42);
  term(g,'词元编号 · Token IDs',x1,104,42,P.lightCyan);
  samples.forEach(({s,ids,weights},j)=>{
    const y=202+j*105,appear=.25+.75*ramp(f,c.open+j*8,45);
    const character=hit(b,'characters'),atom=hit(b,'atoms');
    const emphasis=appear*(1-.20*atom);
    const chars=[...s],base=j===3?x0+1:x0;
    chars.forEach((ch,i)=>{
      const col=j===3&&i<4?P.gold:j===4&&ch==='/'?P.lightCyan:P.white;
      mono(g,ch===' '?'␣':ch,base+(i+.5)*step,y,ch==='谢'?28:34,emphasis,col);
      if(character>.01)g.line([base+i*step+4,y+20,base+(i+1)*step-4,y+20],P.gold,1.5,character*(1-atom)*.68);
    });
    rule(g,base,y+33,chars.length,step,appear);
    if(j===1)mono(g,'cl100k_base',base+chars.length*step,y+57,20,.74*board,P.orange,'right');
    if(j===3)brace(g,base+2,y+40,4*step-4,P.gold,board);
    // Before the X ray the rack is a quiet outline, not a preview of the answers.
    let xx=x1;const gutter=j===4?22:0,unit=(x2-x1-gutter)/weights.reduce((a,z)=>a+z,0);
    ids.forEach((n,i)=>{
      if(j===4&&i===2)xx+=gutter;
      const w=weights[i]*unit, lit=ramp(scan,(xx-x1)/(x2-x1)*.85,.14);
      const ink=j===1?P.orange:j===4&&i>=2?P.gold:inks[i%3];
      g.rect([xx+3,y-25,w-6,54],ink,1.6,(.16+.06*board)*(1-lit)*appear,true);
      chip(g,[xx+3,y-25,w-6,54],String(n),ink,lit*appear,Math.min(32,w<85?23:30));xx+=w;
    });
    if(scan>0&&scan<1){
      const x=mix(x1-12,x2+10,scan);g.line([x,y-43,x,y-29],P.gold,3,1);
      g.line([x,y+34,x,y+48],P.gold,3,1);
    }
  });
  if(scan>0&&scan<1){
    const x=mix(x1-12,x2+10,scan);
    g.path([[x-9,149],[x,160],[x+9,149]],P.gold,3,1);
  }
  // Foot of the bench: the previous act's four instruments hand back one
  // actual byte, one merge, one regex span and one embedding address.
  const early=1-ramp(f,c.board,35);
  const key=f<c.merge?0:f<c.regex?1:f<c.embed?2:3;
  const stamp=['UTF-8   谢 : E8 B0 A2','st | raw | berry','ice | ␣cream | ␣shop','W[43453]'][key];
  mono(g,stamp,x1,826,32,early,P.lightCyan,'left');
  const a=hit(b,'atoms');brace(g,x1+4,789,x2-x1-8,P.gold,a);
  term(g,'模型原子 · Model Atoms',(x1+x2)/2,841,32,P.gold,a,'center');
}

export function spelling(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,late=hit(b,'giant',35),up=1-.79*late,low=.19+.81*late;
  const x=left,step=65,word=raw(fruit),rMarks=hit(b,'rs');
  term(g,'字母计数 · Letter Count',x,118,40,P.white,up);
  term(g,'GPT-2',x+1005,118,38,P.lightCyan,up);
  [...word].forEach((ch,i)=>{
    const xx=x+(i+.5)*step;mono(g,ch,xx,218,55,up,ch==='r'&&rMarks>.1?P.gold:P.white);
    if(ch==='r')g.line([xx-18,252,xx+18,252],P.gold,4,rMarks*up);
  });
  rule(g,x,265,10,step,up);
  let pos=x;
  fruit.forEach(([s,n],i)=>{
    const w=s.length*step;const a=(.20+.80*hit(b,'chunks',28))*up;
    chip(g,[pos+3,309,w-6,95],s,inks[i],a,39,n,a*hit(b,['st','raw','berry'][i],11));
    pos+=w;
  });
  formula(g,'r',x+958,224,52,P.gold,up*rMarks);
  formula(g,'0 + 1 + 2 = 3',x+1240,225,49,P.gold,up*rMarks);
  fruit.forEach(([s],i)=>{
    const count=[...s].filter(z=>z==='r').length,xx=x+1002+i*147;
    for(let k=0;k<count;k++)g.dot(xx+20*k,332,7,P.gold,up*rMarks,true);
    g.line([xx-18,363,xx+48,363],inks[i],3,up*(.19+.81*rMarks),false,true);
  });
  // The same seventeen addresses first make one dictionary entry, then become
  // seventeen separately manipulable characters. Pairwise swaps use a two-lane
  // mirrored route while the output glyphs stay on their own registers.
  const y=562,pitch=55,w=giant.length*pitch,unpack=hit(b,'unpack',35),flip=hit(b,'flip',61);
  term(g,'超长词元 · Giant Token',x,470,39,P.orange,low*(1-ramp(unpack,0,.45)));
  term(g,'拆字反转 · Unpack & Flip',x,470,39,P.green,ramp(unpack,.5,.5));
  term(g,'cl100k_base',right,470,31,P.white,low,'right');
  g.glass([x,y,w,86],P.orange,low*(1-unpack));g.rect([x,y,w,86],P.orange,2,.18*unpack,true);
  const count=hit(b,'count'),guess=hit(b,'guess'),truth=hit(b,'truth');
  const open=hit(b,'single'),bad=hit(b,'jumble',18)*(1-unpack);
  for(let i=0;i<giant.length;i++){
    const ch=giant[i],cx=x+(i+.5)*pitch;
    g.glass([cx-pitch/2+2,y+2,pitch-4,82],P.green,unpack);
    // The label is an accurately spaced specimen, not a scaled bitmap.
    mono(g,ch,cx,y+40,44,low);
    if(ch==='l')g.line([cx-12,y+71,cx+12,y+71],P.gold,3,count*low);
  }
  brace(g,x+2,y+94,w-4,P.orange,open*(1-unpack));
  formula(g,'98518',x+w/2,y+145,34,P.orange,open*(1-unpack));
  term(g,'GPT-4',x+w+75,y+1,30,P.white,low);
  formula(g,'3',x+w+116,y+79,69,P.coral,guess*(1-unpack));
  formula(g,'≠ 4',x+w+224,y+79,66,P.gold,truth*(1-unpack));
  // Show the failed ordering by fragmenting the source; the actual spoken
  // example does not quote a character-for-character model response.
  if(bad>0){
    const chunks=['Cell','Style','.','Default'];let off=0;
    for(const [i,s] of chunks.entries()){
      mono(g,s,x+w+65+off,y+167+(i%2)*13,25,bad,P.coral,'left');off+=(s.length+.45)*16;
    }
  }
  if(unpack>0){
    for(let i=0;i<giant.length;i++){
      const xx=x+(i+.5)*pitch,k=Math.min(i,16-i);
      const t=ramp(f,c.flip+k*3,25);
      // Keep the ink in its own cell. A marker, not the letter, travels along
      // the mirror arc, so adjacent letters cannot briefly spell a third word.
      mono(g,t<.5?giant[i]:giant[16-i],xx,790,38,unpack*Math.abs(2*t-1),P.green);
    }
    const mirror=hit(b,'flip',43);
    if(mirror>0&&mirror<1){
      const width=(giant.length-1)*pitch,a=Math.sin(Math.PI*mirror);
      for(const sign of [-1,1]){
        const t=mirror,xx=x+w/2+sign*(.5-t)*width,yy=726-sign*24*Math.sin(Math.PI*t);
        g.dot(xx,yy,6,P.gold,a);
      }
      g.line([x+pitch/2,726,x+w-pitch/2,726],P.green,1.5,.48*a,false,true,true);
    }
    g.line([x,843,x+w,843],P.green,2.4,unpack,false,true);
    formula(g,'17 → 17',right-110,778,39,P.green,flip);
  }
}

export function arithmetic(g:Stage,b:Clock){
  const c=b.row.cues,f=b.frame, x=left,places=[x+138,x+265,x+392];
  term(g,'数位对齐 · Place Value',x,128,40);
  const add=[hit(b,'hundreds'),hit(b,'tens'),hit(b,'ones')];
  for(const [j,cx] of places.entries()){
    const h=add[j];
    for(const [y,z] of [[196,245],[332,351],[433,448],[458,484],[564,586]])
      g.line([cx,y,cx,z],P.gold,1.6,.24+.64*h,false,true,true);
    // Grid lines stop at the ink; opaque backgrounds are never needed.
    ['127','677','804'].forEach((s,r)=>{
      const yy=[291,393,524][r];
      if(r<2||h)g.text(s[j],cx,yy,71,'number',{font:'mono',a:r<2?1:h,color:r<2?P.white:P.gold});
    });
    if(j<2)formula(g,'1',cx+30,216,32,P.gold,add[j+1]);
  }
  mono(g,'+',x+38,392,56);g.line([x+15,453,x+449,453],P.white,2,1,false,true);
  const rx=x+687;
  term(g,'错位切分 · BPE',rx,128,40,P.lightCyan);
  term(g,'GPT-2',right,128,30,P.white,1,'right');
  const rawA=.22+.78*hit(b,'bpe');let xx=rx;
  [sum[0],sum[2],sum[3]].forEach(([s,n],i)=>{
    if(i===1)xx+=66;
    const w=[192,134,159][i];chip(g,[xx,207,w,99],visible(s),[P.cyan,P.orange,P.purple][i],rawA,41,n);xx+=w+8;
  });
  formula(g,'+',rx+228,254,41,P.white,rawA);
  const trial=hit(b,'four'),tt=b.frame<c.pair?0:b.frame<c.oneThree?1:b.frame<c.whole?2:3;
  term(g,tt===1?'GPT-2 · 1277':'不同词表 · BPE Cuts',rx,386,31,P.white,.24+.76*trial);
  formula(g,'≠',x+550,400,80,P.coral,hit(b,'bpe'));
  const splits=tt===1?[2,2]:tt===2?[1,3]:[4];
  const digits='1277',q=131,top=435,opacity=.22+.78*trial;
  let start=0;
  for(const [j,num] of splits.entries()){
    const col=tt===1?[P.cyan,P.purple][j]:tt===2?[P.orange,P.lightCyan][j]:P.purple;
    if(tt>0)g.glass([rx+start*q+3,top,num*q-6,86],col,opacity);
    else g.rect([rx+3,top,4*q-6,86],P.axis,1.7,opacity,true);
    start+=num;
  }
  [...digits].forEach((ch,i)=>mono(g,ch,rx+(i+.5)*q,top+43,49,opacity));
  const cut=hit(b,'llama',28),cap=hit(b,'gpt4',28);
  const rail=(z:number,widths:number[],ink:string,a:number)=>{
    let at=0;
    for(const n of widths){
      const w=n*91;chip(g,[z+at*91+3,706,w-6,79],digits.slice(at,at+n),ink,a,43);at+=n;
    }
  };
  term(g,'逐位 · Llama 2',x,644,34,P.green,.21+.79*cut);
  term(g,'1–3 位 · GPT-4',rx,644,34,P.gold,.21+.79*cap);
  rail(x,[1,1,1,1],P.green,.21+.79*cut);rail(rx,[3,1],P.gold,.21+.79*cap);
  if(cut>0&&cut<1||cap>0&&cap<1){
    const k=cap>0?cap:cut,xx=(cap>0?rx:x)+(cap>0?3:1)*91;
    g.path([[xx-8,680+10*k],[xx,690+10*k],[xx+8,680+10*k]],P.gold,3,Math.sin(Math.PI*k));
  }
}
