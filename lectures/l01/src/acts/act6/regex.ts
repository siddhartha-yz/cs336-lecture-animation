import {fragments,pretext} from '../../data/encoding';
import {greeting,visible} from '../../data/specimens';
import {Clock,Stage,P,L,R,arrow,brace,clamp,dim,ease,hit,math,mix,rail,spot,step,term,token,type} from './ink';

const end=['.','!','?','\\n'],colors=[P.cyan,P.purple,P.gold,P.green];
const knocks=['period','bang','question','newline'];
function weld(g:Stage,word:number,lit:number[],welds:number[],slots:number[],waste:number,seam:number){
  term(g,'朴素合并 · Naive BPE',L,124,41);
  term(g,'Vocabulary',1215,124,35,1,P.gold);
  const stem=373,base=308,h=78,piece=122;
  for(let i=0;i<4;i++){
    const y=228+i*142,col=colors[i],q=welds[i],sl=slots[i],active=lit[i];
    const a=.74+.26*active;
    // Keep the three characters in physical order as the byte slots disappear.
    const separate=1-ease(word/.26),tight=ease((word-.26)/.74);
    if(separate){
      [...'dog'].forEach((ch,j)=>{
        const cx=stem+(j+.5)*base/3;
        g.glass([cx-base/6+2,y-h/2,base/3-4,h],col,separate*a);
        type(g,ch.charCodeAt(0).toString(16).toUpperCase(),cx,y+24,21,separate*a,P.lightCyan);
      });
    }
    const approach=ease(q/.53),erase=ease((q-.53)/.16),arrange=ease((q-.70)/.30);
    g.glass([stem,y-h/2,base,h],col,word*a*(1-erase));
    g.glass([stem,y-h/2,base+piece,h],col,erase*a);
    const advance=52*.602,cx=stem+base/2+arrange*(piece/2-end[i].length*advance/2);
    if(q===1)type(g,'dog'+end[i],stem+(base+piece)/2,y,52,a);
    else if(word===1)type(g,'dog',cx,y,52,a);
    else [...'dog'].forEach((ch,j)=>type(g,ch,mix(stem+(j+.5)*base/3,cx+(j-1)*advance,tight),mix(y-11,y,tight),52,a));
    const px=mix(811,stem+base,approach);
    g.glass([px,y-h/2,piece,h],P.coral,(1-erase)*spot(active));
    if(q<1)type(g,end[i],mix(px+piece/2,cx+(3+end[i].length)*advance/2,arrange),y+(i===0?13:0),52,spot(active));
    const join=cx+1.5*advance;
    if(q)g.line([join-7,y+44,join+23,y+44],P.orange,4,q*(.35+.65*seam));
    g.rect([1215,y-39,R-1215,78],col,2,.38*(1-sl),true,true);
    if(sl){
      arrow(g,966,y,1185,col,sl);token(g,'dog'+end[i],1215,y,R-1215,h,col,49,sl);
    }
  }
  const num=slots.filter(s=>s>=.5).length;
  brace(g,1215,R,739,15,P.gold,.32+.68*waste);
  term(g,'词表损耗 · Slot Waste',L,782,33,waste,P.gold);
  math(g,'+ '+num,1440,797,57,waste,P.gold);
  term(g,'标点粘连 · Punctuation Fusion',stem,740,30,seam,P.orange);
}
export function why(g:Stage,b:Clock){
  const advances=knocks.map(s=>hit(b,s,16)),ws=knocks.map((_,i)=>step(b.frame,b.row.cues.weld+9*i,35));
  const slots=knocks.map((_,i)=>step(b.frame,b.row.cues.slots+10*i,24));
  weld(g,hit(b,'word',47),advances,ws,slots,hit(b,'waste'),hit(b,'seam'));
  const p=hit(b,'raw',22)*(1-hit(b,'word',21));
  type(g,'UTF-8',286,222,25,p,P.lightCyan);
  const f=b.frame,c=b.row.cues;
  const active=hit(b,'byte',18)*(1-hit(b,'word',20));
  const index=Math.floor(Math.max(0,f-c.byte)/45)%12,rr=Math.floor(index/3),j=index%3;
  g.line([378+j*308/3,273+rr*142,469+j*308/3,273+rr*142],P.gold,3.5,active);
  type(g,'Radford et al., 2019',L,790,27,hit(b,'paper')*(1-hit(b,'word')),P.lightCyan,'left');
  if(f>=c.pathology&&f<c.word)g.rect([1215,189,457,78],P.orange,2.6,hit(b,'pathology'),true,true);
}
export const weldEnd=(g:Stage)=>weld(g,1,[1,1,1,1],[1,1,1,1],[1,1,1,1],1,1);

