import {Stage, Clock, P, anchor, before, bracket, clamp, ease, glass, ink, mix, on,
  pin, tile, wire, type Point} from './geometry';

export const blocks=[
  ['Four','score','and','seven'],
  ['years','ago','our','fathers'],
  ['brought','forth','',''],
] as const;
const frameOf=[7,1,3], blockColors=[P.gold,P.cyan,P.green] as const;

// Kwon et al., §4.3, single-request block table, redrawn from the original
// logical-and-physical-block-table.svg. Its last illustrated allocation contains
// only "brought". "forth" is the next position in the lecture's dark-stage example.
function sourceTable(g:Stage, b:Clock, paper:number, type:number) {
  if(paper<=0)return;
  g.paper([210,172,1500,588],paper);
  const label=(s:string,x:number,y:number,size=23)=>ink(g,s,x,y,size,type,P.bg);
  label('Request A',326,253,28);
  ink(g,'Prompt',246,310,23,type,P.bg,'left');
  ink(g,'Four score and seven years ago our',387,310,26,type,P.bg,'left','sample');
  ink(g,'Outputs',246,354,23,type,P.bg,'left');
  ink(g,'fathers  →  brought  →  …',387,354,25,type,P.bg,'left','sample');
  label('Logical KV blocks',534,413,27);
  label('Block table',936,413,27);
  label('Physical KV blocks',1451,226,28);
  label('GPU DRAM',1451,262,21);
  const x=319, y=457, cw=112, rh=55, px=1207, py=295, pr=43, pc=108;
  function cell(xx:number,yy:number,w:number,h:number,value:string,generated=false) {
    if(value)g.items.push({kind:'rect',box:[xx,yy,w,h],fill:P.gold,st:0,a:paper*(generated?.51:.18),main:true});
    g.rect([xx,yy,w,h],P.bg,1.1,paper,true);
    if(value)label(value,xx+w/2,yy+h/2,22);
  }
  for(let j=0;j<4;j++){
    label(String(j),275,y+(j+.5)*rh,22);
    for(let k=0;k<4;k++){
      const word=j===3||(j===2&&k!==0)?'':blocks[j][k];
      cell(x+k*cw,y+j*rh,cw,rh,word,(j===1&&k===3)||j===2);
    }
  }
  const tx=827, tw=110, tableY=462, th=45;
  for(let c=0;c<2;c++)for(let r=0;r<5;r++){
    const val=[['Frame','Filled'],['7','4'],['1','3 → 4'],['3','1'],['–','–']][r][c];
    g.rect([tx+c*tw,tableY+r*th,tw,th],P.bg,1.2,paper,true);
    label(val,tx+(c+.5)*tw,tableY+(r+.5)*th,22);
  }
  for(let j=0;j<9;j++){
    const logical=frameOf.indexOf(j);
    label(String(j),1668,py+(j+.5)*pr,22);
    for(let c=0;c<4;c++){
      const value=logical<0||(logical===2&&c!==0)?'':blocks[logical][c];
      cell(px+c*pc,py+j*pr,pc,pr,value,(logical===1&&c===3)||logical===2);
    }
  }
  for(let r=0;r<3;r++){
    const my=tableY+(r+1.5)*th, dst=py+(frameOf[r]+.5)*pr;
    g.line([x+4*cw+3,y+(r+.5)*rh,tx-5,my],P.bg,1.5,type,true);
    g.line([tx+tw*2+6,my,px-7,dst],P.bg,1.6,type,true);
  }
  // Follow the first logical-to-physical lookup across the three source columns.
  const highlight=on(b,'research',85)*type;
  g.rect([x-2,y-2,4*cw+4,rh+4],P.bg,2,highlight,true);
  g.rect([tx-2,tableY+th-2,2*tw+4,th+4],P.bg,2,on(b,'virtual')*type,true);
  g.rect([px-2,py+7*pr-2,4*pc+4,pr+4],P.bg,2,on(b,'paging',15)*type,true);
  ink(g,'Kwon et al., 2023 · vLLM / PagedAttention',1679,730,18,type,P.bg,'right','source');
}

