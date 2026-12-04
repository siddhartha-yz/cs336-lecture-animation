import type {Shot} from '../../timeline';
import {Clock, Stage, type Pose} from '../../stage';
import {type Scene, ramp} from './ink';
import {loop,trap,barriers} from './timing';
import {square,sweeps} from './scaling';
import {xray,terminal,symbols} from './profiler';
import {distances,wall} from './operators';
import {flame,foldFlame,timeline} from './stacks';

const scenes:Record<string,Scene>={
  spec_sheets_lie_measure_everything:loop,
  async_cuda_trap_q:trap,
  warmup_synchronize_and_cuda_events:barriers,
  matmul_scaling_cubic_vs_small_shape_floor:square,
  mlp_four_axis_scaling_experiments:sweeps,
  benchmarking_blackbox_vs_profiling_xray:xray,
  profiling_sleep_and_elementwise_add:terminal,
  cutlass_kernel_names_decode_the_algorithm:symbols,
  profiling_composite_cdist_surprise:distances,
  profiling_gelu_and_softmax_unfused_boundary:wall,
  mlp_flame_graph_and_backward_dominance:flame,
  nsight_systems_timeline_bridge:timeline,
};

export function paintAct2(g:Stage,b:Clock,row:Shot,table:Record<string,Shot>):Pose[]{
  const scene=scenes[row.id];
  if(!scene)throw Error('Unknown Act 2 scene: '+row.id);
  scene(g,b);
  if(scene===timeline && b.frame<row.cues.assignment+104){
    const old=table.mlp_flame_graph_and_backward_dominance, carried=new Stage(g.bilingual);
    foldFlame(carried,b,new Clock(old,old.frames-1));
    return [carried.pose,g.pose];
  }
  // Let the former lettering leave before a different instrument is typeset.
  // The overlapping CPU/GPU rails and the flame-to-trace join are actual carries.
  if(scene!==loop && scene!==barriers && scene!==timeline && b.frame<49){
    for(const m of g.items){
      const entering=ramp(b.frame,m.kind==='text'?17:7,m.kind==='text'?30:28);
      m.a*=entering;
      if(m.kind==='text'&&/\p{Script=Han}/u.test(m.value))m.rise=Math.min(m.rise,entering);
    }
  }
  return [g.pose];
}
