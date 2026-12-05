import type {Clock, Stage} from './kit';
import {compress, pathway, rope, segments} from './vision';
import {muon, schulz} from './optim';
import {blockChoice, hotspot, textRouter} from './routing';
import {dspark, precision, silicon} from './tail';

const scenes: Record<string, (g: Stage, b: Clock) => void> = {
  native_multimodal_dynamic_28px: pathway,
  within_segment_bidirectional_attn: segments,
  three_d_rope_26_26_26_2_eq7: rope,
  spatio_temporal_4x_8x_compression_eq8: compress,
  muon_scaling_and_semantic_boundaries: muon,
  newton_schulz_10_step_small_sv: schulz,
  text_routing_stateful_bias_eq9: textRouter,
  visual_hotspot_routing_question: hotspot,
  block_wise_expert_choice_eq10_reveal: blockChoice,
  qat_1m_fp4_fp8_precision_match: precision,
  dspark_5layer_gradient_decoupled_draft: dspark,
  arch_to_hardware_roofline_bridge: silicon,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
