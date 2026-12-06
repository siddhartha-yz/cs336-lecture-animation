import {Clock,Stage,P,L,R,arrow,brace,clamp,dim,hit,math,mix,rail,step,term,token,type} from './ink';
import {visible} from '../../data/specimens';

const corpus='the cat in the hat';
// The three lecture merges preserve all 18 bytes, including the space in "the ".
const walks:string[][]=[[...corpus]];
for(const [l,r] of [['t','h'],['th','e'],['the',' ']]){
  const prev=walks.at(-1)!,out:string[]=[];
  for(let i=0;i<prev.length;i++){
    if(prev[i]===l&&prev[i+1]===r){out.push(l+r);i++;}else out.push(prev[i]);
  }
  walks.push(out);
}
function matrix(g:Stage,x:number,y:number,w:number,h:number,nx:number,ny:number,col:string,a:number){
  const dx=w/nx,dy=h/ny;
  if(dx<=2||dy<=2)return;
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)g.data([x+i*dx+1,y+j*dy+1,dx-2,dy-2],col,a);
}
function trade(g:Stage,pos:number,ask:number,ctx:number,emb:number,head:number,tail:number,forward:number){
  const k=Math.round(pos),tape=walks[k],x=L,dx=40,cy=333;
  math(g,'V',L,133,64,1,P.gold,'left');
  rail(g,340,133,947);
  for(let i=0;i<4;i++){
    const xx=340+i*202;
    g.line([xx,122,xx,146],P.white,2);type(g,''+(256+i),xx,174,25,1,i===k?P.gold:P.white);
  }
  g.dot(340+202*pos,133,11,P.gold,1,true);
  g.tex('V \\to 10^6 \\; ?',R,133,48,'formula',{color:P.gold,a:ask,align:'right'});
  term(g,'序列压缩 · Shorter L',L,236,34);
  math(g,'L = '+tape.length,960,236,40,1,P.green,'right');
  let ix=0;
  tape.forEach(s=>{
    const w=s.length*dx,xx=x+ix*dx,ink=s.length>1?P.green:P.cyan;
    token(g,visible(s),xx,cy,w-3,65,ink,29);ix+=s.length;
  });
  const chars=tape.slice(-4).join('').length,end=x+corpus.length*dx;
  brace(g,end-chars*dx,end-3,401,13,P.gold,ctx);
  term(g,'末 4 词元',end-chars*dx-15,405,25,ctx,P.gold,'right');
  type(g,chars+' chars',end,442,25,ctx,P.gold,'right');
  // Input rows grow down; for h times the output projection, V is columns.
  const y=572,h=25,w=222,n=5;
  term(g,'Embedding',L,509,37,1,P.cyan);
  term(g,'LM Head',619,509,37,1,P.purple);
  matrix(g,L,y,w,3*h,n,3,P.cyan,.80);matrix(g,622,y,136,4*h,3,4,P.purple,.80);
  for(let i=0;i<3;i++){
    const a=clamp(pos-i);
    if(a){
      matrix(g,L,y+(3+i)*h,w,a*h,n,1,P.cyan,.78+.20*emb);
      matrix(g,759+i*44,y,42*a,4*h,1,4,P.purple,.78+.20*head);
    }
  }
  g.tex('V \\times D',L+w/2,799,43,'formula',{color:P.cyan,a:1,align:'center'});
  g.tex('D \\times V',757,799,43,'formula',{color:P.purple,a:1,align:'center'});
  const counts=new Map<string,number>();
  tape.forEach(s=>counts.set(s,1+(counts.get(s)??0)));
  const freqs=[...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'en'));
  const left=1129,right=R,base=437,pitch=(right-left)/freqs.length;
  term(g,'长尾稀疏 · Tail Sparsity',left,236,33,1,P.gold);
  rail(g,left,base+2,right);
  freqs.forEach(([s,v],i)=>{
    const a=v===1?1-.72*tail:1,c=v===1?P.gold:P.green,xx=left+i*pitch;
    g.data([xx+3,base-v*27,pitch-7,v*27],c,a);
    type(g,visible(s),xx+pitch/2,base+29,s.length>=3?20:24,a);
  });
  type(g,'n = 1',R,base+77,26,tail,P.gold,'right');
  const single=tape[0];
  token(g,visible(single),left,676,245,88,P.coral,51,Math.max(.19,forward));
  arrow(g,left+262,676,left+337,P.coral,forward);
  math(g,'1×',1572,665,66,forward,P.coral);
  term(g,'Forward Step',1572,733,30,forward,P.coral,'center');
}
export function tradeoff(g:Stage,b:Clock){
  const p=hit(b,'pack',36)+hit(b,'short',40)+hit(b,'context',45);
  trade(g,p,hit(b,'million')*(1-hit(b,'grow')),hit(b,'context'),hit(b,'embed'),hit(b,'head'),hit(b,'tail'),hit(b,'forward'));
}
const tradeEnd=(g:Stage)=>trade(g,3,0,1,1,1,1,1);

