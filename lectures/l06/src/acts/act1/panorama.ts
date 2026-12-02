import {type Painter, type Stage, type Pt, P, mix, enter, leave, phase, context, label, math, code, rail} from './ink';

const SM=148, launchCount=160, tail=launchCount-SM;
export const waves: Painter = (g,b) => {
  const device=enter(b,'sms',16),launch=enter(b,'launch',18),one=enter(b,'first',32),
    two=enter(b,'tail',28),idle=enter(b,'idle',15);
  const x=222,y=273,rw=1476,rh=340;
  label(g,'波次量化 · Wave Quantization',x,119,43,P.white,mix(.64,1,enter(b,'wave')));
  label(g,'B200',x+rw,119,44,P.lightCyan,1,'right');
  code(g,'gridDim.x',x,210,28,P.white,context(enter(b,'blocks')));
  math(g,'= 160 blocks',x+200,208,39,P.gold,launch);
  math(g,'1 heavy block / SM',x+rw,209,28,P.white,launch,'right');
  // Logical launch queue above the fixed die. The coloured prefix leaves
  // for wave one; its short suffix remains until the tail is dispatched.
  const queue=enter(b,'blocks',24), qx=733,qw=563,qy=196;
  g.rect([qx,qy,qw,22],P.gold,1.5,queue,true);
  const firstFraction=SM/launchCount;
  g.data([qx+3,qy+4,(qw-6)*firstFraction*launch,14],P.lightCyan,launch*(1-one));
  g.data([qx+3+(qw-6)*firstFraction,qy+4,(qw-6)*(1-firstFraction)*launch,14],P.gold,launch*(1-two));
  g.rect([x,y,rw,rh],P.lightCyan,2,context(device),true);
  // 37 × 4 physical slots; no filler tiles. The last wave reuses those slots.
  for(let i=0;i<SM;i++){
    const col=i%37,r=Math.floor(i/37),xx=x+23+col*38.9,yy=y+24+r*76;
    const box:[number,number,number,number]=[xx,yy,29,61];
    g.rect(box,P.lightCyan,1.4,context(device)*mix(.68,.19,two),true);
    const fill=enter(b,'first',18,col*.45);
    g.data(box,P.lightCyan,fill*mix(.91,.14,two));
    if(i<tail)g.data(box,P.gold,two);
  }
  const ty=672,pre=leave(b,'first'),firstText=one*leave(b,'tail');
  label(g,'SMs',x,ty,36,P.lightCyan,pre);
  math(g,'148',x+116,ty,54,P.white,device*pre);
  label(g,'Wave 1',x,ty,43,P.lightCyan,firstText);
  label(g,'Wave 2',x,ty,43,P.gold,two);
  math(g,'148 / 148',766,ty,54,P.lightCyan,enter(b,'full',16)*leave(b,'tail'),'center');
  math(g,'12 / 148',766,ty,54,P.gold,two,'center');
  label(g,'active',984,ty+4,29,P.white,one);
  math(g,'136 idle',x+rw,ty,55,P.coral,idle,'right');
  const mod=enter(b,'mod'),many=enter(b,'four');
  rail(g,x,741,rw,P.axis,.74);
  code(g,'num_blocks % num_SMs == 0',x+7,799,29,P.white,mod);
  label(g,'or',977,798,29,P.lightCyan,many,'center');
  math(g,'num_blocks ≥ 4 × num_SMs',x+rw,798,34,P.gold,many,'right');
};

const workloads=['GELU','Softmax','MatMul'];
const methods=['Manual PyTorch','Built-in','torch.compile','CUDA C++','Triton'];
const tones=[P.lightCyan,P.gold,P.orange];
const descriptions=['Elementwise','Row reduction','2D tiling'];
const gelu=(v:number)=>.5*v*(1+Math.tanh(.79788456*(v+.044715*v*v*v)));

