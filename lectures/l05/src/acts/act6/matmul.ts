import {P,clamp,ease,mix,math,term,mesh,filledCells,on,between,phase,flight,
  type Stage,type Painter,type Bounds,type Pt} from './ink';

// One coordinate per operand throughout: N above C, M to its left.
const side=248, half=side/2, cell=side/8;
const M:Bounds=[242,501,side,side], N:Bounds=[620,158,side,side], C:Bounds=[620,501,side,side];
const mColor=P.cyan,nColor=P.purple,cColor=P.green;
function board(g:Stage,cuts:number,caption:string) {
  for(const [box,col] of [[M,mColor],[N,nColor],[C,cColor]] as const){
    mesh(g,box,8,8,col,.67);
    const [x,y]=box;
    g.line([x+half,y,x+half,y+side*cuts],P.white,3,cuts);
    g.line([x,y+half,x+side*cuts,y+half],P.white,3,cuts);
  }
  math(g,'M',M[0]+half,801,46,mColor,1,'center');
  math(g,'N',N[0]+half,105,46,nColor,1,'center');
  math(g,'C',C[0]+half,801,46,cColor,1,'center');
  math(g,'C = M × N',240,197,54);
  math(g,caption,244,277,33,P.lightCyan);
}
function tile(g:Stage,box:Bounds,r:number,c:number,col:string,a:number) {
  const x=box[0]+c*half,y=box[1]+r*half;
  filledCells(g,[x+2,y+2,half-4,half-4],4,4,()=>[col,a*.82],2);
  g.rect([x,y,half,half],col,2.5,a,true);
}
function markCell(g:Stage,box:Bounds,r:number,c:number,col:string,a:number) {
  g.data([box[0]+c*cell+1.5,box[1]+r*cell+1.5,cell-3,cell-3],col,a);
}
export const naive:Painter=(g,b)=>{
  board(g,0,'N × N');
  const row=1, chosen=on(b,'thread'), ra=on(b,'row'), ca=on(b,'column'),
    sweep=between(b,'sweep','nReads')*7, j=Math.floor(sweep), next=sweep-j;
  const cx=C[0]+(sweep+.5)*cell, cy=M[1]+(row+.5)*cell;
  // Same M[i,k] (gold inset) for every new j. Only the column and output cell move.
  for(let i=0;i<8;i++){
    markCell(g,M,row,i,mColor,ra*.88);
    markCell(g,N,i,j,nColor,ca*.88*(1-next));
    if(next>0)markCell(g,N,i,j+1,nColor,ca*.88*next);
    if(i<=j)markCell(g,C,row,i,cColor,chosen*(i===j?1:.38));
  }
  g.rect([M[0]+2*cell+4,M[1]+row*cell+4,cell-8,cell-8],P.gold,3,ra,true);
  g.rect([cx-cell/2-1,C[1]+row*cell-1,cell+2,cell+2],P.white,2.5,chosen,true);
  const slow=on(b,'hbm');
  g.line([M[0]+side+23,cy,C[0]-23,cy],P.coral,3,ra,true);
  g.line([cx,N[1]+side+23,cx,C[1]-23],P.coral,3,ca,true);
  const transit=clamp((b.frame-b.row.cues.hbm)/(b.row.cues.intensity-b.row.cues.hbm))*8;
  flight(g,[[M[0]+side+23,cy],[C[0]-23,cy]],transit%1,P.coral,slow,7);
  flight(g,[[cx,N[1]+side+23],[cx,C[1]-23]],transit%1,P.coral,slow,7);

  const ledger=g.items.length;
  term(g,'点积','Dot product',1054,159,34);
  math(g,'C[i, j]',1050,271,78,cColor,Math.max(.3,chosen));
  math(g,'M[i, :]  ·  N[:, j]',1054,367,48,P.white,on(b,'product'));
  term(g,'片外重读','HBM reads',1054,486,31);
  const lx=1057,rx=1655,y=557;
  g.line([lx,y,rx,y],P.axis,2.2,1,false,true);
  for(let k=0;k<8;k++){
    const x=mix(lx,rx,k/7),a=slow*clamp(1+sweep-k);
    g.line([x,y-9,x,y+9],P.axis,2);
    g.dot(x,y,7.5,P.coral,a,true);
  }
  math(g,'1',lx,y+52,29,P.white,1,'center');
  math(g,'N',rx,y+52,30,P.white,1,'center');
  math(g,'N reads / element',1053,690,47,P.coral,on(b,'nReads'));
  g.tex('I = O(1)',1053,789,52,'formula',{color:P.gold,a:on(b,'intensity'),write:on(b,'intensity',42)});
  if(b.remaining<38)for(const m of g.items.slice(ledger))m.a*=ease((b.remaining-2)/36);
};

