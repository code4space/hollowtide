import { creak, ding, honk, howl, knock, peep, pluck, thump, tick, toot, trill, tweet, whistle, yip } from '../kinds.ts'
import { grown, type Family, type Voice } from '../voice.ts'
import { BRASS, FELT, GLASS, HOLLOW, REED, SONG, WOOD } from '../waves.ts'

const lampinch: Voice = {
  pitch: 1010, wave: 'sine', throat: 1900, under: ['triangle', 12, 0.3], bits: 6, loud: -1.5,
  sounds: {
    d: ding({ length: 0.3, glide: [7], step: 0.13, wave: { ratio: 4, index: 0.7 } }), k: tick({ wave: 'triangle', glide: [2, -5], length: 0.035, step: 0.08 }),
    p: peep({ length: 0.11, glide: [-2, 1, 0], mouth: [0.8, 1.2] }), r: trill({ length: 0.2, wave: WOOD, glide: [-12, -10], wobble: [30, 4, 'loose'], loud: 0.5 }),
  },
  idle: ['k k d', 'p - r,', 'd - k k,'],
  happy: 'd p+4 d+7',
  curious: 'k - p+5',
  sleepy: 'p-7~, r,',
  attack: "r' d+9'",
  skill: "k k p d d+4 d+7 d+12'",
  hurt: "p+9' r",
}
const lampincer = grown(lampinch, {
  pitch: 455, wave: 'square', throat: 1150, loud: 0, under: ['sine', 12, 0.4], pace: 0.95, bits: 5,
  sounds: {
    t: tick({ wave: 'grain', glide: [15, 4], length: 0.04, step: 0.12, mouth: [2, 1] }), c: knock({ wave: WOOD, glide: [9, 3], length: 0.07, step: 0.1 }),
    p: honk({ length: 0.2, glide: [0, 0, -2] }), d: ding({ length: 0.5, glide: [19], step: 0.16, wave: { ratio: 2.76, index: 0.8 }, loud: 0.6 }),
  },
  idle: ['t t - p-3', 'c c c', 'p p-2 d,'],
  happy: 'c c+2 p+5 d+5',
  curious: 't - p+4',
  sleepy: 'p-7~, c,',
  attack: "c' c' p+5'",
  skill: "t t p p+5 d+5 d+9 c' c'",
  hurt: "p+9' c-3 c-5",
  grow: "c p p+4 p+7 d+12'",
})
const pharoclaw = grown(lampincer, {
  pitch: 69, wave: BRASS, throat: 380, under: ['square', 12, 0.5], pace: 0.75, room: 0.4, hold: 3,
  sounds: {
    f: honk({ length: 1, glide: [5, 5, 5], swell: [0.1, 1, 1, 0], mouth: [0.8, 1.2, 1.1] }), g: honk({ length: 0.6, glide: [0, 0], swell: [0.2, 1, 1, 0], mouth: [1, 0.8] }),
    s: thump({ wave: 'grain', length: 0.22, glide: [36, 20], step: 0.3, mouth: [2.5, 1] }), d: ding({ length: 0.8, glide: [45], loud: 0.4, wave: { ratio: 2.76, index: 0.7 } }),
  },
  idle: ['f; g;', 's s, d', 'g'],
  happy: 'f+4; f+9; d+5',
  curious: 's - f+3;',
  sleepy: 'g-5 s,',
  attack: "s' s' f+7;'",
  skill: "f g f+7'/d+7 g'",
  hurt: "s' f+8;",
  grow: "g; f+2; f+7'/d+12",
})
const wreckluse = grown(lampincer, {
  pitch: 134, wave: WOOD, throat: 560, under: [FELT, 0, 0.8], pace: 0.8, room: 0.45, grit: 0.6,
  sounds: {
    w: howl({ length: 0.9, glide: [3, 5, 0, -6], wave: HOLLOW, wobble: [4, 0.7] }), k: creak({ length: 0.6, glide: [14, 9, 17, 12], flutter: [12, 0.95, 0.6] }),
    a: tick({ wave: { ratio: 1.61, index: 3 }, glide: [26, 24], length: 0.09, step: 0.075, loud: 0.7 }), x: thump({ length: 0.3, glide: [24, 4, -3], step: 0.25 }),
  },
  idle: ['k', 'a a a-2 a-3 - w-5;', 'w-2,'],
  happy: 'a a+3 a+5 w+5;',
  curious: 'k; - w+4;',
  sleepy: 'w-7, k,',
  attack: "a' a' x'",
  skill: "a a a a a-2 a-4 x' k w'/d+7",
  hurt: "x' w+7;",
  grow: "k w; w+4; w+9'",
})

