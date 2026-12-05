import {Clock, Stage, ease, type Scene} from './ink';
import {experience, experts, repository} from './training';
import {jump, leaderboard, sandbox} from './verification';
import {question, reveal} from './switch';
import {coverage, organization} from './starts';
import {closing, context} from './boundaries';

const scenes:Record<string,Scene>={
  a_repository_before_an_agent:repository,
  experience_before_the_reward:experience,
  four_experts_one_destination:experts,
  build_the_world_around_an_issue:sandbox,
  when_the_score_jumps:jump,
  what_seventy_point_six_measures:leaderboard,
  what_does_the_switch_select:question,
  control_lives_in_the_prompt:reveal,
  how_close_must_the_start_be:coverage,
  what_experts_distill_on:organization,
  long_context_is_not_long_reasoning:context,
  closing_end:closing,
};

export function paintAct7(g:Stage,b:Clock){
  // All signal paths stop with the last spoken frame. The hold clock alone advances.
  const held=b.frame>=b.row.frames;
  const physical=held ? new Clock(b.row,b.row.frames-1) : b;
  scenes[b.row.id](g,physical);
  const fadeIn=ease((physical.frame+1)/36);
  const fadeOut=b.row.id==='closing_end' ? 1-b.fade('farewell',(b.row.frames-1-b.row.cues.farewell)/60)
    : b.row.kind==='question' ? 1 : ease((physical.remaining-1)/32);
  if(fadeIn*fadeOut<1)for(const mark of g.items)mark.a*=fadeIn*fadeOut;
  if(b.row.kind==='question'&&held)g.countdown(b.frame,b.row.hold);
}