const cuts=[322,284,284,178,156],gaps=47,inks=[P.cyan,P.green,P.purple,P.coral,P.gold];
export function split(g:Stage,b:Clock){
  const c=b.row.cues,f=b.frame,open=step(f,0,25);
  if(open<1){weldEnd(g);dim(g,1-.82*open);return;}
  const chop=hit(b,'slice',70),walled=hit(b,'barrier',35),prefix=hit(b,'leading',32);
  const settled=step(f,c.slice+70,20);
  term(g,'正则预切分 · Pre-Tokenization',L,131,40);
  type(g,'"'+visible(pretext)+'"',960,243,58);
  const textX=960-pretext.length*34.92/2,cy=450;
  brace(g,textX,textX+pretext.length*34.92,186,-12,P.lightCyan,.85);
  let x=L,ix=0;
  fragments.forEach((s,i)=>{
    const cx=x+cuts[i]/2,source=textX+(ix+s.length/2)*34.92;
    const a=i===1?1:1-.82*prefix;
    g.glass([x,cy-51,cuts[i],102],inks[i],a*settled);
    brace(g,x,x+cuts[i],510,10,inks[i],a*(1-settled)*spot(walled));
    type(g,visible(s),mix(source,cx,chop),mix(327,cy,chop),48,a*(.32+.68*chop));
    const cls=['letters','letters','digits','punct.','space'][i];
    term(g,cls,cx,551,30,a*chop,inks[i],'center');
    if(i){
      const bx=x-gaps/2,h=clamp(walled*.83+chop*.17);
      g.line([bx,mix(526,360,settled),bx,mix(526,642,h)],P.lightCyan,2.5,Math.max(.22,a)*h,false,true,true);
      if(chop>0&&chop<1){
        const pass=clamp(1-Math.abs((chop-(i-.5)/4)*5));
        g.path([[bx-12,278],[bx,286],[bx,298]],P.gold,4,pass,true);
      }
    }
    x+=cuts[i]+gaps;ix+=s.length;
  });
  const boundary=L+cuts[0]+gaps+cuts[1]+gaps/2,arrive=hit(b,'inside',66);
  if(arrive&&prefix<1){
    const a=1-prefix;
    arrow(g,boundary-162,606,boundary-mix(130,12,arrive),P.green,a);
    arrow(g,boundary+162,606,boundary+mix(130,12,arrive),P.purple,a);
    term(g,'类别墙 · Category Wall',boundary+176,714,38,hit(b,'wall')*a,P.lightCyan,'center');
  }
  if(f>=c.concat&&f<c.wall){
    const p=step(f,c.concat,c.wall-c.concat);
    arrow(g,L,673,mix(L+20,R, p),P.lightCyan,1-step(f,c.wall-12,12));
  }
  if(prefix){
    const left=L+cuts[0]+gaps;
    g.line([left+cuts[1]/2,580,left+cuts[1]/2,664],P.green,2.6,prefix,true,true);
    term(g,'前导空格 · Leading Space',L,789,31,prefix,P.gold);
    token(g,'␣you',left+12,726,260,88,P.green,54,prefix);
    type(g,'ID '+greeting.en[1],left+142,815,33,hit(b,'youID'),P.green);
    const world=hit(b,'world',20);
    token(g,'␣world',1088,726,300,88,P.blue,54,world);
    type(g,'ID 995',1238,815,33,hit(b,'worldID'),P.blue);
    for(const [cx,len,on] of [[left+142,4,prefix],[1238,6,world]]){
      const xx=cx-(len-1)*54*.602/2;g.line([xx-14,757,xx+14,757],P.gold,4,on);
    }
  }
  dim(g,.32+.68*step(f,25,21));
}

