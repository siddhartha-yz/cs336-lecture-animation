import {continuation} from './continuation';
import {selection, disclosure, blueprint} from './training';
import {waves, question, balance} from './demonstrations';
import {enron, highlights} from './benchmarks';
import {alpaca, openAssistant, nemotron} from './openData';
import type {Clock, Stage, Painter} from './drawing';

const scenes: Record<string, Painter> = {
  continuation_is_not_control: continuation,
  capability_and_selection: selection,
  what_labs_disclose: disclosure,
  demonstrate_then_compare: blueprint,
  three_sources_of_pairs: waves,
  must_every_answer_be_right: question,
  what_bad_pairs_teach: balance,
  enron_subject_at_the_end: enron,
  highlights_inherit_the_dataset: highlights,
  alpaca_teacher_and_base: alpaca,
  openassistant_counts_trees: openAssistant,
  nemotron_tool_beside_text: nemotron,
};

export function paintAct1(g: Stage, clock: Clock) {
  scenes[clock.row.id](g, clock);
}
