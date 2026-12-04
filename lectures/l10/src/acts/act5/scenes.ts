import {Clock, Stage, ease} from './geometry';
import {manyQueries, endpoints} from './grouping';
import {fortyHeads, recoveredBytes} from './bandwidth';
import {latentHeads, whereToSqueeze, borrowLayer} from './projections';
import {movingWindow, hybridLayers} from './windows';
import {windowQuestion, needleAndState} from './retrieval';
import {compressSelect} from './selection';

type Carry=ReadonlyArray<readonly [number,number]>;
const scenes:Record<string,(g:Stage,b:Clock)=>Carry|void>={
  many_queries_fewer_memories:manyQueries,
  endpoints_of_grouping:endpoints,
  forty_heads_eight_groups:fortyHeads,
  spend_the_recovered_bytes:recoveredBytes,
  a_latent_instead_of_full_heads:latentHeads,
  where_to_squeeze:whereToSqueeze,
  borrow_a_previous_layer:borrowLayer,
  a_window_moves_with_the_token:movingWindow,
  holes_windows_and_global_layers:hybridLayers,
  window_or_summary:windowQuestion,
  the_needle_and_the_state:needleAndState,
  compress_then_select:compressSelect,
};

export function paintAct5(g:Stage,b:Clock){
  const carry=scenes[b.row.id](g,b);
  // The shared compositor borrows the previous final pose for the first 26
  // frames. Keep physical objects registered between the paired comparisons.
  // Retire lettering before unrelated machines occupy its reading lane.
  const question=b.row.kind==='question', last=b.row.id==='compress_then_select';
  if(question||last||b.remaining>25)return;
  const a=ease((b.remaining-1)/24);
  for(const [i,mark] of g.items.entries())
    if(!carry?.some(([first,end])=>i>=first&&i<end))mark.a*=a;
}
