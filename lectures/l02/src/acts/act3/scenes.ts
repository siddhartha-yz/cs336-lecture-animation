import {Clock, Stage, ease, type Mark, type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {anatomy, strides} from './addressing';
import {views, mutation, question, contiguous} from './views';
import {elementwise, mask, matmul} from './operators';
import {devices, pageable, pipeline} from './devices';

const painters:Record<string,(g:Stage,b:Clock)=>void>={
  logical_grid_vs_flat_storage:anatomy,
  exact_stride_arithmetic_4x4:strides,
  zero_copy_views_slicing_transpose:views,
  shared_storage_mutation_side_effect:mutation,
  transpose_view_runtime_error_q:question,
  non_contiguous_memory_and_contiguous_copy:contiguous,
  elementwise_ops_rsqrt_and_allocations:elementwise,
  triu_causal_attention_mask:mask,
  batched_matmul_bread_and_butter:matmul,
  cpu_dram_vs_gpu_hbm_topology:devices,
  pageable_vs_pinned_host_memory:pageable,
  pin_memory_async_dma_overlap:pipeline,
};

// Hand the next diagram its shared object, not two superposed sets of lettering.
// In particular the fan's five windows and the byte strip can survive a cut.
function carry(id:string,m:Mark):boolean{
  switch(id){
    case 'logical_grid_vs_flat_storage':
      return m.kind==='rect'&&m.box[1]===680;
    case 'zero_copy_views_slicing_transpose':
      return (m.kind!=='text'&&m.kind!=='tex')||(m.y>=150&&m.y<746)||(m.kind==='text'&&m.value==='物理存储 · Storage');
    case 'cpu_dram_vs_gpu_hbm_topology':
      return (m.kind==='text'||m.kind==='tex')&&m.y===132;
    case 'pageable_vs_pinned_host_memory':
      return ((m.kind==='text'||m.kind==='tex')&&m.y===132)||
        (m.kind==='rect'&&m.box[0]<470&&m.box[1]===283)||
        ((m.kind==='text'||m.kind==='tex')&&m.x<470&&Math.abs(m.y-315)<2);
    default:return false;
  }
}
export function paintAct3(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[]|null{
  painters[row.id](g,b);
  if(row.kind!=='question'&&row.id!=='pin_memory_async_dma_overlap'&&b.remaining<=25){
    const release=ease((b.remaining-1)/24);
    for(const m of g.items)if(!carry(row.id,m))m.a*=release;
  }
  if(row.id==='non_contiguous_memory_and_contiguous_copy'&&b.frame<26){
    // The preceding question must remain fully visible throughout its hold.
    const enter=ease((b.frame-12)/14);
    for(const m of g.items)m.a*=enter;
  }
  return [g.pose]; // story.ts owns junctions and the post-voice question clock.
}
