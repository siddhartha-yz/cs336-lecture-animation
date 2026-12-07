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
  "s51_lora_forward_backward_compute":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A6S01","60 fps"),
  "s52_optimizer_states_and_activations":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A6S02","60 fps"),
  "s53_fsdp_sharding_and_edge_case":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A6S03","60 fps"),
  "s54_lora_architecture_and_scaling_plate":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A6S04","60 fps"),
  "s55_multi_tenant_serving_killer_app":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A6S05","60 fps"),
  "s56_thousand_users_memory_math":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A6S06","60 fps"),
  "s57_fast_adapter_swapping_and_training":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A6S07","60 fps"),
  "s58_lora_expressivity_tradeoff":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A6S08","60 fps"),
  "s59_four_adaptation_methods_atlas":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A6S09","60 fps"),
  "s60_bridge_to_representation_pretraining":(g,b)=>placeholder(g,b,"CS229-L13 \u00b7 A6S10","60 fps"),
};
export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
