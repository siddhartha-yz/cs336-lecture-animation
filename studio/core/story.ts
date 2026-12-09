import {detectHardSwitches} from './hard-cuts';
import {Clock, Stage, ease, mix, type Mark, type Pose} from './stage';
import {pictureFrames, type Cut, type Shot} from './timeline';

export type Table = Record<string, Shot>;
export type ScenePainter = (g: Stage, b: Clock, row: Shot, table: Table) => Pose[] | void;

const INTRA_DISSOLVE = 18;
const JOIN = 26;
const ACT_EDGE = 28;

type Scan = {cuts: number[]; lastPose?: Pose[]};
const scans = new WeakMap<Table, Map<string, Scan>>();

function raw(painter: ScenePainter, row: Shot, f: number, table: Table, bilingual: boolean): Pose[] {
  const g = new Stage(bilingual);
  return painter(g, new Clock(row, f), row, table) ?? [g.pose];
}

function scan(painter: ScenePainter, row: Shot, table: Table, bilingual: boolean, act: number): Scan {
  let byId = scans.get(table);
  if (!byId) scans.set(table, (byId = new Map()));
  const key = `${act}:${bilingual}:${row.id}`;
  let hit = byId.get(key);
  if (!hit) {
    const pre = (row as Shot & {hardSwitches?: number[]}).hardSwitches;
    hit = {
      cuts: pre ?? detectHardSwitches(row.frames, f => raw(painter, row, f, table, bilingual), INTRA_DISSOLVE + 4),
    };
    byId.set(key, hit);
  }
  return hit;
}

export function getHardSwitchesForScene(
  painter: ScenePainter,
  row: Shot,
  table: Table,
  bilingual: boolean,
  act: number,
): number[] {
  return scan(painter, row, table, bilingual, act).cuts;
}

const fade = (poses: Pose[], alpha: number): Pose[] =>
  poses.map(p => ({...p, marks: p.marks.map(m => ({...m, a: m.a * alpha}))}));

function dissolve(before: Pose[], after: Pose[], u: number): Pose[] {
  const key = (p: Pose, {a, ...mark}: Mark) => JSON.stringify([p.camera, p.iris, mark]);
  const out = fade(before, 1 - u);
  const shared = new Map<string, {mark: Mark; alpha: number}[]>();
  before.forEach((p, i) =>
    p.marks.forEach((m, j) => {
      const k = key(p, m);
      const stack = shared.get(k) ?? [];
      stack.push({mark: out[i].marks[j], alpha: m.a});
      shared.set(k, stack);
    }),
  );
  const incoming = after.map(p => ({
    ...p,
    marks: p.marks.map(m => {
      const same = shared.get(key(p, m))?.pop();
      if (!same) return {...m, a: m.a * u};
      same.mark.a = 0;
      return {...m, a: mix(same.alpha, m.a, u)};
    }),
  }));
  return [...out, ...incoming];
}

function renderScene(painter: ScenePainter, row: Shot, f: number, table: Table, bilingual: boolean, act: number): Pose[] {
  const cache = scan(painter, row, table, bilingual, act);
  if (f === row.frames - 1 && cache.lastPose) return cache.lastPose;
  let poses = raw(painter, row, f, table, bilingual);
  for (const at of cache.cuts) {
    if (at > f) break;
    if (f < at + INTRA_DISSOLVE) {
      poses = dissolve(raw(painter, row, at - 1, table, bilingual), poses, ease((f - at + 1) / INTRA_DISSOLVE));
      break;
    }
  }
  if (f === row.frames - 1) cache.lastPose = poses;
  return poses;
}

export function createStoryRuntime(actCuts: Cut[], actPainters: Record<number, ScenePainter>) {
  const actRows: Table[] = actCuts.map(c => Object.fromEntries(c.scenes.map(s => [s.id, s])));
  const actForShot: Record<string, number> = {};
  actCuts.forEach((c, idx) => {
    for (const s of c.scenes) actForShot[s.id] = idx + 1;
  });

  function posesFor(row: Shot, frame: number, table?: Table, bilingual = true, act = actForShot[row.id]): Pose[] {
    const t = table ?? actRows[act - 1];
    const painter = actPainters[act];
    const shot = t[row.id];
    const list = Object.keys(t);
    const i = list.indexOf(row.id);
    const total = pictureFrames(shot);
    const f = Math.max(0, Math.min(total - 1, frame));
    let poses = renderScene(painter, shot, Math.min(f, shot.frames - 1), t, bilingual, act);
    if (i > 0 && f < JOIN) {
      const prev = t[list[i - 1]];
      poses = dissolve(renderScene(painter, prev, prev.frames - 1, t, bilingual, act), poses, ease((f + 1) / JOIN));
    }
    if (shot.kind === 'question' && f >= shot.frames) {
      const timer = new Stage();
      timer.countdown(f, {kind: 'prediction', start: shot.frames, frames: shot.holdFrames!}, 831);
      poses = [...poses, timer.pose];
    }
    if (i === 0 && f < ACT_EDGE) return fade(poses, ease((f + 1) / ACT_EDGE));
    if (act !== actCuts.length && i === list.length - 1 && f >= total - ACT_EDGE) {
      return fade(poses, ease((total - f) / ACT_EDGE));
    }
    return poses;
  }

  return {actCuts, actRows, actForShot, actPainters, posesFor};
}
