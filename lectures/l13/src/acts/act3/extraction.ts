import {Stage, Clock, P, on, until, between, mix, type, anchor, bracket, bead, trace,
  block, citation, packet, type Point} from './geometry';

// The title and paragraph are kept verbatim across the WARC, WET, and both
// extractions. That makes the presence of navigation and loss of hierarchy visible.
const title='Pretraining', paragraph='Training data sources';
const rawFields=['HTTP/1.1 200 OK','Content-Type: text/html','<nav>Home · Search</nav>',
  '<h1>'+title+'</h1>','<p>'+paragraph+'</p>','<footer>Privacy</footer>'];
const wetLines=['Home · Search',title,paragraph,'Privacy'];

export function whichArchive(g:Stage,b:Clock) {
  const formats=on(b,'formats'), raw=on(b,'warc'), http=on(b,'http'), html=on(b,'html');
  const wet=on(b,'wet'), plain=on(b,'plain'), ask=on(b,'suppose'), choice=on(b,'choice');
  type(g,'Common Crawl snapshot',960,144,42,on(b,'snapshot')*until(b,'suppose'));
  type(g,'Downstream model quality?',960,141,41,on(b,'quality')*until(b,'choice'));
  type(g,'Train straight on WET or re-extract from raw WARC?',960,141,41,choice,'center',P.gold);
  const left:Point[]=[[922,210],[739,210],[660,279],[624,279]],
    right:Point[]=[[998,210],[1181,210],[1260,276],[1422,276],[1422,326]];
  g.path(left,P.gold,2.7,.48+.52*formats,true);
  g.path(right,P.cyan,2.7,.48+.52*formats,true);
  type(g,'?',960,211,67,ask,'center',P.gold);
  packet(g,left,between(b,'formats','bulky'),P.gold);
  packet(g,right,between(b,'html','wet'),P.cyan);
  packet(g,right,between(b,'train','again'),P.gold);

  // Orthographic cross-sections. The header and markup occupy space on the raw
  // side even when the extracted text is already convenient to read.
  const target=on(b,'download'), rawTarget=target*until(b,'warc'), wetTarget=target*until(b,'wet');
  g.glass([220,279,814,410],P.gold,.24+.76*Math.max(.72*target,raw));
  type(g,'Target URI',266,334,35,rawTarget,'left');
  type(g,'site.example/story',272,467,34,rawTarget,'left',P.white,'mono');
  type(g,'WARC',260,333,57,raw,'left');
  type(g,'Raw HTTP response',996,337,26,http*until(b,'html'),'right');
  type(g,'Raw HTTP response + full HTML',996,337,26,html,'right');
  g.line([246,379,1008,379],P.gold,1.8,.24+.76*raw);
  rawFields.forEach((s,i)=>{
    type(g,s,272,411+i*49,26,i<2?http:html,'left',P.white,'mono');
  });
  g.glass([1168,326,536,315],P.cyan,.24+.76*Math.max(.67*target,wet));
  type(g,'Target URI',1205,375,34,wetTarget,'left');
  type(g,'site.example/story',1210,469,31,wetTarget,'left',P.white,'mono');
  type(g,'WET',1205,375,49,wet,'left');
  type(g,'Plain text',1667,375,31,plain,'right');
  g.line([1193,412,1679,412],P.cyan,1.8,.24+.76*wet);
  wetLines.forEach((s,i)=>type(g,s,1210,452+i*49,28,plain,'left'));

  const toText=between(b,'wet','tags'), toRaw=between(b,'again','yourself');
  const pos=toText*(1-toRaw);
  // The last word opens the measurement to BOTH records. The held pose leaves
  // the decision open until the ablation in the next shot.
  const rightJaw=mix(mix(1034,1704,pos),1704,on(b,'yourself'));
  bracket(g,mix(220,1168,pos),rightJaw,714,.42+.58*formats,4);
  anchor(g,b,'WARC 保存原始网页响应 · WARC: Raw HTTP & HTML','warc','wet',960,757);
  anchor(g,b,'WET 提供现成有损纯文本 · WET: Pre-Extracted Text','wet','choice',960,757);
  anchor(g,b,'该用现成文本还是重抽？ · Use WET or Re-Extract WARC?','choice',undefined,960,757);
  // The shared compositor holds this pose and draws the sole timer at (960,831).
  // Its full swept circle has a dedicated lane beneath the final bilingual question.
  bead(g,624,279,6,P.gold,formats);
  bead(g,1422,326,6,P.cyan,formats);
}

