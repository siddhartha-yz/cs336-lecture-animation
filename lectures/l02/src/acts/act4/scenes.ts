import type {Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {ease, type Clock, type Stage, type Painter} from './ink';
import {positional, signature, notation} from './names';
import {contract, batched, ellipsis, reduce} from './algebra';
import {unpack, project} from './heads';
import {ask, answer, synthesis} from './order';

const painters:Record<string,Painter>={
  positional_axis_bug_magnet:positional,
  jaxtyping_shape_documentation:signature,
  einstein_1916_to_einops_philosophy:notation,
  einsum_2d_contraction_mechanics:contract,
  einsum_batched_no_transpose:batched,
  einsum_ellipsis_rank_agnostic:ellipsis,
  einops_reduce_named_aggregations:reduce,
  einops_rearrange_unpacking_heads:unpack,
  einops_rearrange_transform_and_repack:project,
  parentheses_order_and_overhead_q:ask,
  lexicographic_order_and_zero_cost_lowering:answer,
  multi_head_attention_before_after_synthesis:synthesis,
};

export function paintAct4(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]{
  painters[row.id](g,b);
  // story.ts handles the actual cross-dissolve. Vacate non-shared type first
  // so two formulas never occupy one baseline in the middle of that dissolve.
  // The question is held verbatim; the loom carries its numbered cells forward.
  if(b.remaining<=18 && row.kind!=='question' && row.id!=='multi_head_attention_before_after_synthesis'){
    const ink=ease((b.remaining-1)/17);
    for(const mark of g.items){
      if(mark.kind!=='text'&&mark.kind!=='tex')continue;
      const carried=row.id==='einops_rearrange_unpacking_heads'&&mark.kind==='text'&&
        (mark.value==='offset'||/^([0-7]|h = [01])$/.test(mark.value));
      if(!carried)mark.a*=ink;
    }
  }
  return [g.pose];
}
