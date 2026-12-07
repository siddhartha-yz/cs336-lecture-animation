import {actCuts, actForShot, actPainters, actRows} from './acts';
import {pictureFrames} from './edits.mjs';
import {detectHardSwitches} from './hard-cuts';
import {ORIG_FRAMES} from './orig-frames';
import {Clock, Stage, clamp, ease, mix, type Mark, type Pose} from './stage';
import type {Shot} from './timeline';

type Table = Record<string, Shot>;
const INTRA_DISSOLVE = 18, JOIN = 26, ACT_EDGE = 28;

// Cache by actual act table so editing cues/geometry cannot reuse another table's scan.
type Scan = {cuts: number[]; lastPose?: Pose[]};
const scans = new WeakMap<Table, Map<string, Scan>>();
function raw(row: Shot, f: number, table: Table, bilingual: boolean, act: number): Pose[] {
  const g = new Stage(bilingual);
  const orig = ORIG_FRAMES[row.id];
  if (orig && orig > 1 && row.frames > 1 && orig !== row.frames) {
    const scale = (orig - 1) / (row.frames - 1);
    const scaledCues: Record<string, number> = {};
    for (const [k, v] of Object.entries(row.cues)) {
      scaledCues[k] = k === 'speechEnd' ? orig : v * scale;
    }
    const scaledRow: Shot = {...row, frames: orig, cues: scaledCues};
    return actPainters[act](g, new Clock(scaledRow, f * scale), scaledRow, table) ?? [g.pose];
  }
  return actPainters[act](g, new Clock(row, f), row, table) ?? [g.pose];
}
function scan(row: Shot, table: Table, bilingual: boolean, act: number): Scan {
  let byId = scans.get(table);
  if (!byId) scans.set(table, byId = new Map());
  const key = act + ':' + bilingual + ':' + row.id;
  let hit = byId.get(key);
  if (!hit) {
    // Native workers may receive the main thread's fresh scan in memory, never from cut.json.
    const pre = (row as Shot & {hardSwitches?: number[]}).hardSwitches;
    hit = {cuts: pre ?? detectHardSwitches(row.frames, f => raw(row, f, table, bilingual, act), INTRA_DISSOLVE + 4)};
    byId.set(key, hit);
  }
  return hit;
}
export function getHardSwitchesForScene(row: Shot, table: Table, bilingual: boolean, act: number) {
  return scan(row, table, bilingual, act).cuts;
}
const fade = (poses: Pose[], alpha: number): Pose[] => poses.map(p => ({
  ...p, marks: p.marks.map(m => ({...m, a: m.a * alpha})),
}));

// Join compositor: shared stationary marks persist seamlessly; non-shared marks fade out
// cleanly to a brief velvet-black breath before incoming marks fade in (zero ghost overlap).
function dissolve(before: Pose[], after: Pose[], u: number): Pose[] {
  const outU = clamp(1 - u / 0.48);
  const inU = clamp((u - 0.52) / 0.48);
  const key = (p: Pose, {a, ...mark}: Mark) => JSON.stringify([p.camera, p.iris, mark]);
  const out = fade(before, outU);
  const shared = new Map<string, {mark: Mark; alpha: number}[]>();
  before.forEach((p, i) => p.marks.forEach((m, j) => {
    const k = key(p, m), stack = shared.get(k) ?? [];
    stack.push({mark: out[i].marks[j], alpha: m.a});
    shared.set(k, stack);
  }));
  const incoming = after.map(p => ({...p, marks: p.marks.map(m => {
    const same = shared.get(key(p, m))?.pop();
    if (!same) return {...m, a: m.a * inU};
    same.mark.a = 0;
    return {...m, a: mix(same.alpha, m.a, u)};
  })}));
  return [...out, ...incoming];
}
function scene(row: Shot, f: number, table: Table, bilingual: boolean, act: number): Pose[] {
  const cache = scan(row, table, bilingual, act);
  if (f === row.frames-1 && cache.lastPose) return cache.lastPose;
  let poses = raw(row, f, table, bilingual, act);
  for (const at of cache.cuts) {
    if (at > f) break;
    if (f < at+INTRA_DISSOLVE) {
      poses = dissolve(raw(row, at-1, table, bilingual, act), poses, ease((f-at+1)/INTRA_DISSOLVE));
      break;
    }
  }
  if (f === row.frames-1) cache.lastPose = poses;
  return poses;
}
export function posesFor(row: Shot, frame: number, table?: Table, bilingual=true, act=actForShot[row.id]): Pose[] {
  const t = table ?? actRows[act-1];
  const shot = t[row.id];
  const list = Object.keys(t), i = list.indexOf(row.id), total = pictureFrames(shot);
  const f = Math.max(0, Math.min(total-1, frame));
  let poses = scene(shot, Math.min(f, shot.frames-1), t, bilingual, act);
  if (i > 0 && f < JOIN) {
    const prev = t[list[i-1]];
    poses = dissolve(scene(prev, prev.frames-1, t, bilingual, act), poses, ease((f+1)/JOIN));
  }
  if (shot.kind === 'question' && f >= shot.frames) {
    const timer = new Stage();
    timer.countdown(f, {kind:'prediction', start:shot.frames, frames:shot.holdFrames!}, 831);
    poses = [...poses, timer.pose];
  }
  if (i === 0 && f < ACT_EDGE) return fade(poses, ease((f+1)/ACT_EDGE));
  if (act !== actCuts.length && i === list.length-1 && f >= total-ACT_EDGE)
    return fade(poses, ease((total-f)/ACT_EDGE));
  return poses;
}
