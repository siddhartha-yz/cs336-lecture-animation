import type {Stage} from '../../stage';
import {P, brackets, ease, focus, glass, label, mix, on, read, shuttle, solid, source, span, term, tick, wire, type Painter, type Point} from './ink';

export const c4Yield: Painter = (g,b) => {
  const pull = on(b,'filter',54,-15), early = 1-pull;
  // The excluded page recedes into the crawl. No type is scaled with the frame.
  glass(g,[mix(270,342,pull),mix(200,355,pull),mix(750,17,pull),mix(491,54,pull)],P.cyan,early);
  const gb = on(b,'after',60), open = on(b,'release',83);
  const tokenView = 1-on(b,'after',32,-32), byteView = gb*(1-open);
  const tokenLabels = 1-on(b,'after',27,-30), byteLabels = gb*(1-on(b,'release',27,-32));
  const x=341, w=1170, y=339;
  const keep=156/1400, trim=span(b,'bytes','tokens');
  const extent=mix(w,keep*w,trim);
  term(g,'保留词元','Retained tokens',341,191,40,pull*tokenLabels);
  label(g,'1.4T',x+w,267,54,pull*tokenLabels,'right');
  solid(g,[x,y,w,66],P.cyan,.18*pull*tokenView);
  solid(g,[x,y,extent,66],P.cyan,pull*tokenView);
  g.line([x,y+105,x+w,y+105],P.axis,1.5,pull*tokenView,false,true);
  tick(g,x,y+105,pull*tokenView); tick(g,x+w,y+105,pull*tokenView);
  label(g,'0',x,y+153,31,pull*tokenLabels,'center');
  const retained=read(b,'tokens');
  brackets(g,x-11,y-20,extent+22,106,pull*tokenView, P.gold);
  label(g,'156B',x+keep*w+34,267,54,retained*tokenLabels,'left',P.gold);
  // The separate byte measure has no length on the token axis.
  const byteReading=read(b,'bytes')*(1-on(b,'after',27,-4));
  glass(g,[1057,614,454,118],P.blue,byteReading);
  label(g,'806 GB',1284,673,54,byteReading,'center');
  source(g,'C4 · April 2019',1511,784,pull*tokenLabels);

  const start=458, length=1090;
  label(g,'GB',start,170,49,byteLabels);
  const sizes = [['C4',806],['WebText',40]] as const;
  for (const [i,[name,value]] of sizes.entries()) {
    const yy=252+i*224;
    const ready=i?read(b,'webtext'):1;
    label(g,name,start-48,yy+32,44,byteLabels*ready,'right');
    solid(g,[start,yy,length*value/806,64],i?P.blue:P.cyan,byteView*ready);
    label(g,String(value),start+length*value/806+28,yy+32,45,byteLabels*ready,'left',i?P.white:P.gold);
  }
  g.line([start,689,start+length,689],P.axis,2,byteView,false,true);
  tick(g,start,689,byteView); tick(g,start+length,689,byteView);
  label(g,'0',start,745,32,byteLabels,'center');
  label(g,'806 GB',start+length,745,32,byteLabels,'right');

  const look=on(b,'look',75), inspect=on(b,'inspection',66), patent=read(b,'patents');
  glass(g,[274,198,584,485],P.blue,open);
  label(g,'C4',312,263,61,open);
  label(g,'806 GB',817,272,40,open,'right');
  label(g,'released text',314,388,44,open);
  label(g,'document',317,557,35,look);
  for (let i=0;i<4;i++) {
    const layerX=614+31*i, layerY=508+19*i;
    solid(g,[layerX,layerY,125,15],P.cyan,open*focus(look));
  }
  const a=open*look;
  wire(g,[858,547],[1010,435],P.blue,a,look);
  shuttle(g,[858,547],[1010,435],look,P.cyan);
  glass(g,[1010,198,623,485],P.purple,open*focus(look));
  label(g,'domain',1050,266,37,a);
  label(g,'host (URL)',1050,441,46,a*(1-on(b,'inspection',44)));
  shuttle(g,[858,547],[1010,435],span(b,'script','inspection'),P.cyan,open);
  term(g,'专利文本','Patents',1050,387,43,patent);
  label(g,'patents.google.com',1050,486,42,patent);
  brackets(g,1029,439,569,95,patent);
  label(g,'Abstract',1050,592,32,patent*on(b,'sources',52));
  label(g,'Claims',1430,592,32,patent*on(b,'writing',26,-12));
  source(g,'Dodge et al., 2021',1633,751,inspect);
};