const die:Bounds=[1050,192,632,548];
const mr:Bounds=[1108,292,198,101],nr:Bounds=[1427,292,198,101];
const acc:Bounds=[1450,504,152,152];
type ChipState = {
  a:number; register:number; loaded:number; sum:number; k:number; live:number; mma:number; latency?:number;
};
function chip(g:Stage,{a,register,loaded,sum,k,live,mma,latency=0}:ChipState) {
  term(g,'片上','Streaming multiprocessor',1050,131,32,a);
  g.rect(die,P.lightCyan,2,a,true);
  // Exposed bus pins and two physical input banks; the output accumulator is separate.
  for(let i=0;i<9;i++)g.line([1683,237+i*55,1695,237+i*55],P.lightCyan,2.2,a);
  term(g,'共享内存','SRAM',1108,244,30,a);
  math(g,'≈ 20 cycles',1627,244,27,P.gold,a*latency,'right');
  for(const [box,col,name] of [[mr,mColor,k?'M₀₁':'M₀₀'],[nr,nColor,k?'N₁₀':'N₀₀']] as const){
    mesh(g,box,4,4,col,a*.61);
    // The local bank preserves all 4 × 4 entries of its highlighted HBM tile.
    // One inner index selects a column of M and the matching row of N.
    filledCells(g,box,4,4,(r,c)=>{
      const hot=(box===mr?c:r)===Math.min(3,Math.floor(live*4));
      return [col,loaded*a*(live<=0||live>=1||hot?1:.45)];
    },3);
    math(g,name,box[0]+box[2]/2,424,31,col,a,'center');
  }
  // Input buses meet in the gap between banks and descend to the MMA unit.
  // Keep that path separate from the operand labels below the banks.
  const lbus:Pt[]=[[1327,341],[1365,341],[1365,461],[1205,461],[1205,485]];
  const rbus:Pt[]=[[1406,341],[1365,341]];
  const write:Pt[]=[[1332,554],[1427,554]];
  g.path(lbus,mColor,2.1,a*mma,true);
  g.path(rbus,nColor,2.1,a*mma,true);
  g.glass([1108,507,203,96],P.purple,a*mma);
  g.text('Tensor Core',1209,554,31,'anchor',{font:'math',a:a*mma});
  g.line([1332,554,1427,554],cColor,2.4,a*mma,true);
  if(live>0&&live<1){
    const u=(live*4)%1;
    flight(g,lbus,u,mColor,a,5);flight(g,rbus,u,nColor,a,5);
    flight(g,write,u,cColor,a,6);
  }
  math(g,'C₀₀',1389,696,41,cColor,a*register,'right');
  term(g,'寄存器','Registers',1424,696,26,a*register);
  mesh(g,acc,4,4,cColor,a*register);
  // Each phase contributes to EVERY accumulator. The two bands of a cell
  // record arrival of the two partial products, not the sizes of their values.
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){
    const step=acc[2]/4,x=acc[0]+c*step+3,y=acc[1]+r*step+3,band=(step-7)/2;
    for(let part=0;part<2;part++){
      const v=clamp((sum-part)*16-r*4-c);
      g.data([x,y+part*(band+1),step-6,band],cColor,a*register*v);
    }
  }
}
export const partition:Painter=(g,b)=>{
  const cuts=on(b,'partition',66), own=on(b,'own',24), regs=on(b,'acc');
  const shared=on(b,'shared',32),rect=on(b,'rectangular')*(1-own);
  board(g,cuts,rect>.5?'Br × Bc':'T × T');
  // The last scalar dot product is still on the table when the block forms.
  for(let i=0;i<8;i++){
    markCell(g,M,1,i,mColor,.88*(1-shared));
    markCell(g,N,i,7,nColor,.88*(1-shared));
    markCell(g,C,1,i,cColor,(i===7?1:.38)*(1-shared));
  }
  tile(g,C,0,0,cColor,cuts*(1-rect));
  if(rect)filledCells(g,[C[0]+2,C[1]+2,half-4,half/2-4],4,2,()=>[cColor,rect*.87],2);
  const cur=between(b,'square','own');
  if(cuts>0){
    // A block boundary travels across C, then locks around precisely C00.
    const x=C[0]+half*cur;
    g.line([x,C[1]-7,x,C[1]+half+7],P.white,2.4,cuts*(1-own));
  }
  chip(g,{a:.38+.38*shared+.24*own,register:.42+.58*regs,loaded:0,sum:0,k:0,live:0,mma:.32+.45*regs});
  const wire:Pt[]=[[C[0]+half/2,C[1]-21],[C[0]+half/2,453],[1026,453]];
  g.path(wire,cColor,2.5,own,true);
  g.line([977,453,1026,453],cColor,2.5,own*(1-on(b,'write')),true);
  flight(g,wire,phase(b,'own',85),P.green,own);
  flight(g,[...wire].reverse(),phase(b,'write',78),P.green,1,9);
  term(g,'输出块','Output tile',244,357,28,cuts);
  math(g,'C₀₀',244,419,46,cColor,cuts);
  math(g,'1 tile  ↔  1 block',1060,800,41,P.green,own*(1-phase(b,'write',14,-14)));
  math(g,'1 HBM write / output',1060,800,41,P.green,on(b,'write',14));
};

