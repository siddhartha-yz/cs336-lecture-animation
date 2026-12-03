import {type Scene, type Stage, P, ranks, mix, ease, on, span, depart, arrive,
  math, code, term, heading, matrix, pieces, wire, packet, widthBrace} from './matrices';

export const gatherAndCat: Scene = (g,b) => {
  heading(g,b,'收集与拼接','All-Gather');
  const buf=on(b,'allocate',76), ring=on(b,'gather',50);
  const join=span(b,'cat','restored'), gathered=span(b,'launch','cat');
  const points=[[344,330],[681,330],[681,647],[344,647]] as const;
  for (const [r,[x,y]] of points.entries()) {
    const [nx,ny]=points[(r+1)%4];
    const dx=Math.sign(nx-x),dy=Math.sign(ny-y);
    const sx=x+dx*80, sy=y+dy*56, ex=nx-dx*80, ey=ny-dy*56;
    wire(g,sx,sy,ex,ey,P.lightCyan,.2+.65*ring);
    // In round k, rank r sends the shard received from its previous neighbour.
    for (let k=0;k<3;k++) {
      const phase=ease(3*gathered-k);
      packet(g,sx,sy,ex,ey,phase,ranks[(r-k+4)%4],1,9);
    }
    g.glass([x-67,y-39,134,78],ranks[r]);
    matrix(g,[x-33,y-16,66,32],ranks[r],2,1);
    math(g,'GPU '+r,x,y+(r<2?-76:77),27);
  }
  math(g,'NVLink',512,480,32,P.lightCyan,ring);
  math(g,'128 × 256',512,792,36,P.lightCyan,on(b,'short'));

  // First show the failed contraction, then reuse its area for the receive buffers.
  const mismatch=depart(on(b,'gather',84));
  term(g,'下一层','Next layer',1251,229,36,mismatch);
  matrix(g,[979,419,150,75],P.cyan,2,2,mismatch);
  math(g,'×',1227,455,54,P.white,mismatch);
  matrix(g,[1366,310,70,280],P.blue,2,8,mismatch);
  math(g,'256',1054,554,39,P.cyan,mismatch*on(b,'short'));
  math(g,'1024',1476,449,39,P.lightCyan,mismatch*on(b,'required'), 'left');
  math(g,'256 ≠ 1024',1251,690,47,P.orange,mismatch*on(b,'short'));

  const rack=arrive(on(b,'gather',84));
  code(g,'activations[0..3]',1333,229,33,rack*depart(join));
  code(g,'torch.cat(activations, dim=1)',1333,229,31,arrive(join));
  const width=111, origin=1095;
  ranks.forEach((_,r)=>{
    const y=300+r*111;
    math(g,'GPU '+r,origin-41,y+27,26,P.white,rack,'right');
    ranks.forEach((ink,j)=>{
      const left=origin+j*mix(141,width,join);
      g.rect([left,y,width,54],ink,1.7,buf*(1-join)*.72,true,true);
      const hops=(r-j+4)%4;
      const received=hops===0 ? on(b,'launch',18) : ease(12*(3*gathered-hops)+1);
      matrix(g,[left,y,width,54],ink,2,2,received);
    });
    wire(g,origin+4*width+21,y+27,origin+4*width+92,y+27,P.green,on(b,'forward',40));
    matrix(g,[1655,y-10,18,74],ranks[r],1,4,on(b,'forward',40));
  });
  math(g,'W[i+1]',1665,243,23,P.green,on(b,'forward',40));
  widthBrace(g,origin,origin+4*width,711,P.lightCyan,join);
  math(g,'128 × 1024',origin+2*width,756,38,P.lightCyan,on(b,'restored'));
  code(g,'dist.all_gather(activations, x)',512,843,25,ring);
};

