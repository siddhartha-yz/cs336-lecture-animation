import {Stage, P, before, bracket, ease, ink, mix, move, on, term, tile, trace,
  type Painter, type Point} from './drawing';
import {memoryHeight, memoryTop, pageLeft, pagePort, pageWidth, ruler} from './memory';

export const opening = ['Four','score','and','seven'];
export const continuation = ['years','ago','our','fathers'];
const words = [opening, continuation, ['brought','forth']];
const physical = [7,1,3];
const colors = [P.cyan,P.blue,P.lightCyan];

type Block = {slot: number; filled: number; color: string; a: number};
function pageBank(g: Stage, blocks: Block[], a: number) {
  ruler(g,a,true);
  for(let i=0;i<9;i++) {
    const x=pageLeft(i), block=blocks.find(item=>item.slot===i);
    g.rect([x+3,memoryTop,pageWidth-6,memoryHeight],P.axis,1.3,a,true);
    if(!block) continue;
    const dx=(pageWidth-18)/4;
    for(let k=0;k<block.filled;k++)
      g.data([x+9+k*dx,memoryTop+12,dx-4,memoryHeight-24],block.color,.88*block.a*a);
    g.rect([x+3,memoryTop,pageWidth-6,memoryHeight],block.color,2,block.a*a,true);
  }
}

export const fourWords: Painter = (g,b) => {
  const sheet=on(b,'paper',36)*before(b,'keys',30);
  const dark=on(b,'keys',30);
  const first=on(b,'first')*before(b,'next');
  const second=on(b,'next')*before(b,'neighbors');
  const active=[first,second,0];
  // Re-typeset the source grid: physical rows top to bottom are logical
  // blocks 1, 2 and 0, with the same empty words and intervening rows as Fig. 5.
  const x=944, y=249, cw=152, rh=72, rows=[5,0,2];
  if(sheet>0) {
    g.paper([192,139,1536,653],sheet);
    ink(g,'Key and value vectors',x+2*cw,y-46,32,sheet,P.bg);
    ink(g,'Query vector',393,374,32,sheet,P.bg);
    g.rect([307,419,172,75],P.bg,1.7,sheet,true);
    ink(g,'forth',393,457,34,sheet,P.bg);
    for(let r=0;r<=6;r++) g.line([x,y+r*rh,x+4*cw,y+r*rh],P.bg,1.4,sheet,false,true);
    for(let c=0;c<=4;c++) g.line([x+c*cw,y,x+c*cw,y+6*rh],P.bg,1.4,sheet,false,true);
    words.forEach((block,i) => {
      const yy=y+(rows[i]+.5)*rh;
      const lit=mix(1,i===0?1:.18,first)*mix(1,i===1?1:.18,second);
      ink(g,'Block '+i,x-32,yy,29,sheet,P.bg,'right');
      g.line([479,457,x-155,yy],P.bg,1.7,sheet*lit,true,true);
      block.forEach((word,k) => {
        const cx=x+(k+.5)*cw;
        ink(g,word,cx,yy,31,sheet*lit,P.bg);
        const speak=i===0?on(b,['four','score','and','seven'][k]):active[i];
        g.line([cx-40,yy+rh/2,cx+40,yy+rh/2],P.blue,3.2,sheet*speak*lit,false,true);
      });
    });
    g.text('Kwon et al., 2023',1684,745,22,'source',
      {font:'math',color:P.bg,a:sheet,align:'right'});
  }
  // Identical logical groupings now translate onto the preceding address ruler.
  // The numeric table is the paper's worked translation (blocks 7, 1 and 3).
  const visit=[move(b,'index','addressOf'),move(b,'attention','visit'),move(b,'history','order')];
  const select=[on(b,'index')*before(b,'attention'),on(b,'attention')*before(b,'history'),on(b,'history')];
  const bank=physical.map((slot,i)=>({slot,filled:words[i].length,color:colors[i],a:mix(.76,1,select[i])}));
  const beforeSheet=before(b,'paper');
  if(beforeSheet>0) ruler(g,beforeSheet);
  if(dark>0) {
    pageBank(g,bank,dark);
    const entries=dark*ease((b.remaining-1)/25);
    term(g,'物理块','Physical block',184,104,entries);
    words.forEach((block,i) => {
      const left=129+i*560, dx=136, yy=240, cx=left+2*dx;
      const lit=mix(1,mix(.18,1,select[i]),on(b,'index'));
      ink(g,'L'+i,cx,182,33,entries,colors[i]);
      for(let k=0;k<4;k++) {
        const box:[number,number,number,number]=[left+k*dx,yy,dx-3,76];
        if(k<block.length) tile(g,box,block[k],colors[i],entries*lit,28);
        else g.rect(box,colors[i],1.4,entries*lit,true,true);
      }
      const [px,py]=pagePort(physical[i]), lane=374+i*62;
      const route: Point[]=[[cx,yy+77],[cx,lane],[px,lane],[px,py]];
      g.path(route,colors[i],2,entries*mix(.18,.7,lit),true,i===2);
      trace(g,route,visit[i],P.gold,entries*select[i]);
      g.rect([pageLeft(physical[i])+1,memoryTop-3,pageWidth-2,memoryHeight+6],P.gold,2.8,
        entries*visit[i]*select[i],true);
    });
  }
  term(g,'逻辑块','Logical block',184,87,on(b,'grows')*before(b,'physical'));
};