export function pagedBlocks(g:Stage,b:Clock) {
  const peel=on(b,'paged',41);
  sourceTable(g,b,1-peel,before(b,'paged',17));
  anchor(g,'操作系统分页启示','OS Virtual Memory Paging',216,120,33,
    (.58+.42*on(b,'virtual'))*before(b,'paged'));
  const stage=ease((peel-.42)/.58), darkType=on(b,'slice',28), fixed=on(b,'fixed'), four=on(b,'four');
  const table=on(b,'table',58), physical=on(b,'physical',78);
  const left=338, pitch=135, rowY=(r:number)=>318+r*146;
  const poolX=1351, poolY=230, stride=58;
  anchor(g,'每块 4 词元逻辑连续','4-Token Logical Blocks',214,126,33,four);
  anchor(g,'物理显存任意散放','Non-Contiguous Physical HBM',1707,808,33,physical,'right',P.lightCyan);
  ink(g,'Logical KV',218,209,31,darkType,P.white,'left');
  ink(g,'Physical HBM',1700,172,33,darkType,P.white,'right');
  ink(g,'Block table',1104,207,28,table);
  // The two free positions in the last block have addresses, but no payload.
  for(let r=0;r<3;r++){
    const y=rowY(r), color=blockColors[r], group=on(b,'block'+r,30);
    ink(g,'Block '+r,304,y,26,darkType,P.white,'right');
    for(let c=0;c<4;c++){
      const xx=left+c*pitch, word=blocks[r][c];
      g.rect([xx,y-31,pitch-5,62],color,1.5,stage*(.47+.53*fixed),true,!word);
      if(word){
        const lit=on(b,'w'+(4*r+c),20);
        glass(g,[xx,y-31,pitch-5,62],color,lit);
        ink(g,word,xx+(pitch-5)/2,y,29,lit,P.white,'center','sample');
      }
    }
    bracket(g,left,left+4*pitch-5,y+54,-7,color,group);
    const py=poolY+(frameOf[r]+.5)*stride;
    const start=left+4*pitch+7, trunk=988+68*r;
    const path:Point[]=[[start,y],[trunk-19,y],[trunk,y+(py>y?19:-19)],
      [trunk,py+(py>y?-19:19)],[trunk+19,py],[poolX-12,py]];
    const u=ease(clamp(.42*table+.95*physical-r*.13));
    // A black under-stroke separates the three conductors where their addresses cross.
    wire(g,path,P.bg,u,stage,false,8);
    wire(g,path,color,u,stage,true);
  }
  for(let j=0;j<8;j++){
    const y=poolY+j*stride, r=frameOf.indexOf(j);
    const color=r<0?P.lightCyan:blockColors[r];
    g.rect([poolX,y,221,stride-7],color,r<0?1.2:2,stage*(r<0?.48:.78),true);
    ink(g,'Frame '+j,1697,y+(stride-7)/2,23,darkType,P.white,'right');
    for(let c=0;c<4;c++){
      const xx=poolX+12+c*51;
      g.rect([xx,y+10,43,stride-27],color,1.05,stage*.56,true);
      if(r>=0&&blocks[r][c])tile(g,[xx,y+10,43,stride-27],color,physical);
    }
  }
  bracket(g,poolX,poolX+221,739,-8,P.lightCyan,stage);
  const logical=on(b,'logical')*before(b,'physical');
  g.path([[left-13,rowY(0)-31],[left-23,rowY(0)-31],[left-23,rowY(2)+31],[left-13,rowY(2)+31]],
    P.gold,2.6,logical,true);
  ink(g,'4 positions / block',left,726,30,four,P.gold,'left');
  ink(g,'0 → 7     1 → 1     2 → 3',977,735,29,physical,P.white);
}

const privateColors=[P.cyan,P.purple,P.green] as const;

