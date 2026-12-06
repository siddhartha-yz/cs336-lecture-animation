import type {ActPainter} from '../../stage';
import {type Painter, retire} from './ink';
import {wall, disaggregate, roofline, pyramid} from './architecture';
import {dram, coalesced, columnQuestion, scattered} from './bursts';
import {corner, banks, padding} from './sram';
import {synthesis} from './synthesis';

const painters:Record<string,Painter>={
  widening_compute_vs_bandwidth_wall:wall,
  prefill_decode_and_layer_disaggregation:disaggregate,
  roofline_target_flat_compute_ceiling:roofline,
  four_tier_gpu_memory_pyramid:pyramid,
  dram_capacitor_grid_and_128b_bursts:dram,
  memory_coalescing_definition:coalesced,
  row_major_vs_column_traversal_q:columnQuestion,
  uncoalesced_32x_bandwidth_disaster:scattered,
  transposing_or_cooperative_sram_turn:corner,
  shared_memory_32_interleaved_banks:banks,
  sram_bank_conflicts_and_plus_one_padding:padding,
  act4_memory_rules_synthesis:synthesis,
};

export const paintAct4: ActPainter = (g,b,row) => {
  const paint=painters[row.id];
  if(!paint)throw Error('Missing Act 4 painter: '+row.id);
  paint(g,b);
  // A readout carries into the coalesced load, and lane i carries across the
  // question/reveal. Other devices clear before the shared incoming dissolve.
  if(paint!==dram && paint!==columnQuestion && paint!==synthesis){
    const out=retire(b);
    if(out<1)for(const m of g.items)m.a*=out;
  }
  return [g.pose];
};
