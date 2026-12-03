import type {Shot} from '../../timeline';
import {Stage,Clock,P,after,bent,between,chip,cycle,ease,ink,mix,on,off,ramp,signal,type XY} from './ink';

function branch(g:Stage,from:XY,to:XY,t:number,ink:string,st:number,a:number){
  if(t>0)g.line([...from,mix(from[0],to[0],t),mix(from[1],to[1],t)],ink,st,a,false,true);
}

// Both sides receive the same logical demand; these are two possible fabrics,
// not a cable physically joining a TPU to an NVIDIA rack.
export function convergence(g:Stage,b:Clock){
  const router=on(b,'router',35),dispatch=on(b,'tokens',35);
  const tree=on(b,'switched',82),virgo=on(b,'virgo',43),both=on(b,'converge',52);
  const source:XY=[960,411];
  // One token, one selected expert. Both hardware diagrams replay the SAME dispatch.
  // Unequal inter-arrival times and repeated destinations expose bursts at one rack.
  const dispatches=[[0,2],[36,0],[70,2],[91,2],[143,3],[201,1],[235,0],[307,3],[331,1],[392,1],[446,2]];
  const events=dispatches.map(([start,dest],i)=>({
    dest,age:((after(b,'tokens')-start)%512+512)%512,clr:i%3===1?P.cyan:P.gold,
  }));

  ink(g,'稀疏专家 · MoE Routing',960,112,42,off(b,'converge'));
  ink(g,'软硬趋同 · Convergent Evolution',960,112,35,both,P.gold);
  for(const bank of [0,1]){
    const xc=bank?1424:496, input:XY=[bank?1082:838,411];
    const root:XY=[xc,262], xs=[xc-208,xc-76,xc+76,xc+208];
    const t=bank?1:tree,alpha=bank?.93:mix(.22,1,tree);
    const bankColor=bank?P.cyan:P.green;
    const spineColor=P.gold;
    const label=bank?'GPU Fat-Tree':'TPU 8I · Inference';
    ink(g,label,xc,115,39,bank?1:on(b,'inference',36));
    const trunk=bent([input,[bank?1110:810,411],[bank?1110:810,262],root],20);
    g.path(trunk,spineColor,2.5,t*.72);
    for(let i=0;i<4;i++){
      const which=i<2?-1:1,leaf:XY=[xc+which*133,454],end:XY=[xs[i],601];
      if(i%2===0){
        branch(g,leaf,root,t,spineColor,3,alpha);
        g.glass([leaf[0]-53,leaf[1]-15,106,30],spineColor,alpha);
        for(let k=0;k<4;k++)g.line([leaf[0]-29+19*k,450,leaf[0]-29+19*k,458],P.gold,2,alpha);
      }
      branch(g,end,leaf,t,bankColor,2.7,alpha);
      g.line([end[0],end[1],end[0],627],bankColor,2.4,alpha);
      const basePath=bent([input,[bank?1112:808,411],[bank?1112:808,572],end],27);
      const loose=dispatch*(1-t);
      g.path(basePath,bankColor,1.8,loose*.58);
      let received=0;
      for(const e of events){
        if(e.dest!==i)continue;
        const u=(e.age-49)/151;
        signal(g,basePath,u,e.clr,loose,8);
        signal(g,[...trunk,leaf,end],u,e.clr,t*dispatch,8);
        received=Math.max(received,ramp(e.age,185,13)*(1-ramp(e.age,203,23))*dispatch);
      }
      g.glass([xs[i]-49,627,98,68],bankColor,mix(.41,.91,router));
      g.rect([xs[i]-54,622,108,78],P.gold,2.2,received);
      ink(g,'E'+i,xs[i],661,33,mix(.59,1,router),P.white,'center','formula');
    }
    g.glass([xc-93,240,186,44],spineColor,t);
    for(let k=0;k<7;k++)g.line([xc-55+18*k,258,xc-55+18*k,266],P.white,2.5,t);
    ink(g,bank?'全对全 · All-to-All':'TPU 8T · 跨柜 Virgo',xc,767,31,bank?both:virgo,bank?P.cyan:P.gold);
  }
  // The central token fountain feeds both alternative routes. Port dots remain outside the label.
  g.line([960,738,960,466],P.purple,2,mix(.35,.86,router),true,true);
  for(const e of events){
    const t=e.age/49;
    if(t<1){
      const a=dispatch*ease(t/.12)*ease((1-t)/.12);
      chip(g,960,mix(730,467,t),24,16,e.clr,a);
    }
  }
  g.glass([838,369,244,84],P.purple,mix(.66,1,router));
  ink(g,'MoE Router',...source,32);
  ink(g,'词元 · Tokens',960,797,29,dispatch,P.white);
}

