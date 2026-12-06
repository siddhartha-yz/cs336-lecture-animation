import {Clock, Stage, P, at, span, ease, mix, label, anchor, tile, conduit, type Point} from './ink';

export function byInventory(g: Stage, b: Clock) {
  const allocate=span(b,'colossal','budget');
  anchor(g,'按库存比例分配训练步数 · Sample Proportional to Tokens',960,150,36);
  g.glass([733,190,454,82],P.gold);
  g.tex('p_i \\propto D_i', 960, 231, 48, 'formula', {color: P.gold});
  const x=235,w=1450,web=w*mix(.60,.925,allocate);
  const colors=[P.gloss,P.green,P.gold,P.purple], names=['Web prose','Code','Textbooks','Papers'];
  const small=(w-web)/3;
  // A fixed-width compute budget: every unit gained by web is lost by the other sources.
  g.rect([x-5,352,w+10,182],P.axis,2,1,true);
  names.forEach((name,i)=>{
    const left=i===0?x:x+web+(i-1)*small;
    const width=i===0?web:small;
    tile(g,left+2,360,width-4,166,colors[i]);
    if(i===0) {
      for(let j=1;j<=5;j++){
        const px=left+width*j/6;
        g.line([px,371,px,515],P.axis,2,.7);
      }
    }
    const key=416+i*361;
    tile(g,key-65,586,18,18,colors[i]);
    label(g,name,key+38,595,24);
  });
  label(g,'Compute budget',418,311,27,P.white);
  const smallPools=at(b,'small');
  anchor(g,'避免反复抽取小来源 · Avoids Hammering Small Pools',1115,665,28,P.lightCyan,smallPools);
  g.glass([271,708,914,82],P.coral,at(b,'mediocre'));
  anchor(g,'低质网页海吞掉算力 · Mediocre Giant Eats FLOPs',728,749,33,P.coral,at(b,'mediocre'));
}

export function incomparableText(g: Stage, b: Clock) {
  anchor(g,'论文、代码与文学彼此不可比 · Incomparable Domains',960,145,37);
  const centers=[477,960,1443], names=['Physics Research Papers','Python Source Code','Classic Literature'];
  const colors=[P.blue,P.green,P.purple], balance=at(b,'balanced',80);
  // Each surface demonstrates what is learned from it: a trajectory, syntax nesting,
  // or the continuation of a passage across facing pages.
  centers.forEach((cx,i)=>{
    const c=colors[i], selected=at(b,['physics','python','novel'][i],55);
    g.glass([cx-212,247,424,281],c,mix(.78,1,selected));
    label(g,names[i],cx,293,27);
    if(i===0){
      g.path([[cx-121,354],[cx-121,476],[cx+137,476]],P.gloss,2,1,true);
      const curve:Point[]=Array.from({length:53},(_,j)=>{
        const t=j/52; return [cx-115+t*242,468-397*t*(1-t)];
      });
      g.path(curve,c,4,1,true);
      const t=mix(.22,.77,selected);
      g.dot(cx-115+t*242,468-397*t*(1-t),9,P.white);
    } else if(i===1) {
      const indents=[0,1,2,1,0], lengths=[186,140,110,154,133];
      indents.forEach((level,j)=>{
        const left=cx-123+level*24;
        tile(g,left,350+29*j,lengths[j],10,c);
        g.dot(left+lengths[j]+12,355+29*j,3,P.white);
      });
      g.line([cx-112,369,cx-112,451],P.green,2,.65);
    } else {
      [-1,1].forEach(d=>{
        g.path([[cx,372],[cx+d*28,358],[cx+d*125,348],[cx+d*125,446],
          [cx+d*28,456],[cx,472],[cx,372]],c,3,1,true);
        for(let j=0;j<4;j++)
          g.line([cx+d*21,382+17*j,cx+d*(j===3?78:107),368+17*j],P.gloss,2);
      });
    }
    conduit(g,[[cx,528],[cx,553],[960+(i-1)*105,640]],c,b.frame+i*48,181,mix(.40,1,balance));
  });
  anchor(g,'不同领域滋养不同能力 · Distinct Core Capabilities',960,207,25,P.gloss,at(b,'diversity'));
  // Three independent inputs remain visible in the final model.
  g.glass([796,640,328,62],P.lightCyan);
  colors.forEach((c,i)=>tile(g,830+i*92,657,76,28,c));
  anchor(g,'通用模型需要均衡食谱 · Balanced Diet Over Monoculture',960,766,32,P.gold,balance);
}

export function finiteShelves(g: Stage, b: Clock) {
  anchor(g,'高质量来源的库存有限 · Every Real Source Is Finite',960,150,36);
  const read=span(b,'push','shelfEnd'), rewind=span(b,'forcing','same');
  const again=span(b,'same','epoch');
  const pos=read*(1-rewind)+.17*again;
  g.glass([235,262,450,333],P.blue,.70);
  label(g,'Synthetic stream',460,313,31,P.gloss);
  // Unbounded generator, drawn as a dim lemniscate beside the countable shelf.
  const points:Point[]=Array.from({length:97},(_,j)=>{
    const t=j*Math.PI/48;
    return [460+145*Math.sin(t),443+64*Math.sin(2*t)];
  });
  conduit(g,points,P.blue,b.frame,255,.65);
  g.glass([759,229,917,413],P.gold);
  label(g,'Curated high-quality shelf',1217,313,33);
  const start=837,pitch=65;
  for(let j=0;j<12;j++){
    const h=79+[0,24,9,33][j%4],x=start+j*pitch;
    // Empty outlines stay in place so returning to the first document is unambiguous.
    g.rect([x,490-h,42,h],P.axis,1.5,.9,true);
    const ink=1-ease((pos*12-j)/.8);
    tile(g,x,490-h,42,h,P.gold,ink);
    g.line([x+9,505-h,x+32,505-h],P.white,2,ink);
  }
  g.line([815,496,1620,496],P.gloss,3);
  const cursor=start+21+11*pitch*pos;
  g.path([[cursor-9,529],[cursor,515],[cursor+9,529]],P.gold,4,1,true);
  g.path([[1573,545],[1573,563],[858,563],[858,545]],P.lightCyan,2.5,at(b,'forcing'),true);
  anchor(g,'高权重抽空货架 · High Weight Exhausts Shelf',1217,607,29,P.gold,at(b,'push'));
  g.glass([841,688,752,82],P.lightCyan,at(b,'forcing'));
  anchor(g,'回到开头重读 · Forces Repeated Epoching',1217,729,34,P.white,at(b,'forcing'));
}

