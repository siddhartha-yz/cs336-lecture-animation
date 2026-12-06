import {Clock,Stage,ease,type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import type {Painter} from './ink';
import {surgery,context,hybridWindow,flash} from './wall';
import {question,executions} from './execution';
import {softmax,flip} from './contraction';
import {causal,dual} from './duality';
import {minimax,blur} from './hybrid';

const shots:Record<string,Painter>={
  dual_architectural_surgery:surgery,
  context_race_quadratic_crossover:context,
  local_global_hybrid_toolkit:hybridWindow,
  flashattention_constant_factors:flash,
  linear_attention_core_question:question,
  softmax_parenthesis_trap:softmax,
  associativity_parenthesis_flip:flip,
  causal_prefix_sum_derivation:causal,
  exact_linear_rnn_duality:dual,
  parallel_train_constant_infer:executions,
  minimax_m1_hybrid_validation:minimax,
  why_pure_linear_falls_short:blur,
};
// Unrelated instruments get 12 outgoing + 12 incoming frames of black.
// Algebra, state and layer-stack handoffs instead keep the shared marks.
const resetAfter=new Set([surgery,hybridWindow,flash,executions]);
const resetBefore=new Set([context,flash,question,minimax]);

export function paintAct1(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]{
  const draw=shots[row.id];
  const alpha=(resetBefore.has(draw)?ease((b.frame-11)/16):1)*
    (resetAfter.has(draw)?ease((row.frames-13-b.frame)/18):1);
  if(alpha<=0)return [];
  const poses=draw(g,b)??[g.pose];
  const opacity=alpha*(draw===softmax?ease((b.frame-16)/26):1);
  if(opacity<1)for(const p of poses)for(const mark of p.marks)mark.a*=opacity;
  return poses;
}
