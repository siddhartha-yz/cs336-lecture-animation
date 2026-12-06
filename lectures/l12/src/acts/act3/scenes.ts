import {Clock, Stage, ease} from './apparatus';
import {examControls, mmluPrompt} from './exams';
import {mmluCeiling, proBench, movingTarget} from './thresholds';
import {googleProof, diamondReview, gpqaBaselines} from './gpqa';
import {trainingOverlap, lastExam, privateExam} from './provenance';
import {gradeLetter} from './grading';

const scenes: Record<string, (g: Stage, b: Clock) => void> = {
  exam_sets_subject: examControls,
  mmlu_few_shot: mmluPrompt,
  mmlu_ceiling: mmluCeiling,
  pro_changes_test: proBench,
  moving_exam_target: movingTarget,
  google_proof_question: googleProof,
  diamond_review: diamondReview,
  gpqa_baselines: gpqaBaselines,
  question_in_training: trainingOverlap,
  last_exam_incentives: lastExam,
  private_exam_snapshot: privateExam,
  grade_a_letter: gradeLetter,
};

export function paintAct3(g: Stage, b: Clock) {
  scenes[b.row.id](g, b);
  // Clear type before the shared 26-frame geometry dissolve samples the last
  // pose. The question remains fully readable through the composited hold.
  const enter = b.row.id === 'exam_sets_subject' ? 1 : ease((b.frame - 15) / 22);
  const exit = b.row.kind === 'question' ? 1 : ease((b.remaining - 1) / 20);
  if (enter * exit < 1) {
    for (const m of g.items) if (m.kind === 'text' || m.kind === 'tex') m.a *= enter*exit;
  }
}
