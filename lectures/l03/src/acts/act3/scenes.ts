import type {Clock, Pose, Stage} from '../../stage';
import type {Shot} from '../../timeline';
import type {Draw} from './ink';
import {curves,zoo} from './activations';
import {architecture,families,valves} from './gates';
import {conservation,trap} from './budget';
import {replicated,transfer} from './evidence';
import {assignment,squared} from './assembly';
import {positions} from './position';

const shots:Record<string,Draw>={
  ffn_activation_zoo_intro:zoo,
  relu_to_gelu_and_swish:curves,
  dauphin_shazeer_glu_architecture:architecture,
  why_multiplicative_gating_works:valves,
  reglu_geglu_swiglu_families:families,
  swiglu_parameter_trap_q:trap,
  two_thirds_parameter_conservation:conservation,
  shazeer_2020_replicated_error_bars:replicated,
  narang_cross_task_transfer:transfer,
  nemotron_340b_squared_relu:squared,
  assignment_one_swiglu_wiring:assignment,
  act3_synthesis_to_positions:positions,
};

export function paintAct3(g:Stage,b:Clock,row:Shot,_table:Record<string,Shot>):Pose[] {
  shots[row.id](g,b);
  return [g.pose];
}
