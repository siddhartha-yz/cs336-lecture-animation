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
  "borrowed_month":(g,b)=>placeholder(g,b,"L09 \u00b7 A1S01","60 fps"),
  "which_run_to_start":(g,b)=>placeholder(g,b,"L09 \u00b7 A1S02","60 fps"),
  "price_of_a_sweep":(g,b)=>placeholder(g,b,"L09 \u00b7 A1S03","60 fps"),
  "what_extrapolates":(g,b)=>placeholder(g,b,"L09 \u00b7 A1S04","60 fps"),
  "empirical_sample_complexity":(g,b)=>placeholder(g,b,"L09 \u00b7 A1S05","60 fps"),
  "a_ceiling_and_a_forecast":(g,b)=>placeholder(g,b,"L09 \u00b7 A1S06","60 fps"),
  "bell_labs_subsamples":(g,b)=>placeholder(g,b,"L09 \u00b7 A1S07","60 fps"),
  "banko_brill_text":(g,b)=>placeholder(g,b,"L09 \u00b7 A1S08","60 fps"),
  "translation_curve_families":(g,b)=>placeholder(g,b,"L09 \u00b7 A1S09","60 fps"),
  "hestness_speed_accuracy":(g,b)=>placeholder(g,b,"L09 \u00b7 A1S10","60 fps"),
  "why_a_power_law":(g,b)=>placeholder(g,b,"L09 \u00b7 A1S11","Question ?"),
  "candidate_not_commandment":(g,b)=>placeholder(g,b,"L09 \u00b7 A1S12","60 fps"),
};
export const paintAct1 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
