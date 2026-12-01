import {Clock, Stage, type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {ladder, leaks} from './stack';
import {industry, shares, emerge} from './scale';
import {question, knowledge, paper} from './bridge';
import {bitter, efficiency} from './efficiency';
import {history, openness} from './history';
import {ease} from './marks';

const painters: Record<string,(g:Stage,b:Clock)=>void> = {
  abstraction_ladder:ladder, leaky_abstractions:leaks,
  industrialization_blackbox:industry, scale_flops_shift:shares, emergent_abilities:emerge,
  what_transfers_q:question, mechanics_mindset_intuitions:knowledge,
  divine_benevolence_swiglu:paper, bitter_lesson_true_meaning:bitter,
  algorithmic_efficiency_44x:efficiency, history_shannon_to_chinchilla:history,
  open_weights_vs_open_source:openness,
};

// On a change of instrument, strip the old plot down to its rail before
// lettering the new one. No two sets of labels appear on top of one another.
// The two true continuations (the stack and the unfinished bridge) own their
// matching boundary poses directly.
const rails:Record<string,number> = {
  scale_flops_shift:718,emergent_abilities:718,what_transfers_q:718,
  divine_benevolence_swiglu:594,algorithmic_efficiency_44x:718,open_weights_vs_open_source:598,
};
export function paintAct1(g:Stage,b:Clock,row:Shot,table:Record<string,Shot>):Pose[]|null{
  const draw=painters[row.id];
  if(!draw)return null;
  const rail=rails[row.id];
  if(rail!==undefined&&b.frame<36&&row.handoff){
    if(b.frame<18){
      const prev=table[row.handoff.from];
      painters[prev.id](g,new Clock(prev,prev.frames-1));
      const dissolve=1-ease(b.frame/17);
      g.items.forEach(m=>{
        const keep=m.kind==='line'&&m.dots[1]===rail&&m.dots[3]===rail;
        if(!keep)m.a*=dissolve;
      });
      return [g.pose];
    }
    draw(g,b);
    const enter=ease((b.frame-17)/18);
    g.items.forEach(m=>{
      if(!(m.kind==='line'&&m.dots[1]===rail&&m.dots[3]===rail))m.a*=enter;
    });
  } else draw(g,b);
  return [g.pose];
}
