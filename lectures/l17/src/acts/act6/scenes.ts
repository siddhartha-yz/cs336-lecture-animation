import type {Clock, Stage} from '../../stage';
import type {Painter} from './drawing';
import {reader, rotary, timestamps, loss} from './sequence';
import {residual, curriculum, reasoning} from './training';
import {question, target, loading} from './decoder';
import {alignment, parameters} from './scale';

const scenes: Record<string, Painter> = {
  a_longer_reader: reader,
  share_rotary_frequencies: rotary,
  write_seconds_into_the_sequence: timestamps,
  how_much_should_a_video_count: loss,
  enter_the_residual_stream: residual,
  grow_the_window_in_stages: curriculum,
  after_the_long_context_run: reasoning,
  who_selects_the_output_medium: question,
  what_the_target_actually_is: target,
  loading_video_is_work: loading,
  align_to_a_reader_that_exists: alignment,
  million_is_not_billion: parameters,
};

export function paintAct6(g: Stage, b: Clock) {
  scenes[b.row.id](g,b);
}
