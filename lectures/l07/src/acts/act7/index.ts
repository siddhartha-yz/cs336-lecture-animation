import {type Stage,type Clock,mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchor,travel} from '../apparatus';

// 8 nodes × 8 ranks. Horizontal transfers stay local; vertical ones leave a node.
const route:Record<string,'inside'|'across'>={
  fourth_axis_sequence_and_context_parallelism:'inside',fifth_axis_expert_parallelism_and_all_to_all:'across',
  overlapping_backward_compute_with_async_grad_hooks:'across',full_transformer_bookkeeping_attention_and_norms:'inside',
  mapping_3d_parallelism_to_cluster_topology_q:'across',canonical_3d_4d_hierarchy_tp_inside_pp_fsdp_outside:'inside',
  imperative_pytorch_vs_declarative_jax_gspmd_levanter:'inside',grand_unification_recompute_store_communicate_triad:'across',
  reinterpreting_ddp_fsdp_tp_on_the_triad:'across',assignment_two_systems_preview:'across',
  why_hierarchy_is_permanent_hardware_vs_ambition:'inside',handoff_to_lecture_eight_tatsu_deep_dive:'across',
};
export function paintAct7(g:Stage,b:Clock){
  anchor(g,b);const inside=route[b.row.id]==='inside',u=travel(b);
  for(let i=0;i<8;i++){
    const y=290+i*60;
    g.text('Node '+i,445,y+22,24,'anchor',{font:'mono',align:'right',color:P.gloss});
    for(let j=0;j<8;j++){
      const focused=inside?i===3:j===2;
      g.glass([496+j*118,y,108,45],focused?P.cyan:P.blue,focused?1:.34);
      if(i===0)g.text('GPU '+j,550+j*118,y-34,21,'gloss',{font:'mono',color:P.gloss});
    }
  }
  const a:[number,number]=inside?[550,492]:[786,312],z:[number,number]=inside?[1376,492]:[786,732];
  g.line([...a,...z],P.gold,3,.9,true);g.dot(mix(a[0],z[0],u),mix(a[1],z[1],u),9,P.gold);
}
