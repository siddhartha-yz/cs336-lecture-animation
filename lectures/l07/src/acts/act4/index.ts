import {type Stage,type Clock,mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchor,ranks,travel} from '../apparatus';

const layout:Record<string,'replica'|'gradient'|'shard'>={
  deep_mlp_testbed_and_three_sharding_axes:'replica',ddp_data_parallel_slicing_across_four_ranks:'replica',
  ddp_replicated_params_and_local_forward_backward:'replica',ddp_single_line_all_reduce_elegance:'gradient',
  ddp_batch_constraints_and_transformer_modularity:'replica',ddp_redundant_memory_wall_80gb_oom:'replica',
  sharding_optimizer_via_decomposition_q:'gradient',zero_stage1_stage2_intervening_inside_all_reduce:'gradient',
  zero_stage3_fsdp_sharding_weights_too:'shard',ddp_vs_zero_vs_fsdp_memory_and_comm_ledger:'shard',
  hand_coded_fsdp_mlp_loop_walkthrough:'shard',when_data_parallelism_hits_critical_batch_wall:'replica',
};
export function paintAct4(g:Stage,b:Clock){
  anchor(g,b); const mode=layout[b.row.id],u=travel(b);
  g.text('本地批次 · Local batch',595,270,32,'anchor');
  g.text(mode==='gradient'?'梯度 · Gradients':'权重 · Weights',1300,270,32,'anchor');
  ranks.forEach((color,r)=>{
    const y=335+114*r;
    g.text('rank '+r,302,y+40,31,'anchor',{font:'mono',align:'right',color});
    g.glass([365,y,455,79],color);
    g.text(`[${32*r} : ${32*(r+1)}]`,592,y+39,38,'number',{font:'mono'});
    const w=160;
    for(let j=0;j<4;j++){
      const a=mode==='shard'&&r!==j?mix(.34,.06,u):.86;
      g.data([977+j*(w+4),y+7,w,65],ranks[j],a);
    }
  });
}
