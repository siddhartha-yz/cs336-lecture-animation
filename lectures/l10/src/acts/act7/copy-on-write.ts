import {Stage, Clock, P, anchor, before, bracket, ease, glass, ink, mix, on,
  pin, tile, wire, type Color, type Point} from './geometry';
import {blocks} from './paging';

const start=490, pitch=232, width=217, fullY=278, partialY=451;
const finalCell=start+3*pitch+width/2;

function wordCell(g:Stage,x:number,y:number,word:string,color:Color,a:number, wordInk=a,h=64) {
  if(h<=0)return;
  if(word){
    glass(g,[x,y-h/2,width,h],color,a);
    ink(g,word,x+width/2,y,33,wordInk,P.white,'center','sample');
  }else{
    g.rect([x,y-h/2,width,h],color,2,a,true,true);
  }
}
function blockName(g:Stage,n:string,y:number,a=1,ref=2,refInk=a) {
  ink(g,'Block '+n,217,y,33,a,P.white,'left');
  g.line([387,y,465,y],P.lightCyan,1.7,a,false,true);
  pin(g,381,y,P.lightCyan,a,4.8);
  glass(g,[1462,y-26,238,52],P.gold,refInk);
  ink(g,'RefCount = '+ref,1581,y,26,refInk);
}
function fullBlock(g:Stage,a:number,letters:number,refInk:number) {
  blockName(g,'0',fullY,1,2,refInk);
  blocks[0].forEach((word,i)=>wordCell(g,start+i*pitch,fullY,word,P.gold,a,letters));
  bracket(g,start,start+3*pitch+width,fullY+57,-7,P.gold,a);
}

export function twoWriters(g:Stage,b:Clock) {
  const both=on(b,'two'), prompt=on(b,'prompt'), full=on(b,'full'), partial=on(b,'partial');
  const slot=on(b,'slot'), points=on(b,'point'), write=on(b,'write',64), collision=on(b,'fourth');
  const aWord=on(b,'fathers',30), bWord=on(b,'mothers',30);
  anchor(g,'双分支共享未满尾块','Shared Partial Block (Ref=2)',215,133,35,
    on(b,'shared')*before(b,'ask'));
  fullBlock(g,.65+.35*full,prompt,points);
  blockName(g,'1',partialY,1,2,points);
  blocks[1].forEach((word,c)=>wordCell(g,start+c*pitch,partialY,c===3?'':word,
    c===3?P.gold:P.lightCyan,.55+.45*(c===3?slot:partial),prompt));
  bracket(g,start,start+2*pitch+width,partialY+57,-7,P.lightCyan,partial);

  const left=748, right=1449, cw=238, top=620;
  const reads=points*before(b,'fathers');
  // Both logical writers read both physical pages through these two west-side buses.
  // Clear the read paths before the writers try to modify the last slot.
  for(const [i,x] of [left,right].entries()){
    const color=i?P.purple:P.cyan, bus=351+15*i, y=707+11*i;
    wire(g,[[x+cw/2,top+62],[x+cw/2,y],[bus,y],[bus,fullY],[377,fullY]],color,1,reads,true);
    wire(g,[[bus,partialY],[377,partialY]],color,1,reads,true);
  }
  const tipY=partialY+43;
  const wires:Point[][]=[
    [[left+cw/2,top-8],[left+cw/2,558],[finalCell-44,558],[finalCell-22,tipY]],
    [[right+cw/2,top-8],[right+cw/2,534],[finalCell+45,534],[finalCell+22,tipY]],
  ];
  for(const [i,color] of [P.cyan,P.purple].entries()){
    const x=i?right:left, a=i?bWord:aWord;
    glass(g,[x,top,cw,58],color,.50+.50*both);
    ink(g,'0  /  1',x+cw/2,top+29,26,reads);
    ink(g,i?'Sample B':'Sample A',x-25,top+29,27,both,P.white,'right');
    ink(g,i?'mothers':'fathers',x+cw/2,top+29,33,a,P.white,'center','sample');
    wire(g,wires[i],color,mix(.16,1,write),a,true,2.8);
  }
  ink(g,'?',finalCell,partialY,45,collision,P.gold);
  g.rect([start+3*pitch-5,partialY-37,width+10,74],P.gold,2.3,on(b,'collision'),true);
  anchor(g,'采出分叉词元撞槽','Divergent Writes Collide',216,554,29,aWord,'left',P.lightCyan);
  anchor(g,'共享块写入冲突咋办？','How to Handle Collision?',960,751,36,on(b,'ask'),'center',P.gold);
  // The compositor freezes this pose, holds the last subtitle, and adds the only
  // gold arc at (960,831) on the first of the 180 post-speech frames.
}

