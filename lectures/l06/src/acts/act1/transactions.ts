import {type Painter, type Stage, type Pt, P, mix, enter, leave, context, phase, label, math, code, packet, rail} from './ink';

const n=32, sx=231, pitch=31, right=1333;
const cx=(i:number)=>sx+(i+.5)*pitch;
const mapTop=519, wordHeight=6.55;

// Physical storage: columns are banks, rows are distinct 32-bit words
// within a bank. In particular a column read is not a same-address broadcast.
export const banks: Painter = (g,b) => {
  const ports=enter(b,'ports',30),width=enter(b,'width',18),row=enter(b,'row',26),
    cycle=enter(b,'cycle',14),col=enter(b,'column',55),jam=enter(b,'collide',22),
    perm=enter(b,'remap',48),swz=enter(b,'swizzle',20);
  label(g,'共享内存 · Shared Memory',sx,112,43,P.white);
  math(g,'32 × 4 B',right,112,43,P.lightCyan,width);
  label(g,'Thread',sx,205,25,P.gold);
  label(g,'0',cx(0),250,21,P.gold,1,'center');
  label(g,'31',cx(31),250,21,P.gold,1,'center');
  const aligned=row*(1-col), queued=col*(1-perm);
  const transit=phase(b,'row',102);
  for(let i=0;i<n;i++){
    const x=cx(i),dest=mix(mix(x,cx(0),col),x,perm);
    const route:Pt[]=[[x,296],[x,319],[dest,375],[dest,399]];
    const direct=Math.max(aligned,perm);
    g.path(route,P.green,1.6,.78*direct);
    g.path(route,P.coral,1.6,.51*queued);
    packet(g,route,transit,P.green,.90*direct,3.1);
    packet(g,route,transit,P.coral,.90*queued,3.1);
    g.data([x-8,282,16,12],P.gold,context(ports));
    // One physical port for each of the 32 banks. Its bottom cell addresses
    // remain visible while the threads change which port they request.
    g.rect([sx+i*pitch,406,pitch-2,16],P.lightCyan,1.2,context(ports),true);
    for(let byte=0;byte<4;byte++)
      g.data([sx+i*pitch+2+byte*6.6,410,4.6,8],P.lightCyan,width);
    // Stagger labels: adjacent two-digit bank numbers must never touch.
    code(g,String(i),x,451+(i%2)*35,21,P.white,context(ports),'center');
    g.line([x-8,403,x+8,403],P.green,3,direct);
    if(i===0)g.line([x-8,403,x+8,403],P.coral,3,jam*queued);
    g.rect([sx+i*pitch,mapTop,pitch-2,wordHeight*n],P.lightCyan,1,.43,true);
  }
  // A single highlighted address per thread. Morphing column -> XOR layout
  // takes the *same* 32 logical words to different physical bank indices.
  for(let i=0;i<n;i++){
    const colIndex=mix(mix(i,0,col),i,perm), wordIndex=i*col;
    const box:[number,number,number,number]=[sx+colIndex*pitch+1.7,
      mapTop+wordIndex*wordHeight+1,pitch-5,wordHeight-2.1];
    g.data(box,P.green,aligned);g.data(box,P.coral,queued);g.data(box,P.purple,perm);
  }
  for(let k=1;k<n;k++)g.line([sx,mapTop+k*wordHeight,sx+pitch*n-2,mapTop+k*wordHeight],P.lightCyan,.8,.25);
  rail(g,sx,749,n*pitch-2,P.lightCyan,.75);
  label(g,'Bank 0',sx,790,25,P.lightCyan);
  label(g,'Bank 31',sx+n*pitch-2,790,25,P.lightCyan,1,'right');
  code(g,'bank = word % 32',right,232,26,P.white,context(ports));
  const alt=leave(b,'column'),redText=enter(b,'column',16)*leave(b,'remap'),
    red=enter(b,'conflict',14)*leave(b,'remap'),after=enter(b,'remap',18);
  label(g,'同行 · Row',right,334,36,P.green,row*alt);
  code(g,'M[0, lane]',right,398,26,P.white,row*alt);
  math(g,'1 cycle',right,510,66,P.green,cycle*alt);
  label(g,'同列 · Column',right,334,36,P.coral,redText);
  code(g,'M[lane, 0]',right,398,26,P.white,redText);
  math(g,'32-way',right,500,67,P.coral,red);
  label(g,'Bank Conflict',right,566,31,P.white,red);
  // Same logical column, different physical word layout (one XOR permutation).
  label(g,'交错 · Swizzling',right,334,36,P.purple,after);
  code(g,'bank = col ^ row',right,398,25,P.white,swz);
  math(g,'32 banks',right,500,55,P.green,swz);
  const t=enter(b,'address')*leave(b,'row');
  label(g,'1 address',right,492,40,P.white,t);
  label(g,'/ bank / cycle',right,550,30,P.lightCyan,t);
  // Row/column thumbnail keeps the requested (logical) column fixed while
  // the large map shows where its words now live.
  const tileA=col, tx=right,ty=636,cell=22;
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){
    g.rect([tx+c*cell,ty+r*cell,cell-3,cell-3],P.lightCyan,1,tileA);
    if(c===0)g.data([tx,ty+r*cell,cell-3,cell-3],P.coral,tileA);
    g.rect([tx+178+c*cell,ty+r*cell,cell-3,cell-3],P.lightCyan,1,perm);
    if(c===r)g.data([tx+178+c*cell,ty+r*cell,cell-3,cell-3],P.purple,perm);
  }
  g.line([tx+105,ty+42,tx+153,ty+42],P.purple,2.5,perm,true);
};

