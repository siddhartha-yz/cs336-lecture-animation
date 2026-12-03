import {Clock,Stage,ease,type Scene} from './ink';
import {ddp,byteAudit,duplicates,optimizer,fullySharded} from './memory';
import {priceQuestion,equalTraffic,layerScatter} from './collectives';
import {lifetime,prefetch} from './streams';
import {criticalBatch,activationWall} from './limits';

const scenes:Record<string,Scene>={
  naive_ddp_zero_memory_scaling:ddp,
  adamw_16_psi_byte_audit:byteAudit,
  ddp_120gb_redundancy_waste:duplicates,
  zero_stage1_optimizer_sharding:optimizer,
  zero_stage1_comm_cost_question:priceQuestion,
  zero_stage1_free_lunch_reveal:equalTraffic,
  zero_stage2_incremental_grad_sharding:layerScatter,
  zero_stage3_fsdp_full_sharding:fullySharded,
  fsdp_3psi_communication_ledger:lifetime,
  fsdp_dual_stream_prefetch_overlap:prefetch,
  critical_batch_size_scaling_wall:criticalBatch,
  unsharded_activation_wall_bridge:activationWall,
};

export function paintAct2(g:Stage,b:Clock) {
  const scene=scenes[b.row.id];
  scene(g,b);
  // Carry the DDP spine into its close-up, and keep the balance absolutely
  // still through the question/reveal. Otherwise clear the outgoing machine
  // through black: unrelated tensors cannot ghost over the next instrument.
  const end=b.row.frames-1-b.frame;
  const textOut=scene===priceQuestion?1:ease(end/20);
  const textIn=scene===equalTraffic||scene===ddp?1:ease((b.frame-6)/24);
  const shapeOut=scene===ddp||scene===priceQuestion||scene===activationWall?1:ease(end/16);
  const shapeIn=scene===ddp||scene===byteAudit||scene===equalTraffic?1:ease((b.frame+1)/18);
  for(const mark of g.items)mark.a*=mark.kind==='text'?textOut*textIn:shapeOut*shapeIn;
}
