import {type Clock, type Stage, type Painter, ease} from './ink';
import type {Shot} from '../../timeline';
import {coupled, stability, ledger} from './normalization';
import {placeRows, stride} from './addressing';
import {maskQuestion, maskAnswer} from './padding';
import {kernel, benchmark} from './kernel';
import {butterfly, columns, capacity} from './hardware';

const painters: Record<string, Painter> = {
  beyond_elementwise_why_softmax_couples_columns: coupled,
  numerical_stability_subtracting_row_max: stability,
  counting_hbm_bytes_in_manual_softmax: ledger,
  one_row_per_block_mapping_insight: placeRows,
  row_stride_pointer_arithmetic_2d: stride,
  softmax_mask_padding_trap_q: maskQuestion,
  minus_infinity_neutral_element_reveal: maskAnswer,
  on_chip_sram_reduction_four_lines: kernel,
  four_way_softmax_benchmark_and_profiler: benchmark,
  ptx_warp_shuffle_butterfly_reductions: butterfly,
  column_softmax_and_arbitrary_stride_qna: columns,
  single_block_sram_limit_cliff: capacity,
};
export function paintAct6(g: Stage, b: Clock, row: Shot) {
  painters[row.id](g,b);
  // Let the previous labels clear the shared 26f dissolve. Geometry (notably
  // the 3,000/4,096 split) can carry across without two sentences colliding.
  if (row.id !== 'beyond_elementwise_why_softmax_couples_columns' && b.frame < 40) {
    const into=ease((b.frame-17)/23);
    for (const mark of g.items) if(mark.kind==='text') mark.a*=into;
  }
  return [g.pose];
}
