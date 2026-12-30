import { bubble, crackle, creak, ding, growl, gurgle, hoot, howl, hum, knock, moo, puff, sigh, throb, whoosh, yawn, zap } from '../kinds.ts'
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

// Mostly it says nothing, and that is the trouble
const fugurnace: Voice = {
  pitch: 66, wave: 'pulse', throat: 720, under: ['sine', -12, 0.6], dull: 3400, bottom: 34, room: 0.35, pace: 0.7, loud: 2,
  sounds: {
    w: whoosh({ length: 0.55 }), h: hum({ length: 0.7, glide: [0, 2, 5], wobble: [9, 0.8], mouth: [0.5, 1.1] }),
    f: moo({ length: 0.45, glide: [3, 0, -7], flutter: [31, 0.95, 0.5], breath: 0.4 }), p: bubble({ length: 0.12, glide: [-12, 7] }),
    o: moo({ length: 0.7, glide: [-5, 4, 2, -9], mouth: [0.3, 1.7, 1.5, 0.3], breath: 0.3 }), d: ding({ length: 0.5 }), t: throb({ length: 0.2 }),
    s: sigh({ length: 1, glide: [5, -9], breath: 0.8 }), u: puff({ length: 0.12 }), y: yawn({ length: 0.9 }),
  },
  idle: ['w h+3', 'p - p+4 h,', 't h+5/d+36, u'],
  happy: 'h+7 p+12 p+16 p+19',
  curious: 'u - h+9~',
  sleepy: 'y - s~',
  attack: "w o+4'",
  skill: "w h+2 h+7' f+5'",
  hurt: "f+7' p+14",
  faint: 'h-5~ u - u,',
  grow: "w h h+5 o+9~'",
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
export const SLEEPERS: Family[] = [{ forms: { harrowhull } }, { forms: { axolullaby } }, { forms: { fugurnace } }, { forms: { tempesteel } }, { forms: { horologgerhead } }]
