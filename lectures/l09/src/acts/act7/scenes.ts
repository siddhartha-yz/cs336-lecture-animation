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
  "rebuild_the_kaplan_result":(g,b)=>placeholder(g,b,"L09 \u00b7 A7S01","60 fps"),
  "count_the_output_projection":(g,b)=>placeholder(g,b,"L09 \u00b7 A7S02","60 fps"),
  "warmup_spends_the_run":(g,b)=>placeholder(g,b,"L09 \u00b7 A7S03","60 fps"),
  "one_batch_does_not_fit_all":(g,b)=>placeholder(g,b,"L09 \u00b7 A7S04","60 fps"),
  "simulate_without_training":(g,b)=>placeholder(g,b,"L09 \u00b7 A7S05","60 fps"),
  "test_the_fit_without_new_runs":(g,b)=>placeholder(g,b,"L09 \u00b7 A7S06","Question ?"),
  "recover_points_from_ink":(g,b)=>placeholder(g,b,"L09 \u00b7 A7S07","60 fps"),
  "a_fit_that_stopped_early":(g,b)=>placeholder(g,b,"L09 \u00b7 A7S08","60 fps"),
  "who_pays_for_inference":(g,b)=>placeholder(g,b,"L09 \u00b7 A7S09","60 fps"),
  "three_spoken_two_counted":(g,b)=>placeholder(g,b,"L09 \u00b7 A7S10","60 fps"),
  "isoflops_beyond_chinchilla":(g,b)=>placeholder(g,b,"L09 \u00b7 A7S11","60 fps"),
  "closing_end":(g,b)=>placeholder(g,b,"L09 \u00b7 A7S12","60 fps"),
};
export const paintAct7 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