const names=['Llama 2','GPT-2','GPT-4','Llama 3','Qwen','GPT-4o'];
const values=[32_000,50_257,100_000,128_256,152_000,200_000];
const labels=['32,000','50,257','≈100K','128,256','≈152K','≈200K'];
const inks=[P.blue,P.cyan,P.purple,P.green,P.magenta,P.gold];
function species(g:Stage,acts:number[],zone:number,multiple:number){
  const base=510,ceiling=162,unit=(base-ceiling)/200_000;
  term(g,'词表规模 · Vocabulary',L,104,36);
  term(g,'多语言 · Multilingual',995,104,33,zone,P.gold,'center');
  const x0=L+117,x1=R;
  g.line([x0-20,base,x1,base],P.axis,2,1,false,true);
  g.line([x0-20,base+3,x0-20,ceiling-12],P.axis,2,1,false,true);
  for(const v of [0,100_000,200_000]){
    const y=base-v*unit;
    g.line([x0-31,y,x0-19,y],P.axis,2);
    math(g,v?v/1000+'K':'0',x0-45,y,27,1,P.white,'right');
  }
  // Put the band on the far side of the bars. No highlight can slice a value.
  const bx=R-2;
  g.path([[bx-11,ceiling],[bx,ceiling],[bx,base-100_000*unit],[bx-11,base-100_000*unit]],P.gold,3,zone,true);
  names.forEach((name,i)=>{
    const cx=445+i*224,a=acts[i],h=unit*values[i]*a;
    if(h>0)g.data([cx-47,base-h,94,h],inks[i],.94);
    term(g,name,cx,base+42,31,Math.max(.52,a),P.white,'center');
    if(a>.76)math(g,labels[i],cx,base-h-31,33,clamp((a-.76)/.24),inks[i]);
    if(i===3)type(g,'1002 × 128',cx,base+83,24,a*multiple,P.green);
    if(i===5)type(g,'o200k_base',cx,base+83,24,a,P.gold);
  });
}
const tx=625,ty=664,bw=24,bh=20;
function tile(g:Stage,pad:number,gpu:number,background=1){
  term(g,'张量对齐 · GPU Tile',L,674,31,background,P.gold);
  type(g,'GPT-2',L,742,29,background,P.cyan,'left');
  for(let j=0;j<64;j++){
    const x=tx+(j%16)*bw,y=ty+Math.floor(j/16)*bh;
    if(j<17)g.data([x,y,bw-3,bh-3],P.cyan,.88*background);
    else{
      const on=clamp(pad*47-(j-17));
      g.rect([x,y,bw-3,bh-3],P.gold,1.3,(.30+.7*on)*background,true,true);
    }
  }
  brace(g,tx,tx+16*bw-3,770,9,P.gold,gpu*background);
  type(g,'64',tx+8*bw,807,25,gpu*background,P.gold);
  math(g,'50,257 + 47',1114,681,46,pad*background,P.white,'left');
  math(g,'50,304 = 786 × 64',1114,765,48,gpu*background,P.gold,'left');
}
export function modern(g:Stage,b:Clock){
  const f=b.frame;
  if(f<24){tradeEnd(g);dim(g,1-.82*step(f,0,24));return;}
  const zone=hit(b,'zone',35);
  species(g,['llama2','gpt2','zone','llama3','qwen','o200k'].map(k=>hit(b,k,32)),zone,hit(b,'tile'));
  if(f<b.row.cues.pad){
    // The last 64-row block is already on the bench before its empty slots fill.
    tile(g,0,0,.24+.64*hit(b,'gpt2'));
    math(g,'100K – 200K',1384,735,55,zone,P.gold);
  }else tile(g,hit(b,'pad',55),hit(b,'tile',26));
}

