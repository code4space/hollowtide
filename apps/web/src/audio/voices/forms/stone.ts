import { bark, chirp, clang, crackle, creak, ding, growl, grunt, hoot, hum, knock, moo, munch, rise, sigh, squeak, thump, tick, trill, whistle, whoosh } from '../kinds.ts'
import { grown, type Family, type Voice } from '../voice.ts'
import { FELT, GLASS, HOLLOW, NASAL, ORGAN, WOOD } from '../waves.ts'

const cairnlet: Voice = {
  pitch: 350, wave: 'square', throat: 900, bits: 6, loud: -1, pace: 0.95,
  sounds: {
    k: knock({ glide: [14, 9, 8], length: 0.075, step: 0.13 }), l: knock({ glide: [8, 4, 3], length: 0.1, step: 0.16 }),
    m: hum({ length: 0.26, glide: [0, 2, 0], wave: 'triangle', mouth: [0.6, 1] }), r: trill({ length: 0.3, wave: 'triangle', glide: [12, 6], wobble: [19, 5, 'loose'] }),
  },
  idle: ['k l', 'k - - l m,', 'r - l'],
  happy: 'k k+3 k+5 m+7',
  curious: 'l - m+4',
  sleepy: 'm-5~, - l,',
  attack: "l' l-2' k'",
  skill: "k l k+2 l+2 k+4 l+4 k+7' m+9",
  hurt: "r' - l,",
  grow: "l k k+4 k+7 m+12~'",
}
const cairnox = grown(cairnlet, {
  pitch: 118, wave: 'saw', throat: 510, loud: 0, under: ['square', 12, 0.4], pace: 0.85, bits: 5, hold: 3,
  sounds: {
    m: moo({ length: 0.7 }), k: knock({ glide: [22, 16], length: 0.16, step: 0.17, wave: 'triangle' }), g: growl({ length: 0.55, wave: 'grain', glide: [16, 10], flutter: [15, 0.7, 0.6], mouth: [1, 1.8, 0.9], loud: 0.8 }),
  },
  idle: ['m', 'k - m-3;', 'g, m;'],
  happy: 'k k+4 m+5',
  curious: 'g, - m+3;',
  sleepy: 'm-5 k,',
  attack: "k' g' m+4;'",
  skill: "g~, k' k-2' m+3~'",
  hurt: "k+5' m+7;",
  grow: "k m; m+4; m+9'",
})
const dolmenace = grown(cairnox, {
  pitch: 66, wave: HOLLOW, throat: 360, under: ['pulse', 19, 0.3], pace: 0.72, room: 0.5,
  sounds: {
    d: creak({ length: 0.9, glide: [10, 5, 13], wave: 'saw', flutter: [17, 0.9, 0.4] }), w: whoosh({ length: 1, mouth: [0.8, 1.6, 0.9] }),
    t: hum({ length: 0.6, glide: [19, 19], wobble: undefined }), k: thump({ length: 0.4, glide: [24, 9, 4] }),
  },
  idle: ['d - k,', 't - k', 'w,/t-5'],
  happy: 't; t+4; t+7',
  curious: 'd; - t+3;',
  sleepy: 'w,/t-9',
  attack: "d+5;' k'",
  skill: "d~ k' w/t t-1'",
  hurt: "k' t+6;",
  grow: "k t; t+3; t+7'",
})
const mosshenge = grown(cairnox, {
  pitch: 96, wave: FELT, throat: 640, under: ['triangle', 19, 0.5], pace: 0.68, room: 0.3, bits: 7, hold: 2,
  sounds: {
    m: hum({ length: 0.95, glide: [0, 3, 2, 0], swell: [0, 1, 0.9, 0], mouth: [0.5, 0.9, 0.6] }), f: chirp({ length: 0.08, glide: [43, 48, 46], loud: 0.4, wave: 'sine', step: 0.12 }),
    s: sigh({ length: 0.7, glide: [5, 0], breath: 0.7 }),
  },
  idle: ['m', 'm-5; f f+3', 's - f+2,'],
  happy: 'm+5; f f+4 f+7',
  curious: 'f - m+2;',
  sleepy: 's,~ m-7,',
  attack: "k' k-3' m+3;'",
  skill: "m;/f f+2 m+5;/f+4 f+7 m+9~'",
  hurt: "k' s+5;",
  grow: "m; m+5; m+9'",
})

const quarrat: Voice = {
  pitch: 1180, wave: 'square', throat: 2100, bits: 4, pace: 1.1,
  sounds: {
    e: squeak({ length: 0.06, glide: [3, 0, 7] }), c: knock({ wave: { ratio: 1.87, index: 1.5 }, glide: [12], length: 0.12, step: 0.1 }),
    n: munch({ length: 0.05, wave: 'grain', mouth: [1.4, 0.7], step: 0.07 }), a: trill({ length: 0.25, glide: [-5, -3], wobble: [14, 2, 'trill'] }),
  },
  idle: ['c c c - e', 'n n n n - c', 'a c'],
  happy: 'e e+3 c+5 e+7',
  curious: 'n - e+4',
  sleepy: 'a-10~,',
  attack: "n' n' n' c+7' c+7'",
  skill: "c; c; c; c; n' n' n' e+9'",
  hurt: "e+9;' a-3",
}
const cragnaw = grown(quarrat, {
  pitch: 205, wave: 'saw', throat: 760, grit: 1.8, pace: 0.9, bits: 4, hold: 3,
  sounds: {
    e: bark({ length: 0.22, glide: [2, 3, -5], breath: 0.4 }), n: munch({ length: 0.12, wave: 'grain', mouth: [2.4, 1], glide: [14], flutter: [38, 0.8, 0.8], step: 0.13 }),
    c: clang({ length: 0.3, glide: [33], step: 0.17, wave: { ratio: 1.87, index: 1.8 } }), a: hum({ length: 0.5, glide: [-3, -1, -5], mouth: [0.5, 0.7, 0.5] }),
  },
  idle: ['a', 'e n n', 'c - a-2;'],
  happy: 'c c+3 e+5',
  curious: 'n - a+4',
  sleepy: 'a-4~,',
  attack: "e' n' c'",
  skill: "c c c' n' n' e+3 e'",
  hurt: "e+7' n",
  grow: "a; a+4; e+7 e+10'",
})

