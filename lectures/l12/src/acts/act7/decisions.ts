import {Clock, Stage, P, arc, bead, between, ease, flow, glass, ink, mix, on, tile, until,
  type Color, type Point} from './geometry';

function purposeDoor(g: Stage, i: number, x: number, active: number) {
  const c=[P.cyan,P.purple,P.gold,P.green][i], door=mix(.55,1,active);
  // Perspective is confined to a hinged door leaf. The evidence and its
  // lettering stay on the fixed plane beyond the jamb.
  const left=x-145, right=x+145, top=212, bottom=432;
  g.path([[left,bottom],[left,top],[right,top],[right,bottom]],c,2.4,door,true);
  const hinge=mix(32,10,active);
  g.path([[left,top],[left+hinge,top+hinge*.65],[left+hinge,bottom-hinge*.65],[left,bottom]],
    c,1.8,door,true);
  ink(g,['Buyer','Researcher','Policymaker','Developer'][i],x+5,260,33,door);
  const y=340;
  if (i===0) {
    for (const [j,name] of ['API A','API B'].entries()) {
      const xx=x-108+j*121;
      glass(g,[xx,y-26,108,52],j?P.green:P.blue,door);
      ink(g,name,xx+54,y,22,door);
    }
  } else if (i===1) {
    const evidence: Point[]=[[x-82,y+19],[x-35,y-18],[x+21,y+13],[x+79,y-17]];
    g.path(evidence,c,1.9,door,true);
    for (const [xx,yy] of evidence) bead(g,xx,yy,7,c,door);
  } else if (i===2) {
    g.path([[x-83,y-14],[x+83,y-14]],c,2.6,door,true);
    g.path([[x-12,y+29],[x,y-7],[x+12,y+29],[x-12,y+29]],P.white,1.7,door,true);
    for (const s of [-1,1]) {
      const xx=x+s*65;
      g.path([[xx,y-13],[xx-16,y+13],[xx+16,y+13],[xx,y-13]],c,1.8,door,true);
    }
  } else {
    glass(g,[x-66,y-24,132,48],P.green,door);
    ink(g,'Model',x,y,23,door);
    g.path([[x+66,y],[x+98,y],[x+98,y+40],[x-94,y+40],[x-94,y],[x-76,y]],c,1.8,door,true);
    g.line([x-91,y,x-73,y],c,2,door,true);
  }
  ink(g,['Purchase','Intelligence','Harms / benefits','Feedback'][i],x+3,i===3?411:403,25,active);
}

export function purposeMethod(g: Stage, b: Clock) {
  const declared=on(b,'purpose'), method=on(b,'method'), system=on(b,'system');
  ink(g,'务必事先声明评测目的 · Declare Your Goal Upfront',215,125,34,
    mix(.71,1,declared)*until(b,'method'),P.white,'left');
  const xs=[362,760,1156,1552], cues=['buyer','scientist','policy','developer'];
  for (const [i,x] of xs.entries()) purposeDoor(g,i,x,on(b,cues[i]));
  ink(g,'四类角色所需证据各异 · Buyer / Researcher / Policy / Dev',1704,484,28,
    on(b,'evidence')*until(b,'method'),P.white,'right');

  const fixed=on(b,'fixed'), speed=on(b,'speedrun'), shipped=on(b,'shipped');
  ink(g,'Controlled method',215,562,35,mix(.51,1,method),P.white,'left');
  ink(g,'Shipped system',1036,562,35,mix(.51,1,system),P.white,'left');
  const a=mix(.28,1,method), y=661;
  // For nanoGPT speedrun the data and target loss stay pinned. Only the
  // method between them changes. No target loss or timing is fabricated.
  g.line([232,y,426,y],P.blue,2.3,a,false,true);
  g.line([713,y,905,y],P.blue,2.3,a,false,true);
  for (const xx of [235,900]) {
    g.line([xx,y-43,xx,y+43],P.gold,2+1.6*on(b,'rules'),a,false,true);
    for (let j=0;j<5;j++) g.line([xx-8,y-32+16*j,xx,y-40+16*j],P.gold,1.6,a);
  }
  glass(g,[426,625,287,72],P.blue,a*mix(.73,1,on(b,'algorithm')));
  ink(g,'nanoGPT speedrun',569,661,26,speed);
  ink(g,'Fixed data',305,737,26,fixed);
  ink(g,'Elapsed time',569,737,24,speed,P.gold);
  ink(g,'Target loss',846,737,26,fixed);
  const p: Point[]=[[723,y],[887,y]];
  flow(g,p,(b.frame-b.row.cues.speedrun)/125,P.gold,speed);
  const rightA=mix(.26,1,system);
  const product: Point[]=[[1038,y],[1171,y],[1224,y-34],[1456,y-34],[1509,y],[1688,y]];
  g.path(product,P.green,2.4,rightA,true);
  g.path([[1171,y],[1224,y+34],[1456,y+34],[1509,y]],P.purple,2.4,rightA,true);
  g.line([1038,y,1688,y],P.lightCyan,1.4,rightA,false,true);
  for (const [x,r,c] of [[1042,7,P.cyan],[1171,8,P.blue],[1509,8,P.green],[1688,8,P.gold]] as const)
    bead(g,x,y,r,c,rightA);
  const deliver=between(b,'shipped','anything');
  flow(g,product,deliver*.96,P.gold,shipped,7);
  ink(g,'End-to-end product',1365,737,28,system);
  ink(g,'受控比算法与比成品分明 · Method vs Shipped System',960,818,31,method);
}

