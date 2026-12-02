import {ease,type Stage,type Clock,type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import type {Painter} from './instruments';
import {wrapper,capture,profiler,source} from './compiler';
import {benchmark,roofline,details} from './latency';
import {question,reveal} from './attention';
import {warmup,backward,hierarchy} from './engineering';

const scenes:Record<string,Painter>={
  dont_write_kernels_at_all_provocation:wrapper,
  eager_vs_graph_capture_dynamo_aot_inductor:capture,
  torchinductor_writes_triton_for_you:profiler,
  inspecting_inductor_generated_triton_code:source,
  five_way_gelu_benchmark_showdown:benchmark,
  hbm_bandwidth_roofline_speed_of_light:roofline,
  why_subtle_gaps_remain_among_fused_four:details,
  when_torch_compile_fails_q:question,
  graph_breaks_and_algorithmic_blindness_reveal:reveal,
  compile_warmup_cost_and_dynamic_shape_recompiles:warmup,
  compiled_backward_pass_bonus:backward,
  decision_hierarchy_for_systems_engineers:hierarchy,
};
export function paintAct5(g:Stage,b:Clock,row:Shot):Pose[] {
  const paint=scenes[row.id];
  paint(g,b);
  // Retire type before handing geometry to the shared 26-frame dissolve:
  // two different code listings must never be legible on top of one another.
  // The latency bars and the attention score plane have explicit object carries.
  if(b.remaining<=20 && paint!==question && paint!==benchmark && paint!==hierarchy){
    const u=ease((b.remaining-1)/19);
    for(const m of g.items)m.a*=m.kind==='text'||paint===source?u:.32+.68*u;
  }
  if(b.frame<42 && paint!==wrapper && paint!==roofline && paint!==reveal){
    for(const m of g.items){
      const start=paint===benchmark?21:m.kind==='text'?11:5;
      m.a*=ease((b.frame-start)/(42-start));
    }
  }
  return [g.pose];
}
