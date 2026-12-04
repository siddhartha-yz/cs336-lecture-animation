import {type ActPainter, type Mark} from '../../stage';
import {ease, fadeEnd, P, type Painter} from './ink';
import {course, history, mystery, parallelism} from './opening';
import {anatomy, cpu, gpu} from './silicon';
import {hierarchy, question, reveal} from './memory';
import {glossary, granularity} from './accelerators';

const scenes: Record<string,Painter> = {
  entering_unit_two_systems: course,
  jagged_matmul_mystery_promise: mystery,
  dennard_scaling_breakdown: history,
  horizontal_parallel_scaling_leap: parallelism,
  cpu_latency_silicon_budget: cpu,
  gpu_throughput_silicon_budget: gpu,
  anatomy_of_streaming_multiprocessors: anatomy,
  on_chip_sram_vs_off_chip_hbm: hierarchy,
  why_not_all_sram_chip_q: question,
  sram_cost_power_and_l1_vs_smem: reveal,
  convergent_evolution_amd_and_tpu: glossary,
  granularity_tradeoff_and_act1_bridge: granularity,
};

export const paintAct1: ActPainter = (g,b,row) => {
  scenes[row.id](g,b);
  // Hand the eye one object at each cut: the poll bar, the same axes, the
  // clock trace, the parallel lanes, the SRAM bank. Retire their old units
  // before the film's mark-aware dissolve puts the new labels on those pixels.
  const tail=fadeEnd(b,31);
  const fade=(a:number,which?:(m:Mark)=>boolean)=>{
    if(a<1)for(const m of g.items)if(!which||which(m))m.a*=a;
  };
  const isText=(m:Mark)=>m.kind==='text';
  const arrival=ease((b.frame-13)/15);
  switch(row.id){
    case 'entering_unit_two_systems':
      fade(ease((b.frame-row.cues.chapterOut+5)/18));
      fade(tail,m=>!(m.kind==='rect'&&m.box[0]>=1300));
      break;
    case 'jagged_matmul_mystery_promise':
      fade(arrival*tail,isText);
      break;
    case 'dennard_scaling_breakdown':
      fade(arrival,isText);
      fade(tail,m=>!((m.kind==='path'||m.kind==='dot')&&m.color===P.cyan));
      break;
    case 'horizontal_parallel_scaling_leap':
      fade(tail,m=>m.kind!=='line'||m.dots[0]<1246);
      fade(arrival,isText);
      break;
    case 'cpu_latency_silicon_budget':
      fade(arrival,isText);
      break;
    case 'on_chip_sram_vs_off_chip_hbm':
      fade(tail,isText);
      break;
    case 'sram_cost_power_and_l1_vs_smem':
      fade(tail,m=>!(m.kind==='rect'&&!m.fill&&m.line===P.purple));
      break;
    case 'convergent_evolution_amd_and_tpu':
      fade(ease((b.frame-16)/24));
      break;
    case 'granularity_tradeoff_and_act1_bridge':
      // The paper leaves first; no translucent die printed over its glossary.
      fade(ease((b.frame-23)/26));
      break;
  }
  return [g.pose];
};
