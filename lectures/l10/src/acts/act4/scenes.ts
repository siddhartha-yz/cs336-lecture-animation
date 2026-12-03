import type {Clock} from '../../stage';
import {ease, type Scene, type Stage} from './ink';
import {cachePair, singleGpu, weightIntercept} from './machine';
import {privateCache} from './memory';
import {bandwidth, batchOverTime, capacityLimit, riders, singleRequest, whichClock} from './service';
import {firstToken, replicas} from './limits';

const scenes: Record<string, Scene> = {
  llama_on_one_h100: singleGpu,
  fixed_weight_intercept: weightIntercept,
  two_different_twos: cachePair,
  private_cache_slope: privateCache,
  bandwidth_sets_step_time: bandwidth,
  batch_over_step_time: batchOverTime,
  one_request_on_the_curve: singleRequest,
  which_clock_gets_better: whichClock,
  sixty_four_riders: riders,
  capacity_stops_the_curve: capacityLimit,
  replicas_and_the_asymptote: replicas,
  first_token_rejoins_the_picture: firstToken,
};

export function paintAct4(g: Stage, b: Clock) {
  scenes[b.row.id](g, b);
  // The compositor carries the geometry across joins. Clear outgoing lettering first
  // so two different scales or formulas cannot print through one another.
  const enter = ease((b.frame - 12) / 22);
  const leave = b.row.kind === 'question' ? 1 : ease((b.remaining - 1) / 22);
  for (const mark of g.items) if (mark.kind === 'text') mark.a *= Math.min(enter, leave);
}