export const surgery: Scene = (g,b) => {
  heading(g,b,'层内改造','Distributed matmul');
  const ddp=on(b,'ddp'), open=span(b,'tensor','every'), inside=on(b,'rewrite',60);
  math(g,'DDP',472,235,43,P.lightCyan);
  math(g,'TP',1320,235,43,P.green);
  g.rect([205,297,534,298],P.white,2,.86,true);
  code(g,'y = model(x)',472,370,40);
  // Four complete layers sit behind a single forward-call boundary.
  for(let i=0;i<4;i++){
    const x=254+i*117;
    g.glass([x,464,82,74],P.blue,.5+.5*ddp);
    math(g,'W'+(i+1),x+41,501,28);
    if(i<3) wire(g,x+91,501,x+108,501,P.white,.75);
  }
  const tape=on(b,'sealed',36);
  g.path([[205,320],[205,297],[229,297]],P.gold,3,tape,true);
  g.path([[715,595],[739,595],[739,572]],P.gold,3,tape,true);
  // The right frame opens along the seam, exposing the actual layer operations.
  const left=883,right=1757,top=297,base=595;
  g.path([[left,base],[left,top],[mix(1320,1116,open),top]],P.green,2,.9,true);
  g.path([[mix(1320,1524,open),top],[right,top],[right,base],[left,base]],P.green,2,.9,true);
  code(g,'model(x)',1320,436,43,depart(open));
  code(g,'local_num_dim',1320,298,26,arrive(open),'center',P.green);
  const lines=['x = x @ params[i]','dist.all_gather(activations, x)','x = torch.cat(activations, dim=1)'];
  const highlight=span(b,'matmul','call');
  lines.forEach((line,i)=>{
    const y=377+i*76;
    code(g,line,1014,y,28,arrive(open)*(.5+.5*inside),'left');
    const u=i===0?1-highlight:i===1?Math.sin(Math.PI*highlight):highlight;
    g.line([956,y-14,956,y+14],P.gold,4,inside*u);
  });
  const batch=on(b,'batch'), divide=on(b,'divide');
  math(g,'B = 128',472,682,36,P.lightCyan);
  ranks.forEach((ink,r)=>{
    const y=723+r*20;
    g.data([299,y,346,16],ink,.76);
    matrix(g,[991+147*r,732,120,28],P.blue,4,1,batch);
    math(g,'r = '+r,1051+147*r,793,24,ink,batch);
  });
  math(g,'B / 4',703,762,25,P.white);
  math(g,'|W| / 4',1096,669,37,P.green,divide*on(b,'memory',22));
  math(g,'FLOPs / 4',1480,669,37,P.gold,on(b,'compute'));
};

function rankVector(g: Stage, x: number, y: number, rank: number, full: boolean, a: number) {
  if(full) pieces(g,[x,y-10,124,20],'column',a,1);
  else matrix(g,[x+31*rank,y-10,30,20],ranks[rank],1,1,a);
}

export const adjoints: Scene = (g,b) => {
  heading(g,b,'前反向对偶','Collective adjoints');
  const unit=on(b,'custom',58), solo=on(b,'plain')*(1-unit);
  code(g,'loss.backward()',1720,110,27,depart(unit),'right',P.lightCyan);
  code(g,'torch.autograd.Function',1720,110,27,arrive(unit),'right',P.lightCyan);
  const fw=span(b,'forward','reverse'), bw=span(b,'reverse','chain');
  term(g,'前向','Forward',187,232,30,1,'left',P.lightCyan);
  term(g,'反向','Backward',187,547,30,.45+.55*on(b,'reverse'),'left',P.gold);
  const activity=(r:number)=>mix(1,r===0?1:.18,solo);
  math(g,'Replicate',737,234,37,P.lightCyan);
  math(g,'All-Gather',1407,234,37,P.lightCyan);
  math(g,'All-Reduce (SUM)',737,549,35,P.gold);
  math(g,'Reduce-Scatter',1407,549,35,P.gold);
  const y1=374,y2=682;
  matrix(g,[261,y1-12,126,24],P.blue,4,1);
  math(g,'X',324,y1+61,35);
  matrix(g,[261,y2-12,126,24],P.lightCyan,4,1,.45+.55*unit);
  math(g,'∑ dX[r]',324,y2+62,31,P.lightCyan);
  for(const y of [y1,y2])g.line([1318,y-66,1318,y+66],P.lightCyan,3,.22+.68*unit);
  ranks.forEach((ink,r)=>{
    const dy=(r-1.5)*44, a=activity(r);
    const upper=y1+dy, lower=y2+dy;
    wire(g,411,y1,648,upper,P.lightCyan,.52*a);
    packet(g,411,y1,648,upper,fw,P.lightCyan,a);
    matrix(g,[673,upper-10,124,20],P.blue,4,1,a);
    wire(g,648,lower,411,y2,ink,(.25+.61*unit)*a);
    packet(g,648,lower,411,y2,bw,ink,a);
    matrix(g,[673,lower-10,124,20],ink,4,1,a);
    rankVector(g,1031,upper,r,false,a);
    wire(g,1176,upper,1456,upper,ink,(.30+.6*on(b,'gather'))*a);
    g.dot(1318,upper,4,ink,a);
    packet(g,1176,upper,1456,upper,fw,ink,a);
    rankVector(g,1482,upper,r,true,a);
    rankVector(g,1482,lower,r,true,a);
    wire(g,1456,lower,1176,lower,ink,(.25+.61*unit)*a);
    g.dot(1318,lower,4,ink,a);
    packet(g,1456,lower,1176,lower,bw,ink,a);
    rankVector(g,1031,lower,r,false,a);
    math(g,'r = '+r,1650,upper,22,ink,a,'left');
    math(g,'r = '+r,1650,lower,22,ink,a,'left');
  });
  g.line([200,491,1724,491],P.axis,1.5,.72,false,true,true);
  math(g,'dX = ∑ dX[r]',588,817,34,P.white,on(b,'sum'));
  math(g,'dZ[j] = ∑ dY[r, j]',1341,817,34,P.white,on(b,'scatter'));
};

