const SCALE = [0, 2, 4, 7, 9]

/** Playback rate for the nth note of a row that climbs, or falls below 0. All of them fit every place. */
export const noteUp = (step: number) => {
  const octave = Math.floor(step / SCALE.length)
  return 2 ** (octave + SCALE[step - octave * SCALE.length]! / 12)
}
