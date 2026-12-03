import {ease} from '../../stage';
import {cybenchEvidence, solvedBenchmark} from './competitions';
import {kaggleSubmission, planAndDelegate} from './experiment';
import type {Painter} from './geometry';
import {memoryAndSystem} from './memory';
import {fromTextToAction, repairWithoutRegression, repositoryAndIssue, verifiedTimeSeries} from './repository';
import {sameModelQuestion, scaffoldChangesResult, terminalEnvironment} from './terminal';

const scenes: Record<string, Painter> = {
  from_text_to_action: fromTextToAction,
  repository_and_issue: repositoryAndIssue,
  repair_without_regression: repairWithoutRegression,
  verified_time_series: verifiedTimeSeries,
  terminal_environment: terminalEnvironment,
  same_model_question: sameModelQuestion,
  scaffold_changes_result: scaffoldChangesResult,
  cybench_evidence: cybenchEvidence,
  solved_benchmark: solvedBenchmark,
  kaggle_submission: kaggleSubmission,
  plan_and_delegate: planAndDelegate,
  memory_and_system: memoryAndSystem,
};

export const paintAct5: Painter = (g, b) => {
  const scene = scenes[b.row.id];
  scene(g, b);
  const enter = scene === scaffoldChangesResult ? 1 :
    scene === fromTextToAction ? ease(b.frame / 24) : ease((b.frame - 24) / 24);
  const leave = scene === sameModelQuestion ? 1 : ease((b.remaining - 1) / 22);
  if (enter * leave === 1) return;
  for (const mark of g.items) {
    if (mark.kind !== 'text') continue;
    const setLabel = mark.value.includes('CyBench') || mark.value === '夺旗竞赛' || mark.value === '40';
    const benchLabel = ['Read data', 'Train', 'Submit', 'Kaggle'].includes(mark.value);
    const carryIn = (scene === solvedBenchmark && setLabel) || (scene === planAndDelegate && benchLabel);
    const carryOut = (scene === cybenchEvidence && setLabel) || (scene === kaggleSubmission && benchLabel);
    mark.a *= (carryIn ? 1 : enter) * (carryOut ? 1 : leave);
    if (!carryIn) mark.rise *= enter;
  }
};