const rxParts=["'s|'t|'re|'ve|'m|'ll|'d",' ?\\p{L}+',' ?\\p{N}+',' ?[^\\s\\p{L}\\p{N}]+','\\s+(?!\\S)','\\s+'];
const rxInk=[P.purple,P.green,P.gold,P.coral,P.lightCyan,P.blue];
const regexRow=(g:Stage,focus:number,a=1)=>{
  const size=32,cw=size*.602,width=rxParts.join('|').length*cw;
  let x=960-width/2;
  for(const [i,s] of rxParts.entries()){
    const w=s.length*cw,on=i===focus||focus<0?1:.18,col=rxInk[i];
    g.glass([x-1,187,w+2,73],col,a*on);
    type(g,s,x+w/2,224,size,a*on);
    x+=w;
    if(i<rxParts.length-1){type(g,'|',x+cw/2,224,size,.67*a,P.white);x+=cw;}
  }
};
function regexTop(g:Stage,focus:number){term(g,'GPT-2',L,119,47);type(g,'regex.findall',R,122,27,1,P.lightCyan,'right');regexRow(g,focus);}
function contractions(g:Stage,upper:number,splitOn:number,spoken:number){
  const cases=[["I've",['I',"'ve"]],["I'VE",['I',"'",'VE']]] as const;
  cases.forEach(([s,pieces],i)=>{
    const a=i?spot(upper):1-.6*upper,y=433+i*175;
    type(g,s,416,y,69,a);arrow(g,583,y,764,i?P.coral:P.purple,a);
    let x=818;
    pieces.forEach((v,j)=>{
      const w=v.length*45+87,c=i===1&&j===1?P.coral:P.purple;
      token(g,v,x,y,w,103,c,58,a*(.2+.8*(i?upper:splitOn)));x+=w+20;
    });
  });
  const list=["'s","'t","'re","'ve","'m","'ll","'d"];let x=784;
  list.forEach((v,i)=>{type(g,v,x+i*103,757,35,i<=spoken?1:.18,P.purple);});
}
function spaceProof(g:Stage,swallow:number,save:number){
  term(g,'先行断言 · Lookahead',L,327,38,1,P.lightCyan);
  const s='Hello␣␣␣you',dx=72,left=960-s.length*dx/2,y=456;
  [...s].forEach((ch,i)=>type(g,ch,left+(i+.5)*dx,y,73,1,i===7&&save?P.gold:P.white));
  brace(g,left+5*dx,left+7*dx,536,22,P.lightCyan,spot(swallow));
  brace(g,left+7*dx,left+s.length*dx,536,22,P.green,spot(save));
  token(g,'Hello',345,656,340,104,P.green,61);
  token(g,'␣␣',739,656,209,104,P.lightCyan,61,spot(swallow));
  token(g,'␣you',1004,656,366,104,P.green,61,spot(save));
  type(g,'\\s+(?!\\S)',847,779,37,swallow,P.lightCyan);
  type(g,' ?\\p{L}+',1187,779,36,save,P.green);
}
export function anatomy(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,focus=f<c.contractions?-1:f<c.unicode?0:f<c.digits?1:f<c.punct?2:f<c.look?3:f>=c.whitespace&&f<c.consecutive?5:4;
  regexTop(g,focus);
  if(f<c.unicode){
    term(g,'缩写剥离 · Contractions',L,319,36,1,P.purple);
    const n=['s','t','re','ve','m','ll','d'].filter(k=>f>=c['say_'+k]).length-1;
    contractions(g,hit(b,'upper'),hit(b,'contractions'),n);
  }else if(f<c.look){
    term(g,'属性转义 · Unicode Properties',L,327,37,1,P.green);
    const ex=['␣犬','␣127','!?'],keys=['unicode','digits','punct'];
    ex.forEach((v,i)=>{
      const cx=510+i*450,col=rxInk[i+1],on=i+1===focus?1:.18;
      token(g,v,cx-175,477,350,131,col,68,on);
      brace(g,cx-169,cx+169,591,17,col,on);
      type(g,rxParts[i+1].trimStart(),cx,674,i===2?29:39,spot(hit(b,keys[i]))*on,col);
      if(i===0){
        const xx=cx-68*.602/2;
        g.line([xx-19,522,xx+19,522],P.gold,3,hit(b,'optional')*(1-hit(b,'letters')));
      }
    });
  }else spaceProof(g,hit(b,'consume'),hit(b,'last'));
}
export const anatomyEnd=(g:Stage)=>{regexTop(g,4);spaceProof(g,1,1);};

