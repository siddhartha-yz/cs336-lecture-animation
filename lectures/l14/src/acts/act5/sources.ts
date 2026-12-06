import {Clock, Stage, P, at, span, mix, label, anchor, tile, conduit, loopPoints} from './ink';

export function manySources(g: Stage, b: Clock) {
  const colors = [P.cyan, P.purple, P.gold, P.green];
  const names = ['Nemotron Web', 'FinePDFs', 'Institutional Books', 'Source Code'];
  anchor(g, '多源精洗语料齐聚混流阀 · Multiple Cleaned Sources', 960, 151, 38);
  anchor(g, 'Marin 汇集网页、PDF 与图书 · Nemotron, FinePDFs & Books', 960, 218, 25,
    P.lightCyan, at(b, 'marin'));
  const blend = at(b, 'mixing'), decide = at(b, 'deciding', 110);
  names.forEach((name,i) => {
    const x = 396 + i * 376, y = 290, c = colors[i];
    const light = mix(.53, 1, at(b, ['web','pdf','books','code'][i]));
    g.glass([x-165,y,330,162],c,light);
    label(g,name,x,y+36,27,P.white,light);
    // Four distinct inventory marks: page rows, folded leaves, spines, code indentation.
    for (let j=0; j<5; j++) {
      if (i===2) {
        const h = [54,65,58,68,52][j];
        tile(g,x-88+j*36,y+137-h,28,h,c,light);
      } else if (i===1) {
        tile(g,x-97+j*38,y+69,32,61,c,light);
        g.line([x-90+j*38,y+84,x-73+j*38,y+84],P.white,2,light);
      } else {
        const indent=i===3?[0,18,38,18,0][j]:0;
        tile(g,x-100+indent,y+65+j*15,[183,144,173,120,155][j]-indent,8,c,light);
      }
    }
    const elbow = 492 + 17 * Math.min(i,3-i);
    const port = x < 960 ? 909 : 1011;
    conduit(g,[[x,452],[x,elbow],[port,566],[port,581]],c,b.frame+i*35,164,blend*light);
  });
  g.path(loopPoints(960,583,55,55),P.lightCyan,4,1,true);
  g.path(loopPoints(960,583,39,39),P.blue,2,1,true);
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2 + .85*decide;
    g.line([960,583,960+38*Math.cos(angle),583+38*Math.sin(angle)],P.gold,6,1);
  }
  g.dot(960,583,9,P.white,1,true);
  label(g,'The Pile  ·  22 sources',478,604,29,P.gloss,at(b,'pile'));
  g.glass([456,670,1008,130],P.gold,decide);
  anchor(g,'混合权重决定配方 · Mixture Weights Shape the Model',960,713,32,P.gold,decide);
  label(g,'How do you set exact mixture weights?',960,769,27,P.white,decide);
  label(g,'Marin · The Pile',1598,806,18,P.gloss,1,'source');
}

export function weightNotSize(g: Stage, b: Clock) {
  anchor(g,'混合配方即来源概率分布 · Distribution Over Sources',960,148,37);
  const colors=[P.blue,P.purple,P.green], names=['Wikipedia','Common Crawl','GitHub'];
  const shares=[.30,.50,.20], starts=[0,.30,.80];
  const x=256, w=1408;
  names.forEach((name,i)=>{
    const left=x+w*starts[i], width=w*shares[i];
    const a=at(b,['wiki','crawl','github'][i]);
    label(g,name,left+width/2,233,26);
    g.rect([left,278,width,72],colors[i],2,.9,true);
    tile(g,left+3,281,(width-6)*a,66,colors[i]);
    label(g,shares[i].toFixed(2),left+width/2,399,39,colors[i],a,'number');
  });
  g.tex('\\sum_i p_i = 1.0', 1475, 457, 25, 'formula', {color: P.gold, a: at(b, 'github')});
  const disk=at(b,'disk',88), tune=at(b,'vibes',82);
  g.glass([260,473,790,231],P.blue,.94);
  anchor(g,'采样权重不等于磁盘库存 · Weight ≠ Raw Disk Size',655,514,26);
  // Qualitative stock silhouettes; the toy distribution specifies no disk counts.
  [45,92,31].forEach((h,i)=>{
    const cx=420+i*234;
    tile(g,cx-52,648-h*disk,104,h*disk,colors[i]);
    g.line([cx-70,650,cx+70,650],P.axis,2);
    label(g,names[i],cx,678,24,P.gloss);
  });
  g.glass([1100,500,558,204],P.gold,.9);
  label(g,'Manual trim',1379,541,29,P.gold);
  for(let i=0;i<3;i++){
    const cy=591+i*33;
    g.line([1174,cy,1584,cy],P.axis,3);
    const cx=1200+[64,186,274][i]+[58,-32,45][i]*tune;
    tile(g,cx-8,cy-10,16,20,colors[i]);
  }
  anchor(g,'实战常靠手感微调 · Often Vibes & Manual Tweaks',1327,766,26,P.gold,tune);
}

export function equalSources(g: Stage, b: Clock) {
  anchor(g,'均匀抽样给每源平等机会 · Uniform Sampling Across Sources',960,146,35);
  const equal=at(b,'uniform',75), cx=[581,1339];
  g.path([[581,241],[581,207],[1339,207],[1339,241]],P.cyan,2.5,.92,true);
  cx.forEach((x,i)=>{
    g.glass([x-341,241,682,410],i?P.blue:P.green,.93);
    label(g,i?'Web Crawl':'Niche Folder',x,291,33);
    // Identical cursors sit at the same height, independent of the stock below.
    const y=mix(345,374,equal);
    g.line([x-93,y,x+93,y],P.cyan,4);
    g.path([[x-13,y+7],[x,y+23],[x+13,y+7]],P.cyan,4,1,true);
    label(g,i?'10T tokens':'10M tokens',x,602,36,i?P.lightCyan:P.green,
      mix(.62,1,at(b,i?'large':'small')),'number');
  });
  tile(g,501,453,66,19,P.green);
  tile(g,501,469,160,65,P.green);
  g.line([519,486,637,486],P.white,2);
  for(let k=0;k<4;k++){
    const points: [number,number][]=Array.from({length:73},(_,i)=>[
      1050+8*i,450+24*k+8*Math.sin(i/4.8-b.frame/96+k*.7)]);
    g.path(points,k%2?P.lightCyan:P.blue,k===3?5:3,.95,true);
  }
  anchor(g,'小众来源也有机会 · Keeps Niche Domains Alive',581,704,25,P.green,at(b,'niche'));
  anchor(g,'对体量与质量差距视而不见 · Ignores Size & Quality Gaps',1339,754,25,P.gold,at(b,'quality'));
}

