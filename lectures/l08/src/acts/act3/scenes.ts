import {type Painter,ease} from './ink';
import {depth,p2p,widthHandoff} from './depth';
import {activations,microbatches,stopWait} from './waterfall';
import {interleaved,measured} from './evidence';
import {gapFilling,question,reveal} from './backward';
import {dualpipe} from './dualpipe';

const scenes:Record<string,Painter>={
  weights_vs_activations_paradigm_shift:depth,
  pp_point_to_point_slow_link_advantage:p2p,
  naive_pipeline_stop_and_wait_bubble:stopWait,
  gpipe_microbatching_bubble_formula:microbatches,
  gpipe_vs_1f1b_activation_cap:activations,
  megatron_batch_sweep_empirical_curve:measured,
  interleaved_1f1b_virtual_stages:interleaved,
  backward_critical_path_question:question,
  zero_bubble_b_and_w_split_reveal:reveal,
  zero_bubble_gap_filling_schedule:gapFilling,
  deepseek_dualpipe_schedule_preview:dualpipe,
  depth_to_width_tp_handoff:widthHandoff,
};
export const paintAct3:Painter=(g,b)=>{
  const paint=scenes[b.row.id];
  paint(g,b);
  // The shared 26f join carries the drawing. Let its old lettering clear before new
  // lettering occupies the same coordinates. GPU ranks and the question cutaway carry literally.
  if(paint!==question&&paint!==widthHandoff&&b.remaining<=18){
    const off=ease((b.remaining-1)/17);
    for(const m of g.items)if(m.kind==='text'&&!(paint===stopWait&&m.value.startsWith('GPU ')))m.a*=off;
  }
  if(paint===depth||paint===reveal||b.frame>=39)return;
  const on=ease((b.frame-22)/17);
  for(const m of g.items){
    if(m.kind==='text'){
      if(paint===microbatches&&m.value.startsWith('GPU '))continue;
      m.a*=on;
      if(/\p{Script=Han}/u.test(m.value))m.rise*=on;
    }else if(paint!==microbatches)m.a*=ease((b.frame-10)/16);
  }
};
