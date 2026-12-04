import {Clock, Stage} from '../../stage';
import {bard, cost, criteria, workforce} from './annotation';
import {imitate, optimize, pointMass, question} from './distributions';
import {type Painter} from './drawing';
import {balance, ranking, sample, writers} from './judgment';

const scenes: Record<string, Painter> = {
  imitate_a_distribution: imitate,
  optimize_an_outcome: optimize,
  is_one_answer_enough: question,
  a_point_mass_can_win: pointMass,
  writers_prefer_another_summary: writers,
  verification_and_generation: balance,
  sample_at_temperature_one: sample,
  ranking_becomes_a_score: ranking,
  helpful_truthful_harmless: criteria,
  bard_uses_a_scale: bard,
  who_does_the_work: workforce,
  the_cost_of_checking: cost,
};

export function paintAct4(g: Stage, b: Clock) {
  scenes[b.row.id](g,b);
}
