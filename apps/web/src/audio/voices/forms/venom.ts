import { bark, bubble, chirp, croak, ding, drip, growl, gurgle, hum, knock, meow, moo, pluck, puff, purr, sigh, squeak, tick, toot, whistle, whoosh } from '../kinds.ts'
import { grown, type Family, type Voice } from '../voice.ts'
import { FELINE, FELT, GLASS, HOLLOW, NASAL, ORGAN, REED, SONG } from '../waves.ts'

const nudibrat: Voice = {
  pitch: 770, wave: NASAL, throat: 1700, bits: 5, pace: 1.05,
  sounds: {
    n: toot({ length: 0.15, glide: [0, 0], mouth: [0.8, 1.4] }), r: whoosh({ length: 0.36, wave: 'grain', glide: [-12, -17], mouth: [0.5, 0.7], flutter: [33, 0.95, 0.2], swell: [0.6, 1, 0.8, 0] }),
    b: bubble({ glide: [-5, 6] }), e: squeak({ glide: [4, 9, 2], length: 0.1 }),
  },
  idle: ['n+3 n', 'r', 'b b+2 n+5'],
  happy: 'n+3 n n+5 n+3 n e+5',
  curious: 'b - n+5',
  sleepy: 'n-7~, b,',
  attack: "r' e+5'",
  skill: "n+3 n n+5 n+3 n - r~'",
  hurt: "e+7' b, b-4,",
}
const nudibrute = grown(nudibrat, {
  pitch: 262, wave: 'square', throat: 820, grit: 1, pace: 1, bits: 4,
  sounds: {
    n: bark({ length: 0.15, glide: [2, 4, -4], breath: 0.3 }), h: puff({ length: 0.22, mouth: [0.8, 2.2], swell: [0.1, 0.5, 1, 0], loud: 0.6 }),
    e: growl({ length: 0.35, glide: [0, 4, 2] }), r: whoosh({ length: 0.4, wave: 'grain', glide: [2, -4], mouth: [0.8, 1.1], flutter: [25, 0.95, 0.2] }),
  },
  idle: ['e n', 'n n-3', 'e - h,'],
  happy: 'n n+5 n+5 e+7',
  curious: 'h - n+5',
  sleepy: 'e-7~, h,',
  attack: "h; n+3' n+3'",
  skill: "h n' n' n+4' h r' n+7'",
  hurt: "n+9' b-5, b-9,",
})
const nudibaron = grown(nudibrute, {
  pitch: 168, wave: REED, throat: 780, grit: 0, under: ['pulse', 12, 0.3], pace: 0.8, room: 0.25, bits: 6,
  sounds: {
    a: hum({ length: 0.65, glide: [4, 5, 0], mouth: [0.7, 1.4, 1], wobble: [5.5, 0.6] }), o: hum({ length: 0.35, glide: [0, -1], mouth: [0.6, 0.7], wobble: [5.5, 0.4] }),
    w: gurgle({ length: 0.4, glide: [17, 12], wave: 'sine', loud: 0.5 }), n: toot({ length: 0.2, glide: [0, 0], mouth: [0.8, 1.2] }),
  },
  idle: ['a o', 'n n+5 n+4 a;', 'o a-3 w,'],
  happy: 'n+4 a+5 a+9;',
  curious: 'o - a+5;',
  sleepy: 'o-4~ a-7,',
  attack: "n+5' n+5' w'",
  skill: "o; a; n+5 n+7 n+9 a+9~'/w",
  hurt: "a+9;' w-5",
  grow: "o; a+3; a+5; a+10'",
})
const nudibastion = grown(nudibrute, {
  pitch: 104, wave: ORGAN, throat: 560, grit: 0.4, under: ['square', 12, 0.4], pace: 0.8, room: 0.2, hold: 3,
  sounds: {
    u: hum({ length: 0.6, glide: [0, 2, -1], mouth: [0.5, 0.8, 0.5] }), b: bubble({ glide: [22, 34], step: 0.08, loud: 0.6 }), t: tick({ wave: 'square', glide: [36, 36], length: 0.05, step: 0.09, loud: 0.5 }),
    k: knock({ wave: 'grain', glide: [27, 14], length: 0.16, step: 0.18 }),
  },
  idle: ['u b b+3', 't t+4 t+2 - u;', 'k, u-3;'],
  happy: 't t+4 t+7 t+12 u+5',
  curious: 't t+4 u+3;',
  sleepy: 'u-4 b, b-3,',
  attack: "k' k' n'",
  skill: "k k' b b+2 b+4 b+7 u+7~'/t+12",
  hurt: "k' b+7 b+4 b",
  grow: "u; u+3; u+7; t+7 t+12 u+12'",
})