const prismite: Voice = {
  pitch: 1560, wave: 'square', throat: 2700, bits: 5, pace: 1.2,
  sounds: {
    u: yip({ length: 0.11, glide: [-4, 3, 2] }), x: thump({ length: 0.07, glide: [7, -14], step: 0.07 }), g: pluck({ wave: GLASS, glide: [5], length: 0.26, step: 0.1 }), e: whistle({ length: 0.2, wave: undefined, glide: [-3, 2], wobble: [15, 0.7] }),
  },
  idle: ['u x - g', 'x x u', 'e x'],
  happy: 'u u+4 g u+7 g+7',
  curious: 'x - e+4',
  sleepy: 'e-10~, x,',
  attack: "x' x' u+5'",
  skill: "x x; x; x; x;' x;' u+7' g+12'",
  hurt: "u+7' x, x,",
  grow: "u x u+4 x u+7 g+12' g+7",
}
const prismantis = grown(prismite, {
  pitch: 740, wave: 'thin', throat: 1500, pace: 1.05, under: ['sine', 0, 0.6],
  sounds: {
    n: toot({ length: 0.09, glide: [0, 0], mouth: [1, 1.4], step: 0.16 }), x: thump({ length: 0.12, glide: [14, -9, -14], step: 0.12, breath: 0.4 }), e: whistle({ length: 0.3, wave: undefined, glide: [0, -2, -7], wobble: undefined, mouth: [1.3, 0.8] }),
  },
  idle: ['n n n n+5', 'n n x', 'e'],
  happy: 'n n+4 n+7 n+12 g+4',
  curious: 'n - n+5',
  sleepy: 'e-9~, -',
  attack: "n+5;' x' x-2'",
  skill: "n n n n+7' x' x' x' x' g+12'",
  hurt: "x' e+7;",
  grow: "n n+4 n+7 n+12 x' g+12'",
})

const halcyora: Voice = {
  pitch: 1330, wave: 'sine', throat: 2600, under: [SONG, 0, 0.5], bits: 6, pace: 1, loud: 0.5,
  sounds: {
    a: whistle({ length: 0.16, glide: [-3, 2, 2], wave: undefined }), b: tweet({ length: 0.13, glide: [9, 2] }), r: trill({ length: 0.36, glide: [0, 4], wobble: [24, 3.5, 'trill'] }), l: whistle({ length: 0.42, wave: undefined, glide: [0, 5, 4], wobble: [9, 0.6] }),
  },
  idle: ['a a+4 l+2', 'b b-3 r', 'l a-5'],
  happy: 'a a+4 a+7 r+7 l+7',
  curious: 'b - l+3',
  sleepy: 'l-12~, -',
  attack: "b+7' b+7' r+5'",
  skill: "a a+4 a+7 b+9 b+7 r+5 l+12'",
  hurt: "r+9;' b-7",
  grow: "a a+4 a+7 r+7 l+12~'",
}

export const LUMEN: Family[] = [
  { forms: { lampinch, lampincer, pharoclaw, wreckluse }, own: { dull: 780, pitch: 2, room: 0.55, wave: 'triangle', grit: 0, pace: 0.88, sounds: { z: knock({ wave: 'sine', glide: [2, -5], length: 0.08, step: 0.12, loud: 0.8 }) }, before: 'z z -' } },
  { forms: { prismite, prismantis }, own: { pitch: -4, wave: REED, throat: 0.7, sounds: { z: ding({ length: 0.7, glide: [16], wave: { ratio: 3, index: 0.3 }, loud: 0.9 }) }, after: 'z' } },
  { forms: { halcyora }, own: { pitch: -5, wave: 'triangle', under: ['sine', 12, 0.15], breath: 0.45, dull: 2400, loud: -3, pace: 0.9 } },
]