const lineX=399, word=27, lineW=word*n;
function cacheLine(g:Stage,y:number,h:number,which:'all'|'first',reveal:number,mark:number){
  const color=which==='all'?P.green:P.coral;
  g.rect([lineX-5,y-5,lineW+8,h+10],P.blue,2,context(reveal),true);
  for(let i=0;i<n;i++){
    const x=lineX+i*word,w=word-2;
    const use=which==='all'||i===0;
    g.data([x,y,w,h],P.blue,mix(.15,.28*(use?1:.65),reveal));
    if(use){
      const a=which==='all' ? Math.min(1,Math.max(0,mark*1.36-i/(n-1)*.36)) :mark;
      g.data([x,y,w,h],color,a);
    }
  }
}
export const coalescing: Painter = (g,b) => {
  const coal=enter(b,'coal'),warp=enter(b,'warp',26),burst=enter(b,'burst',30),
    bytes=enter(b,'bytes'),near=enter(b,'neighbors',32),whole=enter(b,'entire',19),
    stride=enter(b,'stride',27),fetch=enter(b,'fetch',33),waste=enter(b,'discard',16);
  label(g,'片外访存 · HBM',212,113,42,P.white,mix(.60,1,enter(b,'hbm')));
  label(g,'32–128 B / cache line',1690,117,32,P.lightCyan,bytes,'right');
  label(g,'合并 · Coalesced',212,218,33,P.green,context(coal));
  code(g,'M[0, 0..31]',890,218,28,P.white,context(near),'center');
  const ty=351;
  for(let i=0;i<n;i++){
    const x=lineX+(i+.5)*word;
    g.data([x-6,279,12,11],P.gold,context(warp));
    g.line([x,298,x,ty-18],P.gold,1.7,near,true);
  }
  code(g,'T0',lineX-29,283,22,P.gold,context(warp),'right');
  code(g,'T31',lineX+lineW+23,283,22,P.gold,context(warp));
  cacheLine(g,ty,50,'all',burst,near);
  rail(g,lineX,435,lineW-2,P.green,context(burst));
  math(g,'32 × 4 B = 128 B',lineX+lineW/2,472,30,P.white,context(bytes),'center');
  // The complete transaction flies as one packet. The efficiency counter
  // measures useful bytes *in the selected 128 B line*, not a device-wide rate.
  const dst=1458,pp:Pt[]=[[lineX+lineW+24,ty+25],[dst-23,ty+25]];
  g.path(pp,P.green,2,whole);
  if(whole>0){
    const t=phase(b,'entire',75),x=mix(pp[0][0],pp[1][0]-29,t);
    g.data([x,ty+17,29,16],P.green,whole);
  }
  g.glass([dst,332,205,88],P.green,context(whole));
  label(g,'SM',dst+103,376,36,P.white,context(whole),'center');
  math(g,'100%',dst+102,462,40,P.green,whole,'center');
  label(g,'跨步 · Strided',212,551,33,P.coral,context(stride));
  code(g,'M[0..31, 0]',890,551,28,P.white,stride,'center');
  const rowIds=[0,1,31], ys=[613,682,787];
  for(let r=0;r<3;r++){
    const y=ys[r],a=enter(b,'fetch',23,r*5);
    code(g,'row '+rowIds[r],lineX-37,y+16,22,P.white,context(stride),'right');
    cacheLine(g,y,30,'first',stride,a);
  }
  label(g,'⋮',lineX+10,749,26,P.lightCyan,context(stride),'center');
  label(g,'每行 · Per line',dst-40,623,29,P.white,fetch);
  math(g,'4 B / 128 B',dst-40,687,39,P.white,waste);
  math(g,'1 / 32',dst-40,774,56,P.coral,waste);
};
