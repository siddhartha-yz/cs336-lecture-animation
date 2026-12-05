import {Stage,Clock,P,cue,mix,edge,phase,label,tile,typeLines,wire,source} from './ink';

export function parsers(g:Stage,b:Clock){
  const choice=cue(b,'choice'),lead=cue(b,'lead'),test=cue(b,'ablation');
  label(g,'抽取器选型改变模型成绩 · Parser Choice Moves Scores',874,173,38);
  // A common input is routed to three extractors; heights encode ordering only.
  g.glass([214,335,257,258],P.blue);
  label(g,'Common Crawl',343,390,28);
  label(g,'</>',343,462,52,P.lightCyan,1,'formula');
  typeLines(g,249,523,[162,124],24,P.gloss);
  wire(g,[[471,465],[551,465],[551,686],[1572,686]],P.blue,b.frame,.6+.4*choice,250);
  const xs=[746,1076,1406],hs=[110,226,277];
  const names=['Default text','Trafilatura','Resiliparse'],cs=[P.gloss,P.blue,P.green];
  xs.forEach((x,i)=>{
    const active=cue(b,['baseline','trafilatura','resiliparse'][i],65),h=hs[i]*(.68+.32*active);
    // A horizontal guide links each bar directly to its row in the comparison.
    tile(g,x,582-h/2,157,h,cs[i],.76+.24*active);
    g.line([x-103,582-h,x+103,582-h],cs[i],2);
    label(g,names[i],x,613,28);
    g.line([x,645,x,686],cs[i],2,.8,false,true);g.dot(x,686,6,cs[i]);
  });
  g.line([603,263,603,583],P.axis,2.5,1,false,true);
  g.line([603,583,1582,583],P.axis,2.5);
  label(g,'DataComp-LM  /  qualitative ranking',1080,249,28,P.gloss,.66+.34*test);
  g.path([[1510,305],[1552,305],[1571,285]],P.green,2.5,lead);
  label(g,'Resiliparse 领跑扩展评测 · Resiliparse Leads Ablation',1344,206,27,P.green,lead);
  label(g,'分类器之前的收益 · Wins Before Any Classifier',897,760,33,P.lightCyan,.56+.44*cue(b,'classifier'));
  source(g,'Li et al., 2024 · DCLM');
}

export function repair(g:Stage,b:Clock){
  const cut=cue(b,'truncate',66),refetch=cue(b,'recrawl',155),extract=cue(b,'extract',97);
  label(g,'公共抓取常截断 PDF · CC Often Truncates PDFs',531,185,34);
  g.glass([218,257,453,353],P.orange);
  label(g,'Common Crawl',444,306,35);
  label(g,'…/document',444,366,28,P.lightCyan,.65+.35*cue(b,'url'),'sample');
  g.line([248,406,641,406],P.axis,2);
  label(g,'%PDF',257,446,31,P.white,1,'formula','left');
  typeLines(g,366,440,[196,133],19,P.gloss,.55+.45*cue(b,'binary'));
  for(let i=0;i<12;i++){
    const x=250+i*32,tail=i>6;
    g.rect([x,520,25,35],P.gloss,1.4,.68,true);
    tile(g,x+12.5,537.5,24,34,tail?P.blue:i===6?P.orange:P.lightCyan,tail?(1-cut)*.66:1);
  }
  g.path([[459,500],[449,520],[464,535],[450,558],[457,574]],P.orange,3.6,.35+.65*cut);
  // A retrace cable returns to the URL before the repaired byte strip fills in.
  wire(g,[[634,374],[724,374],[724,292],[931,292],[931,347]],P.gold,b.frame,.35+.65*refetch,188);
  label(g,'步骤 1：重抓完整字节 · Re-Crawl Full Bytes',958,224,28,P.gold);
  g.glass([772,348,392,340],P.gold);
  label(g,'1. Re-Crawl URL',968,405,33);
  for(let i=0;i<12;i++){
    const x=795+i*29;
    g.rect([x,481,22,51],P.gloss,1.5,.75,true);
    const ink=i<7?1:Math.min(1,Math.max(0,refetch*6-(i-7)));
    tile(g,x+11,506,21,49,i<7?P.blue:P.gold,ink);
  }
  label(g,'%%EOF',968,619,29,P.gold,refetch,'formula');
  wire(g,[[1164,489],[1263,489]],P.green,b.frame,.4+.6*cue(b,'bytes'));
  g.glass([1263,348,429,340],P.green);
  label(g,'2. Extract Text',1478,405,33);
  [244,298,206,259].forEach((w,i)=>{
    g.line([1312,465+i*30,1312+w,465+i*30],P.axis,2);
    typeLines(g,1312,465+i*30,[w*(.18+.82*extract)],1,P.green,.44+.56*extract);
  });
  typeLines(g,1312,605,[179,231],31,P.green,extract);
  label(g,'步骤 2：从完整文件抽正文 · Extract Full Text',1448,750,28,P.green);
  source(g,'Hugging Face · FinePDFs');
}

