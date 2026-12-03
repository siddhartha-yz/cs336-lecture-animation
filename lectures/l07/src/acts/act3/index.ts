import {type Scene} from './drawing';
import {topology, backends} from './stack';
import {spawn, rendezvous, barrier} from './processes';
import {allReduce, scatterGather} from './collectives';
import {syncQuestion, syncProtocol} from './synchronization';
import {busBandwidth, halfTime, roofline} from './bandwidth';

const scenes:Record<string,Scene>={
  nccl_topology_discovery_and_comm_kernels:topology,
  torch_distributed_backends_nccl_vs_gloo:backends,
  mp_spawn_spmd_execution_model:spawn,
  master_addr_rendezvous_vs_nccl_data_plane:rendezvous,
  async_processes_and_dist_barrier:barrier,
  live_trace_in_place_all_reduce:allReduce,
  live_trace_reduce_scatter_then_all_gather:scatterGather,
  dual_synchronization_order_trap_q:syncQuestion,
  warmup_cuda_sync_then_barrier_protocol:syncProtocol,
  all_reduce_effective_bus_bandwidth_formula:busBandwidth,
  reduce_scatter_half_bytes_half_time_same_bw:halfTime,
  latency_bound_small_messages_vs_bandwidth_roofline:roofline,
};
export const paintAct3:Scene=(g,b)=>scenes[b.row.id](g,b);
