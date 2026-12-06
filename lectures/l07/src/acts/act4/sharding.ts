import {bracket, ease, enter, four, heading, inFlight, leave, meanGradient, mix, on, P, ranks,
  span, term, text, type Ink, type Scene, type Stage} from './ink';

function towers(g: Stage, copies: number, grad: number, opt: number, alpha: number) {
  text(g,'4 × AdamW',515,263,44,P.white,alpha);
  for (const r of four) {
    const x=281+133*r, a=alpha*(r===0?1:.25+.75*copies);
    for (const j of four) {
      g.data([x,365+63*j,72,57],P.magenta,.90*a);
    }
    g.data([x,625,72,49],P.green,(.30+.63*grad)*a);
    text(g,'r'+r,x+36,719,28,ranks[r],alpha,'center','mono');
  }
  bracket(g,270,764,328,12,P.magenta,opt*alpha);
}
function operator(g: Stage, name: string, x: number, y: number, ink: Ink, a: number) {
  g.glass([x-159,y-41,318,82],ink,a);
  text(g,name,x,y,32,P.white,a);
}
function knife(g: Stage, tip: number, a: number) {
  g.line([1304,389,1304,tip-6],P.gold,2.5,a,false,true,true);
  g.path([[1294,tip-13],[1304,tip],[1314,tip-13]],P.gold,3,a);
}

export const question: Scene = (g,b) => {
  heading(g,b,'拆开全归约','Inside All-Reduce');
  const copies=on(b,'copies',49), grad=on(b,'grads',34), split=on(b,'identity',50);
  const blade=span(b,'split','middle'), fraction=on(b,'fraction',28);
  towers(g,copies,grad,on(b,'opt'),1);
  text(g,'All-Reduce',1304,255,50,P.white);
  bracket(g,938,1670,315,18,P.lightCyan,.6+.4*on(b,'reduce'));
  const before=leave(split), after=enter(split);
  g.glass([1007,417,594,112],P.green,before);
  meanGradient(g,1304,473,56,P.white,before);
  for (const r of four) {
    const x=1048+171*r;
    g.line([x,554,x,614],ranks[r],2,before*(.30+.70*grad),true);
    text(g,'r'+r,x,651,27,ranks[r],before,'center','mono');
  }
  text(g,'=',1304,357,40,P.white,after);
  operator(g,'Reduce-Scatter',1083-22*blade,475,P.green,after);
  operator(g,'All-Gather',1525+22*blade,475,P.lightCyan,after);
  text(g,'+',1304,483,42,P.gold,after);
  knife(g,405+33*blade,blade);
  text(g,'1/W ?',1128,711,44,P.gold,fraction);
  g.tex('\\Delta\\,\\text{bytes} = 0\\,?',1516,711,36,'formula',{color:P.gold,a:on(b,'traffic')*(.68+.32*on(b,'byte'))});
  // The shared story compositor freezes this exact pose and owns the timer.
};

