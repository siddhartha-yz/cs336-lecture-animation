import {type Painter, ease} from './ink';
import {manyQueries, endpoints} from './heads';
import {fortyHeads, recoveredBytes} from './capacity';
import {latentHeads, whereToSqueeze} from './latent';
import {previousLayer} from './layers';
import {slidingWindow, masksAndLayers} from './windows';
import {windowQuestion, needleAndState} from './history';
import {compressSelect} from './selection';

const scenes: Record<string, Painter> = {
  many_queries_fewer_memories: manyQueries,
  endpoints_of_grouping: endpoints,
  forty_heads_eight_groups: fortyHeads,
  spend_the_recovered_bytes: recoveredBytes,
  a_latent_instead_of_full_heads: latentHeads,
  where_to_squeeze: whereToSqueeze,
  borrow_a_previous_layer: previousLayer,
  a_window_moves_with_the_token: slidingWindow,
  holes_windows_and_global_layers: masksAndLayers,
  window_or_summary: windowQuestion,
  the_needle_and_the_state: needleAndState,
  compress_then_select: compressSelect,
};

export const paintAct5: Painter = (g, b) => {
  scenes[b.row.id](g, b);
  // Let the apparatus carry across shared joins; retire type before the next
  // labels enter. The held question and its answer open on the same two tracks.
  const incoming = b.row.id === 'the_needle_and_the_state' ? 1 : ease((b.frame - 19) / 24);
  const outgoing = b.row.kind === 'question' ? 1 : ease((b.remaining - 1) / 26);
  for (const mark of g.items) {
    if (mark.kind === 'text') {
      mark.a *= incoming * outgoing;
      if (mark.role === 'anchor') mark.rise *= incoming;
    }
  }
};
