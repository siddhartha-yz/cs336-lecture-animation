import {Clock, Stage, type Pose} from '../../stage';
import type {Shot} from '../../timeline';
import type {Painter} from './ink';
import {oneShot, recipe, chinchilla, forecast} from './scaling';
import {evaluation, rawWeb, refinery, curriculum} from './corpus';
import {supervision, feedback, systems, synthesis} from './alignment';

const painters: Record<string, Painter> = {
  scaling_one_shot_problem: oneShot,
  scaling_recipe_hp_transfer: recipe,
  chinchilla_20x_and_overtraining: chinchilla,
  marin_preregistered_forecast: forecast,
  data_perplexity_vs_benchmarks: evaluation,
  data_raw_web_reality: rawWeb,
  data_five_stage_pipeline: refinery,
  data_pre_mid_post_stages: curriculum,
  alignment_sft_to_weak_supervision: supervision,
  alignment_verifiers_ppo_dpo_grpo: feedback,
  alignment_rl_systems_challenge: systems,
  efficiency_grand_synthesis: synthesis,
};

export function paintAct3(g: Stage, b: Clock, row: Shot, _table: Record<string, Shot>): Pose[] | null {
  const draw=painters[row.id];
  if (!draw) return null;
  draw(g,b);
  return [g.pose];
}
