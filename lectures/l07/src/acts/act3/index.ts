import {type Stage,type Clock,mix} from '../../stage';
import {PALETTE as P} from '../../theme/palette';
import {anchor,travel} from '../apparatus';

const focus:Record<string,number>={
  nccl_topology_discovery_and_comm_kernels:2,torch_distributed_backends_nccl_vs_gloo:1,
  mp_spawn_spmd_execution_model:0,master_addr_rendezvous_vs_nccl_data_plane:0,
  async_processes_and_dist_barrier:0,live_trace_in_place_all_reduce:1,
  live_trace_reduce_scatter_then_all_gather:1,dual_synchronization_order_trap_q:2,
  warmup_cuda_sync_then_barrier_protocol:2,all_reduce_effective_bus_bandwidth_formula:3,
  reduce_scatter_half_bytes_half_time_same_bw:3,latency_bound_small_messages_vs_bandwidth_roofline:3,
};
const stack=[
  ['Python 进程','mp.spawn'],['进程组','torch.distributed'],
  ['通信核函数','NCCL'],['卡间链路','NVLink'],
];
export function paintAct3(g:Stage,b:Clock){
  anchor(g,b);const active=focus[b.row.id],u=travel(b);
  stack.forEach(([name,api],i)=>{
    const y=273+i*118,col=i===active?P.cyan:P.blue;
    g.glass([376,y,1168,90],col,i===active?1:.39);
    g.text(name,421,y+45,38,'anchor',{align:'left'});
    g.text(api,1499,y+45,39,'formula',{align:'right',font:'mono',color:i===active?P.gold:P.white});
    if(i<3)g.line([960,y+90,960,y+117],P.gloss,2,1,true);
  });
  g.dot(350,mix(318,318+active*118,u),8,P.gold);
}
