// CS229 L15 · Act 1 Dispatcher (s01..s10) — True 3B1B v4 Gold Standard
import {Clock, Stage} from '../../stage';
import {part1Scenes, type SceneDraw} from './part1';
import {part2Scenes} from './part2';

const scenes: Record<string, SceneDraw> = {
  ...part1Scenes,
  ...part2Scenes,
};

export const paintAct1 = (g: Stage, b: Clock): void => {
  const draw = scenes[b.row.id];
  if (!draw) throw Error(`Act 1: unknown scene ${b.row.id}`);
  draw(g, b);
};