const dumpX=273, dumpW=731;
export const missingLinks: Painter = (g,b) => {
  const open=on(b,'open',44), links=on(b,'links',70);
  const twelve=read(b,'twelve'), matched=read(b,'seventeen'), web=read(b,'forty');
  // This boundary survives every sweep. The array below its key columns is
  // twelve passes over the same URLs, not twelve measurements of page count.
  glass(g,[dumpX,178,dumpW,116],P.blue);
  label(g,'OpenWebText',308,226,43,focus(open));
  label(g,'URL set',963,231,35,focus(links),'right');
  const keys=[391,616,895];
  for(const [i,x] of keys.entries()){
    const a=focus(links);
    label(g,['url₁','url₂','urlₙ'][i],x,344,35,a,'center');
    g.line([x,383,x,694],P.blue,1.5,a,false,true,true);
  }
  const sweep=span(b,'twelve','seventeen');
  for (let i=0;i<12;i++) {
    const pass=ease(sweep*14-i);
    const landing=focus(twelve), y=404+i*25;
    const dx=mix(-59,0,pass);
    const a=landing*focus(pass);
    g.line([dumpX+61+dx,y,keys[2]-27+dx,y],P.cyan,2,a,false,true);
    g.line([keys[2]+27+dx,y,dumpX+dumpW-66+dx,y],P.cyan,2,a,false,true);
    for (const x of keys.slice(0,2)) solid(g,[x+dx-11,y-3,22,6],P.cyan,a);
    g.rect([keys[2]-11+dx,y-3,22,6],P.blue,1.5,a);
  }
  term(g,'十二份快照','Twelve dumps',dumpX,750,33,twelve);
  const target=on(b,'particular',47);
  const miss=on(b,'miss',60)*(1-on(b,'measurement',70));
  brackets(g,keys[2]-43,376,86,328,miss,P.coral);
  brackets(g,dumpX-22,156,dumpW+44,160,links*(1-matched)+target);
  // Both bars originate at zero and use the same GB scale for this link set.
  const start=1131, length=439;
  term(g,'命中文本','Matched text',start,244,34,focus(matched));
  label(g,'12 dumps',start,350,35,twelve);
  solid(g,[start,396,length*17/40*matched,43],P.cyan,matched);
  label(g,'17 GB',start+length*17/40+24,417,38,matched);
  label(g,'WebText',start,511,36,focus(on(b,'webtext')));
  solid(g,[start,553,length*web,43],P.blue,web);
  label(g,'40 GB',start+length,663,39,web,'right');
  g.line([start,610,start+length,610],P.axis,1.5,focus(web),false,true);
  tick(g,start,610,focus(web)); tick(g,start+length,610,web);
  label(g,'0',start,663,31,web,'center');
  const readBack=span(b,'miss','finds');
  shuttle(g,[993,623],[1120,417],readBack,P.gold);
  source(g,'Raffel et al., 2020 · §2.2',1620,750,web);
};