const amethowl: Voice = {
  pitch: 372, wave: 'triangle', throat: 860, under: [{ ratio: 3, index: 0.5 }, 12, 0.35], pace: 0.75, room: 0.4, bits: 7,
  sounds: {
    o: hoot({ length: 0.3 }), u: hoot({ length: 0.65, glide: [-1, 0, 0, -3], wobble: [5, 0.25] }),
    g: ding({ length: 1, glide: [19], step: 0.25, wave: { ratio: 2.01, index: 0.6 } }), c: tick({ wave: 'grain', glide: [24, 16], length: 0.03, step: 0.08 }),
  },
  idle: ['o - u', 'u-2 g,', 'c c - o+3'],
  happy: 'o o+4 g+7',
  curious: 'c c c - u+3',
  sleepy: 'u-4~,',
  attack: "g+7' o+5;'",
  skill: "o o+3 g g+3 g+7 u+7'/g+12",
  hurt: "g+13' o-3",
  grow: "o o+3 o+7 u+12'/g+12",
}

const tumbleslate: Voice = {
  pitch: 505, wave: NASAL, throat: 1080, bits: 5, pace: 1.05,
  sounds: {
    s: tick({ wave: { ratio: 2.71, index: 2.2 }, glide: [19, 17], length: 0.05, step: 0.06 }), o: grunt({ length: 0.13, glide: [-5, -9], flutter: undefined }),
    w: rise({ length: 0.45, glide: [-7, 5, 9, 4], swell: [0.2, 1, 1, 0], mouth: [0.6, 1.4, 1.2] }), b: thump({ length: 0.14, glide: [2, -10, -14] }),
  },
  idle: ['s s-2 s-4 o', 'o - s s', 'w; b'],
  happy: 's s+2 s+4 s+7 w+3',
  curious: 'o - s+3 w;',
  sleepy: 'o-5~ s, s-3,',
  attack: "s; s; s; s; b'",
  skill: "s, s-3 s s-3; s; s-3; s; s-3; s;' s-3;' w+7' b'",
  hurt: "b' s+5 s+2 s-2",
  grow: "s s+3 s+5 s+7 w+9'",
}

const tollgrim: Voice = {
  pitch: 98, wave: { ratio: 2.41, index: 1.9 }, throat: 520, under: [ORGAN, 0, 0.35], pace: 0.75, bits: 5, room: 0.45,
  sounds: {
    b: clang({ length: 1.4, glide: [12], step: 0.5, wave: { ratio: 1.19, index: 2.4 } }), h: hum({ length: 0.7, glide: [0, 3, -2], wave: ORGAN, mouth: [0.5, 0.8, 0.5] }),
    r: creak({ length: 0.5, glide: [24, 28, 25], wave: 'thin', flutter: [23, 0.9, 0.4], loud: 0.6 }),
  },
  idle: ['b', 'r - h;', 'b, b-5'],
  happy: 'h+4; b+7',
  curious: 'r h+4;',
  sleepy: 'h-3,/r,',
  attack: "b' b-1'",
  skill: "b' b' b~'",
  hurt: "b+6' r",
  grow: "b b+5 b+12'",
}

export const STONE: Family[] = [
  { forms: { cairnlet, cairnox, dolmenace, mosshenge }, own: { pitch: 4, wave: 'triangle', dull: 2600, pace: 0.9, under: undefined, sounds: { z: knock({ wave: 'sine', glide: [19, 17], length: 0.09, step: 0.14 }), x: knock({ wave: 'sine', glide: [15, 13], length: 0.11, step: 0.14, loud: 0.8 }) }, before: 'z x -' } },
  { forms: { quarrat, cragnaw }, own: { pitch: 5, wave: 'pulse', breath: 0.4, wobble: [28, 0.8], pace: 1.15, sounds: { z: whistle({ wave: 'square', length: 0.26, glide: [9, 9], wobble: [28, 0.5], breath: 0.3 }) }, before: 'z' } },
  { forms: { amethowl }, own: { wave: { ratio: 2, index: 0.25 }, pitch: 12, under: [GLASS, 0.08, 0.2], pace: 0.65, room: 0.6 } },
  { forms: { tumbleslate }, own: { pitch: -5, wave: WOOD, room: 0.35, dull: 2800, pace: 0.85, sounds: { z: crackle({ length: 0.35, mouth: [1.4, 0.9], flutter: [16, 1, 0.4], loud: 0.5 }) }, after: 'z' } },
  { forms: { tollgrim } },
]