// Compact reprises of the six actual evaluation instruments. The triangle
// has qualitative axes. None of the six families is assigned a made-up score.
function family(g: Stage, i: number, x: number, y: number, c: Color, a: number) {
  const name=['Perplexity','Exams','Open chat','Agents','Reasoning','Safety'][i];
  const right=i>=3, gx=right?x+178:x, textX=right?x+140:x+104;
  ink(g,name,textX,y,29,a,P.white,right?'right':'left');
  if (i===0) {
    g.path([[gx,y-28],[gx,y+24],[gx+70,y+24]],P.axis,1.6,a,true);
    const curve: Point[]=[];
    for (let j=0;j<=18;j++) {
      const u=j/18;
      curve.push([gx+6+60*u,y+15-37*Math.exp(-3.2*u)]);
    }
    g.path(curve,c,3,a,true);
  } else if (i===1) {
    for (let j=0;j<4;j++) {
      const xx=gx+9+j*18;
      arc(g,xx,y,6,6,c,1.5,a);
      if (j===2) g.dot(xx,y,3.8,c,.87*a,true);
    }
  } else if (i===2) {
    glass(g,[gx,y-24,46,28],c,a);
    glass(g,[gx+22,y+6,46,27],P.blue,a);
    g.line([gx+12,y-10,gx+34,y-10],P.white,1.3,a);
    g.line([gx+34,y+20,gx+57,y+20],P.white,1.3,a);
  } else if (i===3) {
    glass(g,[gx-4,y-24,70,48],c,a);
    ink(g,'>_',gx+31,y,23,a,P.white,'center','sample');
  } else if (i===4) {
    for (let r=0;r<3;r++) for (let col=0;col<3;col++) {
      const xx=gx+4+col*17, yy=y-24+r*17;
      if (col===0 || r===2) tile(g,xx,yy,14,14,c,a);
      else g.rect([xx,yy,14,14],P.blue,1.25,a,true);
    }
  } else {
    const root: Point=[gx+3,y];
    for (const s of [-1,1]) {
      g.path([root,[gx+30,y],[gx+49,y+17*s],[gx+67,y+17*s]],c,1.8,a,true);
      bead(g,gx+68,y+17*s,4,c,a);
    }
  }
}

const vertices: Point[]=[[960,218],[550,646],[1370,646]], centre: Point=[960,503];
function triangle(g: Stage, radii: number[], color: Color, a: number, width: number, dashed=false) {
  const pts: Point[]=vertices.map(([x,y],i)=>[mix(centre[0],x,radii[i]),mix(centre[1],y,radii[i])]);
  g.path([...pts,pts[0]],color,width,a,true,dashed);
}

export function closing(g: Stage, b: Clock) {
  const noSingle=on(b,'one'), trade=on(b,'trade'), decide=on(b,'decide'), next=on(b,'next');
  const farewell=on(b,'farewell',49), linger=mix(1,.34,farewell);
  const axes=['difficulty','ecology','clean'], names=['Difficulty','Ecological validity','Contamination-free'];
  const captions: Point[]=[[960,158],[660,701],[1256,701]];
  const main=mix(.60,1,trade)*linger;
  triangle(g,[1,1,1],P.gold,main,2.8);
  const families=['ppl','exams','chat','agents','reasoning','safety'];
  const colors=[P.cyan,P.gold,P.purple,P.green,P.orange,P.coral] as const;
  for (const [i,cue] of families.entries()) {
    const a=mix(.35,1,on(b,cue))*linger, row=i%3, y=293+row*131;
    family(g,i,i<3?215:1433,y,colors[i],a);
  }
  for (const [i,p] of vertices.entries()) {
    const lit=on(b,axes[i],18), a=mix(.65,1,lit)*linger;
    bead(g,...p,10,P.gold,a);
    arc(g,...p,17,17,P.gold,1.4,lit*linger);
    ink(g,names[i],...captions[i],31,a);
  }
  // Leave an open centre for the first and final propositions. In between,
  // three spoke lengths change independently, while the outer limit is fixed.
  const grid=trade*until(b,'decide');
  for (const f of [.42,.73]) triangle(g,[f,f,f],P.lightCyan,.56*grid,1.5,true);
  for (const p of vertices) g.line([...centre,...p],P.blue,1.7,grid,false,true);
  const balance=between(b,'difficulty','maximize');
  triangle(g,[mix(.88,.52,balance),mix(.38,.86,balance),mix(.63,.48,balance)],P.green,grid,3.5);
  const choice=between(b,'decide','compromise');
  bead(g,mix(708,1179,choice),646,7,P.green,decide*linger);
  ink(g,'世上并无唯一终极评测 · No One True Evaluation',960,565,25,
    noSingle*until(b,'trade'),P.white);
  ink(g,'难度真实无污染三角权衡 · Difficulty / Realism / Clean',217,106,28,
    trade*until(b,'next'),P.white,'left');
  ink(g,'Choose your tradeoff',960,511,33,decide*mix(1,.67,farewell));
  ink(g,'deliberately',960,563,32,decide*mix(1,.67,farewell),P.gold);
  // The painter receives the last spoken pose throughout the signed 90-frame
  // tail. Land the fade on that pose, keeping the next lecture readable.
  glass(g,[932,740,772,80],P.gold,next*mix(1,.64,farewell));
  ink(g,'Lecture 13',1008,780,21,next*mix(1,.83,farewell));
  g.line([1090,755,1090,805],P.gold,1.4,next*linger);
  ink(g,'Next week',1400,780,29,next*until(b,'data'));
  ink(g,'下周启程训练数据大篇 · Next Week: Training Data',1400,780,24,
    on(b,'data',18)*mix(1,.87,farewell));
}
