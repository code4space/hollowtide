import { bleat, bubble, clang, creak, ding, drip, growl, gurgle, honk, hoot, howl, knock, laugh, munch, pluck, rise, squeak, throb, thump, tick, toot, whistle, whoosh } from '../kinds.ts'
import { grown, type Family, type Voice } from '../voice.ts'
import { BRASS, FELINE, FELT, GLASS, HOLLOW, NASAL, ORGAN, SONG } from '../waves.ts'

const kitelet: Voice = {
  pitch: 815, wave: 'triangle', throat: 2000, under: ['pulse', 12, 0.2], bits: 5, pace: 1.1,
  sounds: {
    e: squeak({ length: 0.1, glide: [-2, 6, 9] }), l: laugh({ glide: [6, 1], length: 0.06 }),
    f: whoosh({ length: 0.35, mouth: [0.7, 1.5, 1], flutter: [19, 0.95, 0.2] }), u: rise({ length: 0.3, glide: [-10, 7, 5] }),
  },
  idle: ['f u', 'l l+1 l l+4', 'e - f,'],
  happy: 'l l+2 l+4 l+6 u+5',
  curious: 'f; e+3',
  sleepy: 'u-7~ f,',
  attack: "u+3;' e+7'",
  skill: "f u-5 u u+5 l+9 l+7' l+9'",
  hurt: "e+9' f",
}
const gustray = grown(kitelet, {
  pitch: 505, wave: 'pulse', throat: 1300, under: ['saw', 0.12, 0.5], pace: 1.05,
  sounds: {
    a: toot({ length: 0.3, glide: [0, 0, 1], mouth: [0.8, 1.5, 1.3] }), z: whoosh({ length: 0.45, mouth: [0.6, 3.4, 0.8] }),
    f: whoosh({ length: 0.3, mouth: [1, 2, 1], flutter: [28, 0.9, 0.2] }),
  },
  idle: ['z, a+5~', 'z e,', 'a; a+5;'],
  happy: 'a; a+5; a+9; e+12',
  curious: 'z, a+4;',
  sleepy: 'a-7~ f,',
  attack: "z' a+7;'",
  skill: "f z' z+3' a; a+5; a+12'",
  hurt: "a+9;' f-3",
})
const stormanta = grown(gustray, {
  pitch: 71, wave: 'saw', throat: 460, under: ['square', 19, 0.25], grit: 1.4, pace: 0.8, room: 0.35, bits: 4,
  sounds: {
    b: growl({ length: 0.9, glide: [7, 3, 0], flutter: [13, 0.85, 0.7], breath: 0.7 }), h: howl({ length: 0.8, glide: [12, 19, 17, 10], wave: FELT, wobble: [3, 0.5] }),
    x: thump({ length: 0.35, glide: [30, 8, 3], step: 0.22 }),
  },
  idle: ['b', 'h/b,', 'x, - b-3;'],
  happy: 'h; h+5;/x',
  curious: 'b; - h+3;',
  sleepy: 'b-4,/h-5,',
  attack: "x' b+5;'",
  skill: "h x' x-2' x+3' b~'",
  hurt: "h+7;' b",
})
const auroray = grown(kitelet, {
  pitch: 330, wave: 'sine', throat: 1600, under: ['sine', 7, 0.6], chord: [0, 0.18], pace: 0.72, room: 0.5, bits: 7,
  sounds: {
    v: howl({ length: 1, glide: [0, 5, 4, 9], swell: [0, 0.8, 1, 0], wobble: [3.5, 0.5] }), g: pluck({ wave: GLASS, glide: [31], length: 0.6, step: 0.17, loud: 0.5 }),
    f: whoosh({ length: 0.8, mouth: [1.5, 3, 2], loud: 0.35 }),
  },
  idle: ['v', 'g g-3 g-7', 'v-5;/f'],
  happy: 'v+4;/g g+4 g+7',
  curious: 'g - v+2;',
  sleepy: 'v-7,/f,',
  attack: "g+12' v+9;'",
  skill: "g g+5 g+9 v/f v+7~'",
  hurt: "g+9' v-3;",
})

const cumulamb: Voice = {
  pitch: 585, wave: FELT, throat: 1150, bits: 6, breath: 0.12, pace: 0.95, loud: -0.5,
  sounds: {
    b: bleat({ wobble: [8, 0.7], flutter: [8, 0.35] }), h: squeak({ length: 0.06, glide: [0, 11] }), t: ding({ length: 0.45, glide: [26], step: 0.12, loud: 0.45, wave: { ratio: 2.8, index: 0.9 } }),
    r: tick({ wave: 'grain', glide: [16, 12], step: 0.045, loud: 0.5 }),
  },
  idle: ['b t', 't t, - b-2;', 'b; - h'],
  happy: 'b+3; h b+7; t+5',
  curious: 't b+3;',
  sleepy: 'b-3~, t,',
  attack: "b+5;' r r r'",
  skill: "b; b+4; r r+2 r r+3 r r h' b+7/t",
  hurt: "h+7' b-2;",
}
const nimbaram = grown(cumulamb, {
  pitch: 236, wave: SONG, throat: 760, under: ['triangle', 12, 0.3], pace: 0.82, room: 0.15,
  sounds: {
    b: bleat({ length: 0.55, wobble: [6, 0.6], flutter: [6, 0.4], glide: [1, 2, 0, -4] }), d: drip({ glide: [22, 29, 31], step: 0.11, loud: 0.6 }),
    c: growl({ length: 0.4, glide: [-14, -17], breath: 0.6, flutter: [17, 0.8, 0.6] }),
  },
  idle: ['b', 'd d+4 d-3 - b-3;', 'c, b;'],
  happy: 'b+4; d d+5 d+9',
  curious: 'd - b+3;',
  sleepy: 'b-4 d,',
  attack: "c' b+5;'",
  skill: "d d+3 d d+5 d+2 d+7 c/b+5~'",
  hurt: "b+8;' d,",
})