export const rowContraction: Scene = (g,b) => {
  heading(g,b,'内维缩并','Row-wise TP');
  const flip=span(b,'rotate','rows'), input=on(b,'input',90), w=on(b,'weight',90);
  const local=span(b,'multiply','partial'), generated=on(b,'partial',88);
  const reduction=on(b,'sum',88), broadcast=on(b,'sum',74,88);
  math(g,'X',417,229,45);
  math(g,'W',884,229,45);
  term(g,'部分和','Partial products',1468,229,36,depart(reduction));
  term(g,'全乘积','Replicated product',1468,229,36,arrive(reduction));
  const xx=243, wy=320;
  ranks.forEach((ink,r)=>{
    const left=xx+r*(82+mix(1,8,input)), top=wy+r*(60+6*w);
    matrix(g,[left,430,82,41],ink,2,1,.48+.52*input);
    matrix(g,[764+60*r,wy,59,240],ink,1,4,1-flip);
    matrix(g,[764,top,240,58],ink,4,1,flip);
    const scan=on(b,'contract')*(1-generated);
    const xK=left+82*local, yK=top+58*local;
    g.line([xK,425,xK,476],P.white,2.5,scan);
    g.line([757,yK,1011,yK],P.white,2.5,scan);
  });
  math(g,'×',661,452,53);
  math(g,'128 × 256',417,540,36,P.lightCyan,on(b,'inputSize'));
  math(g,'256 × 1024',884,638,36,P.lightCyan,on(b,'rowSize'));
  // Each W row acts on the corresponding X column; every result has full width.
  const sx=1110, sy=448, productX=1322;
  ranks.forEach((ink,r)=>{
    const destY=301+105*r;
    const bundled=mix(destY,455,reduction);
    const y=mix(bundled,destY,broadcast);
    g.rect([productX,destY,274,35],ink,1.5,.46*(1-broadcast),true,true);
    wire(g,sx,sy,productX-23,destY+17,ink,.30+.42*local);
    packet(g,sx,sy,productX-23,destY+17,local,ink,1);
    matrix(g,[productX,y,274,35],ink,8,1,generated*(1-reduction));
    matrix(g,[productX,y,274,35],P.lightCyan,8,1,reduction);
    math(g,'GPU '+r,1631,destY+18,25,ink,1,'left');
  });
  math(g,'128 × 1024',1459,701,35,P.lightCyan,generated);
  const sum=on(b,'sum',35);
  math(g,'X[r] W[r]',578,804,44,P.white,1-sum);
  math(g,'k = 256',894,804,42,P.gold,on(b,'inner')*(1-sum));
  math(g,'X W = ∑ X[r] W[r]',678,804,49,P.white,sum);
  math(g,'All-Reduce (SUM)',1410,803,39,P.gold,sum);
};
