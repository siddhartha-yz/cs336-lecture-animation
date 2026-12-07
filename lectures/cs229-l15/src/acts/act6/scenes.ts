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
  "s51_residual_and_norm_block":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A6S01","60 fps"),
  "s52_prenorm_vs_postnorm":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A6S02","60 fps"),
  "s53_full_transformer_pipeline":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A6S03","60 fps"),
  "s54_quadratic_compute_cost":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A6S04","60 fps"),
  "s55_quadratic_memory_wall":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A6S05","60 fps"),
  "s56_flashattention_streaming":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A6S06","60 fps"),
  "s57_decoding_kv_memory_and_gpu_util":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A6S07","60 fps"),
  "s58_transformer_architecture_plate":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A6S08","60 fps"),
  "s59_efficiency_vs_expressivity_tradeoff":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A6S09","60 fps"),
  "s60_bridge_to_systems_and_variants":(g,b)=>placeholder(g,b,"CS229-L15 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