export const zeroTwo: Scene = (g,b) => {
  heading(g,b,'局部分片更新','ZeRO-1 / ZeRO-2');
  const drop=span(b,'open','zero'), open=span(b,'zero','pry');
  const scatter=on(b,'scatter',72), free=on(b,'free',63);
  const opt=on(b,'state',65), step=on(b,'step',60);
  const gather=span(b,'gather','everyone'), wire=on(b,'wire',48);
  const centers=[509,965,1445], outgoing=leave(open), labels=leave(drop);
  // Carry the two operands and the knife across the cut. Opening the seam
  // makes a physical space for the optimizer; neither operand changes size.
  towers(g,1,1,1,outgoing);
  text(g,'All-Reduce',1304,255,50,P.white,outgoing);
  bracket(g,938,1670,315,18,P.lightCyan,outgoing);
  text(g,'=',1304,357,40,P.white,outgoing);
  text(g,'+',1304,483,42,P.gold,1-ease(drop/.12));
  text(g,'1/W ?',1128,711,44,P.gold,labels);
  g.tex('\\Delta\\,\\text{bytes} = 0\\,?',1516,711,36,'formula',{color:P.gold,a:labels});
  knife(g,mix(438,560,drop),outgoing);
  const y=mix(475,253,open), leftX=mix(1061,centers[0],open), rightX=mix(1547,centers[2],open);
  operator(g,'Reduce-Scatter',leftX,y,P.green,1);
  operator(g,'All-Gather',rightX,y,P.lightCyan,1);
  const local=ease((open-.80)/.20);
  const localY=mix(356,253,local), connectors=ease((open-.86)/.14);
  operator(g,'AdamW.step()',centers[1],localY,P.purple,local);
  g.line([leftX+179,y,centers[1]-179,localY],P.gold,2,connectors,true,true);
  g.line([centers[1]+179,localY,rightX-179,y],P.gold,2,connectors,true,true);
  const rowsAlpha=ease((local-.64)/.36);
  if (rowsAlpha===0) return;
  const firstRowMark=g.items.length;
  text(g,'1M',centers[0],324,26,P.gold,scatter);
  text(g,'1M',centers[2],324,26,P.gold,on(b,'gather'));
  for (const r of four) {
    const y=379+94*r;
    text(g,'rank '+r,234,y,28,ranks[r],1,'center','mono');
    for (const j of four) {
      const owned=r===j;
      const colOffset=(j-1.5)*65-28, xg=centers[0]+colOffset, xo=centers[1]+colOffset;
      g.rect([xg,y-22,56,44],P.green,1.5,.44,true,true);
      const gradOpacity=.94*(owned?1:1-free);
      g.data([xg,y-22,56,44],ranks[r],gradOpacity*(owned?1-scatter:1));
      if (owned) g.data([xg,y-22,56,44],P.green,gradOpacity*scatter);
      g.rect([xo,y-25,56,50],P.purple,1.5,open*.44,true,true);
      g.data([xo,y-25,56,50],P.purple,open*(owned?.94:.94*(1-opt)));
      const xw=centers[2]+colOffset;
      g.rect([xw,y-22,56,44],P.lightCyan,1.5,.65,true,true);
      // Before the gather the off-rank copies are stale. Each NEW weight
      // travels from row j to the same column j on every other device.
      g.data([xw,y-22,56,44],P.cyan,owned?.43*(1-step):.24*(1-gather));
      if (owned) {
        g.data([xw,y-22,56,44],ranks[j],.95*step);
      } else {
        const u=ease((gather-.045*Math.abs(j-r))/.865);
        g.data([xw,mix(379+94*j,y,u)-22,56,44],ranks[j],.95*ease(6*u));
      }
      if (owned) {
        const up=span(b,'step','gather');
        g.line([xo+15,y+39,xo+41,y+39],P.gold,3,inFlight(up));
      }
    }
  }
  text(g,'grad / W',centers[0],722,32,P.green,on(b,'owner'));
  text(g,'AdamW / W',centers[1],722,32,P.purple,opt);
  text(g,'BF16 params',centers[2],722,32,P.lightCyan,step);
  text(g,'ZeRO-1: opt / W',279,820,27,P.white,open,'left');
  text(g,'ZeRO-2: + grad / W',650,820,27,P.white,scatter,'left');
  text(g,'1M + 1M = 2M',1438,818,36,P.gold,wire);
  if (rowsAlpha<1) for (let i=firstRowMark; i<g.items.length; i++) g.items[i].a*=rowsAlpha;
};

export const fsdp: Scene = (g,b) => {
  heading(g,b,'按层拼权重','ZeRO-3 / FSDP');
  const press=on(b,'terabytes',32), stage=on(b,'zero3',45), shard=span(b,'shard','ranks');
  const layer=on(b,'layer',28), gather=span(b,'gather','matmul'), release=span(b,'free','released');
  text(g,'BF16',347,234,32,P.lightCyan,1,'left');
  text(g,'1T × 2 B = 2 TB',344,801,38,P.coral,press*leave(stage),'left');
  text(g,'W[i] / 4',344,800,41,P.lightCyan,shard,'left');
  const left=374, sourceW=324, sourceH=69;
  const targetX=1193, targetY=305, size=351;
  for (const r of four) {
    const y=285+r*116;
    text(g,'rank '+r,257,y+sourceH/2,27,ranks[r],1,'center','mono');
    g.rect([left,y,sourceW,sourceH],P.lightCyan,1.5,.72,true,true);
    for (const j of four) {
      const a=j===r?1:1-shard;
      g.data([left,y+j*sourceH/4,sourceW,sourceH/4],ranks[j],a*.85);
    }
    g.rect([left-5,y-5,sourceW+10,sourceH+10],P.coral,2,on(b,'overflow')*leave(stage));
    const sy=y+r*sourceH/4, ty=targetY+r*size/4;
    const u=ease((gather-.06*r)/.82), live=1-release;
    const guide=.44*layer*live;
    g.line([left+sourceW+21,sy+sourceH/8,targetX-22,ty+size/8],ranks[r],1.7,guide,true);
    const px=mix(left,targetX,u), py=mix(sy,ty,u);
    g.data([px,py,mix(sourceW,size,u),mix(sourceH,size,u)/4],ranks[r],.93*ease(8*u)*live);
  }
  term(g,'本层缓冲','Layer buffer',targetX+size/2,231,31);
  g.rect([targetX,targetY,size,size],P.lightCyan,2,.76,true,true);
  // The ghost address survives deallocation. Only the four striped local
  // shards at left occupy persistent HBM.
  for (const i of [1,2,3]) {
    const x=targetX+size*i/4;
    g.line([x,targetY,x,targetY+size],P.white,1.5,.58*gather*(1-release));
  }
  const op=on(b,'matmul',25)*leave(release);
  text(g,'x @ W[i]',targetX+size/2,722,34,P.white,op,'center','mono');
  text(g,'All-Gather',939,708,30,P.lightCyan,layer*leave(release));
  text(g,'Static HBM = 16P / W',954,803,38,P.green,enter(release));
  text(g,'del W_full',targetX+size/2,722,29,P.lightCyan,enter(release),'center','mono');
  const probe=mix(targetX-20,targetX+size+20,span(b,'matmul','free'));
  g.line([probe,targetY-15,probe,targetY+size+15],P.gold,3,op);
};
