import type {Shot} from '../../timeline';
import {Clock, Stage, ease} from './geometry';
import {factorize, multiply} from './polar';
import {knobs, grid} from './search';
import {experiment, cerebras} from './width';
import {invariants, features} from './features';
import {coordinates, operator} from './operators';
import {gain, verify} from './initialization';

const shots:Record<string,(g:Stage,b:Clock)=>void>={
  must_the_gpu_factorize:factorize,
  multiply_instead:multiply,
  different_optimizers_different_knobs:knobs,
  the_grid_grows:grid,
  width_is_the_experiment:experiment,
  cerebras_tests_the_prediction:cerebras,
  two_width_invariants:invariants,
  learn_features_after_one_step:features,
  from_coordinates_to_length:coordinates,
  gaussian_operator_scale:operator,
  choose_the_gain:gain,
  width_in_the_initialization:verify,
};

export function paintAct6(g:Stage,b:Clock,row:Shot) {
  shots[row.id](g,b);
  // Retire movable type before the compositor borrows the final geometry.
  // The first question and its held pose stay at full ink through the entire timer.
  if(row.kind==='question')return;
  const remaining=row.cues.speechEnd-1-b.frame;
  if(remaining>=18)return;
  for(const m of g.items)if(m.kind==='text')m.a*=ease(remaining/18);
}
