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
  "l04_11_exp_family_master_form":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A2S01","60 fps"),
  "l04_12_four_building_blocks":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A2S02","60 fps"),
  "l04_13_log_partition_normalizer":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A2S03","60 fps"),
  "l04_14_shape_matching_and_families":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A2S04","60 fps"),
  "l04_15_bernoulli_if_else_pmf":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A2S05","60 fps"),
  "l04_16_bernoulli_exp_log_massage":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A2S06","60 fps"),
  "l04_17_bernoulli_pattern_match":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A2S07","60 fps"),
  "l04_18_sigmoid_emerges_from_bernoulli":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A2S08","60 fps"),
  "l04_19_bernoulli_log_partition":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A2S09","60 fps"),
  "l04_20_canonical_vs_natural_bridge":(g,b)=>placeholder(g,b,"CS229-L04 \u00b7 A2S10","60 fps"),
};
export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
