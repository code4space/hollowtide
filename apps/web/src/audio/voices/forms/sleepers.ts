import { crackle, creak, growl, gurgle, hoot, howl, hum, moo, sigh, throb, whoosh, yawn, zap } from '../kinds.ts'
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

// Three short, one long. It has been waiting for an answer since before there was a school
const tempesteel: Voice = {
  pitch: 74, wave: 'pulse', throat: 640, under: ['sine', -12, 0.8], dull: 4200, bottom: 34, room: 0.5, pace: 0.8, grit: 0.25, loud: 2,
  sounds: {
    o: hoot({ length: 0.12, glide: [0, 0], breath: 0.1 }), h: howl({ length: 1.1, glide: [-5, 3, 0, 5, -7], wobble: [4, 0.8], breath: 0.3 }), u: hum({ length: 0.9, wobble: [7, 0.5] }),
    w: whoosh({ length: 0.7, loud: 0.9 }), z: zap({ length: 0.14, loud: 0.7 }), k: crackle({ length: 0.4, loud: 0.6 }), y: yawn({ length: 1.1, glide: [5, -2, -9] }),
  },
  idle: ['o o o u', 'w/u,', 'k - o o o u,'],
  happy: "o+5 o+5 o+5 h+7",
  curious: 'o+7 o+7 o+7 u+12~',
  sleepy: 'y/w, - u-5~',
  attack: "z' h+5'/w",
  skill: "w/u h+7~'/k",
  hurt: "z+7' h+9;'/k",
  faint: 'o+3 o o-4 u-9,',
  grow: "w u+3 h+10~'/w",
}

// None of them has a second voice, nobody is ever that close to them
export const SLEEPERS: Family[] = [{ forms: { harrowhull, tempesteel } }]
