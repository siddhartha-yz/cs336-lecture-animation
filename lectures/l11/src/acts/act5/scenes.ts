import type {Shot} from '../../timeline';
import {Clock, ease, Stage} from './chalk';
import {speedrun, baseline, decay} from './benchmarks';
import {compute, ratioPlane, ratiosHeld} from './scale';
import {delphi} from './delphi';
import {momentum, normalizeQuestion, polar} from './matrix';
import {kimi, feasibility} from './frontier';

const painters: Record<string, (g: Stage, b: Clock) => void> = {
  the_speedrun_advantage: speedrun,
  tune_the_baseline: baseline,
  decay_is_not_interchangeable: decay,
  follow_compute_up: compute,
  another_axis_of_scale: ratioPlane,
  ratio_check_did_not_reverse: ratiosHeld,
  marin_publishes_the_miss: delphi,
  momentum_is_a_matrix: momentum,
  which_directions_to_normalize: normalizeQuestion,
  flatten_the_spectrum: polar,
  kimi_trains_with_muon: kimi,
  feasibility_is_not_a_race: feasibility,
};

export function paintAct5(g: Stage, b: Clock, row: Shot) {
  painters[row.id](g,b);
  // Withdraw outgoing lettering before the shared 26-frame object dissolve. The held
  // question retains its whole pose; the next shot picks up the same spectrum in place.
  if (row.kind !== 'question' && b.remaining < 21) {
    const alpha = ease((b.remaining-1)/20);
    for (const mark of g.items) if (mark.kind === 'text') mark.a *= alpha;
  }
}
