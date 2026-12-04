import {Clock, Stage, ease, mix} from './ink';
import {singleH100, fixedWeights, accountHandoff} from './memory';
import {twoTwos, privateSlope} from './cache';
import {stepTime, throughput} from './curves';
import {oneRequest, whichClock, riders, capacityWall} from './batch';
import {replicas, servingTriangle} from './serving';

const shots:Record<string,(g:Stage,b:Clock)=>void>={
  llama_on_one_h100:singleH100,
  fixed_weight_intercept:fixedWeights,
  two_different_twos:twoTwos,
  private_cache_slope:privateSlope,
  bandwidth_sets_step_time:stepTime,
  batch_over_step_time:throughput,
  one_request_on_the_curve:oneRequest,
  which_clock_gets_better:whichClock,
  sixty_four_riders:riders,
  capacity_stops_the_curve:capacityWall,
  replicas_and_the_asymptote:replicas,
  first_token_rejoins_the_picture:servingTriangle,
};

export function paintAct4(g:Stage, b:Clock) {
  shots[b.row.id](g,b);
  // The baseline, question and answer share both axes. The compositor keeps matching
  // marks at full ink and freezes the question itself throughout its 180f hold.
  const keepBench=b.row.kind==='question'||b.row.id==='one_request_on_the_curve';
  const leave=keepBench?1:ease((b.remaining-1)/19);
  if(leave<1)for(const m of g.items)m.a*=m.kind==='text'?leave:mix(.27,1,leave);
  accountHandoff(g,b);
}
