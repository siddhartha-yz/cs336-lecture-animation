// CS229 L14 Act 3 Dispatcher (s21..s30 · SimCLR, InfoNCE Loss & Mathematical Proof)
import {Clock, Stage} from '../../stage';
import {paintS21, paintS22, paintS23, paintS24, paintS25} from './scenes_part1';
import {paintS26, paintS27, paintS28, paintS29, paintS30} from './scenes_part2';

type Draw = (g: Stage, b: Clock) => void;

const scenes: Record<string, Draw> = {
  s21: paintS21,
  s22: paintS22,
  s23: paintS23,
  s24: paintS24,
  s25: paintS25,
  s26: paintS26,
  s27: paintS27,
  s28: paintS28,
  s29: paintS29,
  s30: paintS30,
};

export const paintAct3 = (g: Stage, b: Clock) => scenes[b.row.id](g, b);