export function sharedPrefix(g:Stage,b:Clock) {
  const tables=on(b,'tables'), prefix=on(b,'prefix'), system=on(b,'system');
  const once=on(b,'once'), point=on(b,'point',90), samples=on(b,'samples',38), zero=on(b,'zero');
  const start=381, stride=145, cw=97, y0=285, rowPitch=152;
  const pool=1321, dest=[260,373], owners=['A','B','C'];
  anchor(g,'多请求同指物理块','Shared Physical Blocks',216,126,35,tables*before(b,'samples'));
  anchor(g,'系统提示只算存一次','Compute System Prompt Once',1702,147,29,once,'right',P.gold);
  ink(g,'Logical tables',216,175,28,1,P.white,'left');
  ['Block 0','Block 1','Tail'].forEach((s,j)=>ink(g,s,start+j*stride+cw/2,223,24,tables));
  ink(g,'Physical KV',pool,200,28,.68+.32*on(b,'address'),P.white,'left');
  const references=[on(b,'prefix'),on(b,'users'),on(b,'every')];
  for(let i=0;i<3;i++){
    const y=y0+i*rowPitch, a=.58+.42*references[i], col=privateColors[i];
    ink(g,'User '+(i+1),328,y,27,before(b,'samples')*a,P.white,'right');
    ink(g,'Sample '+(i+1),328,y,27,samples,P.white,'right');
    for(let j=0;j<3;j++){
      const x=start+j*stride, color=j===2?col:P.gold;
      glass(g,[x,y-24,cw,48],color,a);
      ink(g,j===2?owners[i]+'′':j===0?'A':'B',x+cw/2,y,28,a);
    }
    // Each logical prefix address leaves below its own cell. A and B have separate
    // collectors, and the private tail leaves from its right edge on its own wire.
    for(let j=0;j<2;j++){
      const x=start+j*stride+cw/2, bus=934+94*j, channel=y+45+23*j;
      const aRef=references[i]*prefix;
      wire(g,[[x,y+26],[x,channel],[bus,channel]],P.gold,1,aRef,false,j?1.8:2.6);
      pin(g,bus,channel,P.gold,aRef,4.5);
    }
    const tailY=496+i*86;
    const path:Point[]=[[start+2*stride+cw+5,y],[1084+61*i,y],
      [1132+61*i,tailY],[pool-12,tailY]];
    wire(g,path,P.bg,1,a,false,8);
    wire(g,path,col,1,a*mix(.40,1,on(b,'parallel')),true,2.3);
  }
  for(let j=0;j<2;j++){
    const x=934+94*j, y=dest[j];
    const far=y0+45+23*j+rowPitch*(references[1]+references[2]);
    wire(g,[[x,far],[x,y],[pool-12,y]],P.gold,1,prefix,true,j?1.8:2.6);
    pin(g,mix(x+9,pool-20,point),y,P.gold,Math.sin(Math.PI*point),5.2);
    glass(g,[pool,y-28,370,56],P.gold,.65+.35*system);
    ink(g,'Physical block '+(j?'B':'A'),pool+20,y,25,1,P.white,'left');
    for(let c=0;c<4;c++)tile(g,[pool+233+c*29,y-13,20,26],P.gold,on(b,'compute'));
  }
  const refs=references.reduce((n,a)=>n+Math.round(a),0);
  ink(g,'RefCount = '+refs+' each',pool+185,436,28,prefix,P.gold);
  for(let i=0;i<3;i++){
    const y=496+i*86, col=privateColors[i];
    glass(g,[pool,y-23,370,46],col,.72+.28*samples);
    ink(g,owners[i]+'′',pool+44,y,27,1);
    for(let k=0;k<=i;k++)tile(g,[pool+232+29*k,y-11,20,22],col,.74+.26*samples);
  }
  bracket(g,pool,pool+370,730,-9,P.lightCyan,.72+.28*on(b,'identical'));
  ink(g,'Duplicate KV = 0 B',pool+185,772,29,zero,P.green);
  anchor(g,'同提示多采样零冗余','Multi-Sample Zero Duplication',219,798,31,samples,'left',P.lightCyan);
}
