import type {Shot} from '../../timeline';
import {Clock,Stage,ease,mix} from './ink';
import {datacenter,walls,cliff} from './scale';
import {collectives} from './collectives';
import {fatTree,torus,topologyQuestion} from './fabric';
import {convergence,cloudMatrix,powerTax,blackwell} from './machines';
import {roadmap} from './families';

const shots:Record<string,(g:Stage,b:Clock,table:Record<string,Shot>)=>void>={
  datacenter_as_compute_unit:datacenter,
  dual_walls_compute_and_memory:walls,
  intranode_vs_internode_cliff:cliff,
  collective_equivalence_refresher:collectives,
  gpu_fat_tree_all_to_all_fabric:fatTree,
  tpu_3d_torus_neighbor_mesh:torus,
  topology_workload_convergence_question:topologyQuestion,
  moe_traffic_and_virgo_convergence:convergence,
  huawei_cloudmatrix_384_optical_rack:cloudMatrix,
  brute_force_optics_4x_power_tax:powerTax,
  gb200_nvl72_sweet_spot_evolution:blackwell,
  data_vs_model_parallel_roadmap:roadmap,
};
// Only these surfaces survive into the next shot at the same coordinates.
const carry=new Set(['tpu_3d_torus_neighbor_mesh','topology_workload_convergence_question',
  'huawei_cloudmatrix_384_optical_rack','data_vs_model_parallel_roadmap']);
export function paintAct1(g:Stage,b:Clock,row:Shot,table:Record<string,Shot>){
  shots[row.id](g,b,table);
  const exit=row.kind==='question'?1:ease((b.remaining-1)/24);
  const enter=ease((b.frame-(row.id==='datacenter_as_compute_unit'?0:19))/21);
  // Retire unrelated dense fields before the 26-frame shared dissolve borrows
  // their last pose. Keep the rack and torus aligned, and the question at full ink.
  const device=carry.has(row.id)?1:mix(.18,1,exit);
  const answer=row.id==='moe_traffic_and_virgo_convergence'?ease((b.frame-19)/22):1;
  if(enter*exit*device*answer<1)for(const mark of g.items){
    mark.a*=mark.kind==='text'?enter*exit:device*answer;
  }
}
