import {type ActPainter, ease} from '../../stage';
import type {Painter} from './ink';
import {naive,partition,stream} from './matmul';
import {traffic,capacity} from './bandwidth';
import {ragged,padding} from './alignment';
import {strata} from './throughput';
import {puzzle,reveal,balance} from './waves';
import {finale} from './coda';

const scenes:Record<string,Painter>={
  naive_matmul_re_reads_n_times:naive,
  tiled_matmul_partitioning_output_c:partition,
  streaming_k_tiles_through_shared_memory:stream,
  exact_t_times_hbm_traffic_reduction:traffic,
  sram_capacity_ceiling_on_tile_size:capacity,
  skinny_edge_tiles_and_burst_misalignment:ragged,
  karpathy_nanogpt_50257_to_50304_win:padding,
  solving_plot_layer_1_and_2_divisibility:strata,
  wave_quantization_1792_to_1793_q:puzzle,
  a100_108_sm_tail_wave_cliff:reveal,
  fixing_wave_quantization_splitk_streamk:balance,
  six_gpu_tricks_complete_arsenal:finale,
};

// On these cuts the object itself changes: retire its geometry before the
// next drawing arrives, especially the light paper surface before the plot.
const retire=new Set<Painter>([stream,traffic,capacity,ragged,padding,balance]);
const matrixNames=new Set(['M','N','C','C = M × N']);
const bankNames=new Set(['片上 · Streaming multiprocessor','共享内存 · SRAM','寄存器 · Registers',
  'Tensor Core','C₀₀','M₀₀','N₀₀']);

export const paintAct6:ActPainter=(g,b,row)=>{
  const draw=scenes[row.id];
  draw(g,b);
  const enter=ease((b.frame-14)/18),end=ease((b.remaining-2)/36);
  const chapter=row.cues.chapterOut===undefined?1:ease((b.frame-row.cues.chapterOut+8)/20);
  for(const m of g.items){
    m.a*=chapter;
    if(m.kind!=='text'){
      if(retire.has(draw))m.a*=end;
      continue;
    }
    // The opening graph, three matrix names and SRAM banks survive their
    // respective joins. The complete question survives all 180 silent frames.
    const mat=matrixNames.has(m.value),bank=bankNames.has(m.value);
    const carryIn=draw===puzzle||(draw===partition&&mat)||(draw===stream&&(mat||bank));
    const carryOut=draw===strata||draw===puzzle||(draw===naive&&mat)||(draw===partition&&(mat||bank));
    m.a*=(carryIn?1:enter)*(carryOut?1:end);
    if(m.role==='anchor'&&!carryIn)m.rise=enter;
  }
  return [g.pose];
};
