import { creak, ding, growl, gurgle, knock, moo, sigh, throb, yawn } from '../kinds.ts'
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

// Older than its clock, and tired of it. It ticks between two words
const horologgerhead: Voice = {
  pitch: 50, wave: 'saw', throat: 390, under: ['triangle', 0.08, 0.4], dull: 2600, bottom: 34, room: 0.5, pace: 0.5, bits: 7, loud: 2,
  sounds: {
    m: moo({ length: 1, glide: [-5, 0, 1, -7], breath: 0.35, wobble: [3.4, 0.35] }), s: sigh({ length: 0.9, glide: [4, -8] }), y: yawn({ length: 1.1, glide: [0, 5, -9] }),
    g: growl({ length: 0.7, glide: [-2, 1, 0, -6], flutter: [13, 0.7, 0.3] }), c: creak({ length: 0.5, glide: [9, 14, 8], flutter: [15, 0.95, 0.4], loud: 0.5 }),
    t: knock({ length: 0.05, glide: [31, 29], loud: 0.6 }), b: ding({ length: 0.9, glide: [24], loud: 0.45 }),
  },
  idle: ['t t+3 - s,', 'm,/c', 't - t+3 - t'],
  happy: 'm+4 b+7',
  curious: 't m+5~',
  sleepy: 'y - s~',
  attack: "c/g m+2'",
  skill: "b/m m+5~'",
  hurt: "c+5/g+8' c;",
  faint: 's+3~ t - t+3, - t,',
  grow: "g m+4 m+9~'/b",
}

// None of them has a second voice, nobody is ever that close to them
export const SLEEPERS: Family[] = [{ forms: { harrowhull, horologgerhead } }]
