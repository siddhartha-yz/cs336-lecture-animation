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
  "s31_dense_mlp_scaling_coupling":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A4S01","60 fps"),
  "s32_sparse_moe_disentanglement":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A4S02","60 fps"),
  "s33_active_vs_total_parameters":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A4S03","60 fps"),
  "s34_per_token_per_layer_routing":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A4S04","60 fps"),
  "s35_router_equations_and_topk":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A4S05","60 fps"),
  "s36_renormalized_convex_aggregation":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A4S06","60 fps"),
  "s37_shared_experts_and_specialization":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A4S07","60 fps"),
  "s38_routing_collapse_question":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A4S08","Question ?"),
  "s39_load_balancing_and_dynamic_gpus":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A4S09","60 fps"),
  "s40_architecture_to_adaptation_bridge":(g,b)=>placeholder(g,b,"CS229-L16 \u00b7 A4S10","60 fps"),
};
export const paintAct4 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
