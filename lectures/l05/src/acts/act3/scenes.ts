import {ease, type ActPainter} from '../../stage';
import type {Draw} from './ink';
import {accumulator, ladder, ledger, sensitivity} from './silicon';
import {paperBlocks, splitFloat, tensorScale} from './formats';
import {dualCopies, transposeQuestion} from './transpose';
import {codesign, fourBit, sparsity} from './frontier';

const shots:Record<string,Draw>={
  deconstructing_dallys_compute_curve:ladder,
  tatsus_8_bytes_per_flop_accounting:ledger,
  mixed_precision_tensor_core_pipeline:accumulator,
  empirical_black_art_of_layer_sensitivity:sensitivity,
  fp8_bifurcation_e4m3_vs_e5m2:splitFloat,
  per_tensor_fp8_scaling_and_outliers:tensorScale,
  mxfp8_transpose_trap_q:transposeQuestion,
  dual_quantized_copies_and_real_speedup:dualCopies,
  mxfp4_minus_six_to_six_frontier:fourBit,
  structured_sparsity_and_moe_tradeoffs:sparsity,
  hardware_algorithm_codesign_rule:codesign,
};
const tensor='per_tensor_fp8_scaling_and_outliers',paper='mxfp8_block_microscaling_architecture';
export const paintAct3:ActPainter=(g,b,row,table)=>{
  if(row.id===paper)paperBlocks(g,b,table[tensor]);
  else shots[row.id](g,b);
  // story.ts dissolves from the previous shot's *last pose*. Clear unrelated
  // glyphs before that pose; otherwise a bright paper plate or a second
  // axis is briefly superimposed on the next diagram. Carry the same tensor
  // into the specification, and the same matrix pair into the answer.
  const carryIn=row.id===paper||row.id==='dual_quantized_copies_and_real_speedup';
  const carryOut=row.id===tensor||row.kind==='question'||row.id==='hardware_algorithm_codesign_rule';
  const enter=carryIn?1:ease((b.frame-(row.cues.chapterOut??0)+1)/24);
  const remaining=row.frames-1-b.frame;
  for(const m of g.items){
    const text=m.kind==='text';
    if(!carryOut)m.a*=text?ease((remaining-6)/24):ease(remaining/24);
    if(text){
      m.a*=enter;
      if(/\p{Script=Han}/u.test(m.value))m.rise=Math.min(m.rise,enter);
    } else if(row.cues.chapterOut!==undefined)m.a*=enter;
  }
  return [g.pose];
};