export const stream:Painter=(g,b)=>{
  const slide=on(b,'next',38),k=slide>=.5?1:0;
  board(g,1,k?'k = T':'k = 0');
  tile(g,C,0,0,cColor,.8);
  const fromM=on(b,'left',16),fromN=on(b,'top',16);
  tile(g,M,0,0,mColor,fromM*(1-slide)); tile(g,M,0,1,mColor,slide);
  tile(g,N,0,0,nColor,fromN*(1-slide)); tile(g,N,1,0,nColor,slide);
  const mx=M[0]+half*(.5+slide),ny=N[1]+half*(.5+slide);
  const pm:Pt[]=[[mx,M[1]-21],[mx,454],[942,454],[942,332],[1026,332]];
  const pn:Pt[]=[[N[0]+side+21,ny],[989,ny],[989,278],[1026,278]];
  const loaded=on(b,'sram',31),next=on(b,'next',75);
  const bus=1-.78*loaded+.78*next;
  g.path(pm,mColor,2.2,fromM*bus,true);g.path(pn,nColor,2.2,fromN*bus,true);
  for(const [p,col] of [[pm,mColor],[pn,nColor]] as const)
    g.line([p.at(-1)![0]-28,p.at(-1)![1],...p.at(-1)!],col,2.2,(col===mColor?fromM:fromN)*bus,true);
  flight(g,pm,between(b,'left','sram'),mColor,1,9);
  flight(g,pn,between(b,'top','sram'),nColor,1,9);
  flight(g,pm,phase(b,'next',44,10),mColor,1,9);flight(g,pn,phase(b,'next',44,10),nColor,1,9);
  const compute=between(b,'compute','next'), refilled=phase(b,'next',18,48);
  const l=loaded*(1-slide)+refilled;
  const second=phase(b,'next',42,61);
  chip(g,{a:1,register:1,loaded:l,sum:compute+second,k,live:k?second:compute,
    mma:.3+.7*on(b,'compute'),latency:on(b,'latency')});
  math(g,'C₀₀ += '+(k?'M₀₁ N₁₀':'M₀₀ N₀₀'),1050,801,42,P.green,on(b,'compute'));
  term(g,'收缩维','K axis',242,354,28);
  math(g,'T × reuse',240,420,43,P.gold,on(b,'times'));
};
