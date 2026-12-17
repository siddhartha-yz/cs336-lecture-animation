// The voice manifest ends at frames; an editorial freeze extends only the picture.
export const pictureFrames = shot => shot.frames + (shot.holdFrames ?? 0);
export const editFrames = cut => cut.scenes.reduce((n, shot) => n + pictureFrames(shot), 0);
