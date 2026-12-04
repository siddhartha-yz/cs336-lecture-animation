import type {Shot} from '../../timeline';
import {Clock, Stage, ease, type Painter} from './canvas';
import {rebuild, projection, warmup, batches} from './ablation';
import {simulation, mystery, recover, refitted} from './replication';
import {serving, history, isoflops, closing} from './deployment';

const painters: Record<string, Painter> = {
  rebuild_the_kaplan_result: rebuild,
  count_the_output_projection: projection,
  warmup_spends_the_run: warmup,
  one_batch_does_not_fit_all: batches,
  simulate_without_training: simulation,
  test_the_fit_without_new_runs: mystery,
  recover_points_from_ink: recover,
  a_fit_that_stopped_early: refitted,
  who_pays_for_inference: serving,
  three_spoken_two_counted: history,
  isoflops_beyond_chinchilla: isoflops,
  closing_end: closing,
};

export function paintAct7(g: Stage, b: Clock, row: Shot) {
  painters[row.id](g,b);
  // The compositor carries geometry across the join. Bring the incoming lettering
  // up on the first spoken word, after the outgoing instruments recede.
  const enter = ease((b.frame-row.cues.open)/12);
  const exit = row.holdFrames ? 1 : ease((b.remaining-1)/22);
  const ink = enter*exit;
  if (ink===1) return;
  for (const mark of g.items) if (mark.kind === 'text') mark.a *= ink;
}
