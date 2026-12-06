import {P, between, bit, check, label, mix, on, trace, type Point, type Scene} from './ink';

const colors = [P.lightCyan,P.green,P.gold,P.purple,P.coral];
const contains = (id: number, col: number) => col === 0 ? id !== 5 : id !== 4;

export const firstRowQuestion: Scene = (g,b) => {
  // This permutation puts B's exclusive element first and a shared element next.
  const order = [5,2,4,1,3];
  const rowY = (i: number) => 344+i*70;
  label(g,'随机哈希等价于行洗牌 · Random hash = row permutation',555,160,22);
  label(g,'各列停在首个实心格 · Each stops at its first 1',1389,160,22);
  const shuffle = between(b,'shuffle','permutation');
  const scan = between(b,'scan','stop');
  for(const [i,id] of [1,2,3,4,5].entries()){
    const to = order.indexOf(id);
    const path: Point[] = [[698,rowY(i)],[785,rowY(i)],[1086,rowY(to)],[1204,rowY(to)]];
    g.path(path,P.axis,1.5,.5);
    trace(g,path,shuffle,colors[i],3);
  }
  for (const [side,left] of [244,1204].entries()) {
    const ids=side===0?[1,2,3,4,5]:order;
    g.glass([left,221,454,448],side===0?P.blue:P.purple);
    const xs=[left+226,left+362];
    label(g,'Row',left+75,267,26,P.gloss);
    xs.forEach((x,j)=>label(g,j===0?'A':'B',x,267,32,j===0?P.lightCyan:P.purple));
    for(const [i,id] of ids.entries()){
      const y=rowY(i);
      const a=side===0?1:mix(.15,1,shuffle);
      g.data([left+24,y-11,8,22],colors[id-1],a);
      label(g,String(id),left+75,y,30,P.white,a,'number');
      xs.forEach((x,j)=>bit(g,x,y,15,contains(id,j),j===0?P.cyan:P.purple,a));
    }
    if(side===0){
      g.tex('\\min h(A)', left + 120, 714, 29, 'formula', {color: P.lightCyan, a: on(b, 'minA')});
      g.tex('\\min h(B)', left + 337, 714, 29, 'formula', {color: P.purple, a: on(b, 'minB')});
    } else {
      xs.forEach((x,j)=>{
        const top=295, last=rowY(j===0?1:0);
        const cursor=Math.min(last,mix(top,rowY(1),scan));
        g.rect([x-30,cursor-23,60,46],j===0?P.cyan:P.purple,3,on(b,'scan'));
      });
    }
  }
  g.tex('\\pi', 950, 265, 50, 'formula', {color: P.gold, a: mix(.5, 1, on(b, 'hash'))});
  label(g,'为何停在同一首行的概率等于 Jaccard？ · Why does Pr[match] = J(A, B)?',
    960,772,31,P.gold,on(b,'ask'),'question');
  // The shared timeline keeps this final pose and supplies the countdown during the hold.
};

export const uniformMinimum: Scene = (g,b) => {
  const top=259, left=236, rowY=(i:number)=>336+76*i;
  const equal=on(b,'equal'), shared=on(b,'intersection'), unique=on(b,'unique');
  label(g,'并集 5 行等可能居首 · All 5 union rows are equally likely',547,178,22);
  g.glass([left,top-34,636,488],P.blue);
  ['Top row','A','B','Pr[first]'].forEach((s,i)=>label(g,s,[340,483,610,762][i],top+9,25,P.gloss));
  for(let i=0;i<5;i++){
    const y=rowY(i), id=i+1, c=id<=3?P.green:P.coral;
    g.line([265,y+37,843,y+37],P.axis,1,.55);
    g.data([265,y-12,9,24],colors[i]);
    label(g,String(id),340,y,31);
    bit(g,483,y,15,contains(id,0),P.cyan);
    bit(g,610,y,15,contains(id,1),P.purple);
    label(g,'1/5',762,y,28,P.gold,mix(.4,1,equal),'number');
    const dest=id<=3?350:591;
    const path: Point[]=[[872,y],[917,y],[1052,dest],[1103,dest]];
    g.path(path,P.axis,1.6,.65);
    trace(g,path,id<=3?shared:unique,c,3);
  }
  g.glass([1103,244,580,194],P.green);
  g.glass([1103,488,580,194],P.coral);
  label(g,'交集行居首则齐停 · Intersection top → match',1393,289,22);
  label(g,'独有行居首则分歧 · Unique top → split',1393,533,22);
  check(g,1195,369,20,P.green,on(b,'both'));
  label(g,'3 / 5',1421,366,60,P.green,mix(.25,1,on(b,'match')),'number');
  const split=on(b,'split');
  g.line([1179,596,1211,628],P.coral,5,split);
  g.line([1179,628,1211,596],P.coral,5,split);
  label(g,'2 / 5',1421,611,60,P.coral,mix(.25,1,split),'number');
  g.tex('\\Pr[h_{\\min}(A) = h_{\\min}(B)] = \\frac{3}{5}', 846, 787, 32, 'formula', {color: P.white, a: on(b, 'ratio'), write: on(b, 'ratio')});
  g.tex('= J(A, B)', 1371, 787, 36, 'formula', {color: P.gold, a: on(b, 'jaccard'), write: on(b, 'jaccard')});
};
