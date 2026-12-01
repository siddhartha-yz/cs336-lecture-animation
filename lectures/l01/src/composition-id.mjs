// Intake IDs use underscores; Remotion accepts hyphens in registration IDs.
export const compositionId = (shotId) => shotId.replaceAll('_', '-');
