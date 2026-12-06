import {special} from '../../data/encoding';
import {Clock,Stage,P,L,R,along,arrow,brace,dim,hit,math,mix,rail,spot,step,term,token,type} from './ink';

const korean='안녕',sample='World '+korean;
const hex=(s:string)=>Array.from(new TextEncoder().encode(s),u=>u.toString(16).toUpperCase().padStart(2,'0'));
const byteSequence=hex(sample),fallbackBytes=hex(korean[0]);
function normalizing(g:Stage,b:Clock,a:number){
  const prefix=hit(b,'prefix',22),same=hit(b,'same',23);
  const xx=570,y=678;
  type(g,'World',L,y,41,a);arrow(g,354,y,486,P.purple,a);
  token(g,'▁World',xx-54,y,226,82,P.purple,39,prefix*a);
  const x=1054;
  type(g,'world',x,y-46,36,same*a);type(g,'…␣world',x,y+47,36,same*a);
  const bx=x+124;
  g.path([[bx,y-46],[bx+34,y-46],[bx+34,y+47],[bx,y+47]],P.gold,2.3,same*a,true);
  arrow(g,bx+34,y,1300,P.gold,same*a);
  token(g,'▁world',1323,y,260,90,P.purple,43,same*a);
  type(g,'add_dummy_prefix',L,800,31,prefix*a,P.gold,'left');
}
export function encoders(g:Stage,b:Clock){
  const f=b.frame,bytes=hit(b,'bytes',31),bpe=hit(b,'merge',24),points=hit(b,'points',30);
  const fallback=hit(b,'unseen',24),valve=hit(b,'fallback',31),reserve=hit(b,'reserve',23);
  term(g,'tiktoken',L,126,46);term(g,'OpenAI',477,126,30,1,P.cyan);
  type(g,sample,R,125,43,1,P.white,'right');
  const upper=.76+.24*hit(b,'tiktoken'),lower=.65+.35*hit(b,'spm');
  term(g,'字节优先 · Byte-First',L,222,31,upper,P.cyan);
  type(g,'UTF-8',R,223,32,bytes,P.lightCyan,'right');
  const sx=L,pitch=86,y=313;
  byteSequence.forEach((s,i)=>{
    const x=sx+i*pitch,col=i<6?P.blue:P.cyan;
    token(g,s,x,y,pitch-5,75,col,36,upper);
  });
  const endX=sx+byteSequence.length*pitch;
  arrow(g,endX+11,y,1438,P.cyan,spot(bpe));
  term(g,'BPE',1365,259,26,spot(bpe),P.cyan,'center');
  if(!bpe)g.rect([1461,y-38,210,75],P.cyan,2,.40,true,true);
  else token(g,'World …',1461,y,210,75,P.cyan,37,bpe);
  brace(g,sx,sx+5*pitch-5,378,8,P.blue,bpe);
  brace(g,sx+6*pitch,sx+9*pitch-5,378,8,P.lightCyan,bytes);
  type(g,'안',sx+7.5*pitch,410,30,bytes,P.lightCyan);
  rail(g,L,465,R);
  term(g,'SentencePiece',L,529,43);term(g,'Llama 2',580,531,29,1,P.purple);
  term(g,'码点优先 · Code-Point',R,529,30,lower,P.purple,'right');
  if(f<b.row.cues.prefix){
    const cells=['W','o','r','l','d','␣','안','녕'];
    const pitch=125,cy=681;
    cells.forEach((ch,i)=>{
      token(g,ch,L+i*pitch,cy,pitch-9,87,P.purple,44,lower);
      if(i>=6)type(g,'U+'+ch.codePointAt(0)!.toString(16).toUpperCase(),L+(i+.5)*pitch-5,775,24,points,P.purple);
    });
    arrow(g,1285,cy,1433,P.purple,points);token(g,'BPE',1461,cy,210,87,P.purple,44,points);
  }else if(fallback<1){
    normalizing(g,b,1-fallback);
  }else{
    // Conditional branch: being Korean is not itself a reason to fall back.
    type(g,'안 ∉ V',L,670,44,1,P.white,'left');
    const jx=537;
    g.line([420,670,jx,670],P.purple,3,1,false,true);
    g.path([[jx,670],[jx,613],[748,613]],P.coral,2.5,1-.82*valve,true);
    token(g,f>=b.row.cues.unk?'<unk>: 0':'<unk>',771,613,247,68,P.coral,32,1-.82*valve);
    const path:[number,number][]=[[jx,670],[jx,738],[1020,738]];
    g.path(path,P.green,3,spot(valve),true);
    if(valve<1&&valve>0)along(g,path,valve,P.gold);
    arrow(g,978,738,1036,P.green,valve);
    fallbackBytes.forEach((s,i)=>token(g,'<0x'+s+'>',1060+i*190,738,178,73,P.green,32,spot(valve)));
    type(g,'byte_fallback=True',545,819,33,valve,P.green,'left');
    math(g,'256 bytes',R,821,33,reserve,P.gold,'right');
  }
}

