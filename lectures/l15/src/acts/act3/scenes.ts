import type {ActPainter} from '../index';
import type {Painter} from './drawing';
import {deployment, rates, wildchat, ledger} from './safety';
import {harmfulness, supervision, mixture} from './evidence';
import {maskQuestion, predictBoth} from './tokens';
import {lateQuality, branches, feedback} from './schedule';

const scenes: Record<string, Painter> = {
  kill_a_python_process: deployment,
  two_error_rates: rates,
  wildchat_from_use_to_supervision: wildchat,
  tulu_safety_rows: ledger,
  five_hundred_changes_behavior: harmfulness,
  what_was_already_there: supervision,
  minicpm_changes_the_mix: mixture,
  mask_the_user_question: maskQuestion,
  predict_both_sides: predictBoth,
  why_quality_arrives_late: lateQuality,
  ten_tails_one_prefix: branches,
  ablations_inform_the_front: feedback,
};

export const paintAct3: ActPainter = (stage, clock, row) => {
  scenes[row.id](stage, clock);
};