const bellowhale: Voice = {
  pitch: 112, wave: HOLLOW, throat: 520, under: ['saw', 12, 0.3], pace: 0.85, bits: 5, room: 0.12,
  sounds: {
    i: whoosh({ length: 0.4, mouth: [0.8, 1.6, 3.4], swell: [0, 0.6, 1, 0], loud: 0.6 }), o: honk({ length: 0.6, glide: [2, 0, -3], swell: [0.4, 1, 0.8, 0], mouth: [0.6, 1.2, 0.5] }),
    c: creak({ length: 0.3, glide: [17, 21, 18], flutter: [20, 0.95, 0.5], loud: 0.7 }), w: whistle({ length: 0.4, glide: [29, 34, 31] }),
  },
  idle: ['i o', 'c - i,', 'o-3; c'],
  happy: 'i; o+5; w',
  curious: 'c w+2;',
  sleepy: 'i,~ o-5,',
  attack: "i;' o+4;'",
  skill: "i i+2 o~' o-5'",
  hurt: "o+9;' c",
}

const vanegloria: Voice = {
  pitch: 268, wave: 'pulse', throat: 1400, under: ['thin', 12.3, 0.5], grit: 1.6, bits: 4, hold: 3, pace: 0.95, room: 0.2,
  sounds: {
    k: honk({ length: 0.11, glide: [0, 3], mouth: [1.2, 1] }), d: howl({ length: 0.7, glide: [0, 9, 7, 7, -2], mouth: [0.8, 1.6, 1.4, 0.7], wobble: [8, 0.4] }),
    q: creak({ length: 0.4, glide: [28, 34, 30], flutter: undefined, wave: 'triangle', loud: 0.6 }), c: clang({ length: 0.6, glide: [19], step: 0.2 }),
  },
  idle: ['k k d;', 'q - q-3,', 'c, k'],
  happy: 'q k k+4 d+5;',
  sleepy: 'q-5~, k-7,',
  attack: "k' k+2' c'",
  skill: "q q+2 k k+4 d+3~'/c'",
  hurt: "c' q+7;",
  grow: "k k+4 k+7 d+7'",
}

const nyaminyut: Voice = {
  pitch: 455, wave: FELINE, throat: 1000, bits: 6, breath: 0.05, gap: 0.02,
  sounds: {
    n: toot({ length: 0.24, glide: [-1, 4, 0], swell: [0.4, 1, 0.8, 0.1], mouth: [0.35, 1.9, 0.35] }), m: munch(),
    t: throb({ glide: [-7, -14, -17], length: 0.2 }), b: bubble({ glide: [2, 9], loud: 0.7 }),
  },
  idle: ['n m m', 'n t t-2,', 't t-2, - b'],
  happy: 'n+2 m m n+7 m b+7',
  curious: 'b - n+3',
  sleepy: 't,~ - t-3,',
  attack: "n+3;' m' m'",
  skill: "n; n+2; n+4; m m t' t-2' t+3~'",
  hurt: "n+9;' b, b-4,",
}
const nyumbra = grown(nyaminyut, {
  pitch: 138, throat: 760, chord: [0, 7], under: ['sine', -12, 0.6], wave: ORGAN, breath: 0.1, pace: 0.72, room: 0.65, bits: 7, dull: 5200,
  sounds: {
    n: toot({ length: 0.8, glide: [0, 3, 5, -7], swell: [0, 1, 0.9, 0], mouth: [0.3, 1.7, 1.2, 0.3], wobble: [3.5, 0.2] }), t: throb({ glide: [2, -3, -7], length: 0.3, step: 0.3 }),
    c: whoosh({ length: 0.8, mouth: [0.5, 1.8, 0.7], loud: 0.45 }), s: ding({ length: 0.7, glide: [48], step: 0.19, loud: 0.3, wave: { ratio: 4, index: 0.35 } }),
    w: ding({ length: 0.9, glide: [36], step: 0.26, loud: 0.34, wave: { ratio: 4, index: 0.3 } }), x: thump({ length: 0.3, glide: [19, 2, -4], step: 0.24 }),
  },
  idle: ['c/n s,', 't t-2, - w s+7,', 's+4, - n-3;/w+2'],
  happy: 'n+4;/w s+2 s+7 s+9 n+9;',
  curious: 's, - n+2;/s+7',
  sleepy: 'c,/n-4 w-5,',
  attack: "c;' x'/n+5;' s-1",
  skill: "c/t s, s+2 s+4 s+7 w+9 x'/n+5~'/s+12",
  hurt: "x' n+9;' s-6,",
  faint: 'n+2; c,/n-6~,',
  grow: "t t+2 w s+2 s+7 c/n+7~'/s+12",
})
const nyamelody = grown(nyaminyut, {
  pitch: 660, throat: 1700, wave: SONG, under: ['sine', 12, 0.35], room: 0.25, pace: 0.95,
  sounds: {
    n: whistle({ length: 0.3, wave: undefined, glide: [-1, 0, 0], wobble: [6, 0.5], mouth: [0.4, 1.5, 0.9] }), p: pluck({ wave: GLASS, glide: [12], length: 0.55, step: 0.12 }),
    t: pluck({ wave: 'sine', glide: [-12], length: 0.25, step: 0.2 }),
  },
  idle: ['p p+4 n+7', 'n+4 n+2 n', 't/p+7 p+4 t p+2'],
  happy: 'p p+4 p+7 p+12 n+9',
  curious: 'p+2 n+9',
  sleepy: 'p+7, p+4, n,',
  attack: "p+12' p+11' n+7;'",
  skill: "t/p p+4 p+7 t/p+9 p+7 n+12~' t",
  hurt: "p+13' p+6 n-3;",
})

