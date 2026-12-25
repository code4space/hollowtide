import { ding, growl, hoot, howl, hum, knock, laugh, munch, pluck, sigh, toot, trill, whoosh } from '../kinds.ts'
import { grown, type Family, type Voice } from '../voice.ts'
import { BRASS, FELT, GLASS, HOLLOW, ORGAN, SONG, WOOD } from '../waves.ts'

const mopewing: Voice = {
  pitch: 650, wave: 'triangle', throat: 1250, bits: 6, pace: 0.88, loud: -1.5,
  sounds: {
    h: sigh({ length: 0.42, glide: [4, -7], breath: 0.4 }), u: sigh({ length: 0.2, glide: [0, -2], breath: 0.25 }), f: whoosh({ length: 0.24, mouth: [0.8, 1.3, 0.8], flutter: [26, 0.9, 0.2], loud: 0.5 }),
    k: laugh({ length: 0.05, glide: [7, 4], loud: 0.6 }),
  },
  idle: ['h', 'u - h-2', 'f, u-3'],
  happy: 'k k+2 k+4 h+7',
  curious: 'u - u+4',
  sleepy: 'h-3~, f,',
  attack: "f' h+7;'",
  skill: "h; h-2; h-4~ f k, k+3,",
  hurt: "h+9;' u-5",
}
const dolemoth = grown(mopewing, {
  pitch: 335, wave: FELT, throat: 640, under: ['pulse', 0.12, 0.2], pace: 0.8, loud: 0, room: 0.25,
  sounds: {
    m: hum({ length: 0.36, glide: [0, 0, -1], mouth: [0.6, 0.8, 0.6] }), h: sigh({ length: 0.7, glide: [3, 2, -5], breath: 0.25 }), b: ding({ length: 0.7, glide: [24], loud: 0.4, wave: { ratio: 2, index: 0.7 } }),
  },
  idle: ['m m-2 m-5', 'h-2 b,', 'b, m-3'],
  happy: 'm m+3 h+7;',
  curious: 'm - m+3',
  sleepy: 'h-5 m-9,',
  attack: "h+7;' f'",
  skill: "m m-1 m-3 b b-5 h-3~'",
  hurt: "h+9;' m-7",
  grow: "m m+3 m+7 h+10'/b",
})
const requimoth = grown(dolemoth, {
  pitch: 131, wave: ORGAN, throat: 900, chord: [0, 7, 15], under: ['sine', 12, 0.3], pace: 0.72, room: 0.55, breath: 0.05,
  sounds: {
    o: hum({ length: 0.42, glide: [0, 0], swell: [0.3, 1, 1, 0.1], wobble: undefined }), l: hum({ length: 1, glide: [0, 0, 0], swell: [0.2, 1, 1, 0], wobble: [4, 0.12] }),
    f: whoosh({ length: 0.6, mouth: [1, 2.2, 1], flutter: [9, 0.7], loud: 0.5 }),
  },
  idle: ['o o-2 l-4;', 'l', 'o+5 l;'],
  happy: 'o o+4 l+7;',
  curious: 'o - l+3;',
  sleepy: 'l-5,/f,',
  attack: "o+6' l-1;'",
  skill: "o o+3 o+7 o+8 l+12~'/f",
  hurt: "o+13' o+6 f,",
  grow: "o o+3 o+7 l+12'",
})
const lullamoth = grown(dolemoth, {
  pitch: 392, wave: 'sine', throat: 720, under: ['triangle', 12, 0.35], pace: 0.7, room: 0.35, breath: 0.2, bits: 7,
  sounds: {
    l: hum({ length: 0.3, glide: [0, 0], mouth: [0.7, 1], wobble: undefined }), o: hum({ length: 0.75, glide: [0, 0, -1], mouth: [0.8, 1, 0.5], wobble: [4, 0.3] }),
    p: pluck({ wave: 'sine', glide: [24], length: 0.6, step: 0.2, loud: 0.45 }),
  },
  idle: ['o - l+4', 'l+4 l l+4 l', 'p+7 p+3 l'],
  happy: 'l l+4 o+7/p+7',
  curious: 'l+3 o+5;',
  sleepy: 'o-5 -',
  attack: "l+9' f' f'",
  skill: 'l+7 l+3 l+5 l+2 l+3 l o,/p+12',
  hurt: "l+10' o-3;",
  grow: "l l+3 l+7 o+12'/p+12",
})

