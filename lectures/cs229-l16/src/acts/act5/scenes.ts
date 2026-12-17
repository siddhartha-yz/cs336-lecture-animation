// CS229-L16 Act 5 · In-Context Learning & Zero-Shot Prompting (s41..s50).
import {Clock, Stage} from '../../stage';
import {
  s41DownstreamAdaptation,
  s42InContextConcatenation,
  s43MysteryTildeAddition,
  s44OpaqueAbcTriage,
  s45StructuredJsonDemos,
} from './part1';
import {
  s46TeachingBySubtleExamples,
  s47IclWithoutGradientsQuestion,
  s48FrozenWeightsBiomedicalLimit,
  s49ZeroShotAndGpt3Shift,
  s50EmergenceDistillationSegue,
} from './part2';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  s41_downstream_adaptation_problem: s41DownstreamAdaptation,
  s42_in_context_concatenation: s42InContextConcatenation,
  s43_mystery_tilde_addition_example: s43MysteryTildeAddition,
  s44_opaque_abc_to_support_triage: s44OpaqueAbcTriage,
  s45_structured_json_demonstrations: s45StructuredJsonDemos,
  s46_teaching_by_subtle_examples: s46TeachingBySubtleExamples,
  s47_icl_without_gradients_question: s47IclWithoutGradientsQuestion,
  s48_frozen_weights_and_biomedical_limit: s48FrozenWeightsBiomedicalLimit,
  s49_zero_shot_prompting_and_gpt3_shift: s49ZeroShotAndGpt3Shift,
  s50_emergence_distillation_segue: s50EmergenceDistillationSegue,
};

export const paintAct5 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
