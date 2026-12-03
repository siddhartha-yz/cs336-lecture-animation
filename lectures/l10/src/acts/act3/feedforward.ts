import {P, at, between, boxMix, clamp, ease, exchange, grid, hBracket, math, mix,
  packet, term, wire, type Bounds, type Painter, type Point, type Stage} from './ink';

const matrices: Bounds[] = [[525,229,174,88],[525,476,174,88],[978,321,88,174]];
const colors = [P.cyan,P.purple,P.green];
const tiles: Bounds[] = [[282,242,195,63],[480,242,195,63],[678,242,195,63]];
const left = tiles[0][0], weightWidth = 594;
const dims = [[2,5],[2,5],[5,2]];

function weight(g: Stage, i: number, box: Bounds, alpha: number, stripe = 0) {
  const [r,c]=dims[i];
  grid(g,box,r,c,colors[i],(y,x) => alpha*(1-.37*stripe*Math.abs(x/(c-1)-y/(r-1))),3);
}
function weightName(g: Stage, x: number, y: number, index: number, a: number) {
  math(g,['W (up)','W (gate)','W (down)'][index],x,y,36,P.white,a);
}

export const threeProducts: Painter = (g,b) => {
  const read=at(b,'read',60), up=at(b,'up',38), gate=at(b,'gate',38);
  const combine=at(b,'combine',55), down=at(b,'down',40);
  const [first,second]=exchange(at(b,'gate',32)), [branches,last]=exchange(at(b,'down',32));
  term(g,'升维','Up',245,111,first*branches);
  term(g,'门控','Gate',245,111,second*branches);
  term(g,'降维','Down',245,111,last);
  const every=between(b,'each','inner'), forward=between(b,'forward','backward');
  const levels=[up,gate,down].map(v=>.18+.69*Math.max(v,.86*(1-read)));
  const split:Point=[412,404], join:Point=[844,404];
  const ingress:Point[]=[[352,404],split];
  wire(g,ingress,P.cyan,.72);
  grid(g,[250,352,98,104],4,3,P.cyan,(r)=>.18+.69*Math.max(.8*(1-read),clamp(read*4-r)));
  math(g,'X',296,302,42);
  math(g,'BT × D',297,499,29,P.lightCyan);
  for(let i=0;i<2;i++) {
    const y=matrices[i][1]+44, c=colors[i];
    const route:Point[]=[split,[461,y],[507,y]];
    wire(g,route,c,levels[i]);
    packet(g,route,between(b,'read',i?'gate':'up'),P.gold);
    weight(g,i,matrices[i],levels[i],every);
    weightName(g,612,i?608:178,i,levels[i]);
    const out:Point[]=[[708,y],[751,y],join];
    wire(g,out,c,levels[i]);
    packet(g,out,between(b,'sameRows','combine'),c);
  }
  g.dot(...join,10,P.gold,.24+.76*combine,true);
  math(g,'GeLU(G) ⊙ U',850,572,33,P.gold,combine);
  const toDown:Point[]=[[859,404],[962,404]];
  wire(g,toDown,P.gold,.24+.76*combine);
  packet(g,toDown,between(b,'combine','down'),P.gold);
  weight(g,2,matrices[2],levels[2],every);
  weightName(g,1022,267,2,levels[2]);
  wire(g,[[1074,404],[1164,404]],P.green,levels[2]);
  packet(g,[[1074,404],[1164,404]],between(b,'down','each'),P.gold);
  grid(g,[1174,352,99,104],4,3,P.green,()=>levels[2]);
  math(g,'Y',1224,302,42,P.white,levels[2]);
  math(g,'BT × D',1224,499,29,P.green,levels[2]);

  const cost=[up,gate,down], triggers=[at(b,'up',14),at(b,'gate',14),at(b,'down',14)];
  const cellsX=290, cellW=266;
  for(let i=0;i<3;i++) {
    const x=cellsX+i*cellW;
    g.rect([x,690,cellW-8,39],P.axis,1,.8,true);
    g.data([x,690,(cellW-8)*cost[i],39],colors[i],.87*cost[i]);
  }
  hBracket(g,cellsX,cellsX+cellW*3-8,666,P.white,mix(.22,1,at(b,'six',36)));
  math(g,'FLOPs',1488,307,31,P.white);
  const [u0,u1]=exchange(triggers[1]), [v0,v1]=exchange(triggers[2]);
  math(g,'2BTDF',1488,410,65,P.cyan,triggers[0]*u0);
  math(g,'4BTDF',1488,410,65,P.purple,u1*v0);
  math(g,'6BTDF',1488,410,65,P.gold,v1);
  // Three additions on the forward path; the final pass illuminates the same three summands.
  for(let i=0;i<3;i++) {
    const s=ease(forward*3-i);
    g.line([1378+i*78,499,1436+i*78,499],colors[i],5,.18+.82*s,false,true);
  }
  math(g,'2BTDF',1150,708,34,P.white,at(b,'twice',28),'left');
  math(g,'× 3',1456,708,36,P.gold,at(b,'six',28),'left');
};

