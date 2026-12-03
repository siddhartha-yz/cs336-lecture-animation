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
  "llama_on_one_h100":(g,b)=>placeholder(g,b,"L10 \u00b7 A4S01","60 fps"),
  "fixed_weight_intercept":(g,b)=>placeholder(g,b,"L10 \u00b7 A4S02","60 fps"),
  "two_different_twos":(g,b)=>placeholder(g,b,"L10 \u00b7 A4S03","60 fps"),
  "private_cache_slope":(g,b)=>placeholder(g,b,"L10 \u00b7 A4S04","60 fps"),
  "bandwidth_sets_step_time":(g,b)=>placeholder(g,b,"L10 \u00b7 A4S05","60 fps"),
  "batch_over_step_time":(g,b)=>placeholder(g,b,"L10 \u00b7 A4S06","60 fps"),
  "one_request_on_the_curve":(g,b)=>placeholder(g,b,"L10 \u00b7 A4S07","60 fps"),
  "which_clock_gets_better":(g,b)=>placeholder(g,b,"L10 \u00b7 A4S08","Question ?"),
  "sixty_four_riders":(g,b)=>placeholder(g,b,"L10 \u00b7 A4S09","60 fps"),
  "capacity_stops_the_curve":(g,b)=>placeholder(g,b,"L10 \u00b7 A4S10","60 fps"),
  "replicas_and_the_asymptote":(g,b)=>placeholder(g,b,"L10 \u00b7 A4S11","60 fps"),
  "first_token_rejoins_the_picture":(g,b)=>placeholder(g,b,"L10 \u00b7 A4S12","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
