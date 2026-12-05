import {Clock, Stage} from '../../stage';
import {label, lanes} from '../../instruments';
import {PALETTE as P} from '../../theme/palette';

type Draw = (g: Stage, b: Clock) => void;
function placeholder(g: Stage, b: Clock, anchor: string, qty: string) {
  label(g, anchor, qty);
  lanes(g, b, [
    ['Input', ['A', 'B', 'C'], P.cyan],
    ['State', ['X', 'Y', 'Z'], P.gold],
    ['Output', ['P', 'Q', 'R'], P.green],
  ], 1);
}
const scenes: Record<string, Draw> = {
  "the_last_rollout_sets_the_clock":(g,b)=>placeholder(g,b,"L16 \u00b7 A6S01","60 fps"),
  "moving_work_or_cutting_it":(g,b)=>placeholder(g,b,"L16 \u00b7 A6S02","60 fps"),
  "utilization_buys_staleness":(g,b)=>placeholder(g,b,"L16 \u00b7 A6S03","60 fps"),
  "weights_must_reach_the_sampler":(g,b)=>placeholder(g,b,"L16 \u00b7 A6S04","60 fps"),
  "performance_without_token_growth":(g,b)=>placeholder(g,b,"L16 \u00b7 A6S05","60 fps"),
  "why_not_expert_iteration":(g,b)=>placeholder(g,b,"L16 \u00b7 A6S06","60 fps"),
  "four_stages_one_teacher":(g,b)=>placeholder(g,b,"L16 \u00b7 A6S07","60 fps"),
  "almost_four_thousand_queries":(g,b)=>placeholder(g,b,"L16 \u00b7 A6S08","60 fps"),
  "one_model_two_response_forms":(g,b)=>placeholder(g,b,"L16 \u00b7 A6S09","60 fps"),
  "can_a_partial_trace_help":(g,b)=>placeholder(g,b,"L16 \u00b7 A6S10","Question ?"),
  "the_budget_curve":(g,b)=>placeholder(g,b,"L16 \u00b7 A6S11","60 fps"),
  "the_cost_of_fusion":(g,b)=>placeholder(g,b,"L16 \u00b7 A6S12","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
