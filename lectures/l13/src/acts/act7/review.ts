import {mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {bracket, label, legend, pane, reveal, route, type Scene} from './drawing';

export const context: Scene = (g,b) => {
  legend(g,b,'GitHub pull request   /   Context window',[
    ['graph','拉取请求天生是非线性图 · PRs Are Non-Linear Graphs'],
    ['edit','单行改动难见工程全貌 · 1-Line Diff Alone Is Blind'],
    ['linearize','展平时该保留多少上下文？ · How Much Context to Wrap?']
  ]);
  // The split subtitle and the single-line question plate use the same signed text.
  const ask = reveal(b,'linearize');
  const prompt = b.row.captions.filter(([f])=>f>=b.row.cues.linearize).map(c=>c[2]).join('');
  g.text(prompt,960,160,25,'question',{color:P.gold,a:ask});
  label(g,'When linearizing a PR diff, how much context should you include?',960,214,28,ask);
  const graph=reveal(b,'graph'), neighbors=reveal(b,'neighbors'), thread=reveal(b,'thread');
  g.rect([254,264,1412,440],P.blue,2,.32+.68*thread,true,true);
  g.rect([546,351,828,303],P.lightCyan,2,.25+.75*neighbors,true,true);
  g.rect([780,438,360,144],P.green,2,.5+.5*reveal(b,'edit'),true,true);
  label(g,'Entire surrounding file + review thread',960,305,32,thread);
  label(g,'± Few neighboring lines',960,392,30,neighbors);
  label(g,'1-line diff only',960,477,26,reveal(b,'diff'));
  g.text('+ fix_bug(x)',960,537,34,'sample',{font:'mono',color:P.green,a:.28+.72*reveal(b,'edit')});
  const events=[
    {x:305,y:393,w:190,text:'File',cue:'graph'},
    {x:315,y:578,w:180,text:'Hunk',cue:'diff'},
    {x:1424,y:393,w:195,text:'Review',cue:'review'},
    {x:1424,y:578,w:195,text:'Status',cue:'status'}
  ];
  for(const {x,y,w,text,cue} of events) {
    const left=x<960, edge=left?x+w:x, join=left?780:1140, t=reveal(b,cue);
    route(g,[[edge,y+34],[mix(edge,join,.44),y+34],[join,510]],t,P.gloss,.26+.74*t);
    pane(g,[x,y,w,68],left?P.blue:P.purple,text,.25+.75*t,28);
  }
  bracket(g,799,617,322,graph*(1-neighbors));
};

export const linearize: Scene = (g,b) => {
  legend(g,b,'Pull request   /   Event serialization',[
    ['neighbor','裹入邻行或整份源文件 · Wrap Neighboring Lines / File'],
    ['xml','差异与评论序列化 · XML-Like Structured Sequence'],
    ['workflow','学习真实的软件评审流程 · Learns Code Review Workflow']
  ]);
  const flat=reveal(b,'serialize',142);
  const nodes=[
    {x:268,w:218,y:361,tag:'<pr>',name:'Pull request',cue:'structure'},
    {x:542,w:370,y:508,tag:'<file_context>',name:'context + diff hunks',cue:'diff'},
    {x:969,w:292,y:228,tag:'<review_comment>',name:'Review comment',cue:'review'},
    {x:1312,w:342,y:476,tag:'<review_status>',name:'Review status',cue:'status'}
  ].map(n=>({...n,top:mix(n.y,368,flat)}));
  // The edges rewire continuously: remove the branch and thread the same
  // four events left to right without swapping their screen identities.
  const src=nodes[0];
  for(const dest of nodes.slice(1)){
    const prev=nodes[nodes.indexOf(dest)-1];
    const x=mix(src.x+src.w,prev.x+prev.w,flat);
    const y=mix(src.top+63,prev.top+63,flat);
    route(g,[[x,y],[(x+dest.x)/2,y],[(x+dest.x)/2,dest.top+63],[dest.x,dest.top+63]],
      reveal(b,dest.cue,70),P.lightCyan,.68);
  }
  nodes.forEach(n=>{
    const t=reveal(b,n.cue);
    g.glass([n.x,n.top,n.w,126],P.blue,.48+.52*t);
    label(g,n.name,n.x+n.w/2,n.top+38,27);
    g.text(n.tag,n.x+n.w/2,n.top+87,24,'formula',{font:'mono',a:flat});
  });
  // Expand the chosen source window around the same green diff line.
  const window=reveal(b,'neighbor',56), file=reveal(b,'file',64);
  g.rect([536,183,373,164],P.green,2,.35,true);
  route(g,[[731,348],[731,nodes[1].top]],flat,P.green,.45);
  const sourceWindow=1-.30*flat;
  for(const d of [-2,-1,0,1,2]){
    const y=265+d*24;
    g.line([580,y,580+(d===0?191:148+8*d),y],d===0?P.green:P.white,4,
      sourceWindow*(d===0?.95:Math.abs(d)===1?window:file));
  }
  const order=reveal(b,'order',72);
  g.line([268,626,1654,626],P.gold,2,flat,true,true);
  for(const n of nodes) {
    const x=n.x+n.w/2;
    g.line([x,611,x,641],P.gold,2,flat);
  }
  label(g,'Chronological order',487,686,30,order);
  label(g,'changes_requested  /  approved',1370,686,29,reveal(b,'status'));
  bracket(g,1101,726,524,reveal(b,'workflow'));
};
