import { creak, ding, growl, gurgle, howl, hum, moo, sigh, throb, yawn } from '../kinds.ts'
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

// It would never raise its voice
const axolullaby: Voice = {
  pitch: 92, wave: 'triangle', throat: 460, under: ['sine', -12, 0.7], dull: 1900, bottom: 34, breath: 0.12, room: 0.6, pace: 0.7, loud: 1,
  sounds: {
    o: hum({ length: 0.6, glide: [-1, 0, 0], mouth: [0.7, 0.8, 0.6], wobble: [4.4, 0.3] }), a: howl({ length: 1, glide: [-5, 0, 0, -7], breath: 0.2, loud: 1.2 }),
    y: yawn({ length: 1.2, glide: [0, 9, -7], breath: 0.4 }), h: sigh({ length: 0.7, glide: [2, -7] }), s: hum({ length: 0.5, wave: 'air', glide: [0], mouth: [3.4, 3.8, 3], breath: 0, wobble: undefined, loud: 0.5 }),
    b: gurgle({ length: 0.35, glide: [7, 12, 3], loud: 0.6 }), l: ding({ length: 0.6, glide: [31], wave: { ratio: 2.76, index: 0.7 }, loud: 0.35 }),
  },
  idle: ['o o+5 o+7 o+2~', 'l b - h,', 'y~ o-5,'],
  happy: "o+5 o+7/l o+12~'",
  curious: 'b o+2 o+8~',
  sleepy: 'y~ h-3~,',
  attack: "h' a+5'",
  skill: "o+7/l a+10~'",
  hurt: "b' o+6' o+5~",
  faint: 'o+7 o+5 o+2 o~,',
  grow: "o o+5/l a+7' a+12~'",
}

// None of them has a second voice, nobody is ever that close to them
export const SLEEPERS: Family[] = [{ forms: { harrowhull } }, { forms: { axolullaby } }]