export function upgrades(g:Stage,b:Clock){
  const f=b.frame;if(f<24){anatomyEnd(g);dim(g,1-.82*step(f,0,24));return;}
  const cas=hit(b,'ignore'),num=hit(b,'digits'),sp=hit(b,'indent'),line=hit(b,'newlines');
  const nFocus=hit(b,'long'),cs=1-.82*nFocus,ns=.35+.65*nFocus-.82*line,ss=.38+.62*line;
  const upperY=333,lowerY=578,xs=[642,1040,1477];
  term(g,'GPT-2',L,upperY-12,47);
  math(g,'50K',L+4,upperY+45,38,hit(b,'fifty'),P.lightCyan,'left');
  term(g,'GPT-4',L,lowerY-20,47);
  type(g,'cl100k_base',L,lowerY+32,22,1,P.green,'left');
  math(g,'≈ 100K',L,lowerY+80,35,hit(b,'hundred'),P.green,'left');
  rail(g,L,444,R);
  // Two register tracks; the lower track starts with empty lexer slots.
  for(const cx of xs)g.rect([cx-118,lowerY-34,236,68],P.green,1.6,.43*(1-(cx===xs[0]?cas:cx===xs[1]?num:sp)),true,true);
  type(g,"I'VE",xs[0],163,49,cs);type(g,'1234567',xs[1],163,49,ns);
  // A pre-token match need not survive BPE as one token (notably "'VE").
  brace(g,510,1184,220,10,P.lightCyan,.82);
  term(g,'正则片段 · Regex Matches',847,259,28,1,P.lightCyan,'center');
  type(g,'␣␣␣␣return x',xs[2],139,34,ss);
  const codeX=xs[2]-11*34*.602/2;
  brace(g,codeX,codeX+4*34*.602,174,9,P.gold,ss);
  type(g,'encode(line[:4])',xs[2],220,28,ss,P.gold);
  const pieces=(arr:string[],cx:number,y:number,col:string,a:number,size:number,pad:number)=>{
    const ws=arr.map(s=>s.length*size*.602+pad);let pos=cx-(ws.reduce((v,n)=>v+n,0)+(ws.length-1)*8)/2;
    arr.forEach((s,i)=>{token(g,s,pos,y,ws[i],65,col,size,a);pos+=ws[i]+8;});
  };
  pieces(['I',"'","VE"],xs[0],upperY,P.coral,cs,34,25);
  pieces(['I',"'VE"],xs[0],lowerY,P.green,cas*cs,35,29);
  type(g,"(?i:'s|'t|…)",xs[0],692,28,cas*cs,P.green);
  pieces(['1234567'],xs[1],upperY,P.purple,ns,39,30);
  pieces(['123','456','7'],xs[1],lowerY,P.gold,num*ns,33,21);
  type(g,'\\p{N}{1,3}',xs[1],692,33,num*ns,P.gold);
  math(g,'0 … 999',xs[1],766,35,hit(b,'blocks')*ns,P.gold);
  pieces(['220','220','220','220'],xs[2],upperY,P.coral,ss,28,18);
  pieces(['␣␣␣␣'],xs[2],lowerY,P.cyan,sp,47,58);
  type(g,'ID 257',xs[2],645,24,sp,P.cyan);
  type(g,'256: "␣␣"',xs[2],717,34,hit(b,'double'),P.gold);
  const focus=line?'缩进合并 · Indentation':nFocus?'三位数字 · Digit Runs':'忽略大小写 · Ignore Case';
  term(g,focus,L,797,36,1,line?P.cyan:nFocus?P.gold:P.green);
}
