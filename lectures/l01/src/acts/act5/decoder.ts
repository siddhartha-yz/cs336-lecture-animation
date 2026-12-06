import {Stage,Clock,P,title,mono,math,chip,brace,cross,tick,ease,mix,clamp,motion,
  ids,bytesOf,hex} from './bench';

const pieces=ids.map(bytesOf),stream=pieces.flat(),plaintext=new TextDecoder().decode(Uint8Array.from(stream));
const prefixX=215, bitPitch=85;
function gate(g:Stage,x:number,y:number,w:number,ink:string,a=1){
  g.glass([x,y-43,w,86],ink,a);mono(g,'UTF-8',x+w/2,y,38,P.white,a);
}
export function decode(g:Stage,b:Clock){
  const lookup=motion(b,'lookup',21),many=motion(b,'each',24),join=motion(b,'join',39),utf=motion(b,'utf',22),out=motion(b,'string',20);
  const idx=[0,1,2,3,15],sourceX=[369,608,782,957,1161],focus=motion(b,'ids',23);
  title(g,'词元编号 · Token IDs',205,137,34);
  title(g,'常数查表 · Lookup',1346,371,30,P.white);
  g.tex('O(1)',1346,449,45,'formula',{color:P.lightCyan,a:motion(b,'constant'),align:'left'});
  const raw=motion(b,'dict',24);
  let ends=0;
  const offsets=pieces.map(v=>{const previous=ends;ends+=v.length;return previous;});
  const x=213,step=54,y2=615;
  for(const [i,k] of idx.entries()){
    const mid=sourceX[i],on=i?many:lookup,visible=(.20+.80*focus);
    chip(g,ids[k],mid-63,235,126,78,P.gold,visible,39);
    const arrow=.22+.78*on;
    g.line([mid,287,mid,415],P.gold,2.6,arrow,true,true);
    if(on>0&&on<1)g.dot(mid,mix(291,409,on),5,P.lightCyan);
    const w=pieces[k].length*52+20;
    g.rect([mid-w/2,428,w,76],P.cyan,2,.35+.65*raw,true);
    const selected=.25+.75*on;
    pieces[k].forEach((v,j)=>{
      const sx=mid+(j-(pieces[k].length-1)/2)*52,dx=x+(offsets[k]+j+.5)*step;
      if(join<1){
        mono(g,hex(v),mix(sx,dx,join),mix(466,y2,join),28,P.lightCyan,
          selected*(1-ease((join-.73)/.23)));
      }
      if(join>.28)mono(g,hex(v),sx,466,26,P.lightCyan,.27*join);
    });
  }
  mono(g,'…',1060,235,29,P.gold);mono(g,'…',1060,466,28,P.lightCyan,raw);
  title(g,'字节流 · Byte stream',x,732,29);
  stream.forEach((v,j)=>{
    const a=clamp((join*1.30-j*.010-.02)/.97);
    if(a>.001){
      g.data([x+j*step,y2-25,step-1,50],P.lightCyan,a);
      if(join>.75||!idx.some(k=>j>=offsets[k]&&j<offsets[k]+pieces[k].length))
        mono(g,hex(v),x+(j+.5)*step,y2,24,P.bg,a*ease((join-.73)/.27));
    }
  });
  brace(g,x,x+stream.length*step,y2+39,15,P.cyan,.23+.77*join);
  mono(g,'b"".join',577,732,32,P.lightCyan,join,'left');
  g.line([1261,y2,1332,y2],P.green,3,.2+.8*join,true,true);
  gate(g,1346,y2,307,P.green,.23+.77*utf);
  g.line([1499,672,1499,733],P.green,2.7,utf,false,true);
  g.line([1499,733,1448,733],P.green,2.7,utf,true,true);
  mono(g,plaintext,1417,735,36,P.white,out,'right');
}
const ok=97,bad=128;
function littleBits(g:Stage,n:number,x:number,y:number,pitch:number,a:number,prefix=false){
  const bits=n.toString(2).padStart(8,'0');
  for(const [i,v] of [...bits].entries()){
    const col=prefix&&i<2?P.coral:P.blue;
    g.data([x+i*pitch,y-27,pitch-3,54],col,a);
    mono(g,v,x+(i+.5)*pitch-1.5,y,32,P.white,a);
  }
}
export function strict(g:Stage,b:Clock){
  const asc=motion(b,'ascii',19),pass=motion(b,'letter',13),badOn=motion(b,'bad',18),
    fail=motion(b,'crash',11),details=motion(b,'error',16);
  const asym=motion(b,'asym',25);
  title(g,'解码 · UTF-8 decode',216,128,35);
  mono(g,'decode(encode(s)) = s',216,211,32,P.green,.3+.7*motion(b,'roundtrip'),'left');
  mono(g,"errors='strict'",1680,147,29,P.coral,1,'right');
  const ys=[356,620];
  // Keep the previous decoded sentence in the upper channel until the voice
  // actually asks for token 97. It is the successful half of the asymmetry.
  const hand=ease((b.frame-b.row.cues.ascii+13)/13);
  if(hand<1){
    const a=1-hand,r=motion(b,'roundtrip',20);
    mono(g,plaintext,220,286,31,P.white,a,'left');
    chip(g,'[258, 113, 117, …]',220,356,520,83,P.cyan,a,34);
    mono(g,'vocab + join',861,315,22,P.lightCyan,a);
    g.line([757,356,965,356],P.lightCyan,2.6,a,true,true);
    gate(g,983,356,224,P.green,a);
    g.line([1222,356,1303,356],P.green,3,a*r,true,true);
    mono(g,plaintext,1320,356,28,P.white,a*r,'left');
  }
  [ok,bad].forEach((n,i)=>{
    if(i===0&&hand<1)return;
    const y=ys[i],on=i?badOn:asc,a=i?.22+.78*on:.75+.25*on,ink=i?P.coral:P.green,state=i?fail:pass;
    chip(g,n,220,y,149,89,P.cyan,a,44);
    mono(g,'0x'+hex(n),295,y+78,27,P.lightCyan,a);
    g.line([383,y,437,y],P.cyan,2.5,a,true,true);
    littleBits(g,n,452,y,52,a,i===1&&fail>0);
    g.line([886,y,966,y],ink,2.5,a,true,true);
    gate(g,983,y,224,ink,.23+.77*state);
    g.line([1222,y,1325,y],ink,3,.22+.78*state,i===0,true);
    if(i===0){
      mono(g,"'a'",1480,y,65,P.white,pass);tick(g,1605,y,15,P.green,pass);
    }else{
      cross(g,1353,y,17,fail);
      const pulse=clamp((b.frame-b.row.cues.crash)/42);
      if(fail&&pulse<1)g.rect([979-13*pulse,y-47-10*pulse,232+26*pulse,94+20*pulse],P.coral,3,1-pulse);
    }
  });
  if(!fail){
    math(g,'IDs → ?',1370,620,48,P.gold,asym*(1-badOn),'left');
  }else{
    mono(g,'UnicodeDecodeError',1685,738,36,P.white,details,'right');
    mono(g,'invalid start byte (pos 0)',1687,801,26,P.white,details,'right');
  }
}

