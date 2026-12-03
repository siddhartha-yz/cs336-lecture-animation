import {Clock,Stage,mix} from '../../stage';
import {focus,label,lanes} from '../../instruments';
import {PALETTE as P} from '../../theme/palette';
type Draw=(g:Stage,b:Clock)=>void;
function hierarchy(g:Stage,b:Clock) {
  label(g,'互连层级 · Link domains','Placement');
  lanes(g,b,[['NVLink',['Tensor / Expert'],P.cyan],['Inter-node',['Pipeline: P2P'],P.green],
    ['Replica',['Data: gradients'],P.gold]],0);
}
function batch(g:Stage,b:Clock) {
  label(g,'全局批 · Global batch','B = N × M × b');
  lanes(g,b,[['Replica 0',['b₀','b₁','…','bₘ₋₁'],P.cyan],
    ['Replica 1',['b₀','b₁','…','bₘ₋₁'],P.green]],1);
}
function overlap(g:Stage,b:Clock,title:string) {
  label(g,title,'ρ = t compute / t comm');
  const left=385,right=1525,top=263,bottom=661;
  const x=(r:number)=>mix(left,right,r/2),y=(r:number)=>mix(bottom,top,Math.min(1,r));
  g.line([left,top-25,left,bottom],P.axis,2);
  g.line([left,bottom,right+50,bottom],P.axis,2);
  g.path([[x(0),y(0)],[x(1),y(1)],[x(2),y(2)]],P.cyan,5,1,true);
  g.line([x(1),top,x(1),bottom],P.purple,2,.8,false,false,true);
  for(let i=0;i<=2;i++) g.text(String(i),x(i),bottom+40,31,'number');
  g.text('可覆盖通信 · Overlap',left,top-51,28,'anchor',{align:'left'});
  const r=mix(.46,1.32,focus(b));
  g.dot(x(r),y(r),12,P.gold);
}
const scenes:Record<string,Draw>={
  no_strictly_dominant_strategy_matrix:(g,b)=>{label(g,'并行代价 · Trade-offs','Resource');lanes(g,b,[
    ['DP',['Batch'],P.green],['PP',['Micro-batches','Bubbles'],P.gold],['TP',['Bandwidth'],P.cyan]],2);},
  batch_size_budget_resource_accounting:batch, bandwidth_hierarchy_to_axis_mapping:hierarchy,
  compute_to_comm_roofline_derivation:(g,b)=>overlap(g,b,'重叠上限 · Overlap bound'),
  fsdp_batch_shrink_crossover_curve:(g,b)=>overlap(g,b,'通信拐点 · Crossover'),
  three_step_decision_tree_step1_fit_memory:hierarchy,
  three_step_decision_tree_step2_scale_dp:(g,b)=>{label(g,'副本数 · Replicas','128 × 128 = 16,384');lanes(g,b,[
    ['Model replica',['TP = 8','PP = 16'],P.cyan],['Data',['128 replicas'],P.green]],1);},
  megatron_five_golden_rules_checklist:hierarchy,
  recomputation_utilization_paradox_question:(g,b)=>{label(g,'激活重算 · Recompute','MFU ?');lanes(g,b,[
    ['HBM',['Saved activations'],P.cyan],['FLOPs',['Forward','Replay','Backward'],P.gold]],1);},
  recomputation_to_batch_size_reveal:(g,b)=>{label(g,'重算与微批 · Recompute','(P − 1) / M');lanes(g,b,[
    ['HBM',['Activations → free HBM'],P.cyan],['Batch',['Micro-batches M ↑'],P.green]],1);},
  looped_transformer_fsdp_qa_insight:(g,b)=>{label(g,'循环权重 · Tied weights','FSDP');lanes(g,b,[
    ['Iterations',['W','W','W'],P.cyan],['Activations',['X₀','X₁','X₂'],P.gold]],0);},
  act6_bridge_to_frontier_case_studies:hierarchy,
};
export const paintAct6=(g:Stage,b:Clock)=>scenes[b.row.id](g,b);
