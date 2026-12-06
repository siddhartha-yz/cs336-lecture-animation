import {P,Stage,type Scene,type Pt,beat,ease,mix,txt,term,solid,line,path,ffnWidth,signal,phase,focus,incoming,outgoing} from './ink';

const left=182,pitch=197,W=166,baseY=284,H=352;
const xOf=(i:number)=>left+i*pitch;
const chosen=(i:number)=>i===2||i===5;
const filaments=[.64,.86,.51,.75,.92,.60];

function chapter(g:Stage,b:Parameters<Scene>[1],a:number){
  const u=ease(b.frame/33)*a;
  term(g,'第五幕','Act V',250,283,37,P.gold,u);
  txt(g,g.bilingual?'专家架构精雕':'Expert Architecture',244,432,83,P.white,u,'left','format');
  txt(g,'Fine-Grained & Shared Experts',250,546,44,P.lightCyan,u,'left','format');
  // A full FFN and the four leaves inside it: the object on the other side of the cut.
  const x=1250,y=248,w=284,h=345;
  g.glass([x,y,w,h],P.blue,u);
  const v=beat(b,'open',80,38);
  for(let i=0;i<4;i++){
    const X=x+22+62*i;
    solid(g,X,y+32,48,212,i===1?P.gold:P.cyan,u*(i===1?1:.72));
    line(g,X+24,y+263,X+24,y+292,P.lightCyan,2,u*v);
  }
  path(g,[[x+46,555],[x+w-51,555]],P.lightCyan,2,u*v);
}
export const coarse:Scene=(g,b)=>{
  const end=b.row.cues.chapterOut;
  if(b.frame<end)chapter(g,b,1-ease((b.frame-end+24)/24));
  const a=beat(b,'chapterOut',32); if(!a)return;
  const pack=beat(b,'chapterOut',124),choice=beat(b,'pick',34);
  const routing=beat(b,'router',32),width=beat(b,'width',25);
  term(g,'粗粒度','Coarse-grained MoE',left,157,46,P.white,a);
  const m=beat(b,'mixtral',22),k=beat(b,'grok',18),d=beat(b,'dbrx',18),ex=beat(b,'width',30);
  const names:[string,number][]=[['GShard / Switch',beat(b,'gshard',17)*outgoing(m)],['Mixtral 8×7B',incoming(m)*outgoing(k)],['Grok-1',incoming(k)*outgoing(d)],['DBRX',incoming(d)*outgoing(ex)],['Mixtral 8×7B',incoming(ex)]];
  for(const [s,v] of names)txt(g,s,1728,159,36,P.lightCyan,a*v,'right','anchor');
  for(let i=0;i<8;i++){
    const x=mix(855+(i-3.5)*32,xOf(i),pack),y=baseY,hot=chosen(i)?choice:0;
    const op=a*(chosen(i)?1:focus(1-choice));
    g.glass([x,y,W,H],P.blue,op*(1-hot));
    g.glass([x,y,W,H],P.gold,a*hot);
    // A comb of FFN channels, not eight word boxes.
    for(let j=0;j<6;j++)
      line(g,x+20,y+28+j*15,x+20+(W-40)*filaments[j],y+28+j*15,hot>.5?P.gold:P.lightCyan,3,op*.86*beat(b,'blueprint',35));
    ffnWidth(g,x+W/2,y+192,op*width);
    txt(g,String(i+1).padStart(2,'0'),x+W/2,y-40,25,P.lightCyan,a*pack,'center','number');
  }
  const origin:Pt=[960,766];
  for(const i of [2,5]){
    const x=xOf(i)+W/2;
    const pts:Pt[]=[origin,[960,672],[x,672],[x,baseY+H+13]];
    path(g,pts,P.gold,2.5,a*routing);
    signal(g,pts,phase(b,'router',121),P.gold,a*routing,8);
  }
  g.dot(...origin,10,P.gold,a*routing,true);
  g.tex('x_t',913,770,35,'formula',{color:P.white,a:a*routing});
  const waste=beat(b,'waste',33);
  txt(g,'Top-2',1054,770,35,P.gold,a*choice*outgoing(waste));
  txt(g,'2 / 8',1054,770,35,P.gold,a*incoming(waste));
  txt(g,'N = 8',960,159,33,P.lightCyan,beat(b,'eight',24)*a);
  term(g,'全宽前馈块','Full-width FFN',left,706,31,P.white,a*(1-routing)*width);
};

export const hybridity:Scene=(g,b)=>{
  const zoom=beat(b,'open',100);
  const upper=beat(b,'mixed',40),dup=beat(b,'repeat',45);
  const syntax=beat(b,'syntax',22),fact=beat(b,'fact',22),code=beat(b,'code',22);
  const crowded=beat(b,'crowd',52),copied=beat(b,'duplicate',64);
  const title=incoming(upper)*outgoing(dup);
  term(g,'全宽前馈块','Full-width FFN',left,143,44,P.white,outgoing(upper));
  term(g,'知识混杂','Knowledge hybridity',left,143,44,P.white,title,'left',upper);
  term(g,'知识冗余','Knowledge redundancy',left,143,44,P.white,incoming(dup),'left',dup);
  txt(g,'01–08 / 16',1728,144,32,P.lightCyan,beat(b,'paper',30),'right');
  const y=mix(baseY,254,zoom),h=mix(H,392,zoom);
  const levels=[syntax,fact,code],colors=[P.cyan,P.magenta,P.gold];
  for(let i=0;i<8;i++){
    const x=xOf(i);
    g.glass([x,y,W,h],P.blue,1);
    ffnWidth(g,x+W/2,y+190,1-upper);
    for(let k=0;k<18;k++){
      const type=(k+2*i)%3;
      const u=levels[type]*upper;
      const col=k%5,row=Math.floor(k/5),packet=Math.floor(k/3);
      const withinX=23+(packet%3)*20+type*28;
      const withinY=42+type*61+Math.floor(packet/3)*19;
      const cx=x+mix(withinX,24+col*28,crowded)+6*Math.sin(i*2.6+k*.8+b.frame/105);
      const cy=y+mix(withinY,36+row*45,crowded)+8*Math.cos(i*1.7+k+b.frame/84);
      const op=u*mix(1,.28,dup);
      if(type===0)g.dot(cx,cy,6.5,colors[type],op,true);
      else if(type===1)solid(g,cx-5,cy-5,10,10,colors[type],op);
      else path(g,[[cx-6,cy+5],[cx,cy-6],[cx+6,cy+5]],P.gold,3,op);
    }
    // The *same* six bands, down to their gaps, reappear in every expert.
    const f=ease((b.frame-b.row.cues.repeat-i*8)/42);
    for(let j=0;j<6;j++){
      const by=y+h-111+j*14;
      const span=filaments[j]*(W-36);
      solid(g,x+18,by,span*f,6,P.orange,dup*mix(.78,1,copied));
    }
  }
  const items:[string,string,number][]=[['Syntax',P.cyan,syntax],['Facts',P.magenta,fact],['Code',P.gold,code]];
  items.forEach(([s,c,v],i)=>{const x=345+i*237;g.dot(x,737,7,c,v*(1-dup),true);txt(g,s,x+23,737,31,P.white,v*(1-dup),'left','anchor');});
  const B=dup*beat(b,'grammar',32);
  path(g,[[left,676],[left,696],[xOf(7)+W,696],[xOf(7)+W,676]],P.orange,2.4,B);
  term(g,'通用语法','Common grammar',960,761,36,P.orange,B,'center',B);
};