const masks=['0xxxxxxx','110xxxxx','1110xxxx','11110xxx','10xxxxxx'];
export function prefixes(g:Stage,b:Clock){
  const c=b.row.cues,f=b.frame,show=motion(b,'binary',25),lead=motion(b,'lead',23),
    cont=motion(b,'continuation',24),end=motion(b,'alone',23);
  const x=prefixX,y=372;
  title(g,cont?'续字节 · Continuation byte':'起始位置 · Offset zero',x,137,34);
  mono(g,'0x80',x,241,60,P.white);
  math(g,'= 128',x+201,241,56,P.white);
  const notes=['ascii','two','three','four','continuation'];
  // The camera follows the same red lane from the preceding probe into its bit prefix.
  const bitStr=bad.toString(2);
  for(const [j,ch] of [...bitStr].entries()){
    const on=.18+.82*clamp(show*1.6-.08*j);
    g.data([x+j*bitPitch,y-49,bitPitch-5,98],j<2?P.coral:P.blue,on);
    mono(g,ch,x+(j+.5)*bitPitch-2.5,y,53,P.white,on);
  }
  brace(g,x,x+2*bitPitch-5,439,22,P.gold,lead);
  mono(g,'10',x+bitPitch-3,510,39,P.gold,lead);
  brace(g,x+2*bitPitch,x+8*bitPitch-5,439,22,P.blue,lead);
  mono(g,'payload',x+5*bitPitch-3,510,31,P.lightCyan,lead);
  const ax=1112;
  title(g,'首字节前缀 · Lead prefixes',ax,137,32);
  for(const [i,m] of masks.entries()){
    const yy=245+i*110+(i===4?32:0),a=.21+.79*motion(b,notes[i],18),ink=i===0?P.green:i===4?P.gold:P.lightCyan;
    mono(g,i===4?'+':(i+1)+'B',ax,yy,31,ink,a,'left');
    for(const [j,bit] of [...m].entries()){
      const cx=ax+93+j*63;
      if(bit==='x'){g.rect([cx,yy-29,60,58],ink,1.4,a*.65,true);mono(g,bit,cx+30,yy,31,P.white,a*.65);}
      else chip(g,bit,cx,yy,60,58,ink,a,35);
    }
    if(i===4)g.line([ax,yy-67,1707,yy-67],P.axis,1.4,.5+.5*cont,false,true);
  }
  if(f>=c.range&&f<c.continuation)math(g,'ASCII:  0 … 127',x,673,42,P.green,motion(b,'range'),'left');
  if(cont){
    g.rect([x,634,112,72],P.gold,2.4,cont,true,true);
    chip(g,'80',x+122,670,112,72,P.coral,cont,38);
    g.line([x+116,615,x+116,724],P.white,1.7,cont);
    mono(g,'pos 0',x+178,752,26,P.gloss,cont);
    cross(g,x+273,670,14,end);
    // Beside the missing header, show the legal two-byte encoding of U+0080.
    chip(g,'C2',x+378,670,109,72,P.lightCyan,cont,36);
    chip(g,'80',x+495,670,109,72,P.gold,cont,36);
    tick(g,x+646,670,13,P.green,cont);
    mono(g,'U+0080',x+491,752,26,P.white,cont);
  }
}
const probe=[97,128,97],repaired=new TextDecoder().decode(Uint8Array.from(probe));
export function replace(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues,fragments=motion(b,'emoji',19),orphan=motion(b,'orphan',28),
    fail=motion(b,'crash',15),sw=motion(b,'replace',22),diamond=motion(b,'diamond',20),out=motion(b,'flow',24);
  const x=221;
  title(g,'生成流 · Token stream',x,139,36);
  const vals=Array.from(new TextEncoder().encode('😀'));
  const reveal=motion(b,'sample',27);
  g.text('😀',x+30,258,60,'sample',{font:'symbol',a:.2+.8*fragments});
  vals.forEach((v,j)=>{
    const alpha=(.27+.73*ease((b.frame-c.emoji-j*8)/20))*(j===3?1:1-.82*orphan);
    chip(g,hex(v),x+105+j*101,258,93,68,j===3?P.gold:P.cyan,alpha,33);
  });
  const p=motion(b,'truncate',30);
  if(p){
    const cx=x+403;
    g.line([cx,203,cx,309],P.coral,2.5,p,false,true,true);
    brace(g,x+409,x+501,308,17,P.gold,p);
  }
  const xx=260,pitch=147,cy=530,gateX=875,gateW=326;
  title(g,'输入字节 · Bytes',x,413,28,P.white,.65+.35*orphan);
  probe.forEach((v,i)=>{
    const a=.22+.78*(i===1?orphan:reveal);
    chip(g,v,xx+i*pitch,cy,pitch-12,91,i===1?P.coral:P.cyan,a,44);
    mono(g,'0x'+hex(v),xx+(i+.5)*pitch-6,622,25,P.lightCyan,a);
  });
  if(orphan>0&&orphan<1){
    const src=x+105+3*101+46,dest=xx+1.5*pitch-6;
    g.path([[src,326],[src,361],[dest,361],[dest,474]],P.gold,2.1,1-orphan,true);
    g.dot(mix(src,dest,orphan),mix(326,474,orphan),6,P.gold,1);
  }
  g.line([718,cy,gateX-17,cy],P.cyan,3,.26+.74*reveal,true,true);
  const ink=sw>.5?P.green:P.coral, fontA=Math.abs(1-2*sw);
  mono(g,sw>.5?"errors='replace'":"errors='strict'",gateX+gateW/2,324,32,ink,fontA);
  g.line([gateX+78,394,gateX+248,394],P.white,2.2,1,false,true);
  g.line([gateX+78,385,gateX+78,403],P.white,2);
  g.line([gateX+248,385,gateX+248,403],P.white,2);
  g.dot(gateX+78+170*sw,394,10,ink,1,true);
  gate(g,gateX,cy,gateW,ink,.55+.45*Math.max(fail,sw));
  const lineA=.28+.72*Math.max(fail,sw);
  g.line([1219,cy,1310,cy],ink,3,lineA,sw>.5,true);
  cross(g,1335,cy,19,fail*(1-sw));
  if(f>=c.strict&&sw<1)
    mono(g,'UnicodeDecodeError',1714,643,30,P.coral,fail*(1-sw),'right');
  const names=motion(b,'policy',26);
  if(names&&!diamond)mono(g,'GPT-2  /  tiktoken',gateX+gateW/2,738,29,P.lightCyan,names);
  const ox=1336;
  if(sw>.5){
    title(g,'输出 · Output',ox,414,28,P.white,sw);
    for(const [i,ch] of [...repaired].entries()){
      const a=i===1?diamond:sw,xx=ox+i*121;
      if(i===1)g.glass([xx-5,cy-48,108,96],P.gold,a);
      mono(g,ch,xx+48,cy,i===1?65:58,i===1?P.gold:P.white,a);
    }
    mono(g,'U+FFFD',ox+168,644,29,P.gold,diamond);
    g.line([ox,710,ox+337*out,710],P.green,3,out,true,true);
    tick(g,ox+365,710,12,P.green,out);
  }
}
