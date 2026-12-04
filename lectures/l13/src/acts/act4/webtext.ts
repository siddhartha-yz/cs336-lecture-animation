import {P, brackets, code, ease, focus, glass, label, mix, on, read, shuttle, solid, source, span, term, wire, type Painter, type Point} from './ink';

export const redditPoints: Painter = (g,b) => {
  const post = on(b,'reddit',55), raw = 1-on(b,'reddit',31,-34);
  const destination = on(b,'destination',48), received = on(b,'pages',52);
  const score = read(b,'three'), depart = on(b,'collect',92);
  const outbound = on(b,'outgoing',72);
  // URL and selftext are different fields of a submission. Only URL has a wire.
  glass(g,[260,214,492,442],P.cyan);
  label(g,'GPT-2',298,266,49,raw);
  label(g,'Web crawl',298,367,46,raw);
  const writing = on(b,'writing',53), crawl = on(b,'raw',85);
  const types = ['prose','navigation','terms of use'];
  for (const [i,value] of types.entries()) {
    label(g,value,300,460+65*i,31,raw*(i?crawl:focus(writing)));
    solid(g,[650,451+65*i,57,17],i?P.blue:P.green,raw*(i?crawl:writing));
  }

  label(g,'Reddit',298,266,49,post);
  label(g,'submission',716,270,29,post,'right');
  term(g,'帖子得分','Karma',298,329,30,post);
  label(g,'≥ 3',583,423,58,score,'center');
  code(g,'score',304,422,31,post);
  code(g,'url',305,533,35,post);
  code(g,'selftext',305,604,28,post*focus(1-outbound));
  const vote = on(b,'vote',66), selection = on(b,'select',64);
  for (let i=0;i<3;i++) {
    const travel = ease((selection*2.15+vote*.85-i)/.92);
    solid(g,[482+60*i,mix(461,414,travel),34,15],P.gold,post*travel*(1-on(b,'three',17,-16)));
  }

  const edge: Point = [752,533], entry: Point = [1125,456];
  wire(g,edge,entry,P.blue,post*.5,outbound);
  wire(g,edge,entry,P.gold,score*(1-received),depart);
  shuttle(g,edge,entry,depart,P.gold,score);
  // This bracket visits the post score before crossing the external link.
  const reach = on(b,'pages',48);
  brackets(g,494,376,180,94,score*(1-on(b,'collect',26)));
  brackets(g,mix(771,1080,depart),mix(533,456,ease(depart))-19,27,38,
    score*ease(depart/.12)*ease((1-depart)/.12));
  brackets(g,1098,293,565,324,destination*(1-on(b,'votes',48)));
  glass(g,[1125,318,510,273],P.cyan,focus(destination));
  term(g,'外链目标','Destination',1125,248,34,focus(post));
  const pageFields = 1-on(b,'pages',26,-28);
  code(g,'url',1163,370,32,focus(post)*pageFields);
  code(g,'text/html',1163,456,39,focus(writing)*pageFields);
  label(g,'WebText',1163,370,44,received);
  label(g,'≈8M',1162,467,63,read(b,'eight'));
  label(g,'documents',1320,469,32,read(b,'eight'));
  label(g,'40 GB',1165,545,48,read(b,'forty'));
  label(g,'text',1368,548,30,read(b,'forty'));
  const votes = on(b,'votes',48), training = on(b,'training',64);
  brackets(g,494,376,180,94,votes*(1-training));
  brackets(g,1098,293,565,324,training*reach);
  shuttle(g,edge,entry,span(b,'posts','elsewhere'),P.green);
  source(g,'Radford et al., 2019 · §2.1',1634,711,post);
};

// The top rail stops at the published rule. The lower rail can fetch its own
// documents, including a failed fetch, without reconstructing the original set.
export const openWebText: Painter = (g,b) => {
  const original = on(b,'webtext'), other = on(b,'independent',66);
  const replica = on(b,'open',45), addresses = on(b,'addresses',58);
  const english = on(b,'english',70), dedup = on(b,'near',74);
  const broken = on(b,'broken',54), later = on(b,'collector',66);
  glass(g,[264,182,488,94],P.blue);
  label(g,'WebText',300,229,46);
  label(g,'≥ 3 karma',712,229,35,original,'right');
  g.line([752,229,1083,229],P.blue,3,focus(original),false,true);
  g.line([1083,211,1083,247],P.blue,3);
  label(g,'selection rule',802,179,31,original);
  label(g,'unreleased',1150,229,37,on(b,'released'));
  term(g,'开放复做','Open replication',275,336,33,other);
  label(g,'OpenWebText',275,439,46,focus(replica));

  const gates = [687,1046,1404];
  const y = 542;
  // Three paths, with the bottom two converging only at near-duplicate removal.
  const active = [addresses,english,dedup];
  for (const [i,x] of gates.entries()) {
    const a = focus(active[i])*replica;
    g.line([x,441,x,y-26],P.blue,3,a,false,true);
    g.line([x,y+32,x,655],P.blue,3,a,false,true);
  }
  label(g,'external URL',gates[0],390,31,replica,'center');
  label(g,'English',gates[1],390,33,replica,'center');
  label(g,'fastText',gates[1],711,28,on(b,'fastText'),'center');
  term(g,'近重复','Near duplicate',gates[2],390,30,replica,'center');
  const rail: Point[] = [[287,y],[687,y],[1046,y],[1404,y],[1644,y]];
  for (let i=0;i<4;i++) {
    const u = [addresses,english,dedup,on(b,'copy',65)][i];
    wire(g,rail[i],rail[i+1],P.green,replica*focus(u));
    shuttle(g,rail[i],rail[i+1],u,P.green,replica);
  }
  const discard=on(b,'english',68);
  wire(g,[1046,y+30],[1123,658],P.coral,discard);
  label(g,'lang ≠ en',1160,675,26,discard);
  // Two short token signatures share a prefix and differ at one position.
  // They travel on separate rails until de-duplication leaves a single copy.
  for (let row=0;row<2;row++) {
    const dx=mix(1130,1439,dedup), yy=mix(y+row*55,y,dedup);
    const a=english*(row?1-dedup:1);
    for (let k=0;k<3;k++) solid(g,[dx+25*k,yy-7,17,14],
      row&&k===2?P.cyan:P.green,a);
  }
  wire(g,[1046,y+65],[1404,y],P.green,replica*focus(dedup));
  shuttle(g,[1046,y+65],[1404,y],dedup,P.green,replica);
  g.line([1404,y,1644,y],P.green,4,dedup);
  solid(g,[1598,y-8,46,16],P.green,dedup);
  const replay = span(b,'copy','documents');
  shuttle(g,rail[0],rail[1],replay,P.gold);
  brackets(g,608,481,159,120,on(b,'copy')*(1-on(b,'change')));
  // The failed branch retains its place on the URL side of the language filter.
  const change = on(b,'change',68);
  wire(g,[687,y+38],[813,652],P.coral,change);
  g.rect([832,624,118,56],P.coral,2,change,true,true);
  solid(g,[851,646,79,13],P.blue,change*(1-broken));
  label(g,'link unavailable',863,749,27,broken,'center');
  shuttle(g,[287,y],[687,y],later,P.green);
  shuttle(g,[687,y],[1046,y],on(b,'processing',110),P.green);
  const compare = on(b,'rule');
  brackets(g,242,160,532,138,compare);
  source(g,'Gokaslan & Cohen, 2019',1640,798,replica);
};
