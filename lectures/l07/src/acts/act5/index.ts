import {type Stage,type Clock,mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchor,ranks,travel} from '../apparatus';

const axis:Record<string,'columns'|'rows'>={
  cutting_along_width_tensor_parallelism_idea:'columns',column_sharding_params_1024_by_256:'columns',
  local_matmul_and_free_elementwise_gelu:'columns',all_gather_and_cat_for_next_layer:'columns',
  intrusive_model_surgery_vs_ddp_modularity:'columns',tp_backward_duality_all_gather_to_reduce_scatter:'columns',
  row_parallel_linear_inner_contraction:'rows',megatron_mlp_halving_collectives_q:'columns',
  megatron_column_then_row_zero_middle_sync:'rows',tp_per_layer_activation_traffic_calculation:'rows',
  why_tp_must_stay_inside_nvlink_domain:'columns',beyond_single_node_need_for_depth_sharding:'columns',
};
export function paintAct5(g:Stage,b:Clock){
  anchor(g,b);const columns=axis[b.row.id]==='columns',u=travel(b);
  g.text('权重 · W',507,266,34,'anchor');
  g.text('本地分块 · Local shard',1301,266,34,'anchor');
  ranks.forEach((c,i)=>{
    const dx=columns?i*114:0,dy=columns?0:i*114;
    g.glass([279+dx,322+dy,columns?108:450,columns?450:108],c);
    const y=322+i*114;
    g.glass([1076,y,454,90],c);
    g.text(columns?'1024 × 256':'256 × 1024',1303,y+44,42,'number',{font:'math'});
    g.line([744,546,1050,y+45],c,2,.42,true);
    g.dot(mix(744,1050,u),mix(546,y+45,u),6,c);
  });
}
