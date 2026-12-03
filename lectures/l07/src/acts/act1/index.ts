import {Stage,Clock,ease,type Painter} from './ink';
import {thesis,walls,hierarchy} from './foundations';
import {workstation,crossbar,pods} from './fabrics';
import {rdma,rack} from './transfers';
import {question,reveal} from './synchronous';
import {executable,roadmap} from './program';

const scenes: Record<string,Painter> = {
  single_to_multi_gpu_unifying_thesis: thesis,
  two_reasons_capacity_and_throughput: walls,
  four_tier_generalized_hierarchy: hierarchy,
  classic_pcie_and_home_ethernet_bottleneck: workstation,
  datacenter_nvlink_and_nvswitch_node: crossbar,
  scaling_beyond_a_node_infiniband_pods: pods,
  traditional_tcp_kernel_copy_vs_rdma: rdma,
  nvl72_rack_domain_and_roce_ethernet: rack,
  odd_nine_gpu_straggler_riddle_q: question,
  bottleneck_link_and_tpu_torus_contrast: reveal,
  executable_multiprocessing_lecture_note: executable,
  two_part_lecture_roadmap: roadmap,
};

export function paintAct1(g:Stage,b:Clock){
  scenes[b.row.id](g,b);
  // For the two changes of substrate the signed shot lengths already
  // contain 12 + 12 black frames. Ease the ink on either side of that gap.
  const enter=b.head?ease((b.frame-b.head)/17):1;
  const exit=b.row.black_tail?ease((b.tail-1-b.frame)/18):1;
  if(enter*exit<1)for(const m of g.items)m.a*=enter*exit;
}
