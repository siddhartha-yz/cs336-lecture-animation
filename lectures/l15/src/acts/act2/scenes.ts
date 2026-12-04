import type {Shot} from '../../timeline';
import type {Clock, Stage} from '../../stage';
import type {Painter} from './drawing';
import {tone, ballots, ranking} from './preferences';
import {reference, lessons, paradox, knowledge} from './citations';
import {colon, longTail, reward, calibration} from './decoding';
import {likelihood} from './likelihood';

const shots: Record<string, Painter> = {
  who_sets_the_tone: tone,
  bullets_attract_preferences: ballots,
  flan_and_oasst_switch_rank: ranking,
  monopsony_reference: reference,
  one_citation_two_lessons: lessons,
  correct_example_wrong_lesson: paradox,
  unknown_facts_generalize_badly: knowledge,
  the_colon_commits: colon,
  tail_knowledge_has_no_cutoff: longTail,
  reward_can_read_a_signal: reward,
  calibration_requires_information: calibration,
  likelihood_penalizes_alternatives: likelihood,
};

export function paintAct2(g: Stage, b: Clock, row: Shot) {
  shots[row.id](g,b);
}
