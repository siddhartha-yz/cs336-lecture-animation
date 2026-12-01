import {mix} from '../../stage';
import {greeting} from '../../data/specimens';
import {P,Clock,Stage,left,right,hit,ramp,term,mono,formula,chip,brace} from './instruments';

const code=[
  'def fizzbuzz(n):',
  '    for i in range(1, n + 1):',
  '        if i % 15 == 0: yield "FizzBuzz"',
  '        elif i % 3 == 0: yield "Fizz"',
  '        elif i % 5 == 0: yield "Buzz"',
  '        else: yield i',
];
export function whitespace(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,indent=hit(b,'indent'),eight=hit(b,'eight',19);
  const xx=left+10,rx=1035,yy=205,dy=53,em=26,advance=em*0.602;
  term(g,'Python · FizzBuzz',xx,108,44);
  // Only the selected leading-space slice is encoded. In a whole source line,
  // the last space can bind to " for" / " if" in both tokenizer families.
  code.forEach((s,i)=>{
    const y=yy+i*dy,active=i===1?1-eight:i===2?eight:0,n=i===1?4:8;
    const focus=mix(1,.30+.70*active,indent);
    mono(g,s,xx,y,em,focus,P.white,'left');
    if(i===1||i===2){
      const lit=indent*active;
      for(let j=0;j<n;j++)g.path([[xx+advance*j+1,y+10],[xx+advance*j+1,y+14],[xx+advance*(j+1)-2,y+14],[xx+advance*(j+1)-2,y+10]],P.gold,1.8,lit);
      g.line([xx-18,y-14,xx-18,y+14],P.gold,3,lit,false,true);
    }
  });
  const old=hit(b,'gpt2'),isolated=hit(b,'single'),four=hit(b,'four'),gpt4=hit(b,'gpt4'),run=hit(b,'group',38);
  term(g,'切片 · line[:indent]',rx,108,34,P.gold);
  const pitch=79;
  term(g,'GPT-2',rx,196,32,P.coral);
  for(let j=0;j<8;j++){
    const activate=j<4?1:ramp(f,c.eight+3*(j-4),15);
    const a=(.20+.8*old)*activate;
    chip(g,[rx+j*pitch+2,238,pitch-4,86],'␣',P.coral,a,31,220,a*isolated);
  }
  brace(g,rx+2,333,4*pitch+4*pitch*eight-4,P.coral,four);
  term(g,'GPT-4',rx,405,32,P.green,.26+.74*gpt4);
  // On the lower rack the char positions do not move: only the internal walls go away.
  const compressed=(x:number,w:number,n:number,id:number)=>{
    const a=.20+.80*gpt4,dx=w/n;
    g.glass([x,446,w,71],P.green,a);
    for(let j=1;j<n;j++)g.line([x+j*dx,447,x+j*dx,515],P.green,2,a*(1-ramp(run,0,.50)));
    for(let j=0;j<n;j++)mono(g,'␣',x+(j+.5)*dx,481,28,a*(1-ramp(run,0,.45)));
    mono(g,'␣ × '+n,x+w/2,481,32,ramp(run,.55,.45));
    formula(g,String(id),x+w/2,555,31,P.green,run);
  };
  compressed(rx+2,202,4,257);compressed(rx+216,413,8,260);
  const mg=hit(b,'budget',29),b4=hit(b,'group',40);
  const x=left+268,w=right-x-8,h=24;
  term(g,'上下文 · Context',left,630,33);
  formula(g,'128 × line[:8]',right-5,630,31,P.white,1,'right');
  [['GPT-2',P.coral,mg],['GPT-4',P.green,b4/8]].forEach(([name,color,part],i)=>{
    const y=686+i*74,a=i?.24+.76*gpt4:.30+.7*old;
    term(g,String(name),left+8,y+h/2,33,String(color),a);
    g.rect([x,y,w,h],P.white,1.25,a*.8,true);
    if(Number(part)>0)g.data([x,y,w*Number(part),h],String(color),a);
    if(i&&b4)g.line([x+w/8+5,y+h/2,right-16,y+h/2],P.lightCyan,2,b4,true);
    if(i===0)formula(g,'1024',right-8,y-24,29,P.coral,mg,'right');
    else formula(g,'128',x+w/8,y+51,29,P.green,b4);
  });
}

