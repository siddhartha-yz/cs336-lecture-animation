import {Clock, Stage} from '../../stage';
import {scenesA} from './scenes-a';
import {scenesB} from './scenes-b';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  ...scenesA,
  ...scenesB,
};

export const paintAct6 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
