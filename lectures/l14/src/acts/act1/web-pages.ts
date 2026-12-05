import {Clock,Stage,P,cue,mix,label,tile,plaque,wire,typeLines,lattice,type Point} from './ink';

export function pipeline(g:Stage,b:Clock){
  // Three visibly different file interiors feed the same transform inlet.
  const ys=[308,462,616],colors=[P.blue,P.orange,P.purple];
  label(g,'原始文件 ≠ 干净文本 · Raw Files ≠ Clean Text',438,196,27);
  ys.forEach((y,i)=>{
    const lit=cue(b,['html','pdf','tree'][i]),c=colors[i];
    g.glass([220,y-57,414,114],c);
    label(g,['Raw HTML','PDF Binary','GitHub Directory Tree'][i],475,y, i===2?24:29);
    if(i===0){
      label(g,'</>',287,y,39,P.lightCyan,1,'formula');
    }else if(i===1){
      for(let k=0;k<8;k++)tile(g,258+(k%4)*16,y-13+Math.trunc(k/4)*26,10,15,c);
    }else{
      g.path([[254,y-23],[254,y+24],[303,y+24]],c,2);
      g.line([254,y,291,y],c,2);
      for(const [x,dy] of [[254,-23],[291,0],[303,24]])tile(g,x,y+dy,11,10,c);
    }
    g.rect([220,y-57,414,114],P.gold,2.5,lit*.9,true);
    wire(g,[[634,y],[680,y],[680,462],[714,462]],c,b.frame,.38+.57*cue(b,'web'),149,.22*i);
  });
  label(g,'5 段数据管道 · Transform / Filter / Dedup / Mix',1188,221,34);
  const xs=[796,999,1202,1405,1608],cs=[P.blue,P.green,P.purple,P.magenta,P.gold];
  const keys=['transform','filter','dedup','mix','synthetic'];
  xs.forEach((x,i)=>{
    const c=cs[i],on=cue(b,keys[i]);
    const y=462;
    g.glass([x-82,y-117,164,234],c,.66+.34*on);
    label(g,String(i+1),x,382,30,c,1,'number');
    if(i===0){
      g.path([[x-43,439],[x-18,439],[x+2,462],[x+39,462]],c,4);
      g.path([[x-43,481],[x-18,481],[x+2,462]],c,4);
    }else if(i===1){
      g.path([[x-44,432],[x+44,432],[x+13,470],[x+13,486],[x-11,486],[x-11,470],[x-44,432]],c,3);
    }else if(i===2){
      for(let j=0;j<3;j++)g.rect([x-37+j*10,432+j*8,52,36],c,2.5,.55+j*.2,true);
    }else if(i===3){
      for(let j=0;j<3;j++)g.path([[x-43,436+j*22],[x-21,436+j*22],[x+15,458],[x+41,458]],cs[j],3);
    }else{
      for(const dy of [-23,0,23]){
        g.line([x-28,460,x+30,460+dy],c,2);tile(g,x+30,460+dy,11,11,c);
      }
    }
    label(g,['Transform','Filter','Dedup','Mix','Post-Training'][i],x,533,i===4?20:24);
    tile(g,x,571,142*on,5,c,on);
    if(i<4)wire(g,[[x+82,y],[xs[i+1]-82,y]],c,b.frame,.45+.55*on);
  });
  const last=cue(b,'synthetic');
  g.path([[1608,580],[1608,643],[1446,643]],P.gold,2,last);
  label(g,'后训练合成数据 · Post-Training Synthetic Data',1385,697,31,P.gold,last);
}

export function navigation(g:Stage,b:Clock){
  const strip=cue(b,'strip'),body=cue(b,'body'),amb=cue(b,'subtle'),nav=cue(b,'nav');
  label(g,'剥离广告、页眉和页脚 · Strip Ads, Headers & Footers',786,151,35);
  g.rect([260,216,1080,505],P.gloss,2.2,.9,true);
  const chrome=(y:number,h:number,text:string,key:string)=>{
    const fade=cue(b,key),a=1-.72*fade;
    g.glass([279,y,1042,h],P.blue,a);
    label(g,text,794,y+h/2,24,P.white,a,'sample');
  };
  chrome(235,55,'Header','header');chrome(643,59,'Footer','footer');
  const a=1-.72*cue(b,'ads');
  g.glass([1106,311,215,308],P.orange,a);
  label(g,'Ads',1213,461,31,P.white,a,'sample');
  g.glass([279,311,213,308],P.green);
  g.rect([279,311,213,308],P.coral,3,nav*(1-.75*cue(b,'structure'))*(.5+.5*Math.cos(b.frame/43)),true);
  label(g,'Navigation',385,359,26);label(g,'Menu',385,396,25);
  g.path([[317,453],[317,553],[345,553]],P.gloss,2);
  for(let i=0;i<3;i++){
    g.line([317,463+45*i,345,463+45*i],P.gold,2);
    typeLines(g,347,463+45*i,[87-i*9],1,P.lightCyan);
  }
  g.glass([514,311,570,308],P.green);
  g.rect([514,311,570,308],P.green,2+2*body,1,true);
  label(g,'Main Article Body',800,364,39);
  typeLines(g,560,422,[395,443,302,414,236],32,P.gloss,.78+.22*body);
  wire(g,[[1340,459],[1401,459]],P.gold,b.frame,.3+.7*strip);
  label(g,'?',1541,386,103,P.gold,.42+.58*amb,'question');
  label(g,'Clutter or',1541,492,31);
  label(g,'Structural Clue?',1541,537,31);
  label(g,'内容与噪声界线微妙 · Content vs Noise Is Subtle',1391,785,26,P.gold,amb);
  label(g,'导航也能揭示结构 · Nav Can Carry Page Clues',552,785,29,P.lightCyan,nav);
}

