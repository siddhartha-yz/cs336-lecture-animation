import {Stage, P, before, bracket, clamp, ease, ink, mix, move, on, term, tile, trace,
  type Painter, type Point} from './drawing';
import {opening, continuation} from './paging';

const physicalX=964, cellWidth=171, fullY=245, partialY=468, copyY=706;
const tableX=362, tableW=122, firstRow=[228,503], rowPitch=87;
const ports=[P.cyan,P.purple];
const emptyX=physicalX+3.5*cellWidth;
const slotX=(k:number)=>physicalX+k*cellWidth;

function word(g: Stage, x: number, y: number, value: string, color: string, a: number) {
  tile(g,[x,y-39,cellWidth-4,78],value,color,a,34);
}
function space(g: Stage, x: number, y: number, color: string, a: number) {
  g.rect([x,y-39,cellWidth-4,78],color,1.65,a,true,true);
}

type Addresses = {
  a: number; full: number; partial: number; refs: number; allocate: number;
  copy: number; redirect: number; writes: number; heads: number;
};
function sharedBranch(j: number, k: number): Point[] {
  const y=firstRow[j]+k*rowPitch, port=tableX+tableW;
  if(k===0) return [[port,y],[566+j*42,y],[566+j*42,fullY+j*32],[826,fullY+j*32],[826,fullY]];
  return [[port,y],[685+j*54,y],[685+j*54,partialY+j*35],[865,partialY+j*35],[865,partialY]];
}
function copyBranch(): Point[] {
  const y=firstRow[0]+rowPitch;
  return [[tableX+tableW,y],[650,y],[650,copyY],[physicalX-8,copyY]];
}
function lookup(g: Stage, writer: number, entry: number, t: number, a: number) {
  const route:Point[]=[...sharedBranch(writer,entry),[physicalX-8,entry===0?fullY:partialY]];
  trace(g,route,t,P.gold,a);
}
function addressBook(g: Stage, s: Addresses) {
  const {a,full,partial,refs,allocate,copy,redirect,writes,heads}=s;
  const p7:Point=[physicalX-8,fullY], p1:Point=[physicalX-8,partialY];
  for(let j=0;j<2;j++) {
    const color=ports[j], y=firstRow[j];
    ink(g,j===0?'A₁':'A₂',204,y+rowPitch/2,40,a,color);
    for(let k=0;k<2;k++) {
      const cy=y+k*rowPitch;
      ink(g,'L'+k,tableX-30,cy,28,a,P.white,'right');
      g.glass([tableX,cy-32,tableW,64],color,a);
      if(j===0 && k===1) {
        ink(g,'1',tableX+tableW/2,cy,33,a*(1-ease(redirect*2)));
        ink(g,'3',tableX+tableW/2,cy,33,a*ease(redirect*2-1));
      } else ink(g,k===0?'7':'1',tableX+tableW/2,cy,33,a);
    }
    g.path(sharedBranch(j,0),color,2.2,a*full,true,j===1);
    g.path(sharedBranch(j,1),color,2.2,a*partial*(j===0?1-redirect:1),true,j===1);
    if(j===0) g.path(copyBranch(),color,2.4,a*redirect,true);
  }
  g.line([826,fullY,...p7],P.lightCyan,2.7,a*full,true,true);
  g.line([865,partialY,...p1],P.lightCyan,2.7,a*partial,true,true);
  g.dot(826,fullY,5,P.lightCyan,a*full,true);
  g.dot(865,partialY,5,P.lightCyan,a*partial,true);

  opening.forEach((w,k)=>word(g,slotX(k),fullY,w,P.cyan,a*full));
  ink(g,'P7',1722,fullY,31,a*full,P.lightCyan);
  ink(g,'P1',1722,partialY,31,a*partial,P.lightCyan);
  ink(g,'P3',1722,copyY,31,a*allocate,P.lightCyan);
  for(let k=0;k<4;k++) {
    const x=slotX(k);
    if(k<3) {
      word(g,x,partialY,continuation[k],P.blue,a*partial);
      const u=ease(copy*1.4-k*.18);
      space(g,x,copyY,P.cyan,a*allocate*(1-u));
      const path: Point[]=[[x+(cellWidth-4)/2,partialY+43],[x+(cellWidth-4)/2,copyY-45]];
      trace(g,path,u,P.lightCyan,a*allocate*ease((1-u)/.2));
      word(g,x,copyY,continuation[k],P.cyan,a*ease((u-.7)/.3));
    } else {
      space(g,x,partialY,P.blue,a*partial*(1-writes));
      space(g,x,copyY,P.cyan,a*allocate*(1-writes));
      word(g,x,partialY,'mothers',P.purple,a*writes);
      word(g,x,copyY,'fathers',P.cyan,a*writes);
    }
  }
  ink(g,'2 refs',1722,fullY+53,26,a*refs*full,P.lightCyan);
  ink(g,'2 refs',1722,partialY+53,26,a*refs*partial*(1-ease(2*redirect)),P.lightCyan);
  ink(g,'1 ref',1722,partialY+53,26,a*refs*ease(2*redirect-1),P.lightCyan);
  ink(g,'1 ref',1722,copyY+53,26,a*refs*ease(2*redirect-1),P.lightCyan);
  // Two different writers approach one unfilled slot. Neither writes in the question.
  for(let j=0;j<2;j++) {
    const sign=j===0?-1:1, x0=emptyX+sign*104, x1=emptyX+sign*12;
    const targetY=j===0?mix(partialY,copyY,redirect):partialY;
    const yy=targetY-61+14*writes;
    const route:Point[]=[[x0,yy-82],[x0,yy-57],[x1,yy]];
    trace(g,route,heads,ports[j],a*(1-writes));
    const tip=a*ease((heads-.72)/.28)*(1-writes);
    g.path([[x1-5-sign*3,yy-14],[x1,yy],[x1+7-sign*3,yy-9]],ports[j],3,tip,true);
  }
}