const lurelet: Voice = {
  pitch: 800, wave: 'thin', throat: 1500, bits: 5, pace: 1.15,
  sounds: {
    h: laugh({ length: 0.08, glide: [0, 4], breath: 0.25, step: 0.1 }), c: munch({ length: 0.07, mouth: [2.2, 0.6], step: 0.1 }), v: trill({ length: 0.42, glide: [0, 2, 5], wobble: [12, 2.2], breath: 0.15 }),
    l: ding({ length: 0.35, glide: [12], loud: 0.5, wave: { ratio: 3, index: 0.5 } }),
  },
  idle: ['v h', 'h h - v+2;', 'l - c c'],
  happy: 'h h+2 h+4 h h+5 v+5 c',
  curious: 'l - v+3',
  sleepy: 'v-8~, l,',
  attack: "v+5;' c' - c' c'",
  skill: "l l l+5 h+5 h+7 - c' c+2' c'",
  hurt: "h+9' v-5;",
}
const anglurk = grown(lurelet, {
  pitch: 126, wave: 'saw', throat: 640, under: ['pulse', 7, 0.3], pace: 0.9, bits: 4, hold: 3, room: 0.2,
  sounds: {
    a: toot({ wave: 'triangle', length: 0.09, glide: [24, 27], loud: 0.5, mouth: [1.5, 2.5], step: 0.1 }), b: toot({ wave: 'thin', length: 0.1, glide: [31, 28], loud: 0.4, mouth: [2, 3], step: 0.1 }), e: toot({ wave: 'pulse', length: 0.08, glide: [19, 20], loud: 0.5, mouth: [1.4, 1.8], step: 0.09 }),
    r: growl({ length: 0.6, glide: [-2, 2, -4] }), c: munch({ length: 0.16, wave: 'grain', glide: [22], mouth: [3.5, 0.8], step: 0.17 }),
  },
  idle: ['a b e a+2', 'r', 'e b - a c'],
  happy: 'a b+3 e+5 a+7 b+9 r+7;',
  curious: 'e - b+4',
  sleepy: 'r-5~, a,',
  attack: "c' r+5;' c'",
  skill: "a e b a+3 e+3 b+3 - - c' c' r+3'",
  hurt: "r+9;' a+5 b+2 e",
  grow: "a e+3 b+5 a+9 r+7; r+12'",
})

const hollowulf: Voice = {
  pitch: 226, wave: WOOD, throat: 740, under: ['triangle', 0, 0.9], pace: 0.9, room: 0.35, bits: 5, breath: 0.1,
  sounds: {
    k: knock({ wave: 'triangle', glide: [17, 11], length: 0.08, step: 0.12 }), o: howl({ length: 1.05, glide: [-5, 5, 7, 6, -3], swell: [0, 0.7, 1, 0.9, 0] }), w: whoosh({ length: 0.6, mouth: [0.7, 1.4, 0.6], loud: 0.5 }),
    r: growl({ length: 0.4, glide: [-12, -10, -14] }),
  },
  idle: ['k k', 'k - k k-3', 'w,/o-5'],
  happy: 'k k+3 k+5 o+5;',
  curious: 'k - - k+5',
  sleepy: 'k, - k-3, o-7,;',
  attack: "r' k' k'",
  skill: "k k o~'/w o+4;'",
  hurt: "k+7' o+7;",
  grow: "k k+4 k+7 o+9'",
}

export const GLOOM: Family[] = [
  { forms: { mopewing, dolemoth, requimoth, lullamoth }, own: { pitch: 3, wave: SONG, pace: 0.85, breath: 0.25, sounds: { z: sigh({ length: 0.3, glide: [-2, 1, 7], breath: 0.2, loud: 0.8 }) }, after: 'z' } },
  { forms: { lurelet, anglurk }, own: { pitch: 4, wave: GLASS, breath: 0.5, pace: 1.3, grit: 0, sounds: { z: sigh({ wave: 'air', length: 0.1, mouth: [0.8, 1.6], loud: 0.5 }) }, before: 'z', after: 'z' } },
  { forms: { hollowulf }, own: { wave: HOLLOW, pitch: -2, room: 0.55, under: [BRASS, 7, 0.4], breath: 0.03, sounds: { z: hoot({ length: 0.5, glide: [0, 0], swell: [0, 1, 1, 0], mouth: [0.8, 0.8], loud: 0.6 }) }, after: 'z' } },
]
