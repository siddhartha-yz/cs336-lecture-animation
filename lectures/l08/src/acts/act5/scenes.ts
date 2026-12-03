import {type Painter, ease} from './marks';
import {ring, sequence} from './context';
import {mask} from './mask';
import {matrix, placement} from './experts';
import {exchange, forwarding} from './network';
import {folding, question} from './folding';
import {shared} from './shared';
import {bridge, recap} from './toolbox';

const scenes: Record<string, Painter> = {
  sp_vs_cp_naming_clarification: sequence,
  ring_attention_kv_circulation: ring,
  striped_zigzag_causal_load_balance: mask,
  expert_parallelism_moe_foundation: placement,
  why_megatron_prefers_ep_over_tp: matrix,
  ep_all_to_all_latency_bottleneck: exchange,
  deepep_undocumented_ptx_and_hybridep: forwarding,
  asymmetric_moe_attention_conflict_question: question,
  decoupled_parallel_folding_reveal: folding,
  shared_expert_local_overlap_trick: shared,
  complete_five_axis_toolbox_recap: recap,
  act5_bridge_to_4d_playbook: bridge,
};

export const paintAct5: Painter = (g, b) => {
  const paint = scenes[b.row.id];
  paint(g, b);
  // The cutaway and the five diagrams carry into their next shot, labels
  // included. At the other joins, clear the old lettering before typesetting
  // another label at the same position in the shared 26-frame dissolve.
  const incoming = paint === sequence || paint === folding || paint === bridge ? 1 : ease((b.frame - 17) / 20);
  const outgoing = paint === question || paint === recap || paint === bridge ? 1 : ease((b.remaining - 1) / 17);
  if (incoming * outgoing === 1) return;
  for (const m of g.items) {
    if (m.kind === 'text') {
      m.a *= incoming * outgoing;
      if (m.role === 'anchor') m.rise *= incoming;
    }
  }
};