export function fertility(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,x=left,xcol=left+21,rule=1216;
  const zh=hit(b,'chinese'),bytes=hit(b,'bytes'),en=hit(b,'thanks'),five=hit(b,'five'),fifteen=hit(b,'fifteen',35);
  const costs=hit(b,'range',34);
  term(g,'分词膨胀 · Fertility Tax',x,104,44);
  term(g,'词元开销 · Token Cost',rule+72,104,37,P.lightCyan);
  g.line([rule,159,rule,795],P.axis,1.5,1,false,true);
  mono(g,'Thank you',xcol,205,37,1,P.white,'left');
  greeting.en.forEach((n,j)=>chip(g,[xcol+304+j*114,171,109,67],String(n),P.cyan,.38+.62*en,30));
  mono(g,'谢谢',xcol,328,41,.45+.55*bytes,P.white,'left');
  const step=91,holes=xcol+304;
  greeting.zh.forEach((n,j)=>{
    const lit=.24+.53*ramp(f,c.bytes+j*5,20)+.23*zh;
    chip(g,[holes+j*step,298,step-5,63],String(n),P.gold,lit,31);
  });
  for(let i=0;i<2;i++){
    brace(g,holes+i*3*step+2,371,3*step-8,P.gold,bytes);
    mono(g,'谢',holes+(3*i+1.5)*step,411,30,bytes,P.gold);
  }
  // The lecture gives a measured total for the translated greeting, not its 15 literal IDs.
  // Length is drawn on one common ruler. No fictitious Korean token strings are printed.
  const ticks=(y:number,n:number,ink:string,t:number)=>{
    const dx=45;for(let j=0;j<n;j++)g.data([xcol+j*dx,y,dx-4,30],ink,.18+.82*ramp(t*(n+2),j,2));
    formula(g,String(n),xcol+n*dx+28,y+15,32,ink,.30+.70*t);
  };
  mono(g,'Hello how are you?',xcol,495,31,1,P.white,'left');
  ticks(531,5,P.cyan,five);
  term(g,'韩语译句 · Korean',xcol,622,30,P.white,.40+.60*hit(b,'korean'));
  ticks(661,15,P.orange,fifteen);
  const ratio=hit(b,'triple');brace(g,xcol+1,710,15*45-6,P.orange,ratio);
  formula(g,'15 / 5 = 3×',xcol+336,779,40,P.orange,ratio);
  const bx=rule+75,bw=right-bx;
  for(const [i,name] of ['上下文 · Context','解码 · Steps','费用 · API'].entries()){
    const y=231+i*163,fill=hit(b,['context','latency','cost'][i]);
    term(g,name,bx,y,32,P.white,.48+.52*costs);
    g.rect([bx,y+47,bw,25],P.axis,1.5,.65,true);
    g.data([bx,y+47,bw/4,25],P.lightCyan,.50);
    // Bracket the stated range, rather than inventing a measured point value per language.
    if(fill)g.data([bx+bw/4,y+47,bw/4*fill,25],P.coral,fill);
    for(let j=0;j<11;j++){
      const x=bx+bw/2+j*bw/22;
      g.line([x+2,y+67,x+12,y+52],P.coral,2.5,fill,false,true);
    }
    for(let j=1;j<=4;j++)g.line([bx+j*bw/4,y+76,bx+j*bw/4,y+85],P.axis,1.5,.72);
  }
  term(g,'中文 · 韩语 · 印地语 · 缅甸语',bx,722,23,P.white,hit(b,'languages'));
  formula(g,'2–4×',bx+bw/2,797,60,P.coral,costs);
}
