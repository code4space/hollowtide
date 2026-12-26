import { creak, growl, gurgle, moo, sigh, throb, yawn } from '../kinds.ts'
import type { Family, Voice } from '../voice.ts'

// Nobody sleeps through this one
const harrowhull: Voice = {
  pitch: 58, wave: 'saw', throat: 380, under: ['square', -12, 0.5], dull: 2600, bottom: 34, room: 0.4, pace: 0.62, bits: 7, loud: 2,
  sounds: {
    g: growl({ length: 0.7, glide: [-3, 2, 1, -5], flutter: [19, 0.8, 0.3] }), m: moo({ length: 0.9, glide: [-7, 0, 2, -6], breath: 0.25 }),
    c: creak({ length: 0.45, glide: [12, 17, 10], wave: 'pulse', flutter: [21, 0.95, 0.4], loud: 0.5 }), t: throb({ length: 0.22 }), b: gurgle({ length: 0.5, glide: [5, 9, 0] }),
    y: yawn({ length: 1 }), s: sigh({ length: 0.8, glide: [2, -6] }),
  },
  idle: ['g/c', 't t - m,', 'b - s,'],
  happy: 'g+3 g+5/c m+7',
  curious: 'c - g+5~',
  sleepy: 'y - s~',
  attack: "t' g+4'/c",
  skill: "c/m g+3' m+7~'",
  hurt: "c+4' g+8;'",
  faint: 'm+4~ s,',
  grow: "g g+4 m+9~'",
}

// None of them has a second voice, nobody is ever that close to them
export const SLEEPERS: Family[] = [{ forms: { harrowhull } }]