// With F=4D (the lecture's symbolic width convention), BT/D=r gives byte ratios
// (4BTD)/(6DF)=r/6 and (4BTF)/(6DF)=2r/3. Both activations use one common byte ruler.
function bands(r: number) {return [weightWidth*r/6,weightWidth*2*r/3];}
function pair(g: Stage, x: number, y: number, w: number, color: string, a: number) {
  grid(g,[x,y,w,63],1,2,color,()=>.87*a,4);
}
function ledgerLabels(g: Stage, a: number) {
  math(g,'W',left,180,32,P.white,a,'left');
  math(g,'X, Y',left,377,32,P.white,a,'left');
  math(g,'U, G',left,555,32,P.white,a,'left');
}
function ledgerSum(g: Stage, weights: number, io: number, inner: number, a=1) {
  const x=1390, y=434;
  math(g,'6BTDF',x,y-74,59,P.white,a);
  g.line([1106,y,1674,y],P.white,2.4,a,false,true);
  math(g,'6DF',1195,y+66,41,P.lightCyan,a*weights);
  math(g,'+',1280,y+66,34,P.white,a*io);
  math(g,'4BTD',1376,y+66,41,P.gold,a*io);
  math(g,'+',1474,y+66,34,P.white,a*inner);
  math(g,'4BTF',1578,y+66,41,P.purple,a*inner);
}

export const byteLedger: Painter = (g,b) => {
  const arrange=between(b,'memory','pile');
  const io=at(b,'input',40), inner=at(b,'intermediates',42);
  const increase=between(b,'addRows','fixed'), r=mix(.31,.88,increase);
  const [weightsName,activationName]=exchange(at(b,'input',45));
  term(g,'权重流量','Weight bytes',245,110,weightsName);
  term(g,'激活流量','Activation bytes',245,110,activationName);
  for(let i=0;i<3;i++) weight(g,i,boxMix(matrices[i],tiles[i],arrange),.87);
  ledgerLabels(g,arrange);
  for(const y of [334,519,697]) g.line([left,y,left+weightWidth,y],P.axis,1.2,.68,false,true);
  const [ioW,innerW]=bands(r);
  pair(g,left,425,ioW,P.gold,io);
  pair(g,left,603,innerW,P.purple,inner);
  hBracket(g,left,left+weightWidth-4,222,P.cyan,at(b,'six',30));
  math(g,'6DF',931,273,40,P.lightCyan,at(b,'six',24),'left');
  math(g,'4BTD',left+ioW+30,456,35,P.gold,io,'left');
  math(g,'4BTF',left+innerW+30,634,35,P.purple,inner,'left');
  ledgerSum(g,.18+.82*at(b,'six',24),.18+.82*at(b,'fourIO',24),.18+.82*at(b,'fourInner',24));
  math(g,'BF16 · 2 bytes',1390,270,32,P.lightCyan,at(b,'sixteen',24));
  math(g,'F = 4D',1390,661,32,P.white,at(b,'addRows',32));
  // A horizontal sweep changes BT. Its two activation endpoints move, all three W tiles stay fixed.
  const sweepX=mix(left+19,left+weightWidth-8,increase);
  g.line([sweepX,725,sweepX,750],P.gold,2.2,at(b,'addRows',30),false,true);
  math(g,'BT',left-28,739,28,P.gold,at(b,'addRows',30),'right');
};

