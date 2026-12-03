import {ease, type Painter} from './drawing';
import {arrivals, staticBatch, iterations} from './scheduling';
import {ragged, projection} from './sequences';
import {reserve, fragmentation} from './memory';
import {fourWords, sharePrefix} from './paging';
import {twoWriters, splitOnWrite} from './copy-on-write';
import {closing} from './closing';

// The shared join borrows the preceding final pose. Clear a completed
// diagram before switching coordinate systems so its labels cannot ghost.
function clearForJoin(paint: Painter): Painter {
  return (g,b) => {
    paint(g,b);
    if(b.remaining>26) return;
    const a=ease((b.remaining-1)/25);
    for(const mark of g.items) mark.a*=a;
  };
}

const scenes: Record<string, Painter> = {
  arrivals_do_not_make_rectangles: arrivals,
  who_waits_for_whom: staticBatch,
  iteration_is_the_boundary: clearForJoin(iterations),
  ragged_sequences_keep_boundaries: ragged,
  seventeen_rows_one_projection: clearForJoin(projection),
  reserve_the_maximum: reserve,
  between_reservations: fragmentation,
  four_words_per_block: fourWords,
  share_the_system_prefix: clearForJoin(sharePrefix),
  two_writers_one_partial_block: twoWriters,
  split_only_on_write: clearForJoin(splitOnWrite),
  closing_end: closing,
};

export const paintAct7: Painter = (g,b) => scenes[b.row.id](g,b);
