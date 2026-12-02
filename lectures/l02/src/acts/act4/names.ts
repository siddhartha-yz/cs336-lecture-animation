import {Stage,Clock,P,mix,ease,u,math,mono,anchor,brace,arcArrow,
  arrow,code,charWidth,under,type Pt,bezier,arriving,departing,between} from './ink';

const origins=[P.lightCyan,P.gold,P.purple,P.green,P.magenta,P.blue,P.orange,P.pink];
export function positional(g:Stage,b:Clock){
  const gate=1-u(b,'chapterOut',28), old=u(b,'pytorch'),
    neg=u(b,'negative',19),chain=u(b,'chain',25),question=u(b,'count',30);
  const equal=u(b,'same',22), wrong=u(b,'wrong',40), pass=u(b,'silent',14),scramble=u(b,'scramble',81);
  if(gate>0){
    math(g,'IV',228,123,57,P.gold,gate);
    anchor(g,'命名张量代数','Readable Tensor Algebra',304,124,gate,P.white,39);
  }
  anchor(g,'匿名下标迷宫','Magic Axis Indices',226,124,arriving(1-gate)*departing(question));
  anchor(g,'转置困惑','Transpose confusion',226,124,arriving(question)*departing(pass));
  anchor(g,'同宽静默串味','Silent shape bug',226,124,arriving(pass),P.coral);
  const line1=code(g,'z = x @ y.transpose(-2, -1)',253,252,49,.62+.38*old);
  const line2=code(g,'x.view(B, S, H, D).transpose(1, 2)',253,346,41,.29+.71*chain);
  const n1=line1('-2'),n2=line1('-1'),n3=line2('1'),n4=line2('2');
  for(const [key,y,on] of [[n1,284,neg],[n2,284,u(b,'minusOne',16)],[n3,374,chain],[n4,374,u(b,'oneTwo',20)]] as const)
    under(g,key.l,key.r,y,P.coral,.9,on);
  const qa=(1-.8*equal)*question;
  math(g,'?',1422,195,70,P.coral,qa);
  arcArrow(g,[1393,183],[1288,144],[n1.mid,134],[n1.mid,213],question,P.coral,qa);
  arcArrow(g,[1392,201],[1332,231],[n2.mid+68,142],[n2.mid,214],question,P.coral,qa);
  math(g,'?',1463,322,55,P.coral,qa);
  arcArrow(g,[1436,307],[1352,255],[n3.mid+45,282],[n3.mid,315],question,P.coral,qa);
  arcArrow(g,[1433,326],[1375,350],[n4.mid+50,278],[n4.mid,315],question,P.coral,qa);

  // Colour denotes the originating example, not the numerical value of a feature.
  const xs=[318,1264],top=482,cw=42,ch=35;
  for(let side=0;side<2;side++){
    const t=side?scramble:0,x=xs[side];
    mono(g,side?'bad[:, s, :, d]':'x[:, s, :, d]',x+4*cw,438,29,side?P.coral:P.lightCyan,side?.28+.72*wrong:1);
    for(let r=0;r<8;r++)for(let c=0;c<8;c++){
      const cx=x+mix(c,r,t)*cw,cy=top+mix(r,c,t)*ch;
      const a=side?mix(.18,.97,wrong):mix(.88, r===0?1:.52,pass);
      g.data([cx,cy,cw-2,ch-2],origins[r],a);
    }
    brace(g,x,x+8*cw-2,top+8*ch+9,7,side?P.coral:P.cyan,.8);
    mono(g,'head',x+4*cw,804,25,P.white,.82);
  }
  mono(g,'batch',288,623,24,P.white,1,'right');
  mono(g,'batch',1234,623,24,P.white,.28+.72*wrong,'right');
  math(g,'B = H = 8',951,504,50,P.gold,equal);
  mono(g,'bad = x.transpose(0, 2)',949,575,28,P.coral,wrong);
  arrow(g,733,631,1122,631,P.coral,wrong);
  g.dot(760,702,8,P.green,pass,true);
  mono(g,'bad.shape == x.shape',968,702,26,P.green,pass);
}

