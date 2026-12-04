import type {Shot} from '../../timeline';
import {Clock,Stage,ease} from '../../stage';
import {coupled,direction,question} from './batches';
import {hitting,hyperbola,noiseScale} from './tradeoff';
import {trackRate,alignRate} from './rates';
import {ranking,handoff,variance} from './transfer';
import {streams} from './streams';

const painters:Record<string,(g:Stage,b:Clock)=>void>={
  parallelism_wants_a_big_batch:coupled,
  noise_then_local_direction:direction,
  batch_knee_question:question,
  measure_first_hitting_time:hitting,
  balance_the_hyperbola:hyperbola,
  lower_loss_larger_batch:noiseScale,
  track_the_learning_rate:trackRate,
  align_the_minima:alignRate,
  ranking_reverses_downstream:ranking,
  whose_problem_is_transfer:handoff,
  variance_and_the_proxy:variance,
  train_or_test_loss:streams,
};

export function paintAct5(g:Stage,b:Clock,row:Shot){
  painters[row.id](g,b);
  // The shared compositor holds the last question pose and adds its single timed
  // arc. Reserve its centreline, and never fade the question under that hold.
  if(row.kind==='question'||row.id==='train_or_test_loss')return;
  const textExit=ease((b.remaining-1)/22);
  if(textExit<1)for(const mark of g.items)if(mark.kind==='text')mark.a*=textExit;
}
