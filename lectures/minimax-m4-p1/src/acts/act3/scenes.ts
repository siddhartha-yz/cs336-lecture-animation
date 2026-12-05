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
  "native_multimodal_dynamic_28px":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A3S01","60 fps"),
  "within_segment_bidirectional_attn":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A3S02","60 fps"),
  "three_d_rope_26_26_26_2_eq7":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A3S03","60 fps"),
  "spatio_temporal_4x_8x_compression_eq8":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A3S04","60 fps"),
  "muon_scaling_and_semantic_boundaries":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A3S05","60 fps"),
  "newton_schulz_10_step_small_sv":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A3S06","60 fps"),
  "text_routing_stateful_bias_eq9":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A3S07","60 fps"),
  "visual_hotspot_routing_question":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A3S08","Question ?"),
  "block_wise_expert_choice_eq10_reveal":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A3S09","60 fps"),
  "qat_1m_fp4_fp8_precision_match":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A3S10","60 fps"),
  "dspark_5layer_gradient_decoupled_draft":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A3S11","60 fps"),
  "arch_to_hardware_roofline_bridge":(g,b)=>placeholder(g,b,"MINIMAX-M4-P1 \u00b7 A3S12","60 fps"),
};
export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