export function copyOnWrite(g:Stage,b:Clock) {
  const cow=on(b,'cow'), same=on(b,'same',35)*before(b,'diverge',32);
  const noCopy=on(b,'zero')*before(b,'diverge',32), diverge=on(b,'diverge');
  const allocate=on(b,'allocate',104), copy=on(b,'copy',75), write=on(b,'write',50);
  const y2=645, top=mix(partialY+38,y2-32,allocate), height=64*allocate;
  anchor(g,'块粒度写时复制语义','Block Copy-on-Write (CoW)',215,131,34,cow*before(b,'full'));
  fullBlock(g,1,1,1);
  anchor(g,'满前缀块永久共享','Full Earlier Blocks Shared',1698,190,30,on(b,'full'),'right',P.gold);
  const read=before(b,'diverge',32), sharing=on(b,'share');
  for(const [i,x] of [594,1001].entries()){
    const color=i?P.purple:P.cyan;
    glass(g,[x,630,239,58],color,read);
    ink(g,i?'Sample B':'Sample A',x+119.5,659,26,read);
    wire(g,[[x+119.5,620],[x+119.5,564+23*i],[finalCell-30+60*i,564+23*i],
      [finalCell-30+60*i,499]],P.green,1,read*(.36+.34*same+.30*sharing),true);
  }
  const ref=2-Math.round(copy);
  blockName(g,'1',partialY,1,ref);
  for(let c=0;c<3;c++)wordCell(g,start+c*pitch,partialY,blocks[1][c],P.lightCyan,1);
  wordCell(g,start+3*pitch,partialY,'',P.gold,1-Math.max(same,write));
  wordCell(g,start+3*pitch,partialY,'x',P.green,same);
  wordCell(g,start+3*pitch,partialY,'fathers',P.cyan,write);
  ink(g,'x = x',finalCell,393,29,same,P.green);
  ink(g,'0 copies',1507,394,27,noCopy,P.green);
  ink(g,'Sample A',218,partialY+49,24,diverge,P.cyan,'left');
  ink(g,'fathers',336,partialY+49,24,on(b,'fathers')*before(b,'write'),P.cyan,'left','sample');

  // Grow the duplicate from the lower edge of its parent. No travelling border or
  // duplicated letter can pass over the three words that stay in physical block 1.
  const center=top+height/2;
  const copyType=copy*ease((allocate-.83)/.17);
  blockName(g,'1′',y2,copy,1,copy);
  for(let c=0;c<4;c++){
    const x=start+c*pitch;
    if(c<3)wordCell(g,x,center,blocks[1][c],P.purple,allocate,copyType,height);
    else{
      wordCell(g,x,center,'',P.purple,allocate*(1-write),0,height);
      wordCell(g,x,center,'mothers',P.purple,write,write,height);
    }
  }
  ink(g,'Sample B',218,y2+47,24,diverge,P.purple,'left');
  ink(g,'mothers',336,y2+47,24,on(b,'mothers')*before(b,'write'),P.purple,'left','sample');
  for(let c=0;c<3;c++){
    const x=start+c*pitch+width/2;
    g.line([x,partialY+40,x,top-9],P.purple,1.5,copy*(1-.76*write),false,true,true);
    pin(g,x,mix(partialY+41,top-9,copy),P.purple,Math.sin(Math.PI*copy)*allocate,4.7);
  }
  bracket(g,start,start+3*pitch+width,y2+57,-8,P.purple,copy);
  anchor(g,'仅分叉写入瞬间裂变','Split Partial Block on Write',1696,788,33,allocate,'right',P.lightCyan);
  // At the kernel handoff the two completed last slots are the write destinations.
  const keep=on(b,'keep',43);
  g.line([start,fullY+61,start+(3*pitch+width)*keep,fullY+61],P.gold,2.3,keep,false,true);
  const settle=on(b,'kernel',45);
  for(const [y,c] of [[partialY,P.cyan],[y2,P.purple]] as const)
    tile(g,[start+3*pitch,y+40,width*settle,4],c,settle);
}
