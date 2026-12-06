import {Clock,Stage,type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {trailingSpace} from '../../scenes/return-bench';
import {glitchMystery,glitchCause} from '../../scenes/glitch';
import {closing} from '../../scenes/closing';
import {P,hit,term,formula,brace,gain} from './instruments';
import {evidence,spelling,arithmetic} from './evidence';
import {whitespace,fertility} from './length';
import {byteCost,architectures} from './horizon';
import {finale} from './finale';
import cut from './cut.json';

function mystery(g:Stage,b:Clock){
  glitchMystery(g,b);
  // Keep the original measured coordinates, lens and echo wire. Distinguish the
  // embedding model (left) from the separately observed completion (right).
  for(const m of g.items){
    if(m.kind!=='text')continue;
    if(m.value==='GPT-J')m.value='GPT-J 6B';
    if(m.value==='‖e‖')m.value='‖e‖₂';
    if(m.value==='distribute')m.a*=hit(b,'word',12);
  }
  term(g,'ChatGPT',1672,204,28,P.white,hit(b,'prompt',20),'right');
}
function bill(g:Stage,b:Clock){
  // closing.ts presents the cost desk until its "row" cue. Hold the completed desk
  // steady through the end of this shot so the engine cross-dissolves it smoothly.
  closing(g,new Clock(b.row,Math.min(b.frame,b.row.cues.row-1)));
  const save=hit(b,'saving',22),pct=hit(b,'percent',20);
  brace(g,1028+3*19.7,733,(20-3)*19.7-3,P.gold,save);
  formula(g,'−17',1239,807,43,P.gold,save);
  formula(g,'−14.7%',1504,807,43,P.gold,pct);
}
const paint:Record<string,(g:Stage,b:Clock)=>void>={
  revisit_loop:evidence,spelling_and_giant_tokens:spelling,arithmetic_digit_slicing:arithmetic,
  python_whitespace_crisis:whitespace,multilingual_fertility_tax:fertility,trailing_space_bug:trailingSpace,
  glitch_token_mystery:mystery,glitch_token_cause:glitchCause,json_vs_yaml_token_bill:bill,
  why_not_delete_tokenizer:byteCost,tokenizer_free_architectures:architectures,
};
export function paintAct7(g:Stage,b:Clock,row:Shot,table:Record<string,Shot>):Pose[]|null{
  if(row.id==='closing_end')return finale(g,b,cut.title);
  // Re-focus the actual six-sample board before taking a case apart. There
  // is one surface at a time: no double-exposed letters at the match cut.
  const sample=row.id==='spelling_and_giant_tokens'?0:row.id==='arithmetic_digit_slicing'?2:-1;
  const focusOut=row.cues.detail;
  if(sample>=0&&b.frame<focusOut){
    const board=table.revisit_loop;
    evidence(g,new Clock(board,board.frames-22));
    const y=202+105*sample;
    for(const m of g.items){
      const yy=m.kind==='text'||m.kind==='tex'||m.kind==='dot'||m.kind==='arc'?m.y:m.kind==='line'?m.dots[1]:
        m.kind==='path'?m.points[0][1]:m.box[1];
      if(yy<y-44||yy>y+51)m.a*=.18;
    }
    const zoom=hit(b,'open',Math.max(1,focusOut-b.head));g.camera(1+.055*zoom,0,0,[930,Math.max(465,y)]);
    gain(g,b.intro(.2)*(1-Math.max(0,1-(focusOut-b.frame)/20)));
    return [g.pose];
  }
  const scene=paint[row.id];if(!scene)return null;
  scene(g,b);
  // Shared archive desks already have their own lead-in.
  const shared=[trailingSpace,mystery,glitchCause,bill].includes(scene);
  gain(g,sample>=0?hit(b,'detail',20):shared?1:row.id==='revisit_loop'?.42+.58*b.intro(.25):1);
  return [g.pose];
}