type RackBox={x:number;y:number;w:number;h:number};
const large:RackBox={x:767,y:221,w:930,h:506};
const small:RackBox={x:233,y:257,w:641,h:439};
// A port pitch is a count, never a rounded screen coordinate. Groups of four columns
// share a module; the optical backplane, not a direct die-to-die diagonal, carries traffic.
function opticalRack(g:Stage,box:RackBox,pop:number,light:number,traffic:number,time:number){
  const {x,y,w,h}=box,dx=w/24,top=y+.35*h,dy=(h*.65)/16,capH=h*.108;
  const centers=(col:number)=>x+(col+.5)*dx;
  g.rect([x-12,top-11,w+24,h*.65+22],P.pink,1.65,mix(.28,.88,light),true);
  const busY=y-23;
  g.line([x+w/12,busY,x+w*11/12,busY],P.pink,4.5,mix(.30,.90,light),false,true);
  for(let group=0;group<6;group++){
    const cx=x+w*(group+.5)/6,ww=w/6-12;
    g.line([cx,busY,cx,y],P.pink,3,mix(.29,1,light));
    g.glass([cx-ww/2,y,ww,capH],P.pink,mix(.48,1,light));
    for(let port=0;port<4;port++){
      const xx=centers(group*4+port),a=mix(.24,.83,light);
      g.line([xx,y+capH*.35,xx,y+capH*.64],P.pink,3.5,a);
      // Take each fiber to a gutter BEFORE it enters the 16 × 24 plane.
      g.path([[xx,y+capH],[xx,y+capH+18],[xx+dx*.46,top-24],[xx+dx*.46,top-11]],P.pink,1.8,a);
    }
  }
  for(let r=0;r<16;r++)for(let c=0;c<24;c++){
    const a=ease((pop-.23*(r/15+c/23))/.54);
    chip(g,centers(c),top+(r+.5)*dy,dx*.73,dy*.72,P.cyan,mix(.24,.91,a));
  }
  for(const [i,source,dest,r,d] of [[0,1,19,4,11],[1,10,6,14,1]]){
    const pathToBus=(c:number,row:number):XY[]=>{
      const xx=centers(c),gx=xx+dx*.46,yy=top+(row+.5)*dy;
      // Slot -> gutter -> transceiver -> module uplink. No beam cuts across unrelated NPUs.
      const moduleX=x+w*((c-c%4)/4+.5)/6;
      return [[xx,yy],[gx,yy],[gx,top-24],[xx,y+capH+18],[xx,y+capH],[xx,y+capH*.5],
        [moduleX,y+capH*.5],[moduleX,busY]];
    };
    const route=[...pathToBus(source,r),...pathToBus(dest,d).reverse()];
    const a=traffic*.90;
    g.path(route,i?P.gold:P.pink,2,a*.68);
    signal(g,route,cycle(time,224+i*33,.44*i),i?P.gold:P.pink,a,6);
    for(const [c,row] of [[source,r],[dest,d]])
      chip(g,centers(c),top+(row+.5)*dy,dx*.73,dy*.72,i?P.gold:P.pink,a);
  }
}

