import {type Stage,type Clock,mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchor,ranks,travel} from '../apparatus';

// Same four-stage forward pass. Compare one batch in flight with four micro-batches.
const batches:Record<string,1|4>={
  cutting_along_depth_pipeline_parallelism_idea:1,point_to_point_send_and_recv_handoff:1,
  why_pp_tolerates_slow_cross_node_and_wan_links:1,naive_whole_batch_serial_relay_disaster:1,
  seventy_five_percent_pipeline_bubble_anatomy:1,micro_batch_slicing_and_bubble_formula_q:1,
  micro_batch_assembly_line_and_exact_bubble_fraction:4,tracing_lecture08_pipeline_code_line_by_line:4,
  gpipe_all_forward_activation_memory_spike:4,one_f_one_b_schedule_capping_memory_at_w:4,
  blocking_send_recv_vs_async_isend_irecv:4,three_axis_comparison_ddp_tp_pp:4,
};
export function paintAct6(g:Stage,b:Clock){
  anchor(g,b);const m=batches[b.row.id],slots=m+3,u=travel(b),cell=1160/slots;
  g.text(`M = ${m}`,400,272,40,'number',{align:'left',font:'math',color:P.gold});
  g.text('前向 · Forward',1560,272,30,'gloss',{align:'right',color:P.gloss});
  ranks.forEach((_,stage)=>{
    const y=342+107*stage;
    g.text('GPU '+stage,360,y+38,34,'anchor',{font:'mono',align:'right'});
    for(let j=0;j<slots;j++){
      const x=400+j*cell,batch=j-stage;
      if(batch>=0&&batch<m){
        g.glass([x,y,cell-7,78],ranks[batch]);g.text('B'+(batch+1),x+(cell-7)/2,y+39,31,'number',{font:'mono'});
      }else g.rect([x,y,cell-7,78],P.axis,1,.72,true,true);
    }
  });
  const x=mix(400,1560,u);g.line([x,321,x,760],P.gold,2,.78);
}