// Raster strokes deliberately have no logical reading order on the PDF side.
const glyphs=['01110/10001/11111/10001/10001','11110/10001/11110/10001/11110'];
export function layouts(g:Stage,b:Clock){
  const scan=cue(b,'scan'),ocr=cue(b,'ocr'),tags=cue(b,'tags'),pdf=cue(b,'layout');
  label(g,'PDF 由视觉版面定义 · Layout-First, Not Semantic',918,164,36);
  g.glass([220,239,401,371],P.blue);
  label(g,'HTML',421,289,36,P.lightCyan);
  const branches=[['<h1>',365,367],['<p>',391,460],['<p>',391,532]] as const;
  g.path([[261,352],[261,532],[295,532]],P.blue,2.5);
  branches.forEach(([s,x,y],i)=>{
    g.line([261,y,295,y],P.blue,2.5);
    label(g,s,x,y,30,P.white,.66+.34*tags,'formula');
    typeLines(g,451,y-4,i===0?[116]:[114,85],15,P.gloss);
  });
  g.glass([690,239,460,371],P.purple);
  label(g,'PDF',920,289,36,P.purple);
  g.rect([743,333,350,231],P.gloss,1.6,.9,true);
  for(let i=0;i<7;i++)g.line([756+i*50,334,756+i*50,343],P.gloss,1.5);
  for(let i=0;i<5;i++)g.line([744,352+i*47,753,352+i*47],P.gloss,1.5);
  glyphs.forEach((glyph,j)=>glyph.split('/').forEach((row,r)=>[...row].forEach((v,c)=>{
    if(v==='1')tile(g,802+j*96+c*13,379+r*13,11,11,P.lightCyan);
  })));
  typeLines(g,784,474,[221,193,243,117],18,P.gloss);
  const u=phase(b.frame,240),sy=mix(347,551,u);
  g.line([755,sy,1081,sy],P.gold,3,edge(u)*scan);
  wire(g,[[1150,437],[1260,437]],P.purple,b.frame,.5+.5*ocr,190);
  g.glass([1260,302,438,272],P.purple);
  label(g,'VLM OCR',1479,363,42,P.purple);
  label(g,'RolmOCR / Docling',1479,428,30);
  for(let i=0;i<5;i++)tile(g,1360+i*56,505,37,17,P.purple,.35+.65*cue(b,'cost'));
  label(g,'扫描件依赖视觉识字 · VLM OCR for Scans',1463,624,27,P.purple);
  label(g,'(x, y)',926,643,28,P.gloss,pdf,'formula');
  g.glass([1083,693,615,83],P.gold,.55+.45*cue(b,'share'));
  label(g,'占比虽小，内容充实 · Small Share, High Value',1390,735,26,P.gold,.62+.38*cue(b,'value'));
}