export function cloudMatrix(g:Stage,b:Clock){
  const optical=on(b,'optical',45),matrix=on(b,'matrix',32),a=on(b,'ascend',46),n=on(b,'h200',42);
  const light=on(b,'fiber',48),pop=on(b,'count',94),traffic=on(b,'domain',39);
  // Re-open the unanswered optical question from the earlier hold. Its border
  // becomes the physical high-bandwidth domain; the label clears before resizing.
  const leave=1-ramp(b.frame,43,21),zoom=ramp(b.frame,64,88),reveal=ramp(b.frame,91,76);
  const gx=large.x-12,gy=large.y+.35*large.h-11,gw=large.w+24,gh=large.h*.65+22;
  g.rect([mix(963,gx,zoom),mix(510,gy,zoom),mix(717,gw,zoom),mix(172,gh,zoom)],
    P.gold,2,1-reveal,true);
  ink(g,'384-Chip Optical All-to-All',1002,564,34,leave,P.white,'left');
  ink(g,'功耗代价 · Power Cost?',1002,631,27,leave,P.gold,'left');
  ink(g,'?',1612,596,77,leave,P.gold);
  const start=g.items.length;
  ink(g,'昇腾超节点 · CloudMatrix 384',219,115,43,mix(.52,1,matrix),P.white,'left');
  ink(g,'光纤交换机柜 · Optical Switch Racks',large.x+large.w,130,31,mix(.53,1,optical),P.pink,'right');
  opticalRack(g,large,pop,mix(.39,1,light),traffic,after(b,'domain'));
  const chartX=218,base=662;
  ink(g,'单芯算力 · Dense Matmul',chartX,273,37,mix(.58,1,a),P.white,'left');
  g.line([chartX,base,649,base],P.axis,2,1,false,true);
  // Only the ordering is given in the lecture, so the comparison has no numerical scale.
  g.data([274,base-117,99,117],P.blue,mix(.38,1,a));
  g.data([490,base-218,99,218],P.green,mix(.30,1,n));
  ink(g,'<',434,543,46,n,P.white,'center','formula');
  ink(g,'Ascend 910',324,711,29);ink(g,'H200',539,711,30);
  ink(g,'16 × 24 = 384',1231,807,48,on(b,'count',28),P.gold,'center','number');
  if(reveal<1)for(let i=start;i<g.items.length;i++)g.items[i].a*=reveal;
}

export function powerTax(g:Stage,b:Clock,table:Record<string,Shot>){
  // Pick up the optical rack at exactly the previous shot's settled position, then dolly it left.
  const dolly=ramp(b.frame,27,118),readout=on(b,'power',28),four=between(b,'power','four');
  const groq=on(b,'groq',32),cost=on(b,'penalty',40),eff=on(b,'efficiency',42);
  const box={x:mix(large.x,small.x,dolly),y:mix(large.y,small.y,dolly),
    w:mix(large.w,small.w,dolly),h:mix(large.h,small.h,dolly)};
  const prev=table.huawei_cloudmatrix_384_optical_rack;
  opticalRack(g,box,1,1,1-.23*on(b,'audit',27)*(1-readout),prev.frames-1-prev.cues.domain+b.frame);
  const show=ramp(b.frame,104,50),base=688,unit=98,x0=1154,x1=1460,bw=135;
  ink(g,'CloudMatrix 384',small.x,154,43,show,P.white,'left');
  ink(g,'等算力整机功耗 · System Power',1026,136,38,show,P.white,'left');
  g.line([1035,base,1711,base],P.axis,2,show,false,true);
  const h=unit*(1+3*four);
  g.data([x0,base-unit,bw,unit],P.green,show);
  g.data([x1,base-h,bw,h],P.coral,show*mix(.42,1,readout));
  ink(g,'1.0×',x0+bw/2,base-unit-44,44,show,P.green,'center','number');
  ink(g,'≈4.0×',x1+bw/2,base-h-50,60,on(b,'four',14),P.coral,'center','number');
  ink(g,'NVIDIA',x0+bw/2,739,30,show);
  ink(g,'Optical 384',x1+bw/2,739,30,show);
  const ref=on(b,'equivalent',32);
  g.line([x0+bw+15,base-unit,x1-14,base-unit],P.white,1.5,.76*ref,false,false,true);
  for(let k=1;k<4;k++)g.line([x1+bw+18,base-unit*k,x1+bw+35,base-unit*k],P.coral,2,cost);
  ink(g,'Groq Pure SRAM  ↔  Optical Brute Force',small.x,793,29,groq,P.gloss,'left','gloss');
  ink(g,'能效与制造 · Power vs Manufacturability',1370,815,27,eff,P.white);
}