export const sharePrefix: Painter = (g,b) => {
  const second=on(b,'second',32), same=on(b,'same'), tables=on(b,'tables');
  const split=on(b,'separate',27), sample=move(b,'sample','single');
  const suffix=on(b,'storage');
  const left=[310,494,678], right=[1066,1250,1434], w=128, y=248;
  const sharedSlots=[7,1], privateSlots=[3,5];
  const src=[P.cyan,P.purple];
  pageBank(g,[
    {slot:7,filled:4,color:colors[0],a:1},{slot:1,filled:4,color:colors[1],a:1},
    {slot:3,filled:2,color:P.cyan,a:split},{slot:5,filled:2,color:P.purple,a:split},
  ],1);
  term(g,'共享前缀','Shared prefix',184,79,b.intro()*before(b,'tables'));
  term(g,'块表','Block table',184,79,tables*b.exit());
  const routeAlpha=[1,second];
  [left,right].forEach((entries,j) => {
    const a=routeAlpha[j], column=j===0?'A':'B', sampleLabel=j===0?'A₁':'A₂';
    const center=entries[1]+w/2;
    ink(g,column,center,187,37,a*before(b,'sample'),src[j]);
    ink(g,sampleLabel,center,187,37,a*on(b,'sample'),src[j]);
    entries.forEach((x,k) => {
      const isShared=k<2;
      const av=a*(isShared?1:split);
      tile(g,[x,y,w,70],String(isShared?sharedSlots[k]:privateSlots[j]),src[j],av,35);
      if(isShared) {
        const px=pagePort(sharedSlots[k])[0], level=375+k*100;
        const sourceX=x+w/2;
        const junction: Point=[k===0?936:872,level];
        // Both table entries meet at an explicit junction before their one physical port.
        const path: Point[]=[[sourceX,y+71],[sourceX,level],junction];
        const visible=av*(j===0?1:same);
        g.path(path,src[j],2,visible*.74,true,j===1);
        const visit=k===0?move(b,'system','again'):move(b,'point','prefix');
        trace(g,[[sourceX,y+84],...path.slice(1)],visit,P.gold,visible);
        if(j===0) {
          const out: Point[]=[junction,[junction[0],level+32],[px,level+32],[px,memoryTop-5]];
          g.path(out,colors[k],2.5,1,true);
          g.dot(...junction,5,colors[k],1,true);
          trace(g,out,move(b,'keys','again'),P.lightCyan,k===0?same:0);
        }
      } else {
        const [px,py]=pagePort(privateSlots[j]), lane=527+j*25;
        const path: Point[]=[[x+w/2,y+71],[x+w/2,lane],[px,lane],[px,py]];
        g.path(path,src[j],2,split*.8,true,j===1);
        trace(g,path,move(b,'storage','own'),src[j],suffix);
      }
    });
  });
  // Switching to two samples changes the sources of the two lookups. KV stays put.
  ink(g,'prompt',941,103,29,sample,P.lightCyan);
  for(const [j,x] of [left[1]+w/2,right[1]+w/2].entries()) {
    const origin=mix(x,941,sample);
    const route: Point[]=[[origin,135],[origin,143],[x,143],[x,151]];
    g.path(route,src[j],1.8,routeAlpha[j],true,j===1);
  }
  bracket(g,pageLeft(7)+5,pageLeft(8)-5,564,-8,P.lightCyan,
    on(b,'shared')*before(b,'own'));
};