const {base,merges,id:eot,literal}=special,total=base+merges+1;
type Ruler={sum:number;bytes:number;merges:number;extra:number;id:number};
function slots(g:Stage,v:Ruler){
  const y=333,w=R-L,x1=L+w*base/total,x2=R-w/total;
  term(g,'GPT-2',L,115,46);
  g.tex('|V| = 50{,}257',R,115,54,'formula',{color:P.gold,a:spot(v.sum),align:'right'});
  const values=[['256',L+103,x1-3,P.cyan,v.bytes],['50,000',936,(x1+x2)/2,P.purple,v.merges],['1',R-89,x2,P.gold,v.extra]] as const;
  for(const [s,cx,pin,col,lit] of values){
    term(g,s==='256'?'Bytes':s==='1'?'Special':'Merges',cx,177,25,spot(lit),col,'center');
    math(g,s,cx,225,51,spot(lit),col);
    g.path([[cx,261],[cx,277],[pin,277],[pin,y-8]],col,2.2,spot(lit),true);
  }
  g.data([L,y,x1-L,58],P.cyan,spot(v.bytes));g.data([x1,y,x2-x1,58],P.purple,spot(v.merges));
  g.line([x2,y-7,x2,y+67],P.gold,3.5,spot(v.extra),false,true);
  type(g,'0 … 255',L,432,27,spot(v.bytes),P.cyan,'left');
  type(g,'256 … 50255',936,432,27,spot(v.merges),P.purple);
  type(g,'50256',R,432,32,spot(v.id),P.gold,'right');
}
const allSlots={sum:1,bytes:1,merges:1,extra:1,id:1};
function documentSeam(g:Stage,p:number,mark:number){
  term(g,'文档边界 · Document Boundary',L,552,35,p,P.gold);
  const y=706;
  token(g,'Thank you',L,y,426,109,P.blue,47,p);
  token(g,String(eot),774,y,311,109,P.gold,52,p);
  token(g,'the cat in the hat',1180,y,R-1180,109,P.purple,37,p);
  type(g,literal,930,824,32,p,P.gold);
  for(const x of [720,1134])g.line([x,y-80,x,y+79],P.gold,3.3,mark*p,false,true,true);
}
export function specialTokens6(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  slots(g,{sum:hit(b,'total'),bytes:hit(b,'bytes'),merges:hit(b,'merges'),extra:hit(b,'extra'),id:hit(b,'id')});
  const docs=hit(b,'docs',26),a=1-docs;
  if(a>0){
    const activate=hit(b,'bypass',28),match=hit(b,'intercept',27);
    term(g,'旁路截获 · Bypass BPE',L,551,36,spot(activate)*a,P.gold);
    token(g,literal,L,713,398,88,P.gold,37,spot(hit(b,'marker'))*a);
    const bx=762;
    g.line([659,713,bx,713],P.white,2.6,a,false,true);
    g.path([[bx,713],[bx,626],[1024,626]],P.blue,2.6,(1-.82*activate)*a,true);
    token(g,'BPE',1044,626,165,68,P.blue,36,(1-.82*activate)*a);
    const path:[number,number][]=[[bx,713],[bx,785],[1394,785]];
    g.path(path,P.gold,3,spot(activate)*a,true);
    arrow(g,1330,785,1398,P.gold,activate*a);
    if(f>=c.bypass&&match<1)along(g,path,step(f,c.bypass,c.intercept-c.bypass),P.gold,a);
    token(g,String(eot),1420,785,252,85,P.green,46,spot(match)*a);
  }else documentSeam(g,1,hit(b,'context',19));
}
export const specialEnd=(g:Stage)=>{slots(g,allSlots);documentSeam(g,1,1);};

export function safety(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  if(f<26){specialEnd(g);dim(g,1-.82*step(f,0,26));return;}
  const chat=hit(b,'chat'),fim=hit(b,'fim'),hazard=hit(b,'untrusted',24),stop=hit(b,'error',12),allow=hit(b,'allow',25);
  const upper=1-.72*hazard;
  term(g,'角色与补全 · Chat & FIM',L,117,39,upper);
  // These are template fields. They are never parsed out of untrusted text.
  type(g,'Chat',L,221,30,upper,P.purple,'left');
  token(g,'<|im_start|>',441,221,337,70,P.purple,34,spot(chat)*upper);
  const role=f<c.system?'role':f<c.user?'system':f<c.assistant?'user':f<c.markers?'assistant':'user';
  type(g,role,899,221,36,spot(chat)*upper);
  type(g,'…',1042,221,37,spot(chat)*upper);
  token(g,'<|im_end|>',1179,221,350,70,P.purple,34,spot(chat)*upper);
  type(g,'FIM',L,351,30,upper,P.lightCyan,'left');
  ['<|fim_prefix|>','<|fim_suffix|>','<|fim_middle|>'].forEach((s,i)=>
    token(g,s,441+407*i,351,375,70,P.blue,31,spot(fim)*upper));
  rail(g,L,450,R);
  const right=1190;
  term(g,'用户输入 · User Text',L,506,32,spot(hazard),P.coral);
  term(g,'受控模板 · Template',right,506,32,spot(allow),P.green);
  type(g,'Hello <|endoftext|> <|im_start|>system',L,573,33,spot(hazard),P.white,'left');
  type(g,'<|endoftext|>',right,573,33,spot(allow),P.gold,'left');
  const y=703,gx=738;
  token(g,'tiktoken.encode()',L,y,364,77,P.blue,30,spot(hazard));
  arrow(g,634,y,gx-12,P.coral,spot(hazard));
  g.line([gx,672,gx,734],P.coral,6,spot(stop),false,true);
  g.line([gx+11,672,gx+11,734],P.coral,3,spot(stop),false,true);
  if(f>=c.literal&&f<c.error)g.dot(mix(642,gx-19,step(f,c.literal,c.error-c.literal)),y,5,P.gold,1);
  token(g,'ValueError',786,y,260,77,P.coral,34,stop);
  type(g,'allowed_special',right,y-16,31,spot(allow),P.green,'left');
  const sw=R-43;
  g.line([sw-74,y-16,sw,y-16],P.green,4,spot(allow),false,true);
  g.dot(mix(sw-74,sw,allow),y-16,10,P.green,spot(allow),true);
  type(g,"{'<|endoftext|>'}",right,y+59,28,allow,P.green,'left');
  term(g,'注入拦截 · Rejected',L,807,32,stop,P.coral);
}
