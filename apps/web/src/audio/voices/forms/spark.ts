import { bark, blip, chirp, clang, crackle, ding, growl, hum, laugh, pluck, puff, rise, squeak, thump, tick, trill, yip, zap } from '../kinds.ts'
import { grown, type Family, type Voice } from '../voice.ts'
import { BRASS, FELT, HOLLOW, NASAL, SONG } from '../waves.ts'

const hopfuse: Voice = {
  pitch: 1240, wave: 'thin', throat: 2200, bits: 4, pace: 1.25,
  sounds: { z: zap({ length: 0.2, glide: [24, 7, -9] }), i: squeak({ length: 0.05, glide: [0, 12] }), s: crackle({ length: 0.14, mouth: [1.2, 1.8], flutter: [70, 1, 0.8] }), u: rise({ length: 0.34, glide: [-19, -9, 9] }) },
  idle: ['u z', 'z - i', 's u i'],
  happy: 'u z+4 u+5 z+9',
  curious: 'i - i+7',
  sleepy: 'u-12~, -',
  attack: "z' z-5' s'",
  skill: "u; u+2; u+4; u+7; z+12' s' i+12'",
  hurt: "z+7' i-5",
  grow: "i i+4 i+7 z+12 u+9'",
}
const jackafuse = grown(hopfuse, {
  pitch: 590, wave: 'pulse', throat: 1500, pace: 1.2, bits: 5,
  sounds: {
    a: yip({ length: 0.07, glide: [0, 3, 1] }), b: yip({ length: 0.07, glide: [4, 0, -1], mouth: [1, 0.6] }), t: pluck({ wave: 'thin', glide: [19, 19.4], length: 0.24, step: 0.09 }),
  },
  idle: ['a b a+2 b a b+4', 't - a b-2', 'b a+4 a'],
  happy: 'a b+2 a+4 b+5 a+7 t+7',
  curious: 'b a - a+5',
  sleepy: 'a-8~ b-9,',
  attack: "a+5' z' s'",
  skill: "a b a b+2 a+4 b+5 a+7' u+7' z+12'",
  hurt: "a+9' t-4",
  grow: "a b+3 a+5 b+7 a+12~'",
})
const thunderjack = grown(jackafuse, {
  pitch: 172, wave: BRASS, throat: 640, under: ['thin', 24, 0.15], pace: 0.8, room: 0.35, bits: 5,
  sounds: {
    a: hum({ length: 0.4, glide: [0, 2, -1], mouth: [0.6, 1, 0.6] }), d: thump({ length: 0.35, glide: [20, -2, -7], step: 0.28 }),
    r: growl({ length: 0.8, glide: [-7, -10], breath: 0.9, flutter: [12, 0.8, 0.8] }), s: crackle({ length: 0.3, mouth: [3, 5], flutter: [40, 1, 1], loud: 0.7 }), t: pluck({ wave: 'thin', glide: [31, 31.3], length: 0.4, step: 0.12, loud: 0.7 }),
  },
  idle: ['d - a', 'a - a-5', 't, r,'],
  happy: 't a+5 a+9 d',
  curious: 't - a+3',
  sleepy: 'a-5~, r,',
  attack: "s' d' ",
  skill: "t t+7 - s'/d' d-3' r~",
  hurt: "s' a+7",
  grow: "d a+3 a+7 a+12~'",
})
const shortfuse = grown(jackafuse, {
  pitch: 455, wave: NASAL, throat: 1050, grit: 1.4, pace: 1.1, bits: 4, hold: 3,
  sounds: {
    h: laugh({ length: 0.065, glide: [5, 0], breath: 0.35 }), f: crackle({ length: 0.55, mouth: [1.6, 3], swell: [0.3, 0.6, 1, 0], flutter: [90, 0.9, 0.9] }),
    p: thump({ length: 0.22, glide: [19, -12, -20], breath: 0.9 }), t: tick({ wave: 'square', glide: [12, 12], length: 0.02, step: 0.09 }),
  },
  idle: ['f, h h-2', 't t t t - h', 'h h-1 h-2 h-4'],
  happy: 'h h+2 h+4 h+5 h+7 h+9 t',
  curious: 't t - h+5',
  sleepy: 'f, h-9~,',
  attack: "f;' p' p-3'",
  skill: "f t t; t; t;' p' - h h-2 h-4",
  hurt: "p' h+7 h+4",
  grow: "t t+4 t+7 h+7 h+9 p' h+12'",
})