const sourceNames=['Common Crawl','WebText2','Books1','Books2','Wikipedia'];
const sourceY=(i:number)=>230+93*i;
export const gptMixture: Painter = (g,b) => {
  const incoming = ['crawl','webtext','booksOne','booksTwo','wiki'].map(name=>read(b,name));
  const high=on(b,'regarded',54), selected=on(b,'selected',62), fuzzy=on(b,'fuzzy',50);
  const component=on(b,'alone',61), blend=on(b,'mixture',46);
  const training=read(b,'numberRead');
  const bodyX=263,bodyW=459,portX=bodyX+bodyW;
  term(g,'混合语料','Mixture',bodyX,130,36);
  const hub: Point=[1288,462];
  for (const [i,name] of sourceNames.entries()) {
    const y=sourceY(i);
    const focusRow = i===0 ? 1-high*(1-selected) : 1-component*(1-blend);
    const a=focus(incoming[i]*focusRow);
    glass(g,[bodyX,y-36,bodyW,72],P.blue,a);
    label(g,name,bodyX+33,y,36,a);
    if (i===0) label(g,'filtered',portX-25,y,29,selected,'right');
    const joinStart: Point=[portX,y];
    // The first row's measurements occupy the straight part of its own lane.
    // Route above them, then join the same corpus inlet as the other four.
    const firstPort: Point=[1188,y];
    if (i===0) {
      g.line([portX,y,mix(portX,firstPort[0],incoming[i]),y],P.blue,2.5,a*(1-component),false,true);
    }
    const start=i===0?firstPort:joinStart;
    wire(g,start,hub,i===0?P.cyan:P.blue,a,incoming[i]);
    shuttle(g,start,hub,incoming[i],P.green);
    if (i>0) shuttle(g,start,hub,span(b,'component','mixture'),P.green,a);
  }
  glass(g,[hub[0],387,354,150],P.blue);
  label(g,'GPT-3',1465,432,48,1,'center');
  label(g,'mixture',1465,497,34,1,'center');

  // A separate upper channel shows two candidate copies converging onto one.
  const merge=on(b,'overlap',82), benchmark=on(b,'benchmarks',26);
  const upperA=fuzzy*(1-on(b,'filtered',56));
  label(g,'fuzzy deduplication',780,93,31,upperA);
  wire(g,[782,134],[1134,153],P.cyan,upperA,merge);
  wire(g,[782,184],[1134,153],P.green,upperA,merge);
  wire(g,[1134,153],[1398,153],P.green,upperA,merge);
  shuttle(g,[782,134],[1134,153],merge,P.cyan,upperA);
  shuttle(g,[782,184],[1134,153],merge,P.green,upperA);
  label(g,'benchmarks',1444,153,29,benchmark*upperA);
  // Preferred corpora provide examples; filtering acts on crawl text alone.
  const classify=on(b,'classifier',43);
  const cls=high*(1-fuzzy);
  label(g,'quality classifier',342,736,35,cls);
  // All four preferred sources feed the classifier via the open left gutter.
  // Its output is attached only to the Common Crawl row.
  const examples=span(b,'examples','classifier');
  g.line([211,sourceY(1),211,736],P.green,2,cls*examples,false,true);
  for(let i=1;i<5;i++) {
    g.line([211,sourceY(i),bodyX,sourceY(i)],P.green,2,cls*examples);
    shuttle(g,[bodyX,sourceY(i)],[211,sourceY(i)],examples,P.green,cls);
  }
  g.line([211,736,312,736],P.green,2,cls*examples,true);
  g.path([[345,775],[174,775],[174,sourceY(0)],[bodyX-25,sourceY(0)]],P.cyan,2.5,cls*classify,true);
  brackets(g,bodyX-19,sourceY(0)-54,bodyW+38,108,cls*classify);

  const bytes=read(b,'bytes'), tokens=read(b,'tokens');
  brackets(g,750,177,428,107,component);
  label(g,'570 GB',774,230,40,bytes);
  label(g,'≈400B tokens',1156,230,33,tokens,'right');
  term(g,'抓取部分','Crawl component',757,122,29,component);
  const track=on(b,'component',65);
  g.line([889,714,1628,714],P.axis,1.5,track,false,true);
  label(g,'training tokens',891,772,37,track);
  label(g,'300B',1615,767,51,training,'right',P.gold);
  source(g,'Brown et al., 2020 · §2.2',1628,836,track);
};
