// CS229 L15 Act 2 (s11..s20): Autoregressive Factoring, Embeddings & the Transformer Black Box.
import {Clock, Stage} from '../../stage';
import {scenesA} from './scenes-a';
import {scenesB} from './scenes-b';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  ...scenesA,
  ...scenesB,
};

export const paintAct2 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