export function nested(g:Stage,b:Clock){
  const flat=cue(b,'flat'),md=cue(b,'markdown',100),nest=cue(b,'nested'),pack=cue(b,'flatten',180);
  label(g,'嵌套表格与图文排版 · Nested Tables & Images',546,202,32);
  g.glass([217,261,611,430],P.blue);
  lattice(g,246,292,551,343,2,2,P.lightCyan);
  lattice(g,267,319,231,118,3,2,P.green);
  for(let i=0;i<6;i++)tile(g,302+(i%3)*77,348+Math.trunc(i/3)*59,34,9,P.green,.72+.28*flat);
  g.glass([542,315,231,127],P.purple,.86);
  g.path([[560,421],[615,357],[651,395],[678,368],[750,421]],P.purple,3);
  g.dot(711,345,9,P.gold,cue(b,'image'));
  typeLines(g,269,505,[178,157,197,115],28,P.gloss);
  lattice(g,542,479,231,137,2,2,P.gold,.55+.45*nest);
  lattice(g,663,553,101,54,3,2,P.orange,.55+.45*nest);
  label(g,'简单表格可转 Markdown · Flat Tables → Markdown',1312,263,30);
  plaque(g,1318,371,608,94,'|    A    |    B    |    C    |',P.green,.42+.58*md,36);
  wire(g,[[828,332],[910,332],[967,371],[1014,371]],P.green,b.frame,.55+.45*md);
  // Spatially linked objects pile up outside the narrow token mouth.
  for(let i=0;i<3;i++){
    const x=mix(846+i*27,1017-i*23,pack),y=mix(570+i*23,558+i*17,pack);
    g.rect([x-10,y-10,20,20],[P.orange,P.purple,P.gold][i],2.4,.48+.52*nest,true);
  }
  g.path([[958,481],[1050,525],[1050,602],[959,646]],P.gold,2.6);
  g.line([1050,525,1696,525],P.blue,2);g.line([1050,602,1696,602],P.blue,2);
  for(let i=0;i<4;i++)plaque(g,1140+i*147,563,108,53,['t₁','t₂','t₃','…'][i],P.blue,.63+.37*cue(b,'tokens'),29);
  const ask=cue(b,'question');
  label(g,'二维网页摊成一维词流要舍弃什么？ · Cost of Linearizing HTML?',958,749,36,P.gold,.5+.5*ask,'question');
}

export function lossy(g:Stage,b:Clock){
  const fold=cue(b,'collapse',300),lost=cue(b,'loss',110),fast=cue(b,'speed'),inspect=cue(b,'inspect');
  label(g,'展平会损失布局信息 · Inherently Lossy Process',521,198,33);
  g.glass([255,234,514,63],P.blue);
  label(g,'HTML  /  layout tree',512,266,28,P.lightCyan);
  const nodes:Point[]=[[245,444],[400,361],[400,550],[561,324],[561,395],[561,493],[561,613]];
  const ends=nodes.map(([x,y],i):Point=>[mix(x,248+i*60,fold),mix(y,446,fold)]);
  for(const [i,j] of [[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]]){
    const [x,y]=ends[i],[v,w]=ends[j];
    g.line([x,y,v,w],P.lightCyan,3,1-.62*fold,false,true);
  }
  ends.forEach(([x,y],i)=>tile(g,x,y,36,26,i<3?P.blue:P.green));
  for(let i=0;i<4;i++){
    const x=475+i*41,y=mix(464,547+(i%2)*47,lost);
    g.path([[x-9,y-6],[x+10,y],[x-3,y+13],[x-9,y-6]],P.orange,2.5,lost,true);
  }
  label(g,'Layout',555,641,26,P.orange,lost);
  wire(g,[[635,446],[768,446]],P.blue,b.frame,.72);
  g.glass([768,300,336,298],P.blue);
  label(g,'HTML → text',936,354,35);
  for(let i=0;i<3;i++){
    const y=419+i*51;
    typeLines(g,806,y,[70+i*16],1,P.lightCyan);
    g.path([[931,y],[950,y+9],[971,y-10]],P.green,3);
    tile(g,1034,y,59,9,P.blue);
  }
  label(g,'极速规则解析 · Fast Rule-Based Parsing',960,775,31,P.lightCyan,.6+.4*cue(b,'rules'));
  const left=1104,right=1698;
  g.rect([left,383,right-left,126],P.blue,3,1,true);
  for(let i=0;i<9;i++){
    const x=left+34+i*65,defect=i===3||i===7;
    tile(g,x,445,37,defect?14:24,defect?P.orange:P.green);
    if(defect)g.rect([x-25,414,50,62],P.gold,2.4,inspect,true);
  }
  wire(g,[[left,535],[right,535]],P.cyan,b.frame,.65+.35*fast,86);
  label(g,'规则解析难免有瑕疵 · Inevitable Parsing Blemishes',1371,266,29,P.gold,.48+.52*cue(b,'blemish'));
  // Magnify one damaged token without changing the belt's reading order.
  g.path([[1333,483],[1333,549],[1276,590]],P.orange,2.2,inspect,true);
  g.glass([1190,628,464,76],P.orange,.60+.40*inspect);
  typeLines(g,1220,667,[104],1,P.gloss);
  g.path([[1338,667],[1360,667],[1373,650],[1386,683],[1400,659],[1413,667],[1465,667]],P.orange,3,.62+.38*inspect,true);
  typeLines(g,1480,667,[142],1,P.gloss);
  label(g,'Billions of pages',1403,597,31,P.gloss,cue(b,'scale'));
}
