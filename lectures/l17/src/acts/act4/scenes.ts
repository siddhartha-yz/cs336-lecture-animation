import {hookQuestion, regimes, upgrades} from './architecture';
import {imageBudgets, tiling, twoScales} from './resolution';
import {sampledFilm, taskMixture, trainingSchedule} from './training';
import {chartTransfer, screenshotSequence, trackPlayer} from './transfer';
import type {Painter} from './objects';

const scenes:Record<string,Painter>={
  one_picture_is_not_a_video: regimes,
  upgrade_the_parts: upgrades,
  what_happens_to_the_hook: hookQuestion,
  read_the_page_in_pieces: tiling,
  whole_page_and_local_detail: twoScales,
  different_budgets_for_images: imageBudgets,
  thirty_two_sampled_frames: sampledFilm,
  teach_the_tasks_you_want: taskMixture,
  knowledge_before_instructions: trainingSchedule,
  one_chart_becomes_two_images: chartTransfer,
  screenshots_as_a_sequence: screenshotSequence,
  follow_the_circled_player: trackPlayer,
};

export const paintAct4:Painter=(g,b)=>scenes[b.row.id](g,b);
