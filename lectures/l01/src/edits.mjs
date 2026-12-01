// Studio and exports cut the same inclusive shot range. Offsets inside each
// shot never change when the review starts at frame zero.
export function selectEdit(cut,edition){
  if(!edition)return cut;
  const range=cut.edits?.[edition];
  if(!range)throw Error('Unknown edit: '+edition);
  const first=cut.scenes.findIndex(s=>s.id===range[0]),last=cut.scenes.findIndex(s=>s.id===range[1]);
  if(first<0||last<first)throw Error('Incomplete edit: '+edition);
  return {...cut,audioTag:edition==='full'?cut.audioTag:'l01-'+edition,scenes:cut.scenes.slice(first,last+1)};
}

// The voice manifest ends at frames; an editorial freeze extends only the picture.
export const pictureFrames = shot => shot.frames + (shot.holdFrames ?? 0);
export const editFrames = cut => cut.scenes.reduce((n, shot) => n + pictureFrames(shot), 0);
export const historical = edition => edition === 'act1' || edition === 'act2-3';