export function blackwell(g:Stage,b:Clock){
  const copper=on(b,'copper',55),eight=on(b,'eight',26);
  const all=on(b,'fullRack',79),outer=on(b,'outer',47),rule=on(b,'rule',36);
  const enter=mix(75,0,on(b,'nvl',72));
  ink(g,'HGX H100',398,153,43);
  ink(g,'GB200 NVL72',973+enter,118,48,on(b,'nvl',34),P.gold);
  ink(g,'液冷铜缆 · Copper Backplane',973+enter,186,29,copper);
  // Left: eight physical dies on one NVSwitch. Right: 18 four-GPU trays, not 72 racks.
  g.rect([207,315,383,349],P.green,2,1,true);
  for(let r=0;r<2;r++)for(let c=0;c<4;c++){
    const x=260+c*90,y=394+176*r;
    g.line([x,y,x,483],P.gold,3,.88);
    chip(g,x,y,52,54,P.green,.91);
  }
  g.line([241,483,559,483],P.gold,7,.91,false,true);
  ink(g,'NVLink · 8 GPUs',398,735,37,mix(.53,1,eight),P.green,'center','number');
  const lx=714+enter,ty=249,ww=521,hh=458;
  g.rect([lx,ty,ww,hh],P.gold,2,mix(.35,1,copper),true);
  const bus=lx+ww/2;
  g.line([bus,ty+17,bus,ty+hh-17],P.gold,7,mix(.34,1,copper),false,true);
  for(let r=0;r<9;r++)for(let h=0;h<2;h++){
    const rowY=ty+43+r*46,xx=lx+25+h*267;
    const fill=r===0?eight:ramp(after(b,'fullRack'),(r-1)*6+h*3,46);
    g.rect([xx,rowY-17,204,34],P.gold,1.5,mix(.20,.82,copper),true);
    g.line([h?xx:xx+204,rowY,bus,rowY],P.gold,3,mix(.23,1,copper));
    for(let j=0;j<4;j++)
      chip(g,xx+28+49*j,rowY,31,19,P.cyan,mix(.19,1,fill));
  }
  ink(g,'72 GPUs',bus,773,48,all,P.gold,'center','number');
  ink(g,'9×',649,477,42,all,P.gold,'center','number');
  // A narrow outer fabric still exists, even when the inner island spans a rack.
  const port:XY=[lx+ww,463],leaf:XY=[1365,463],remote:XY=[1658,463];
  const spines:XY[]=[[1437,334],[1569,334]],destinations:XY[]=[[1597,595],[1709,595]];
  branch(g,port,leaf,outer,P.cyan,2.5,.88);
  for(const sp of spines){
    g.path([leaf,sp,remote],P.cyan,2.5,outer,true);
    g.glass([sp[0]-38,sp[1]-12,76,24],P.cyan,outer);
  }
  for(const dst of destinations){
    g.path([remote,[dst[0],524],dst],P.cyan,2,outer,true);
    g.rect([dst[0]-29,dst[1],58,57],P.cyan,2,outer,true);
    for(let j=0;j<3;j++)g.line([dst[0]-16,dst[1]+13+j*14,dst[0]+16,dst[1]+13+j*14],P.cyan,2,outer);
  }
  g.glass([leaf[0]-23,leaf[1]-10,46,20],P.lightCyan,outer);
  g.glass([remote[0]-23,remote[1]-10,46,20],P.lightCyan,outer);
  signal(g,[port,leaf,spines[0],remote,[destinations[1][0],524],destinations[1]],cycle(b.frame,195),P.cyan,outer,6);
  ink(g,'InfiniBand',1526,228,33,outer,P.cyan);
  ink(g,'Fat-Tree',1526,277,27,outer);
  ink(g,'内快外慢 · Fast Inner, Slow Outer',1526,759,31,rule);
}
