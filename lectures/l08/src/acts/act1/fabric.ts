import {Stage,Clock,P,after,bent,chip,cycle,ease,ink,mix,on,off,ramp,signal, type XY} from './ink';

const leafX=[343,622,901,1180],spineX=[598,926],colors=[P.green,P.gold,P.purple,P.cyan];
const base=702,access=622,leaf=460,spine=239;
const cardX=(rack:number,index:number)=>leafX[rack]+(index-3.5)*22;
const spinePort=(s:number,r:number):XY=>[spineX[s]+(r-1.5)*35,spine+18];
const leafPort=(r:number,s:number):XY=>[leafX[r]+(s-.5)*38,leaf-16];

export function fatTree(g:Stage,b:Clock){
  const tree=on(b,'tree',50),lower=on(b,'eight',45),l=on(b,'leaf',38),s=on(b,'spine',46);
  const moving=on(b,'route',32),cost=on(b,'scale',50),power=on(b,'power',40);
  ink(g,'胖树 · Switched Fat-Tree',232,127,42,1,P.white,'left');
  // Four leaf switches each have a physical link into BOTH spines.
  for(let r=0;r<4;r++){
    const x=leafX[r],a=mix(.25,1,lower);
    for(let si=0;si<2;si++){
      const p=leafPort(r,si),q=spinePort(si,r);
      g.line([...p,...q],P.lightCyan,2.4,mix(.18,.72,s),false,true);
    }
    g.line([x,leaf+16,x,access-8],P.lightCyan,4,mix(.28,.97,l),false,true);
    g.rect([x-104,access-22,208,145],P.cyan,1.6,a,true);
    g.line([x-82,access,x+82,access],P.gold,4.5,a);
    for(let i=0;i<8;i++){
      const xx=cardX(r,i);
      g.line([xx,access,xx,base-16],P.cyan,2.3,a);
      chip(g,xx,base,16,34,P.cyan,a);
    }
    // When N doubles, each leaf acquires a second, separately connected eight-GPU node.
    const add=on(b,'scale',65);
    g.path([[x+66,leaf],[x+113,leaf],[x+113,764],[x+81,764]],P.lightCyan,2,add*.9,true);
    g.rect([x-104,751,208,62],P.cyan,1.6,add,true);
    g.line([x-82,764,x+82,764],P.gold,3,add);
    for(let i=0;i<8;i++){
      const xx=cardX(r,i);g.line([xx,764,xx,779],P.cyan,2,add);
      chip(g,xx,790,16,19,P.cyan,add);
    }
    g.glass([x-70,leaf-17,140,34],P.lightCyan,mix(.48,1,l));
    for(let k=0;k<6;k++)g.line([x-45+18*k,leaf-3,x-45+18*k,leaf+4],P.white,2.3,mix(.38,1,l));
  }
  for(let i=0;i<2;i++){
    const x=spineX[i];
    g.glass([x-109,spine-20,218,40],P.gold,mix(.38,1,s));
    for(let k=0;k<8;k++)g.line([x-72+k*21,spine-4,x-72+k*21,spine+5],P.gold,3,mix(.42,1,s));
  }
  ink(g,'Spine',424,spine,28,mix(.48,1,s),P.gold,'right');
  ink(g,'Leaf',235,leaf,28,mix(.48,1,l),P.lightCyan,'right');
  ink(g,'8-GPU NVLink',343,855,28,mix(.60,1,lower),P.cyan);
  // Cables are real routes: one selected die -> access bus -> leaf -> spine -> destination die.
  [[0,3,0,1,6],[3,1,1,4,0],[1,2,0,7,3],[2,0,1,1,5]].forEach(([r,d,si,i,j],k)=>{
    const x=leafX[r],xx=leafX[d],p=spinePort(si,r),q=spinePort(si,d);
    const path:XY[]=[[cardX(r,i),base-18],[cardX(r,i),access],[x,access],[x,leaf],
      leafPort(r,si),p,q,leafPort(d,si),[xx,leaf],[xx,access],[cardX(d,j),access],[cardX(d,j),base-18]];
    const u=cycle(after(b,'route'),265+k*21,k*.23);
    g.path(path,colors[k],2,moving*.42*ease(u/.12)*ease((1-u)/.12));
    signal(g,path,u,colors[k],moving,8);
    if(!k)signal(g,path,cycle(b.frame,340),P.lightCyan,.77*(1-moving),7);
  });
  // These unnumbered meters show direction of growth, not an invented cost law.
  g.line([1354,247,1354,718],P.axis,1.6);
  ink(g,'交换网络 · Fabric',1536,275,34,mix(.66,1,tree)*off(b,'route'));
  ink(g,'全对全 · All-to-All',1536,275,34,moving);
  ink(g,'N → 2N',1536,370,42,cost,P.gold,'center','formula');
  for(const [k,label] of ['Cost','Power'].entries()){
    const x=1431+145*k,y=646,height=mix(60,k?197:171,k?power:cost);
    g.line([x-19,y,x+71,y],P.axis,2,1,false,true);
    g.data([x,y-height,52,height],k?P.coral:P.gold,mix(.27,.91,k?power:cost));
    ink(g,label,x+26,698,28);
  }
}

