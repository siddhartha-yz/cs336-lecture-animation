// Act 3 · Continuous-Time View of Reverse Diffusion & Anderson's Theorem (s21–s30)
// True 3B1B v4 Gold Standard · 100% pure English canvas · Zero CJK · Zero camera jitter.
import {Clock, Stage} from '../../stage';
import {scenesPartA} from './scenes-a';
import {scenesPartB} from './scenes-b';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  ...scenesPartA,
  ...scenesPartB,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
