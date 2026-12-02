import {ease, type Clock, type Pose, type Stage} from '../../stage';
import type {Shot} from '../../timeline';
import type {Draw} from './ink';
import {warehouse, approximation, race, passes} from './fusion';
import {grid, address, registerTrace} from './device';
import {launch, debugging, inlineBuild} from './host';
import {benchmark, cooperation} from './results';

const shots: Record<string, Draw> = {
  warehouse_dram_vs_factory_sram_analogy: warehouse,
  gelu_tanh_formula_and_two_pytorch_versions: approximation,
  eight_roundtrips_hbm_disaster_q: race,
  profiling_manual_vs_fused_gelu_reveal: passes,
  opening_the_black_box_cuda_execution_grid: grid,
  global_thread_index_and_bounds_guard: address,
  register_fusion_inside_gelu_cu: registerTrace,
  host_cpp_wrapper_and_triple_chevron_launch: launch,
  cuda_launch_blocking_debugging_lifeline: debugging,
  load_inline_jit_compilation_pipeline: inlineBuild,
  benchmarking_cuda_gelu_and_float_subtlety: benchmark,
  why_cuda_gets_painful_beyond_elementwise: cooperation,
};
export function paintAct3(g: Stage, b: Clock, row: Shot): Pose[] {
  const paint=shots[row.id];
  paint(g,b);
  // Fade through black at the source plate. A conventional overlay dissolve
  // would print the two shots' C++ on top of one another.
  if (b.remaining < 24 && (paint===address || paint===registerTrace)) {
    const alpha=b.exit(.4);
    for (const m of g.items) m.a*=alpha;
  } else if (b.remaining<16 && paint!==race && paint!==cooperation) {
    // Let the apparatus survive the dissolve, but clear type before a new
    // label takes its place. Keep the name on the chamber across 28 → 29.
    for (const m of g.items) if (m.kind==='text' &&
      !(paint===passes && m.value==='GeluCUDAKernelImpl')) m.a*=b.exit(16/60);
  }
  if (b.frame<26 && paint!==warehouse) {
    const alpha=ease((b.frame-12)/14);
    for (const m of g.items) if (m.kind==='text' &&
      !(paint===grid && m.value==='GeluCUDAKernelImpl')) m.a*=alpha;
  }
  return [g.pose];
}