export const twoWriters: Painter = (g,b) => {
  const full=mix(.68,1,on(b,'share')), partial=mix(.68,1,on(b,'agree'));
  term(g,'共用块','Shared block',184,99,b.intro()*before(b,'both'));
  term(g,'下一次写入','Next write',184,99,on(b,'both'));
  addressBook(g,{a:1,full,partial,refs:on(b,'copies'),allocate:0,copy:0,redirect:0,writes:0,
    heads:.74*move(b,'modify','continuation')+.26*move(b,'different','token')});
  const first=before(b,'agree'), next=before(b,'copies');
  lookup(g,0,0,move(b,'share','firstBlock'),first);
  lookup(g,1,0,move(b,'firstBlock','agree'),first);
  lookup(g,0,1,move(b,'agree','words'),next);
  lookup(g,1,1,move(b,'words','next'),next);
  const known=move(b,'agree','next');
  bracket(g,physicalX,mix(physicalX,slotX(3)-4,known),partialY+68,-9,P.lightCyan,known*next);
  const shared=on(b,'benefit')*before(b,'both');
  bracket(g,physicalX,slotX(4)-4,fullY-68,9,P.lightCyan,shared);
  // Keep the diagram and its open slot stationary for the spoken question and the hold.
};

function cursors(g: Stage, page: number, verify: number, read: number, checked: number, order: number) {
  term(g,'物理块','Physical block',216,136,page);
  term(g,'已核查前缀','Checked prefix',1006,136,verify);
  const x=220, pitch=70, y=588;
  for(let i=0;i<9;i++) {
    const fill=i===7?P.cyan:i===3?P.purple:null;
    g.rect([x+i*pitch,y,pitch-5,66],P.axis,1.4,page,true);
    if(fill) for(let k=0;k<4;k++)
      g.data([x+i*pitch+4+k*15,y+9,12,48],fill,page*.86);
    if(fill) ink(g,'P'+i,x+i*pitch+32,y+107,27,page,fill);
  }
  const lx=[274,617], dest=[7,3];
  for(let j=0;j<2;j++) {
    const cx=lx[j]+81;
    tile(g,[lx[j],257,162,78],'L'+j,j===0?P.cyan:P.purple,page,36);
    const px=x+(dest[j]+.5)*pitch, level=397+74*j;
    const route: Point[]=[[cx,335],[cx,level],[px,level],[px,y-9]];
    g.path(route,j===0?P.cyan:P.purple,2,page*.74,true,j===1);
    const loaded=ease(2*read-j);
    trace(g,route,loaded,P.gold,page);
    const current=j===0?1-ease((read-.48)/.10):1;
    g.path([[px-9,y-24],[px,y-12],[px+9,y-24]],P.gold,3,page*loaded*current,true);
  }
  const rx=1006, dx=164, cy=401;
  opening.forEach((value,k)=>{
    const cx=rx+k*dx;
    tile(g,[cx,cy-40,dx-5,80],value,P.purple,verify,33);
    const keep=clamp(4*checked-k);
    g.data([cx,cy+83,(dx-5)*keep,21],P.lightCyan,.88*verify*ease(keep/.1));
  });
  const tip=rx+4*dx*checked;
  g.line([tip,cy+56,tip,cy+129],P.gold,2.7,verify,false,true);
  bracket(g,rx,tip,cy+149,-9,P.gold,verify*ease(checked/.08));
  ink(g,'prefix',rx+2*dx,cy+196,32,verify,P.gold);
  g.line([rx,688,rx+4*dx-4,688],P.axis,1.6,verify,true,true);
  ink(g,'token order',rx+2*dx,744,32,verify);
  trace(g,[[rx,688],[rx+4*dx-5,688]],order,P.gold,verify);
}

export const splitOnWrite: Painter = (g,b) => {
  const book=before(b,'paging',48), page=on(b,'paging',30);
  term(g,'下一次写入','Next write',184,99,book*before(b,'copy'));
  term(g,'写时复制','Copy on write',184,99,on(b,'copy')*book);
  addressBook(g,{a:book,full:1,partial:1,refs:1,allocate:on(b,'split',30),
    copy:move(b,'partial','write'),redirect:move(b,'write','different'),
    writes:b.fade('different',.3),heads:1});
  const tails=before(b,'identical');
  lookup(g,1,0,move(b,'full','keep'),before(b,'split'));
  trace(g,copyBranch(),move(b,'tables','endings'),P.cyan,tails);
  lookup(g,1,1,move(b,'point','endings'),tails);
  lookup(g,0,0,move(b,'identical','prefix'),book);
  const verify=on(b,'speculative',36);
  cursors(g,page,verify,move(b,'memory','order'),move(b,'checking','reader'),move(b,'words','places'));
};
