import {Clock, Stage, type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import type {Scene} from './marks';
import {noScaffolding, fivePillars} from './curriculum';
import {modernTransformer, attentionExperts, optimizers} from './architecture';
import {computeLedger, memoryWall, fusionTiling} from './silicon';
import {parallelisms, collectives} from './fleet';
import {inference, cacheSpeculation} from './inference';

const scenes: Record<string, Scene> = {
  no_scaffolding_philosophy: noScaffolding,
  five_pillars_map: fivePillars,
  basics_modern_transformer: modernTransformer,
  basics_attention_and_moe: attentionExperts,
  basics_optimizers_goldilocks: optimizers,
  systems_why_hardware_matters: computeLedger,
  systems_b200_memory_wall: memoryWall,
  systems_triton_fusion_tiling: fusionTiling,
  systems_five_parallelisms: parallelisms,
  systems_collectives_nvlink: collectives,
  systems_inference_prefill_decode: inference,
  systems_kv_cache_speculative: cacheSpeculation,
};

export function paintAct2(g:Stage,b:Clock,row:Shot,table:Record<string,Shot>):Pose[]|null {
  const paint=scenes[row.id];
  if(!paint)return null;
  paint(g,b,table);
  // A shared bench keeps its last pose on a carry; unrelated benches clear for 24 frames.
  const fade=(row.black_head?b.intro(.22):1)*(row.black_tail?b.exit(.18):1);
  if(fade<1)for(const m of g.items)m.a*=fade;
  return [g.pose];
}
