import {ease, type Clock, type Pose, type Stage} from '../../stage';
import type {Shot} from '../../timeline';
import {preserve, question, splitPrecision} from './precision';
import {architecture, mechanics, bounded, quadratic} from './indexer';
import {extension, parity, ablation} from './evidence';
import {synthesis, bridge} from './stack';

const shots:Record<string,(g:Stage,b:Clock)=>Pose[]|void>={
  preserve_kv_cache_route:preserve,
  naive_fp4_attention_question:question,
  fp4_overflow_vs_two_stage_precision:splitPrecision,
  deepseek_dsa_architecture:architecture,
  lightning_indexer_inner_mechanics:mechanics,
  bounded_topk_exact_softmax:bounded,
  dsa_quadratic_asymptotic_paradox:quadratic,
  bolt_on_extension_curriculum:extension,
  deepseek_v3_2_cost_and_parity:parity,
  glm5_independent_ablations:ablation,
  future_long_context_stack:synthesis,
  topk_bridge_to_moe:bridge,
};
const independentCuts=new Set(['naive_fp4_attention_question','fp4_overflow_vs_two_stage_precision',
  'dsa_quadratic_asymptotic_paradox','bolt_on_extension_curriculum','deepseek_v3_2_cost_and_parity']);
export function paintAct3(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]{
  const poses=shots[row.id](g,b)??[g.pose];
  // On unrelated cuts let the old lettering clear before a new title/axis
  // occupies the same pixels. The shared story mixer still owns the dissolve.
  // The circuit, index rail, score histogram and tower have authored carries.
  if(b.frame<32&&independentCuts.has(row.id)){
    const shape=ease((b.frame-9)/22),letter=ease((b.frame-16)/15);
    for(const p of poses)for(const m of p.marks)m.a*=(m.kind==='text'||m.kind==='tex')?letter:shape;
  }
  // Never dissolve black charts through a white page (or vice versa).
  if((row.id==='deepseek_v3_2_cost_and_parity'||row.id==='glm5_independent_ablations')&&b.remaining<=22){
    const fade=ease((b.remaining-1)/21);
    for(const p of poses)for(const m of p.marks)m.a*=fade;
  }
  return poses;
}
