// Studio and exports cut the same inclusive shot range. Offsets inside each
// shot never change when the review starts at frame zero.
export function selectEdit(cut,edition){
  if(!edition)return cut;
  const range=cut.edits?.[edition];
  if(!range)throw Error('Unknown edit: '+edition);
  const first=cut.scenes.findIndex(s=>s.id===range[0]),last=cut.scenes.findIndex(s=>s.id===range[1]);
  if(first<0||last<first)throw Error('Incomplete edit: '+edition);
  return {...cut,audioTag:'l01-'+edition,scenes:cut.scenes.slice(first,last+1)};
}
