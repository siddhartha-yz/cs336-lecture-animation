import {mix,type Pose} from '../../stage';
import {opening,raw} from '../../data/specimens';
import {knife} from '../../scenes/bench';
import {P,Clock,Stage,left,right,hit,ramp,term,mono,formula,rule,brace,chip,gain} from './instruments';

const pillars=[
  ['Basics',P.cyan],['Systems',P.green],['Scaling',P.gold],['Data',P.purple],['Alignment',P.magenta],
] as const;
const centers=[382,668,954,1240,1526];

// The first lecture's two halves meet at one physical socket. The large bench
// contracts into the foot of Basics; its two glass pieces keep their colors.
export function finale(g:Stage,b:Clock,title:string):Pose[]{
  const c=b.row.cues,f=b.frame,gate=new Stage(true),port=new Stage(true),end=new Stage(true);
  const dockFrames=42,dock=hit(b,'map',dockFrames),cut=hit(b,'lock',32),eq=hit(b,'accuracy',28);
  const recede=hit(b,'retire',44),strike=hit(b,'title',19);
  const gx=922,gy=470,atomX=1115,atomW=[216,275],gap=13,word=raw(opening),d=49,ox=left+28;
  const gateCenterX=(ox+atomX+atomW[0]+gap+atomW[1])/2,socketY=561;
  const letterA=1-hit(b,'map',22);
  term(gate,'字符 · Characters',ox,264,44,P.white,letterA);
  term(gate,'词元 · Token IDs',atomX,264,44,P.lightCyan,letterA);
  [...word].forEach((ch,i)=>mono(gate,ch,ox+(i+.5)*d,gy-6,45,letterA));
  rule(gate,ox,gy+46,word.length,d);
  const seam=ox+5*d;
  gate.line([seam,gy-64,seam,gy-40],P.gold,3,cut*(1-dock));
  brace(gate,ox+1,gy+66,5*d-4,P.cyan,.3+.7*cut);
  brace(gate,seam+2,gy+66,7*d-4,P.purple,.3+.7*cut);
  knife(gate,gx,gy,1);
  gate.line([gx+42,gy,atomX-21,gy],P.gold,2.5,.42+.58*cut,true,true);
  for(let i=0,x=atomX;i<2;i++){
    const [s,n]=opening[i],w=atomW[i],ink=i?P.purple:P.cyan,a=.26+.74*cut;
    gate.glass([x,gy-61,w,120],ink,a);
    mono(gate,s,x+w/2,gy-23,39,letterA);
    mono(gate,String(n),x+w/2,gy+28,35,letterA*cut);
    x+=w+gap;
  }
  const footer=gy+201;
  term(gate,'分词器 · Tokenizer',gx,footer,44,P.gold,letterA,'center');
  // The two output IDs address embedding rows, independently of word width.
  for(const [i,x] of [atomX+atomW[0]/2,atomX+atomW[0]+gap+atomW[1]/2].entries()){
    gate.line([x,gy+79,x,gy+142],i?P.purple:P.cyan,2,letterA*cut,true,true);
    mono(gate,'W['+opening[i][1]+']',x,gy+175,28,letterA*cut,i?P.purple:P.cyan);
  }
  gate.camera(mix(1,.125,dock),(centers[0]-gateCenterX)*dock,(socketY-gy)*dock,[gateCenterX,gy]);

  const landed=c.map+dockFrames,arch=ramp(f,landed,62);
  const footing=hit(b,'map',28),slot=ramp(f,landed,16);
  centers.forEach((x,i)=>{
    const [name,col]=pillars[i],rise=ramp(f,landed+i*6,62);
    // Basics grows from above the occupied socket, never through the miniature.
    const y=mix(i===0?socketY-40:602,311,rise),h=602-y;
    const a=arch*(1-.48*hit(b,'forge')*(i===0?0:1));
    if(h>1){
      port.glass([x-104,y,208,h],col,a);
      port.data([x-113,y,226,11],col,a);
      if(i)port.data([x-113,598,226,10],col,a);
    }
    const inside=ramp(rise,.86,.14)*a,cy=416;
    if(i===0){
      // Give the flying gate a visible target. The far wall closes only after landing.
      port.data([x-113,598,226,10],col,footing);
      port.line([x-96,socketY+28,x+96,socketY+28],P.gold,1.8,.86*footing*(1-slot),false,true,true);
      port.rect([x-96,socketY-28,192,56],P.gold,1.8,.86*slot,true,true);
      for(let j=0;j<3;j++)port.data([x-59,cy-39+24*j,118,10],col,inside);
    }else if(i===1){
      port.rect([x-45,cy-35,90,84],col,2,inside,true);
      for(let j=0;j<4;j++){
        const dx=-26+(j%2)*31,dy=-18+Math.floor(j/2)*29;port.data([x+dx,cy+dy,24,20],col,inside);
        for(const side of [-1,1])port.line([x+side*45,cy-22+j*18,x+side*61,cy-22+j*18],col,2,inside);
      }
    }else if(i===2){
      port.path([[x-64,cy-47],[x-64,cy+58],[x+67,cy+58]],col,2,inside,true);
      port.path(Array.from({length:34},(_,j)=>[x-52+j*3.4,cy-36+75*(1-Math.exp(-j/10))] as [number,number]),col,3,inside,true);
    }else if(i===3){
      for(const [j,s] of ['the cat','in the','hat'].entries())mono(port,s,x-64,cy-39+j*39,27,inside,P.white,'left');
    }else{
      port.path([[x-66,cy+20],[x-17,cy+20],[x+33,cy-24],[x+64,cy-24]],col,3,inside,true);
      port.path([[x-17,cy+20],[x+33,cy+57],[x+64,cy+57]],col,3,inside*.45,true);
      port.path([[x+44,cy-40],[x+51,cy-34],[x+63,cy-51]],P.green,2.6,inside);
    }
    term(port,name,x,655,33,P.white,a*ramp(rise,.55,.45),'center');
  });
  if(arch)port.data([252,264,1410*arch,14],P.gold,arch);
  const t=hit(b,'efficiency',20),rr=hit(b,'resources',20);
  term(port,'效率定律 · Efficiency',954,97,30,P.lightCyan,eq,'center');
  formula(port,'Accuracy',684,187,58,P.gold,eq);
  formula(port,'=',840,187,52,P.white,eq);
  formula(port,'Efficiency',1000,187,58,P.cyan,t);
  formula(port,'×',1155,187,49,P.white,t);
  formula(port,'Resources',1309,187,58,P.gold,rr);

  const forge=hit(b,'forge',40),grain=hit(b,'grain',24),ledger=hit(b,'budget'),next=hit(b,'next',45);
  port.path([[centers[0],678],[centers[0],727],[left,727],[left,770]],P.gold,2,forge,true);
  for(let i=0;i<2;i++){
    const x=left+28+i*238,col=i?P.purple:P.cyan;
    chip(port,[x,747,221,78],grain?String(opening[i][1]):opening[i][0],col,forge,36);
  }
  mono(port,'2 positions',735,790,32,ledger,P.lightCyan,'left');
  const nx=1264;
  port.line([975,790,nx-26,790],P.green,2,next,true,true);
  port.dot(nx,790,8,P.green,next,true);
  term(port,'L02 · Resource Accounting',nx+24,790,34,P.green,next);
  gain(gate,b.intro(.25)*(1-recede));
  gain(port,1-recede);
  gain(g,1-recede);
  // The shared edit freezes the final narrated pose for the 90 picture-only
  // frames. Land the slight push BEFORE that hold so the title stays legible.
  end.text(title,960,428,72,'format',{a:strike,rise:strike,color:P.gold});
  end.text('CS336 · L01',960,556,46,'format',{font:'math',a:hit(b,'title',26)});
  end.camera(1+.03*hit(b,'push',Math.max(1,b.row.frames-1-c.push)),0,0,[960,464]);
  return [port.pose,gate.pose,g.pose,end.pose];
}
