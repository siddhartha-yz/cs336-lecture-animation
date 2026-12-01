import {Clock,Stage} from '../stage';
import {PALETTE as P} from '../theme/palette';
import {replacement,utf8Hex} from '../data/encoding';
import {L,id,label,letter,move} from './bench';

const gx=1102,gw=269,ox=1505,ys=[330,597],values=[97,128] as const;
type Probe={ascii:number;pass:number;bad:number;error:number;bits:number;templates:number;tail:number};
const strict:Probe={ascii:1,pass:1,bad:1,error:1,bits:1,templates:1,tail:1};
function bitRow(g:Stage,v:number,y:number,ink:string,a:number,prefix:number){
  const data=v.toString(2).padStart(8,'0');
  for(const [i,bit] of [...data].entries()){
    const x=540+i*57,gain=prefix&&i>1?1-.77*prefix:1;
    g.glass([x,y-36,51,72],i<2&&prefix?P.gold:ink,a*gain);
    id(g,bit,x+25.5,y,39,a*gain);
  }
}
function testBench(g:Stage,s:Probe,replace=0,diamond=0,flow=0,context=0){
  const {ascii,pass,bad,error,bits,templates,tail}=s;
  label(g,'输入字节',L,154,1,P.white,'left',38);
  label(g,'二进制',540,154,1,P.white,'left',38);
  label(g,'UTF-8',gx,154,1,P.white,'left',42);
  label(g,'输出',ox-23,154,1,P.white,'left',38);
  const mode=replace>=.5?"errors='replace'":"errors='strict'";
  const ma=replace>0&&replace<1?Math.abs(1-2*replace):1;
  letter(g,mode,1360,215,31,ma,replace>=.5?P.green:P.gold);
  g.line([1558,215,1663,215],P.white,2.6,1,false,true);
  for(const x of [1558,1663])g.line([x,207,x,223],P.white,2,.8);
  g.dot(1558+105*replace,215,9,replace>=.5?P.green:P.gold,1,true);
  values.forEach((v,i)=>{
    const y=ys[i],on=.20+.80*(i?bad:ascii),ink=i?P.coral:P.green;
    g.glass([L,y-70,218,140],i?P.purple:P.cyan,on);
    id(g,v,L+109,y-25,57,on);
    letter(g,utf8Hex(v),L+109,y+38,33,on);
    g.line([475,y,527,y],P.white,2,on,true);
    bitRow(g,v,y,i?P.purple:P.cyan,i?.2+.8*bits:on,i?tail:0);
    g.line([1003,y,gx-17,y],ink,2.8,i?error:pass,true,true);
  });
  const upper=.2+.8*pass;
  g.glass([gx,ys[0]-47,gw,94],P.green,upper);
  letter(g,'0xxxxxxx',gx+gw/2,ys[0],39,upper);
  g.line([gx+gw+8,ys[0],ox-21,ys[0]],P.green,3,pass,true);
  const check=(x:number,y:number,a:number)=>g.path([[x-10,y],[x-3,y+8],[x+13,y-12]],P.green,4,a);
  letter(g,'a',ox+30,ys[0],75,pass);
  check(ox+107,ys[0],pass);

  const low=.20+.80*templates, y=ys[1], muted=1-.81*replace;
  // Each mask owns a separate baseline. No incoming lead reaches the text.
  g.rect([gx,y-112,gw,224],P.coral,2.2,(.22+.78*error)*muted,true);
  for(const [i,t] of ['110xxxxx','1110xxxx','11110xxx'].entries())
    letter(g,t,gx+gw/2,y+(i-1)*65,38,low*muted);
  if(error){
    const end=ox-22;
    g.line([gx+gw+9,y,end,y],replace>.5?P.green:P.coral,3,error,true);
    const errA=error*(1-replace);
    g.line([ox+12,y-20,ox+52,y+20],P.coral,5,errA);
    g.line([ox+12,y+20,ox+52,y-20],P.coral,5,errA);
    letter(g,'UnicodeDecodeError',1435,777,34,errA,P.coral);
  }
  const key=tail*(1-context);
  g.path([[542,ys[1]+56],[542,ys[1]+73],[643,ys[1]+73],[643,ys[1]+56]],P.gold,3,key,true);
  letter(g,'10xxxxxx',674,733,35,key,P.gold);
  label(g,'续字节',674,785,key,P.white,'center',29);
  if(context){
    // Valid bytes either side of the same bad byte still have an output.
    const x=542,base=774,w=99;
    [97,128,97].forEach((v,i)=>{
      g.glass([x+i*(w+9),base-32,w,64],i===1?P.coral:P.green,context);
      id(g,v,x+i*(w+9)+w/2,base,37,context);
    });
    if(flow){
      g.line([x+330,base,925,base],P.green,3,flow,true);
      letter(g,new TextDecoder().decode(Uint8Array.of(97,128,97)),1027,base,52,flow,P.green);
    }
  }
  if(diamond){
    // DejaVu Sans Mono contains U+FFFD itself (not a question-mark fallback).
    letter(g,replacement,ox+32,y,90,diamond);
    letter(g,'U+FFFD',ox+33,y+93,34,diamond,P.green);
    check(ox+122,y,diamond);
  }
}
export function invalidUtf(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  testBench(g,{ascii:move(f-c.ascii,13),pass:move(f-c.letter,12),bad:move(f-c.bad,12),
    error:move(f-c.error,12),bits:move(f-c.binary,16),templates:move(f-c.pattern,18),tail:move(f-c.continuation,17)});
  if(f>=c.pit&&f<c.ascii){
    const t=move(f-c.pit,c.ascii-c.pit),x=L+(215*t);
    g.line([x,238,x,249],P.gold,3,1-t);
  }
  const a=b.intro(.28);
  for(const m of g.items)m.a*=a;
}
export function errorsReplace(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  testBench(g,strict,move(f-c.switch,Math.max(12,c.replace-c.switch)),
    move(f-c.substitute,15),move(f-c.output,19),move(f-c.sample,30));
}
