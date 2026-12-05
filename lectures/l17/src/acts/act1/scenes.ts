import {squareCrop} from './crop';
import type {Clock, Pose, Stage} from '../../stage';
import {correspondence, retrieval} from './matrix';
import {pairOrigins, symmetricLoss} from './objective';
import {omniHub, pixelMicroscope, railway} from './opening';
import {imageOnlyQuestion, whyTwoDogsDiffer} from './supervision';
import {pairedWeb, tokenizerTracks} from './tokenization';

type Scene = (g: Stage, b: Clock) => Pose[] | void;
const scenes: Record<string, Scene> = {
  one_lecture_left: railway,
  both_directions_of_omni: omniHub,
  a_pixel_alone: pixelMicroscope,
  what_replaces_bpe: tokenizerTracks,
  web_pairs_instead_of_labels: pairedWeb,
  a_batch_with_correspondence: correspondence,
  read_rows_then_columns: retrieval,
  symmetric_contrastive_loss: symmetricLoss,
  where_did_the_pairs_come_from: pairOrigins,
  the_cost_of_a_square: squareCrop,
  can_the_image_supervise_itself: imageOnlyQuestion,
  two_different_dogs: whyTwoDogsDiffer,
};

export const paintAct1: Scene = (g, b) => scenes[b.row.id](g, b);