// Three orthographic sections of ONE torus. The north-west chip makes both wrap edges
// visible, and has two distinct z ports to the same (x,y) in adjacent planes.
type Plane={x:number;y:number;dx:number;dy:number;die:number};
const planes:Plane[]=[
  {x:239,y:367,dx:80,dy:77,die:25},
  {x:783,y:335,dx:111,dy:105,die:44},
  {x:1432,y:367,dx:80,dy:77,die:25},
];
const at=(p:Plane,c:number,r:number):XY=>[p.x+c*p.dx,p.y+r*p.dy];
function planeWires(g:Stage,p:Plane,a:number){
  for(let i=0;i<4;i++){
    g.line([...at(p,0,i),...at(p,3,i)],P.green,3,a,false,true);
    g.line([...at(p,i,0),...at(p,i,3)],P.green,3,a,false,true);
  }
}
export function torus(g:Stage,b:Clock){
  const show=on(b,'planes',56),direct=on(b,'direct',40),six=on(b,'six',40);
  const wrap=on(b,'wrap',46),degree=on(b,'degree',30),bw=on(b,'bandwidth',46);
  ink(g,'环面直连网格 · TPU 3D Torus',219,120,43,1,P.white,'left');
  ink(g,'6 neighbors',1704,120,43,six,P.gold,'right','number');
  const c=planes[1],p=at(c,0,0),rowEnd=at(c,3,0),colEnd=at(c,0,3);
  planes.forEach((plane,i)=>planeWires(g,plane,(i===1?.58:mix(.14,.39,show))));
  const prev=at(planes[0],0,0),next=at(planes[2],0,0);
  const zm=bent([prev,[prev[0],211],[p[0]-12,211],[p[0]-12,p[1]]],26);
  const zp=bent([[p[0]+12,p[1]],[p[0]+12,250],[next[0],250],next],26);
  const wx=bent([p,[p[0],p[1]-48],[rowEnd[0]+55,p[1]-48],[rowEnd[0]+55,p[1]],rowEnd],28);
  const wy=bent([p,[p[0]-56,p[1]],[p[0]-56,colEnd[1]+48],[p[0],colEnd[1]+48],colEnd],28);
  const branches: [XY[],string,number][]=[
    [[p,at(c,1,0)],P.green,direct], [[p,at(c,0,1)],P.green,direct],
    [zm,P.purple,six],[zp,P.purple,six],[wx,P.lightCyan,wrap],[wy,P.lightCyan,wrap],
  ];
  branches.forEach(([pts,clr,a],i)=>{
    g.path(pts,clr,3+1.8*bw,a,true);
    signal(g,pts,cycle(b.frame,140+i*12,.13*i),clr,a,6.5);
  });
  planes.forEach((plane,i)=>{
    const main=i===1;
    for(let r=0;r<4;r++)for(let k=0;k<4;k++){
      const origin=!k&&!r,near=(k===1&&!r)||(r===1&&!k),across=(k===3&&!r)||(r===3&&!k);
      const focus=main?(origin?1:near?direct:across?wrap:0):origin?six:0;
      const clr=origin?(main?P.gold:P.purple):main&&across?P.lightCyan:P.green;
      chip(g,...at(plane,k,r),plane.die,plane.die,clr,mix(main?.58:mix(.19,.39,show),1,focus));
    }
    ink(g,['z − 1','z','z + 1'][i],plane.x+plane.dx*1.5,745,33,main?1:show,main?P.gold:P.purple,'center','formula');
  });
  ink(g,'回连 · Wraparound ICI',222,822,31,wrap*off(b,'degree'),P.lightCyan,'left');
  const sw=on(b,'noSwitch',36);
  ink(g,'恒定邻居度数 · Constant Degree',222,822,31,degree*off(b,'noSwitch'),P.green,'left');
  ink(g,'无中心交换机 · Switchless Pod',222,822,31,sw,P.green,'left');
  g.text('Jouppi et al., 2023',1692,822,18,'source',{align:'right',a:show});
}