const parasquall: Voice = {
  pitch: 570, wave: NASAL, throat: 1250, bits: 5, pace: 1,
  sounds: {
    o: hoot({ length: 0.34, glide: [-5, 0, 7], mouth: [0.5, 0.9, 1.3] }), p: thump({ length: 0.12, glide: [12, -7, -14], step: 0.14 }),
    g: gurgle({ length: 0.3, glide: [-9, -4, -10], wobble: [18, 6, 'loose'] }), f: whoosh({ length: 0.22, mouth: [2, 0.6], flutter: [36, 0.8, 0.3], loud: 0.7 }),
  },
  idle: ['o', 'g - o-2', 'f p o;'],
  happy: 'o; o+3; p o+8',
  curious: 'o - o+4 g,',
  sleepy: 'g-5,~ f,',
  attack: "p' f' g+4;'",
  skill: "g o; o+3; f p' p-3' g+7",
  hurt: "p+5' g+7;",
}
const krakenopy = grown(parasquall, {
  pitch: 182, throat: 640, under: [ORGAN, 12, 0.5], pace: 0.78, room: 0.3,
  sounds: {
    o: hoot({ length: 0.7, glide: [-5, 0, 2, 7], mouth: [0.4, 0.8, 1, 1.5] }), p: thump({ length: 0.3, glide: [22, 2, -5], step: 0.2 }),
    d: drip({ glide: [24, 31, 33], step: 0.07, loud: 0.6 }), w: whoosh({ length: 0.7, mouth: [1.2, 4, 1], flutter: [11, 0.6, 0.3], loud: 0.8 }),
  },
  idle: ['o;', 'd d-2 d+3 d-5 - o-5;', 'w p,'],
  happy: 'o+3; d d+4 d+7 d+12',
  curious: 'd d+5 o+2;',
  sleepy: 'o-7, d,',
  attack: "p' w'/g+5'",
  skill: "d d+2 d+4 d+5 d+7 d+9 d+11 d+12 p'/w~' o+5;'",
  hurt: "p+5' o+9;",
})

export const GALE: Family[] = [
  { forms: { kitelet, gustray, stormanta, auroray }, own: { sides: 'twice', pitch: 5, wave: FELT, under: undefined, breath: 0.3, pace: 1.25 } },
  { forms: { cumulamb, nimbaram }, own: { pitch: -2, dull: 1700, breath: 0.4, sounds: { z: tick({ wave: 'grain', glide: [10, 6], step: 0.05, loud: 0.45 }), y: squeak({ length: 0.05, glide: [5, 15], loud: 0.6 }) }, before: 'z z z', after: 'z z y' } },
  { forms: { bellowhale }, own: { pitch: -2, wave: BRASS, room: 0.45, pace: 0.75, sounds: { z: honk({ wave: 'sine', glide: [19, 19], length: 0.4, swell: [0, 1, 1, 0], loud: 0.3 }) }, after: 'z' } },
  { forms: { nyaminyut, nyumbra, nyamelody }, own: { pitch: -5, room: 0.6, dull: 2000, wave: HOLLOW, pace: 0.88, sounds: { z: knock({ wave: 'sine', glide: [7, 3], loud: 0.4 }) }, after: 'z z-4' } },
  { forms: { parasquall, krakenopy }, own: { pitch: 4, wave: 'pulse', dull: 1900, wobble: [7, 1.2], under: ['sine', 12, 0.4], sounds: { z: tick({ wave: 'grain', glide: [14, 8], loud: 0.5 }) }, after: 'z z z' } },
  { forms: { vanegloria } },
]