const tonicat: Voice = {
  pitch: 520, wave: FELINE, throat: 1200, bits: 6, pace: 0.95,
  sounds: {
    m: meow(), r: purr({ length: 0.5, glide: [-19, -18], flutter: [25, 0.95, 0.05] }), k: knock({ wave: 'sine', glide: [-2, 12], length: 0.06 }), g: drip({ glide: [2, 9, 4], length: 0.08, step: 0.09 }),
  },
  idle: ['m', 'r - m-2;', 'g g-2 k'],
  happy: 'r m+4; g+7',
  curious: 'g - m+3',
  sleepy: 'r~ m-7,',
  attack: "m+5;' k'",
  skill: "k g g+2 g+5 g+7 r m+7'",
  hurt: "m+10;' g-3",
}
const apothecat = grown(tonicat, {
  pitch: 298, throat: 860, wave: HOLLOW, under: [FELINE, 12, 0.35], pace: 0.82, room: 0.12,
  sounds: {
    m: meow({ length: 0.65, glide: [2, 4, 0, -5], mouth: [0.7, 1.4, 0.9, 0.4] }), c: ding({ length: 0.4, glide: [33], step: 0.09, loud: 0.6, wave: { ratio: 2.9, index: 0.6 } }),
    p: growl({ length: 0.5, wave: 'grain', glide: [10, 14, 9], flutter: [7, 0.8], mouth: [1.4, 2, 1.4], loud: 0.6 }),
  },
  idle: ['m-2', 'c c+3 - m;', 'p r'],
  happy: 'c c+4 c+7 m+4',
  curious: 'm; - m+5;',
  sleepy: 'r-3~, c,',
  attack: "c+7' p' m+5;'",
  skill: "p g c c+4 c+7 c+11 m+7~'",
  hurt: "m+9;' c-2 c-5",
})

const bogre: Voice = {
  pitch: 84, wave: FELT, throat: 430, under: ['saw', 12, 0.45], pace: 0.78, bits: 5, hold: 3,
  sounds: {
    o: moo({ length: 0.65, glide: [2, 1, -4] }), b: bubble({ length: 0.13, glide: [16, 27], step: 0.15 }), f: croak({ wave: 'pulse', length: 0.13, glide: [36, 40], mouth: [2.5, 4.5], flutter: [42, 0.9], step: 0.15 }),
    g: gurgle({ length: 0.5, glide: [12, 5], wobble: [10, 4, 'loose'] }),
  },
  idle: ['o - f', 'b b-4 - o-2', 'f f+2 - - o,'],
  happy: 'f f+4 o+5',
  curious: 'f - o+3',
  sleepy: 'o-3~, b,',
  attack: "g' f+3' f+3'",
  skill: "b b-2 b-5 g o+4' f f+5'",
  hurt: "o+7;' f+7 f+7",
  grow: "o; o+4; o+7; f+7 f+12'",
}

