const SCALE = [0, 2, 4, 7, 9]

/** Playback rate for the nth note of a row that climbs. All of them fit every place. */
export const noteUp = (step: number) => 2 ** (Math.floor(step / SCALE.length) + SCALE[step % SCALE.length]! / 12)
