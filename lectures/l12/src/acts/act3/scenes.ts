import {type Painter, ease} from './marks';
import {examSetter, fewShot, ceiling} from './mmlu';
import {proTest, movingTarget} from './pro';
import {googleProof, diamondReview, baselines} from './gpqa';
import {upstream, lastExam, privateHoldout} from './sources-and-hle';
import {gradeLetter} from './grading';

const scenes: Record<string, Painter> = {
  exam_sets_subject: examSetter,
  mmlu_few_shot: fewShot,
  mmlu_ceiling: ceiling,
  pro_changes_test: proTest,
  moving_exam_target: movingTarget,
  google_proof_question: googleProof,
  diamond_review: diamondReview,
  gpqa_baselines: baselines,
  question_in_training: upstream,
  last_exam_incentives: lastExam,
  private_exam_snapshot: privateHoldout,
  grade_a_letter: gradeLetter,
};

// The shared join holds the preceding drawing for 26 frames. Keep lettering on
// carried objects registered, and clear different inscriptions before replacing them.
const reading = ['GPQA','Q','Writer','Expert validator','Nonexpert','Diamond','Search access'];
const later = ['Later leaderboard','≈ 94%'];
const carriedIn: Record<string, readonly string[]> = {
  mmlu_few_shot: ['High school mathematics','U.S. history','Law','Morality'],
  google_proof_question: ['GPQA','Q'],
  diamond_review: reading,
  question_in_training: later,
};
const carriedOut: Record<string, readonly string[]> = {
  exam_sets_subject: carriedIn.mmlu_few_shot,
  moving_exam_target: carriedIn.google_proof_question,
  gpqa_baselines: later,
};

export const paintAct3: Painter = (g, b) => {
  const id = b.row.id;
  scenes[id](g, b);
  const incoming = id === 'exam_sets_subject' ? 1 : ease((b.frame-25)/18);
  const outgoing = b.row.kind === 'question' || id === 'grade_a_letter' ? 1 : ease((b.remaining-1)/18);
  if (incoming === 1 && outgoing === 1) return;
  for (const m of g.items) {
    if (m.kind !== 'text') continue;
    if (!carriedIn[id]?.includes(m.value)) {
      m.a *= incoming;
      if (/\p{Script=Han}/u.test(m.value)) m.rise *= incoming;
    }
    if (!carriedOut[id]?.includes(m.value)) m.a *= outgoing;
  }
};
