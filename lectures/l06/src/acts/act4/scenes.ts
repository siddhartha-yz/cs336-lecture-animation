import type {Pose} from '../../stage';
import type {Shot} from '../../timeline';
import {Clock, Stage, ease, type Painter} from './ink';
import {granularity, responsibilities, launcher} from './abstraction';
import {addressing, maskedLoad, debugging} from './block';
import {question, ptxPage, coarsening} from './microscope';
import {instructions, scheduler, lowering} from './machine';

const painters: Record<string, Painter> = {
  openai_triton_block_programming_paradigm: granularity,
  cuda_vs_triton_division_of_labor: responsibilities,
  triton_gelu_host_launcher_and_pointers: launcher,
  program_id_arange_and_pointer_vectors: addressing,
  masked_block_load_and_exponential_tanh: maskedLoad,
  triton_interpret_debugging_vs_speed_trap: debugging,
  python_on_gpu_illusion_q: question,
  ptx_virtual_isa_and_register_anatomy: ptxPage,
  automatic_eight_element_thread_coarsening: coarsening,
  ptx_fma_ex2_and_st_global_walkthrough: instructions,
  warp_scheduler_hiding_tl_load_latency: scheduler,
  ptx_to_sass_compiler_stack_summary: lowering,
};
export function paintAct4(g: Stage, b: Clock, row: Shot): Pose[] {
  painters[row.id](g,b);
  // Let the next image come up on black instead of superimposing two code
  // listings. The question is the exception: keep its exact endpoint for the ring.
  // The act's own ending is already faded by the shared composition.
  if(row.kind!=='question' && row.id!=='ptx_to_sass_compiler_stack_summary'){
    const ink=ease((row.frames-1-b.frame)/24);
    if(ink<1)for(const m of g.items)m.a*=ink;
  }
  return [g.pose];
}