const threadle: Voice = {
  pitch: 1980, wave: 'triangle', throat: 3000, loud: -3, bits: 6, pace: 1.1,
  sounds: {
    t: tick({ glide: [3, -3], length: 0.03, step: 0.07 }), z: pluck({ wave: GLASS, glide: [-5], length: 0.16, step: 0.09 }), i: chirp({ wave: 'sine', glide: [0, 2, 1], length: 0.05, loud: 0.6 }),
  },
  idle: ['t - t t - t', 't t t t - - t', 'z, - t t'],
  happy: 't t z z+4 z+7 t t',
  curious: 't t - - z+5',
  sleepy: 't, - - t, - - t,',
  attack: "t' t' t' t' z+12'",
  skill: "z z+2 z+4 z+7 z+9 z+12' - t t t",
  hurt: "i+5' t; t; t; t;",
  grow: "t t z t t z+4 z+7 i+7~'",
}
const loominous = grown(threadle, {
  pitch: 540, wave: 'sine', throat: 1700, loud: -1, pace: 0.95, room: 0.25, under: ['triangle', 12, 0.4],
  sounds: {
    c: knock({ wave: 'square', glide: [5, 2], length: 0.05, step: 0.085 }), d: knock({ wave: 'square', glide: [0, -4], length: 0.07, step: 0.13 }),
    z: pluck({ wave: SONG, glide: [12], length: 0.45, step: 0.1 }), l: whistle({ length: 0.5, wave: undefined, glide: [-2, 5, 7], wobble: [9, 0.4], breath: 0.1 }),
  },
  idle: ['c d - c d', 'z z+5 - c,', 'd l,'],
  happy: 'c d z z+4 z+7 l+5',
  curious: 'c - l+2;',
  sleepy: 'd, - c-3, l-9,',
  attack: "c' d' z+12' z+11'",
  skill: "c d c d z z+4 z+7 z+12 l+7~'",
  hurt: "z+13' z+6 d,",
  grow: "c d z z+4 z+7 l+12'",
})

const murkmother: Voice = {
  pitch: 58, wave: REED, throat: 380, under: ['saw', 19, 0.35], pace: 0.75, bits: 5, hold: 3, room: 0.3,
  sounds: {
    k: croak({ length: 1.1, glide: [5, 0, 8], flutter: [13, 0.95, 0.1], mouth: [0.8, 1.6, 2] }), s: sigh({ length: 0.9, glide: [9, 4], breath: 0.9 }), l: whistle({ length: 0.3, glide: [48, 50], loud: 0.35 }),
    f: croak({ wave: 'pulse', length: 0.12, glide: [41, 44], mouth: [3, 5], flutter: [40, 0.9], step: 0.14, loud: 0.5 }), o: hum({ length: 0.8, glide: [12, 15, 11], mouth: [0.8, 1.4, 0.8] }),
  },
  idle: ['k', 's, - f f', 'l, l+4, k-3;'],
  happy: 'o+3; l l+4 l+7 o+7;',
  curious: 'f - k+4;',
  sleepy: 's, k-4',
  attack: "k+5;' s'",
  skill: "f f+2 f+4 k~'/s l+7 l+3",
  hurt: "k+10;' f+5 f+3",
  grow: "k; k+4; o+7'/l+7",
}

export const VENOM: Family[] = [
  { forms: { nudibrat, nudibrute, nudibaron, nudibastion }, own: { wave: SONG, grit: 0, pitch: 3, wobble: [6, 0.3], pace: 0.82, bits: 7, sounds: { z: ding({ length: 0.4, glide: [17], step: 0.2, wave: { ratio: 3, index: 0.4 }, loud: 0.6 }) }, before: 'z' } },
  { forms: { tonicat, apothecat }, own: { pitch: -7, wave: FELT, dull: 1500, pace: 0.8, breath: 0.12, sounds: { z: purr({ length: 0.45, glide: [-12, -12], flutter: [24, 0.95] }) }, after: 'z' } },
  { forms: { bogre }, own: { pitch: -2, wave: HOLLOW, dull: 1000, room: 0.8, pace: 0.8, sounds: { z: drip({ glide: [33, 38], loud: 0.4 }) }, before: 'z - -' } },
  { forms: { threadle, loominous }, own: { pitch: -5, wave: 'sine', room: 0.5, breath: 0.15, sounds: { z: whistle({ length: 0.3, glide: [0, 4, 7], wobble: [8, 0.3], loud: 0.4 }) }, after: 'z' } },
  { forms: { murkmother } },
]
