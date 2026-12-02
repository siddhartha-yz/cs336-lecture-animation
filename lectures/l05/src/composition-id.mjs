// L05 intake IDs stay unchanged in the clock; Studio and both renderers use these registration IDs.
export const compositionId = (shotId) => shotId.replaceAll('_', '-');
export const fullActId = (actNo) => `FullAct${actNo}`;
