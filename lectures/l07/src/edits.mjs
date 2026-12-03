// A raw signed cut always plays at its voice length. Only a study playback
// view enables the declared post-question holds; it never edits the signed rows.
export function forPlayback(cut, withHolds = false) {
  return {...cut,scenes:cut.scenes.map(s=>s.holdFrames?{...s,withHolds}:s)};
}
export const postRollFrames = s => s.withHolds ? (s.holdFrames ?? 0) : 0;
export const pictureFrames = s => s.frames + postRollFrames(s);
export const editFrames = cut => cut.scenes.reduce((n, s) => n + pictureFrames(s), 0);