const filabee: Voice = {
  pitch: 214, wave: 'saw', throat: 1250, under: ['pulse', 0.2, 0.7], bits: 5, pace: 1,
  sounds: {
    z: hum({ length: 0.42, glide: [0, 2, 0], wobble: [27, 0.8], mouth: [0.8, 1.3, 0.9] }), m: hum({ length: 0.14, glide: [0], wobble: [27, 0.6], mouth: [1, 1.4] }),
    g: ding({ length: 0.4, glide: [38], step: 0.1, loud: 0.5, wave: { ratio: 5.1, index: 0.5 } }),
  },
  idle: ['z', 'm m+4 m+2 m+7', 'g, z-3'],
  happy: 'm m+4 m+7 z+12 g+5',
  curious: 'z; - m+7',
  sleepy: 'z-5~, g,',
  attack: "z+12;' g+9'",
  skill: "m m+2 m+4 m+5 m+7 z+12' g g+7'",
  hurt: "z+14;' z-7;,",
  grow: "m m+4 m+7 z+12~'/g+7",
}
const regalamp = grown(filabee, {
  pitch: 147, wave: SONG, throat: 1500, chord: [0, 4.06, 7], under: ['thin', 12.1, 0.3], pace: 0.82, room: 0.3, bits: 6,
  sounds: {
    g: ding({ length: 0.8, glide: [43], step: 0.09, loud: 0.6, wave: { ratio: 2.76, index: 0.5 } }), z: hum({ length: 0.7, glide: [0, 0, -1], wobble: [21, 0.5], mouth: [0.7, 1.2, 0.8] }),
    m: hum({ length: 0.2, glide: [0], wobble: [21, 0.5], mouth: [1, 1.3] }),
  },
  idle: ['g g+4 z', 'm m+5 z+5;', 'z-2; g+7 g+4 g'],
  happy: 'g g+4 g+7 g+12 z+7;',
  curious: 'g - z+4;',
  sleepy: 'z-5 g,',
  attack: "z+9;' g' g+11'",
  skill: "m m m+4 m+7 g g+4 g+7 g+12 z+12'",
  hurt: "g+13' g+6' z-3;",
  grow: "z; z+5; z+12'/g+12",
})

const coilossus: Voice = {
  pitch: 87, wave: 'square', throat: 560, under: ['saw', 12, 0.4], bits: 4, hold: 4, pace: 0.85, room: 0.12,
  sounds: {
    u: hum({ length: 0.65, glide: [0, 0, 0], wobble: undefined, flutter: [43, 0.45], mouth: [0.6, 1, 0.8] }), g: clang({ length: 0.9, glide: [17], step: 0.35, wave: { ratio: 1.33, index: 3.4 } }),
    b: blip({ length: 0.24, glide: [12, 19, 24], mouth: [1, 2] }), c: tick({ wave: 'grain', glide: [40, 30], length: 0.03, step: 0.1 }),
  },
  idle: ['u', 'b - u-5;', 'c c g,'],
  happy: 'b b+5 g+7',
  curious: 'c - b+3',
  sleepy: 'u-3~ -',
  attack: "g' g-3'",
  skill: "u; u+5; u+10; b+12' g'/g+7'",
  hurt: "g+8' b-7",
  grow: "u; u+4; u+7; g+12'",
}

const fizzard: Voice = {
  pitch: 1240, wave: 'pulse', throat: 1900, bits: 5, pace: 1.1, hold: 3,
  sounds: {
    c: chirp({ length: 0.07, glide: [0, -7, 3] }), f: crackle({ length: 0.4, mouth: [1.4, 2.1], flutter: [55, 1, 0.9], swell: [1, 0.6, 0.8, 0], loud: 0.8 }),
    p: puff({ length: 0.09, mouth: [2, 0.4], swell: [1, 0.3, 0] }), u: trill({ length: 0.24, glide: [-9, -2], wobble: [20, 4, 'trill'] }),
  },
  idle: ['u f,', 'c c c - f;', 'f, c'],
  happy: 'c c+4 u+5 p c+9',
  curious: 'f; - c+5',
  sleepy: 'u-9~, f,',
  attack: "f;' p' p'",
  skill: "f~ - c, c+2 p' p+3' p' u+9'",
  hurt: "p' c+7 c",
  grow: "c c+3 c+7 u+9 p' p'",
}
const finalizard = grown(fizzard, {
  pitch: 415, wave: 'square', throat: 1250, pace: 0.95, room: 0.25, bits: 4,
  sounds: {
    w: rise({ length: 0.42, glide: [5, 14, 27], swell: [0.4, 0.8, 1, 0], wave: 'thin' }), x: thump({ length: 0.3, glide: [16, -8, -14], breath: 1.4, step: 0.17 }),
    c: bark({ length: 0.13, glide: [2, -6, 0] }), s: crackle({ length: 0.5, mouth: [2.6, 1.4], flutter: [32, 1, 1], loud: 0.6 }),
  },
  idle: ['c c-3 f,', 'w; x,', 'u - c-5'],
  happy: 'c c+4 w x s,',
  curious: 'f; c+5 -',
  sleepy: 'u-9~, s,',
  attack: "w;' x'",
  skill: "w; x, w+3; x w+7' x'/s' x-3' s",
  hurt: "x' c+5 s,",
  grow: "c c+4 c+7 w' x'/s",
})

export const SPARK: Family[] = [
  { forms: { hopfuse, jackafuse, thunderjack, shortfuse }, own: { sides: 'across', pitch: 5, pace: 0.7, wave: 'triangle', breath: 0.3, room: 0.4, throat: 0.6 } },
  { forms: { filabee, regalamp }, own: { pitch: -7, wave: BRASS, under: [FELT, 12, 0.6], throat: 0.7, wobble: [6, 0.4], room: 0.25, pace: 0.85 } },
  { forms: { coilossus }, own: { wave: HOLLOW, pitch: 2, grit: 0, dull: 900, bits: 6, sounds: { z: clang({ length: 1, glide: [12], step: 0.4, wave: { ratio: 1.33, index: 1.2 } }) }, before: 'z' } },
  { forms: { fizzard, finalizard }, own: { pitch: -5, wave: NASAL, breath: 0.35, dull: 2300, sounds: { z: crackle({ length: 0.2, mouth: [0.8, 1.2], loud: 0.4 }) }, before: 'z', after: 'z' } },
]
