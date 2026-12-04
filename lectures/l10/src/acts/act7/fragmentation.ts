import {Stage, Clock, P, anchor, before, bracket, clamp, ease, glass, hatch, ink, mix,
  on, pin, tile, travel} from './geometry';

const base=222, span=1472, barY=329, barH=96;
const address=(slot:number)=>base+slot/1024*span;

export function internalFragmentation(g:Stage,b:Clock) {
  const cache=on(b,'cache'), incoming=on(b,'prompt'), limit=on(b,'limit',48);
  const reserve=on(b,'reserve',65), stopped=on(b,'end',30), empty=on(b,'empty',70);
  const portion=span/8, cut=address(128), wasted=on(b,'internal',31);
  anchor(g,'预留最大上限缓冲区','Reserve Max 1024 Slots',1697,123,34,limit*before(b,'internal'),'right');
  ink(g,'HBM',base,156,49,1,P.lightCyan,'left');
  ink(g,'Contiguous KV cache',base+149,158,33,.58+.42*cache,P.white,'left');
  g.line([base,202,address(1024),202],P.axis,1.5,.78,false,true);
  for(let i=0;i<=8;i++){
    const xx=address(i*128);
    g.line([xx,195,xx,209],P.lightCyan,1.4,.83,false,true);
  }
  ink(g,'Req A',base,256,30,incoming,P.cyan,'left');
  ink(g,'20 tokens?',base+260,256,28,on(b,'twenty')*before(b,'reserve'),P.gold);
  ink(g,'1024 tokens',1694,253,33,limit,P.gold,'right');
  bracket(g,base,address(1024),285,11,P.gold,limit);
  // A single 1024-position address space. Major divisions count 128 positions;
  // a magnifier below resolves every position of the first division.
  g.rect([base,barY,span,barH],P.lightCyan,2,.76+.24*cache,true);
  const fill=travel(b,'buffer','end'), written=128*fill;
  tile(g,[base+2,barY+2,Math.max(0,written*span/1024-3),barH-4],P.cyan,1);
  tile(g,[cut+1,barY+1,span-portion-2,barH-2],P.coral,empty);
  hatch(g,[cut+3,barY+4,span-portion-6,barH-8],P.bg,.87*empty,14);
  for(let j=1;j<64;j++){
    const xx=address(16*j), major=j%8===0;
    g.line([xx,major?barY:barY+barH-11,xx,barY+barH],major?P.white:P.lightCyan,major?1.6:1.1,.77);
  }
  const guess=on(b,'twenty',36)*before(b,'reserve');
  tile(g,[base+2,barY+2,(address(20)-base-3)*guess,barH-4],P.gold,guess);
  g.line([base,barY-15,base+span*travel(b,'contiguous','reserve'),barY-15],P.gold,2.5,
    on(b,'contiguous')*(1-reserve),false,true);
  g.rect([base-8,barY-8,span+16,barH+16],P.gold,2.1,reserve,true,true);
  for(const n of [0,128,512,1024])ink(g,String(n),address(n),468,25,n===128?.47+.53*stopped:.88);
  const active=address(written);
  g.path([[active-7,barY-23],[active,barY-14],[active+7,barY-23]],P.gold,2.5,fill,true);
  const lo=222, zoomTop=554, cw=23, ch=12;
  g.path([[base,491],[base,514],[lo,zoomTop-11]],P.cyan,1.5,incoming,true);
  g.path([[cut,491],[cut,507],[lo+16*cw,zoomTop-11]],P.cyan,1.5,incoming,true);
  g.rect([lo-5,zoomTop-5,16*cw+7,8*ch+7],P.cyan,1.5,.75,true);
  for(let r=0;r<8;r++)for(let c=0;c<16;c++){
    const num=r*16+c, xx=lo+c*cw, yy=zoomTop+r*ch;
    g.rect([xx,yy,cw-3,ch-3],P.lightCyan,.9,.45,true);
    tile(g,[xx,yy,cw-3,ch-3],P.cyan,clamp(written-num));
  }
  ink(g,'128 written  ·  EOS',lo+8*cw,699,33,stopped,P.lightCyan);
  anchor(g,'提前结束锁死大片空尾','Early Stop Wastes Tail',lo,778,28,stopped);

  const x=834, w=860, y=597;
  const unknown=on(b,'unknown')*before(b,'buffer');
  ink(g,'EOS?',x+w/2,534,34,unknown,P.gold);
  const next=mix(x+11,x+w-11,travel(b,'twenty','limit'));
  pin(g,next,y+16,P.gold,unknown);
  ink(g,'1024 − 128 = 896',x+w/2,534,42,on(b,'tail'),P.white);
  g.rect([x,y,w,32],P.axis,1.4,.75,true);
  tile(g,[x,y,w/8,32],P.cyan,stopped);
  tile(g,[x+w/8,y,7*w/8,32],P.coral,empty);
  bracket(g,x+w/8,x+w,657,-8,P.coral,on(b,'trapped'));
  ink(g,'896 / 1024 = 87.5%',x+9*w/16,705,36,wasted,P.coral);
  anchor(g,'严重显存内部碎片','Massive Internal Fragmentation',1696,778,30,wasted,'right',P.coral);
}