export function warcWet(g:Stage,b:Clock) {
  const raw=on(b,'raw'), wet=on(b,'wet'), loss=on(b,'loss'), noise=on(b,'noise');
  const parsed=on(b,'extract'), quality=on(b,'stronger',31);
  type(g,'One response',960,136,39,on(b,'return'));
  const top=203, bottom=596, l=226,r=1030,w=664;
  const routes:Point[][]=[[[924,181],[805,181],[767,top]],[[996,181],[1115,181],[1153,top]]];
  routes.forEach((p,i)=>g.path(p,i?P.green:P.coral,2.5,.38+.62*raw,true));
  g.glass([l,top,w,bottom-top],P.blue,.28+.72*wet);
  g.glass([r,top,w,bottom-top],P.green,.28+.72*raw);
  type(g,'Default WET',l+36,255,43,wet,'left');
  type(g,'Raw WARC',r+36,255,43,raw,'left');
  g.line([l+28,301,l+w-28,301],P.lightCyan,1.8,.32+.68*wet);
  g.line([r+28,301,r+w-28,301],P.green,1.8,.32+.68*raw);
  const lineY=[356,425,474,542];
  wetLines.forEach((s,i)=>{
    const chrome=i===0||i===3;
    if(chrome)g.glass([l+30,lineY[i]-35,w-60,70],P.coral,noise);
    type(g,s,l+60,lineY[i],27,chrome?noise:loss,'left',P.white,'mono');
  });
  // First inspect the actual markup. At extraction, the tags retire in their own
  // panel and the surviving heading and paragraph regain distinct type sizes.
  type(g,'<h1>'+title+'</h1>',r+45,374,29,raw*until(b,'extract'),'left',P.white,'mono');
  type(g,'<p>'+paragraph+'</p>',r+45,450,27,raw*until(b,'extract'),'left',P.white,'mono');
  type(g,title,r+48,379,50,parsed,'left');
  type(g,paragraph,r+49,449,32,parsed,'left');
  type(g,'Trafilatura',r+46,544,32,on(b,'trafilatura'),'left');
  type(g,'/ Resiliparse',r+247,544,32,on(b,'resiliparse'),'left');
  const select=on(b,'dedicated')*until(b,'extract');
  for(const [x,lip] of [[1052,12],[1672,-12]]){
    g.path([[x+lip,330],[x,330],[x,496],[x+lip,496]],P.gold,2.3,select,true);
  }

  // The magnifier lives entirely in the space between the two outputs.
  const lens=on(b,'structure');
  const lensY=mix(mix(425,356,between(b,'structure','noise')),474,between(b,'parse','leverage'));
  trace(g,t=>[957+39*Math.cos(t*2*Math.PI),lensY+39*Math.sin(t*2*Math.PI)],P.gold,lens,1,3);
  g.line([985,lensY+28,1007,lensY+52],P.gold,4,lens,false,true);
  g.line([l+w,lensY,918,lensY],P.gold,1.8,lens,false,true);
  type(g,'h1',957,lensY,21,lens*until(b,'noise'));
  type(g,'nav',957,lensY,21,noise*until(b,'parse'));
  type(g,'p',957,lensY,23,on(b,'parse'));

  // Only the rank order is reported in the source. These equal-height rungs are
  // ordinal positions, with no invented score, percentage or common metric scale.
  type(g,'Downstream rank',226,669,32,on(b,'test'),'left');
  type(g,'Default WET',815,708,26,on(b,'swap'));
  type(g,'Custom extraction',1415,708,26,quality);
  const base=671, rise=mix(21,56,quality);
  g.line([663,base+1,1556,base+1],P.white,1.4,on(b,'swap'),false,true);
  block(g,[711,base-21,208,21],P.blue,on(b,'swap'));
  block(g,[1311,base-rise,208,rise],P.green,quality);
  bracket(g,672,1582,757,.25+.75*on(b,'leverage'));
  citation(g,'DataComp-LM',on(b,'source'));
  anchor(g,b,'WET 属有损转换残留噪声 · WET Is Lossy & Noisy','loss','stronger');
  anchor(g,b,'自抽 WARC 显著提升模型 · Trafilatura / Resiliparse Win','stronger','leverage');
  anchor(g,b,'正文抽取是高杠杆环节 · High-Leverage Parsing Lever','leverage',undefined);
}