function drawGelu(g:Stage,x:number,y:number,a:number,t:number){
  const X=(v:number)=>x+21+(v+3)/6*180,Y=(v:number)=>y+80-v*19;
  g.line([X(-3),Y(0),X(3),Y(0)],P.white,1,.48*a);
  g.line([X(0),y+18,X(0),y+93],P.white,1,.4*a);
  const pts:Pt[]=Array.from({length:39},(_,i)=>{const v=-3+6*i/38;return [X(v),Y(gelu(v))];});
  g.path(pts,P.lightCyan,2.8,a);
  const v=-2.65+t*5.3;g.dot(X(v),Y(gelu(v)),4.5,P.gold,a);
}
function drawSoftmax(g:Stage,x:number,y:number,a:number){
  // The two actual lecture rows [5,5,5] and [0,0,100]: probability mass,
  // not raw logits. Subtracting the row maximum makes both rows finite.
  for(const [group,logits] of [[5,5,5],[0,0,100]].entries()){
    const t=logits.map(v=>Math.exp(v-Math.max(...logits))),z=t.reduce((u,v)=>u+v,0);
    const left=x+20+group*101,base=y+85;
    g.line([left-2,base+3,left+77,base+3],P.gold,1.5,.70*a);
    t.forEach((v,i)=>{
      const h=59*v/z;
      if(h>.1)g.data([left+i*27,base-h,20,h],P.gold,a);
    });
  }
}
function tileMap(g:Stage,x:number,y:number,a:number,t:number){
  // The same output tile receives one A row × B column product along K.
  const unit=8,order=4,mat=unit*order,oy=y+40;
  const draw=(ox:number,mode:'a'|'b'|'c')=>{
    const color=mode==='a'?P.lightCyan:mode==='b'?P.gold:P.orange;
    g.rect([ox,oy,mat,mat],color,1.4,a);
    for(let i=1;i<order;i++){
      g.line([ox+i*unit,oy,ox+i*unit,oy+mat],color,1,.65*a);
      g.line([ox,oy+i*unit,ox+mat,oy+i*unit],color,1,.65*a);
    }
    const k=Math.min(order-1,Math.floor(t*order));
    if(mode==='a')g.data([ox+1,oy+unit+1,mat-2,unit-2],color,.62*a);
    if(mode==='b')g.data([ox+2*unit+1,oy+1,unit-2,mat-2],color,.62*a);
    const col=mode==='a'?k:2,row=mode==='b'?k:1;
    g.data([ox+col*unit+1,oy+row*unit+1,unit-2,unit-2],color,a);
  };
  draw(x+12,'a'); draw(x+99,'b'); draw(x+186,'c');
  math(g,'×',x+72,oy+mat/2,20,P.white,a,'center');
  math(g,'=',x+159,oy+mat/2,20,P.white,a,'center');
}

export const panorama: Painter = (g,b) => {
  const left=187,cx=516,pitch=242,cw=226,top=255,step=151,h=111;
  const methodsCue=['eager','builtin','compile','cuda','triton'];
  const rowCue=['gelu','softmax','matmul'];
  const meta=enter(b,'workloads'), five=enter(b,'five'), measure=enter(b,'bench'), asm=enter(b,'ptx');
  // Start with one real call and its trace, then open the comparison to
  // the other workloads and methods. Five columns compute the same operator.
  const single=leave(b,'workloads',32);
  code(g,'F.gelu(x)',cx,120,33,P.lightCyan,single);
  g.line([cx+236,120,cx+373,120],P.gold,2.2,single,true);
  label(g,'CUDA kernel',cx+404,120,34,P.white,single);
  math(g,'3 × 5',left,138,69,P.white,mix(.62,1,enter(b,'route')));
  label(g,'算子 × 写法',left,206,30,P.white,context(meta));
  for(let col=0;col<5;col++){
    const x=cx+col*pitch,method=enter(b,methodsCue[col],18);
    const a=mix(.22,1,method);
    if(col===2)code(g,methods[col],x+cw/2,196,25,P.white,a,'center');
    else label(g,methods[col],x+cw/2,196,30,P.white,a,'center');
    g.line([x+14,233,x+cw-14,233],P.purple,2.2,method);
    for(let r=0;r<3;r++){
      const y=top+r*step,on=enter(b,rowCue[r],22);
      const intact=r===0&&col===1?single:0;
      const lit=Math.max(intact,mix(.28,1,on)*mix(1,.56+.44*method,five));
      g.glass([x,y,cw,h],tones[r],lit);
      const t=(1-Math.cos(Math.PI*2*phase(b,'open',195)))/2;
      if(r===0)drawGelu(g,x,y,lit,t);
      else if(r===1)drawSoftmax(g,x,y,lit);
      else tileMap(g,x,y,lit,t);
    }
  }
  for(let r=0;r<3;r++){
    const y=top+r*step,a=mix(.45,1,enter(b,rowCue[r]));
    label(g,workloads[r],left,y+37,44,tones[r],a);
    label(g,descriptions[r],left,y+88,28,P.white,a);
  }
  // Timing and assembly share a foundation, rather than becoming a sixth
  // implementation. The tiny trace is a sequence of kernel intervals.
  const width=cx+4*pitch+cw-left,fy=723;
  g.glass([left,fy,width,84],P.purple,mix(.38,1,measure));
  label(g,'剖析 · Profiler',left+32,fy+42,34,P.white,context(measure));
  const traceX=576,barY=fy+48;
  const ks=[{l:0,w:42},{l:52,w:77},{l:144,w:32},{l:190,w:62}];
  ks.forEach(({l,w},i)=>g.data([traceX+l,barY-i%2*16,w,12],i%2?P.lightCyan:P.gold,enter(b,'profile',14,i*3)));
  label(g,'汇编 · PTX',982,fy+42,33,P.white,context(enter(b,'inspect')));
  code(g,'ld.global',1276,fy+42,26,P.white,asm);
  code(g,'st.global',1484,fy+42,26,P.white,asm);
};
