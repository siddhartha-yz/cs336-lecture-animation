import {type ActPainter} from '../../stage';
import {type Painter, ease} from './ink';
import {warehouse, eager, fused} from './transfers';
import {ephemera, axes} from './patterns';
import {compilerPage, autotune, breaks} from './compiler';
import {question, reveal} from './activations';
import {wall, tiling} from './tiling';

const shots:Record<string,Painter>={
  warehouse_conveyor_factory_metaphor:warehouse,
  eager_pytorch_five_kernel_disaster:eager,
  kernel_fusion_one_giant_factory:fused,
  rmsnorm_and_swiglu_death_by_a_thousand_cuts:ephemera,
  vertical_vs_horizontal_fusion:axes,
  torch_compile_inductor_and_triton:compilerPage,
  max_autotune_15_minute_benchmark_hunt:autotune,
  recomputation_as_bandwidth_trick_q:question,
  five_eighths_hbm_traffic_recompute_win:reveal,
  graph_breaks_and_dynamic_shape_traps:breaks,
  where_automatic_compilers_hit_a_wall:wall,
  act5_bridge_to_manual_tiling:tiling,
};
export const paintAct5:ActPainter=(g,b,row)=>{
  const paint=shots[row.id];
  if(!paint)throw new Error('No Act 5 painter for '+row.id);
  paint(g,b);
  // Carry matching instruments through the linked shots. At the
  // other joins clear the outgoing lettering before bringing in a new set.
  const carryOut=paint===warehouse||paint===eager||paint===question||paint===wall||paint===tiling;
  const carryIn=paint===eager||paint===fused||paint===reveal||paint===tiling;
  const leave=ease((row.frames-1-b.frame)/14);
  const enter=carryIn?1:ease((b.frame+1)/15);
  for(const m of g.items){
    const clear=!carryOut||(paint===warehouse&&m.kind==='text');
    m.a*=(clear?leave:1)*enter;
  }
  return [g.pose];
};