function locked(g:Stage,x:number,y:number,a:number){
  const curve:[number,number][]=[];
  for(let i=0;i<=16;i++){const ang=Math.PI*(1+i/16);curve.push([x+16*Math.cos(ang),y+21*Math.sin(ang)]);}
  g.path(curve,P.gold,3,a);g.rect([x-23,y,46,34],P.gold,2.5,a);g.dot(x,y+12,3,P.gold,a);
}
const startY=309,rowH=32,colW=50,nCols=6;
const oldRows=[0,1,2,4.5,5.5];
function oldTable(g:Stage,x:number,col:string,a:number){
  for(const rr of oldRows){
    for(let j=0;j<nCols;j++)g.data([x+j*colW,startY+rr*rowH,colW-3,rowH-3],col,a);
  }
  for(let k=0;k<3;k++)g.dot(x+146,startY+101+k*10,2.7,col,a);
}
function newTable(g:Stage,x:number,col:string,b:Clock,side:number){
  const f=b.frame,c=b.row.cues,append=hit(b,'append',32),mean=hit(b,'mean',35);
  const w=nCols*colW;
  oldTable(g,x,col,1-.78*append);
  brace(g,x,x+w-3,265,-13,col,.72);
  math(g,'D',x+w/2,226,33,1,col);
  type(g,'0',x-15,startY+15,22,1,P.white,'right');
  type(g,'V−1',x-15,startY+5.5*rowH+15,22,1,P.white,'right');
  for(let i=0;i<3;i++){
    const y=575+i*56,a=step(f,c.append+i*6,32),seed=step(f,c.mean+i*3,30);
    if(!a)continue;
    g.rect([x-4,y-4,w+5,43*a],P.gold,2,a,true,true);
    if(a<.90)continue;
    for(let j=0;j<nCols;j++){
      const xx=x+j*colW;
      g.rect([xx+1,y+2,colW-5,30],col,1.3,a*.74,true);
      if(seed){
        // Each appended row starts with the same column-wise mean in this
        // matrix. Only after tuning are the three traces allowed to diverge.
        const tune=step(f,c.tune+2*j+3*i,33);
        const u=.26+.08*((j*7+side*3)%8),v=clamp(u+.13*Math.sin(1.8*j+i*2+side));
        const h=24*mix(u,v,tune)*seed;
        g.data([xx+5,y+29-h,colW-13,h],col,seed*(1-tune));
        g.data([xx+5,y+29-h,colW-13,h],P.green,seed*tune);
      }
    }
  }
  if(mean>0&&mean<1){
    // Collection travels down the sides; it never crosses a cell label.
    const xx=x+w+12;
    for(const rr of oldRows){
      const yy=startY+rr*rowH+14;
      g.line([x+w,yy,xx,yy],P.gold,1.8,Math.sin(Math.PI*mean));
      g.dot(xx,mix(yy,569,mean),3.3,P.gold,1-mean);
    }
    g.line([xx,startY,xx,569],P.gold,1.7,1-mean,false,true);
    g.dot(xx,mix(startY,569,mean),5,P.gold);
  }
  g.tex(append?'(V + k) \\times D':'V \\times D',x+w/2,796,40,'formula',{color:append?P.gold:P.white,a:1,align:'center'});
}
export function surgery(g:Stage,b:Clock){
  const f=b.frame,c=b.row.cues;
  if(f<28){
    const t=step(f,0,28);
    species(g,[1,1,1,1,1,1],1,1);dim(g,1-t);
    tile(g,1,1,1-.55*t);return;
  }
  const first=step(f,28,40);
  if(first<1){
    // Match cut: the last tile on the old gauge becomes a row-addressed table.
    for(let i=0;i<17;i++){
      const x0=tx+i%16*bw,y0=ty+Math.floor(i/16)*bh;
      g.data([mix(x0,538+i%6*colW,first),mix(y0,startY+Math.floor(i/6)*rowH,first),
        mix(bw-3,colW-3,first),mix(bh-3,rowH-3,first)],P.cyan,.86);
    }
    return;
  }
  const a=hit(b,'hidden'),lock=hit(b,'fixed'),active=hit(b,'append'),tagKeys=['chat','tool','vision'];
  const x1=538,x2=1261,w=nCols*colW;
  term(g,'词表手术 · Vocab Surgery',L,112,40);
  for(const [x,name,col] of [[x1,'\\mathrm{emb}',P.cyan],[x2,'\\mathrm{head}',P.purple]] as const){
    g.tex(`W_{${name}}`,x+w/2,168,50,'formula',{color:col,a:1,align:'center'});
  }
  type(g,'logits = h @ W_head.T',R,111,27,hit(b,'head'),P.purple,'right');
  newTable(g,x1,P.cyan,b,0);newTable(g,x2,P.purple,b,1);
  const mid=1028;
  term(g,'Transformer',mid,317,30,.44-.24*a,P.white,'center');
  for(let j=0;j<4;j++)g.glass([mid-71,363+j*25,142,18],P.blue,.46-.26*a);
  locked(g,mid,492,Math.max(.32*a,lock));
  arrow(g,x1+w+13,397,mid-86,P.cyan,hit(b,'embed')*(1-active));
  arrow(g,mid+84,397,x2-24,P.purple,hit(b,'head')*(1-active));
  const old=1-hit(b,'chat',17);
  if(old){
    token(g,'␣you',L,660,190,76,P.cyan,42,old);
    type(g,'ID 345',L+95,734,26,old,P.cyan);
    const by=startY+4.5*rowH+15;
    g.path([[L+198,660],[479,660],[479,by],[x1-12,by]],P.cyan,2.4,old,true);
    arrow(g,x1-43,by,x1-9,P.cyan,old);
  }
  const names=['<|im_start|>','<|tool_call|>','<|vision_pad|>'];
  type(g,'gist',L-9,702,31,hit(b,'gist')*(1-hit(b,'vision',1)),P.lightCyan,'left');
  names.forEach((s,i)=>{
    const on=hit(b,tagKeys[i],24),y=590+i*56;
    type(g,s,L-9,y,29,on,P.white,'left');
    arrow(g,501,y,x1-13,P.gold,on*active);
    if(!active&&on)for(const x of [x1,x2])g.rect([x-4,y-19,w+5,43],P.gold,1.8,.47*on,true,true);
  });
  if(f>=c.append){
    type(g,'V',x2-18,590,24,active,P.gold,'right');
    type(g,'V+k−1',x2-18,702,24,active,P.gold,'right');
  }
  if(f>=c.mean){
    term(g,'均值初值 · Mean Init',mid,608,26,hit(b,'mean'),P.gold,'center');
    g.tex('\\mu = \\frac{1}{V} \\sum_i w_i',mid,670,34,'formula',{color:P.gold,a:hit(b,'mean'),align:'center'});
  }
}