export const reuseRows: Painter = (g,b) => {
  const gather=between(b,'rows','small'), shrink=between(b,'small','dominates');
  const rowFocus=at(b,'reuseBatch',65), all=between(b,'same','sequence');
  const inputRows=1+2*gather+rowFocus+2*all;
  const r=mix(.88,.015*inputRows,shrink), [ioW,innerW]=bands(r);
  const [rName,iName]=exchange(at(b,'approximate',38));
  term(g,'行数','Rows',245,110,rName);
  term(g,'算术强度','Intensity',245,110,iName);
  ledgerLabels(g,1-at(b,'rows',22));
  for(let i=0;i<3;i++) weight(g,i,tiles[i],.87);
  const [ioX,ioY]=[mix(left,left+weightWidth+5,gather),mix(425,242,gather)];
  const [innerX,innerY]=[mix(left,ioX+ioW+6,gather),mix(603,242,gather)];
  pair(g,ioX,ioY,ioW,P.gold,1);
  pair(g,innerX,innerY,innerW,P.purple,1);
  hBracket(g,left,left+weightWidth-4,219,P.lightCyan);
  math(g,'6DF',left+weightWidth/2,178,37,P.lightCyan);
  math(g,'BT ≪ D, F',1435,173,47,P.gold,at(b,'small',30));

  const branchY=613, portX=580, portY=331;
  for(let i=0;i<6;i++) {
    const x=340+i*108;
    const a=.18+.69*clamp(inputRows-i);
    const path:Point[]=[[x,branchY-18],[x,521-i*13],[portX,portY]];
    g.path(path,i%2?P.purple:P.cyan,2,a*gather,true,i%2===1);
    packet(g,path,between(b,'same','sequence'),P.gold,a*gather,5);
    g.data([x-28,branchY,56,37],i%2?P.purple:P.cyan,a*gather);
  }
  g.dot(portX,portY,7,P.gold,gather,true);
  hBracket(g,310,914,689,P.white,gather);
  math(g,'B × T',612,743,43,P.white,gather);
  const cancel=at(b,'cancel',60), reduced=between(b,'leading','leftRows');
  const [full,factors]=exchange(between(b,'dominates','six'));
  ledgerSum(g,1,1,1,full);
  const [factored,result]=exchange(reduced);
  const f=factors*factored;
  math(g,'I  ≈',1138,434,45,P.gold,factors,'right');
  math(g,'6DF',1272,367,49,P.lightCyan,f*(1-cancel));
  math(g,'· BT',1477,367,52,P.white,f);
  g.line([1194,434,1555,434],P.white,2.4,f,false,true);
  math(g,'6DF',1272,502,49,P.lightCyan,f*(1-cancel));
  for(const y of [330,465]) g.rect([1199,y,147,74],P.gold,1.8,f*cancel,true,true);
  math(g,'BT',1379,435,82,P.gold,result);
  math(g,'FLOP/byte',1379,542,31,P.white,result);
  // Compare the exact quotient with its limiting row count on the same intensity ruler.
  const ruler=at(b,'dominates',50), end=1600, start=1190;
  const exactX=mix(start,end,1/(1+r/6+2*r/3));
  g.line([start,669,end+22,669],P.axis,1.7,ruler,true,true);
  g.line([end,659,end,679],P.lightCyan,2,ruler,false,true);
  g.dot(exactX,669,7,P.gold,ruler,true);
  math(g,'I',exactX,628,32,P.gold,ruler);
  math(g,'BT',end,715,32,P.lightCyan,ruler);
};