const extents=[6,3,7,4,5,2,8,3,6] as const;
const holes=extents.filter((_,i)=>i%2===1);
const extentStarts=extents.map((_,i)=>extents.slice(0,i).reduce<number>((s,n)=>s+n,0));
const unit=span/extents.reduce<number>((s,n)=>s+n,0), need=8*unit;
const holeCenters=extentStarts.flatMap((v,i)=>i%2===1?[base+(v+extents[i]/2)*unit]:[]);

export function externalFragmentation(g:Stage,b:Clock) {
  const external=on(b,'external'), finish=on(b,'finish'), gaps=on(b,'gaps');
  const sum=on(b,'sum',76), probe=on(b,'scattered',36);
  anchor(g,'活跃块间残留窄缝','Gaps Between Slabs',216,127,34,external*before(b,'sum'));
  bracket(g,base,base+span,192,9,P.lightCyan,.76);
  ink(g,'HBM',base,250,42,1,P.lightCyan,'left');
  ink(g,'Old hard drives',1693,251,29,on(b,'disk')*before(b,'finish'),P.purple,'right');
  const colors=[P.blue,P.green,P.cyan,P.lightCyan,P.blue];
  g.rect([base-5,barY-5,span+10,barH+10],P.lightCyan,1.8,1,true);
  extents.forEach((n,i)=>{
    const x=base+unit*extentStarts[i], w=n*unit;
    if(i%2){
      const k=(i-1)/2;
      const release=k<2?b.row.cues.free+38*k:b.row.cues.stagger+38*(k-2);
      const freed=ease((b.frame-release)/51);
      tile(g,[x+2,barY+2,w-4,barH-4],P.lightCyan,1-freed);
      glass(g,[x+2,barY+2,w-4,barH-4],P.purple,freed);
      hatch(g,[x+4,barY+4,w-8,barH-8],P.purple,.65*freed,19);
      bracket(g,x+2,x+w-2,barY+barH+26,-7,P.purple,gaps);
    }else{
      tile(g,[x+2,barY+2,w-4,barH-4],colors[i/2]);
      for(let j=1;j<n;j++)g.line([x+unit*j,barY+barH-15,x+unit*j,barY+barH-4],P.white,1.25,.8);
    }
  });
  // Four actual destinations on the same address ruler. Pause the request over each hole.
  const scan=3*travel(b,'scattered','batch');
  let center=holeCenters[0];
  for(let i=1;i<4;i++)center+=(holeCenters[i]-holeCenters[i-1])*ease((scan-i+1-.28)/.68);
  glass(g,[center-need/2,221,need,52],P.gold,probe);
  ink(g,'New request',center,247,26,probe);
  const hit=probe*(.38+.62*Math.cos(scan*Math.PI)**6)*(.72+.28*on(b,'fit'));
  for(const sign of [-1,1]){
    const x=center+sign*need/2;
    g.line([x,278,x,barY-12],P.gold,1.6,probe,false,true,true);
    g.path([[x-6,barY-16],[x+6,barY-28]],P.coral,2.8,hit);
    g.path([[x-6,barY-28],[x+6,barY-16]],P.coral,2.8,hit);
  }
  ink(g,'Free extents',base,508,29,.62+.38*finish,P.purple,'left');
  const trayX=base, trayY=578;
  let available=0;
  holes.forEach((n,j)=>{
    const w=n*unit;
    const x=trayX+available+j*42*(1-sum), y=trayY;
    g.rect([x,y,w-4,47],P.purple,1.5,.38+.62*finish,true);
    tile(g,[x+2,y+2,w-8,43],P.purple,gaps);
    available+=w;
  });
  bracket(g,trayX,trayX+available-4,652,-8,P.purple,sum);
  ink(g,'Total free',trayX+available/2,693,27,sum);
  const gauge=1000;
  ink(g,'Contiguous fit',gauge,508,29,.56+.44*external,P.gold,'left');
  g.rect([gauge,trayY,need,47],P.gold,2,.64+.20*probe+.16*on(b,'slab'),true,true);
  tile(g,[gauge+2,trayY+3,Math.max(...holes)*unit-4,41],P.purple,sum);
  bracket(g,gauge,gauge+need,652,-8,P.gold,probe);
  ink(g,'Largest gap < request',gauge+need/2,698,27,probe);
  anchor(g,'总空余够却放不下','Free Total, Too Narrow',218,785,32,sum);
  anchor(g,'经典显存外部碎片','External Fragmentation',1694,785,32,external,'right',P.purple);
}