export function topologyQuestion(g:Stage,b:Clock){
  const polite=on(b,'predict',42),crowd=on(b,'irregular',49),switches=on(b,'routing',30);
  const first=on(b,'tpu',36),second=on(b,'optical',36);
  // Keep the previous centre plane in register while the two outer slices dissolve.
  const move=ramp(b.frame,27,100),cardEnter=ramp(b.frame,85,40);
  const left=mix(planes[1].x,310,move),top=mix(planes[1].y,289,move);
  const dx=mix(planes[1].dx,138,move),dy=mix(planes[1].dy,112,move);
  const at=(c:number,r:number):XY=>[left+c*dx,top+r*dy];
  ink(g,'达利与迪恩 · Dally vs Dean',218,132,42,1,P.white,'left');
  const regular=bent([at(0,1),at(3,1),[left+3*dx+58,top+dy],[left+3*dx+58,top+dy-48],[left-57,top+dy-48],[left-57,top+dy],at(0,1)],23);
  for(let i=0;i<4;i++){
    g.line([...at(0,i),...at(3,i)],P.green,3,.72,false,true);
    g.line([...at(i,0),...at(i,3)],P.green,3,.72,false,true);
  }
  g.path(regular,P.green,4,mix(.35,1,polite)*(1-.69*crowd),true);
  const routes:XY[][]=[
    [at(0,0),at(1,0),at(1,1),at(2,1),at(2,3),at(3,3)],
    [at(0,3),at(1,3),at(1,1),at(2,1),at(3,1),at(3,0)],
    [at(0,2),at(0,1),at(1,1),at(2,1),at(2,2),at(3,2)],
  ];
  routes.forEach(path=>g.path(path,P.magenta,3,crowd*.69));
  for(let r=0;r<4;r++)for(let c=0;c<4;c++)
    chip(g,...at(c,r),mix(44,32,move),mix(44,32,move),P.green,mix(.83,.48,crowd));
  for(let i=0;i<3;i++){
    signal(g,regular,cycle(b.frame,220,i/3),P.green,polite*(1-.67*crowd),7);
    signal(g,routes[i],cycle(after(b,'irregular'),280+i*19,.21*i),P.pink,crowd,8);
    // Three streams must serialize at this same eastbound output port.
    const u=cycle(after(b,'routing'),115);
    const x=at(1,1)[0]+26+19*i+9*ease(u);
    g.dot(x,at(1,1)[1],5.5,P.gold,switches*(1-.65*ease(u)));
  }
  ink(g,'邻居接力 · Neighbor Relay',520,728,32,move*off(b,'irregular'));
  ink(g,'多跳拥塞 · Multi-hop Traffic',520,728,32,crowd,P.pink);
  const cards:[number,string,string,number,string][]=[
    [240,'TPU 8I / 8T','为何转向 · Why a Tree?',first,'tpu'],
    [510,'384-Chip Optical All-to-All','功耗代价 · Power Cost?',second,'optical'],
  ];
  for(const [i,[y,s,term,a,cue]] of cards.entries()){
    const out=(1-ramp(after(b,cue),-25,22))*cardEnter;
    const clr=i?P.magenta:P.green,sy=y+89;
    g.rect([963,y,717,172],P.gold,2,mix(.23,1,a)*cardEnter,true);
    ink(g,i?'GPU Fat-Tree':'TPU Torus',1002,sy,32,out,P.white,'left');
    if(!i){
      const path:XY[]=[[1311,sy],[1607,sy]];
      g.path(path,clr,2.8,out);
      for(let j=0;j<4;j++)chip(g,1311+98*j,sy,26,26,clr,out);
      signal(g,path,cycle(b.frame,100),clr,out,6);
    }else{
      const targets=[1311,1410,1509,1607],pivot:XY=[1459,sy-37];
      for(const x of targets){
        const dest:XY=[x,sy+34];g.path([pivot,dest],clr,2.3,out*.8);chip(g,...dest,26,19,clr,out);
      }
      g.glass([pivot[0]-34,pivot[1]-9,68,18],clr,out);
      signal(g,[[1311,sy+34],pivot,[1607,sy+34]],cycle(b.frame,124),P.gold,out,6);
    }
    ink(g,s,1002,y+54,34,a,P.white,'left');
    ink(g,term,1002,y+121,27,a,P.gold,'left');
    ink(g,'?',1612,y+86,77,a,P.gold);
  }
  // story.ts alone adds the timer to the now-static pose on frames [2007, 2187).
}