const dims=['batch','seq','heads','hidden'];
const dimColors=[P.purple,P.cyan,P.gold,P.green];
const counts=[2,2,1,3],dimX=[400,754,1110,1475];
export function signature(g:Stage,b:Clock){
  const comment=u(b,'comment'), stale=u(b,'drift'), sign=u(b,'annotate',44),read=u(b,'float',26);
  const docs=u(b,'docs',30),zero=u(b,'zero',20),check=u(b,'check',25);
  anchor(g,'命名维度签名','jaxtyping annotations',224,124,1);
  const x=294,y=236,sz=36,body='x = torch.ones(2, 2, 1, 3)  ';
  mono(g,body,x,y,sz,P.white,.82-.55*sign,'left');
  const cx=x+body.length*charWidth(sz);
  mono(g,'# batch seq heads hidden',cx,y,sz,P.white,(.38+.62*comment)*(1-.78*sign),'left');
  under(g,cx,cx+24*charWidth(sz),y,P.coral,stale*(1-.72*sign),stale);
  const full='x: Float[torch.Tensor, "batch seq heads hidden"]',base=360,fs=40,fy=356;
  g.glass([281,305,1358,104],P.cyan,sign);
  const prefix='x: Float[torch.Tensor, "';
  // mono centers each ink box. At 40 px, bracketed runs and "seq" need
  // +2.34 and +8 px respectively to share the baseline of "batch".
  const bracketY=fy+2.34;
  mono(g,prefix,base,bracketY,fs,P.white,sign,'left');
  mono(g,'"]',base+(full.length-2)*charWidth(fs),bracketY,fs,P.white,sign,'left');
  dims.forEach((d,i)=>{
    const c=dimColors[i],pos=full.indexOf(d)*charWidth(fs)+base,m=pos+d.length*charWidth(fs)/2;
    const on=u(b,d,24),a=sign*(.52+.48*on),end=dimX[i],vy=600;
    mono(g,d,pos,d==='seq'?fy+8:fy,fs,c,a,'left');
    const src:Pt=[m,410],dst:Pt=[end,552];
    const pts=Array.from({length:21},(_,k)=>bezier(src,[m,476],[end,488],dst,k/20));
    g.path(pts,c,2.5,sign*(.25+.75*on),true);
    g.dot(end,552,5,c,sign*on,true);
    const n=counts[i],cw=65,xx=end-n*cw/2;
    for(let j=0;j<n;j++)g.data([xx+j*cw,vy,cw-3,62],c,.38+.62*on);
    brace(g,xx,xx+n*cw-3,682,10,c,.5+.5*read);
    mono(g,String(n),end,719,36,P.white,.85+.15*on);
  });
  anchor(g,'自解释形状','Static docs',265,806,docs,P.white,29);
  anchor(g,'零运行时开销','Zero overhead',724,806,zero,P.green,29);
  anchor(g,'单测','Runtime checker',1261,806,check,P.white,29);
}

function tensorSymbol(g:Stage,letter:string,up:string,down:string,x:number,y:number,a:number){
  math(g,letter,x,y,113,P.bg,a);
  math(g,up,x+43,y-40,40,P.bg,a);
  math(g,down,x+43,y+38,40,P.bg,a);
}
export function notation(g:Stage,b:Clock){
  const a=ease(b.remaining/24),names=u(b,'names'),einstein=u(b,'einstein',32),
    j=u(b,'sum',38), declare=u(b,'declare',42),out=u(b,'output',28);
  g.paper([179,135,1562,602],a);
  anchor(g,'爱因斯坦求和','Einstein summation',247,213,a,P.bg,36);
  math(g,'1916',248,296,32,P.bg,a*(.18+.82*einstein),'left','source');
  anchor(g,'声明式代数','Declarative algebra',1118,296,a*(.24+.76*names),P.bg,30);
  // One covariant and one contravariant j, shown as real super/subscripts.
  const y=430;
  tensorSymbol(g,'c','i','k',297,y,a);math(g,'=',427,y,74,P.bg,a);
  tensorSymbol(g,'a','i','j',541,y,a);
  tensorSymbol(g,'b','j','k',716,y,a);
  const xy:Pt[]=[[584,y+66],[584,563],[859,563],[859,344],[759,344],[759,y-68]];
  g.path(xy,P.bg,2.5,a*j,true);
  math(g,'∑',712,601,43,P.bg,a*j);
  math(g,'j',742,623,26,P.bg,a*j);
  arrow(g,944,430,1081,430,P.bg,a*names);
  const s='i j, j k -> i k',size=49,org=1150;
  const loc=code(g,s,org,y,size,a*(.22+.78*declare),P.bg);
  for(const [w,k] of [['j',0],['j',1]] as const){const t=loc(w,k);under(g,t.l,t.r,477,P.gold,a*j,j);}
  const l=loc('i k');under(g,l.l,l.r,477,P.green,a*out,out);
  const motion=between(b,'declare','output');
  // The free i and k leave their two factors and land in the output slots;
  // the two j marks remain attached to the summation on the left.
  for(const [letter,start,dx] of [['i',[583,390],0],['k',[759,468],2]] as const){
    const target:Pt=[l.l+(dx+.5)*charWidth(size),y+5];
    const sp:Pt=[start[0],start[1]+(letter==='i'?-30:34)];
    const pos=bezier(sp,[sp[0]+90,letter==='i'?283:666],[target[0],letter==='i'?293:642],target,ease(motion));
    g.dot(pos[0],pos[1],8,letter==='i'?P.cyan:P.green,a*Math.sin(Math.PI*motion),true);
  }
  anchor(g,'名字驱动计算','Names drive ops',1130,573,a*out,P.bg,30);
  g.text('Einstein, 1916 / Rogozhnikov, 2022',1682,692,22,'source',{align:'right',font:'serif',color:P.bg,a});
}
