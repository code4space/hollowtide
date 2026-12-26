import { bubble, chirp, creak, ding, gurgle, hoot, hum, knock, meow, puff, purr, rise, sigh, squeak, throb, tick, trill, whoosh, yawn } from '../kinds.ts'
import type { Family, Voice } from '../voice.ts'
import { FELT, HOLLOW, REED, SONG, WOOD } from '../waves.ts'

// Round, and always with something on the stove
const inkeeper: Voice = {
  pitch: 236, wave: HOLLOW, throat: 820, under: ['triangle', 12, 0.25], bits: 7, room: 0.2, pace: 0.95,
  sounds: {
    b: bubble({ length: 0.07, glide: [12, 24], step: 0.085, loud: 0.7 }),
    o: hoot({ length: 0.3, glide: [-3, 5, 2], mouth: [0.5, 1.5, 0.8], breath: 0.1 }),
    m: hum({ length: 0.36, glide: [0, 3, 1], mouth: [0.5, 0.9, 0.5], wobble: [5, 0.25] }),
    l: ding({ length: 0.34, glide: [26], step: 0.12, wave: { ratio: 2.76, index: 0.9 }, loud: 0.55 }),
    c: knock({ wave: WOOD, glide: [13, 9, 8], length: 0.08, step: 0.12 }),
    g: gurgle({ length: 0.3, glide: [2, 7, -2], swell: [0.5, 1, 0.7, 0], breath: 0.15 }),
    x: throb({ length: 0.2, glide: [9, -2, -7], breath: 0.35, mouth: [1.6, 0.6] }),
  },
  idle: ['b b+3 b+1 m', 'l l - o', 'c - b b+4, g-3'],
  happy: "l l+3 o+2 o+7'",
  curious: 'b, o+4~',
  sleepy: 'm-3~, b, - b-4,',
  attack: "g+3 x' c'",
  skill: "l b b+2 b+4 l+3 - g+2; o+5' o+9~'/m+4",
  hurt: "x+7;' c, b,",
  faint: 'o+2 o-3~, b-5, - c-4,',
  grow: "l b b+3 l+4 b+7 o+5 o+12~'/m+7",
}

// Whispers, and forgets to
const insomnolotl: Voice = {
  pitch: 590, wave: SONG, throat: 1250, bits: 7, pace: 1.05,
  sounds: {
    s: puff({ length: 0.13, mouth: [0.7, 1.5, 0.9], swell: [0.2, 1, 0.3, 0], breath: 0, step: 0.12 }),
    w: hum({ length: 0.2, glide: [2, 0, -2], breath: 0.85, mouth: [1.3, 0.7], loud: 0.6, wobble: undefined }),
    o: meow({ length: 0.24, glide: [-2, 5, 3], swell: [0.4, 1, 1, 0], mouth: [0.8, 1.7, 1.1], loud: 1.5 }),
    f: puff({ length: 0.1, mouth: [2, 0.6], swell: [1, 0.2, 0] }),
  },
  idle: ["s s w, s o+3'", 's w s, w-3', "w s s, - o'"],
  happy: "s w+3 o+4 o+9'",
  curious: 's s, w+4~',
  sleepy: 'w-3~, s, - s,',
  attack: "s; o+7' f'",
  skill: "s s w s; f' o+5' o+12~'",
  hurt: "o+8;' s, s,",
  faint: 'w+4 w-4~, s,',
  grow: "s w o o+4 o+7 o+12~'",
}

// A wet finger on the rim
const pufferglass: Voice = {
  pitch: 660, wave: 'sine', throat: 2200, bits: 8, hold: 1, room: 0.45, pace: 0.9, loud: -1,
  sounds: {
    b: puff({ length: 0.1, mouth: [0.5, 0.9], swell: [0.2, 1, 0], loud: 0.4, step: 0.12 }),
    g: hum({ length: 0.75, glide: [-1, 0, 0, 2.5, 1.5], swell: [0, 0.7, 1, 0.8, 0], wave: { ratio: 2.99, index: 0.35 }, wobble: [6, 0.18] }),
    n: ding({ length: 0.42, glide: [7, 7, 8], step: 0.17, wave: { ratio: 2.4, index: 0.5 } }),
    q: squeak({ length: 0.5, glide: [17, 14, 15, 9, 4], swell: [0.4, 1, 0.8, 0.5, 0], wave: undefined, wobble: [17, 0.6], loud: 0.8 }),
    k: tick({ wave: { ratio: 3.1, index: 0.6 }, glide: [19, 18], length: 0.05, step: 0.16, loud: 0.7 }),
  },
  idle: ['b, g', 'b, g-4; n', 'k - k, g-2,'],
  happy: 'b n g+5',
  curious: 'b, g+3',
  sleepy: 'b, g-9~, k,',
  attack: "b' g+7;' n+5'",
  skill: "b b+2 b+4' g; g+4; q+3'/g+12~'",
  hurt: "n+11' q,",
  faint: 'b, q-3~',
  grow: "b g; g+4; g+7; g+12~'",
}

// Three short, one long
const reelectric: Voice = {
  pitch: 720, wave: 'pulse', throat: 1900, bits: 5, hold: 2, pace: 1.15,
  sounds: {
    r: tick({ wave: REED, length: 0.032, glide: [10, -6], step: 0.062, mouth: [1.6, 1] }),
    z: rise({ length: 0.22, glide: [-8, 3, 16, 21], swell: [0.3, 1, 0.9, 0], wave: 'thin' }),
    y: whoosh({ length: 0.2, wave: 'saw', glide: [20, 6, -9], swell: [1, 0.8, 0], mouth: [2, 0.8] }),
    i: chirp({ length: 0.1, glide: [0, 6, 4] }),
    t: trill({ length: 0.26, glide: [-3, 2], wobble: [31, 5, 'trill'], mouth: [0.8, 1.6] }),
  },
  idle: ['r r+1 r+2 r+4 r+5 r+7 z', 'r r r t~', 'i i+3 - r+7 r+5 r+3 r,'],
  happy: 'r r+3 r+6 r+9 z+3 i+9',
  curious: 'r r+2 r+4 - i+5~',
  sleepy: 'r r-1, - r-3, - r-5, t-12,',
  attack: "r' r+4' y+2'",
  skill: "r r+1 r+2 r+3 r+5 r+7 r+9 r+12 y+5' - z+5~'",
  hurt: "y+5;' i-4 r,",
  faint: 't+3 y-7~, r-9,',
  grow: "r r+2 r+4 i+2 i+7 z+7~'",
}

// Slow, and nearly a purr
const tortock: Voice = {
  pitch: 128, wave: FELT, throat: 480, under: ['triangle', 12, 0.35], bits: 6, room: 0.25, pace: 0.72,
  sounds: {
    t: knock({ wave: WOOD, glide: [22, 17, 16], length: 0.09, step: 0.3 }),
    k: knock({ wave: WOOD, glide: [17, 12, 11], length: 0.11, step: 0.3 }),
    p: purr({ length: 0.62, flutter: [19, 0.85, 0.15], breath: 0.25, loud: 0.7 }),
    m: hum({ length: 0.5, glide: [0, 3, 1], mouth: [0.6, 1.3, 0.7], wobble: [3, 0.25] }),
    c: bubble({ wave: 'triangle', length: 0.17, glide: [31, 31, 27, 27], swell: [0.5, 1, 1, 0], step: 0.2 }),
    y: yawn({ length: 0.6, glide: [2, 6, -4], breath: 0.1 }),
    s: creak({ length: 0.3, glide: [7, 11, 8], loud: 0.5 }),
  },
  idle: ['t/p k', 'm - t, k,', 't/p k t, c'],
  happy: 't c c-4 m+5/k',
  curious: 't k, m+4',
  sleepy: 'y-3 t, - k,',
  attack: "s; t' k'/m-3'",
  skill: "k t k/m t/m+3 c' c-4' c+3'/m+7~'",
  hurt: "k+5;' m+6;",
  faint: 'm+4 m-4~, k-3,',
  grow: "t m k m+4 t m+7 c+5'",
}

export const DREAMS: Family[] = [
  { forms: { inkeeper }, own: { pitch: -7, wave: FELT, throat: 0.7, dull: 1300, room: 0.5, pace: 0.85, sounds: { z: ding({ length: 0.6, glide: [14], wave: { ratio: 2, index: 0.5 }, loud: 0.5 }) }, after: 'z' } },
  { forms: { insomnolotl }, own: { pitch: -5, wave: 'triangle', throat: 0.65, dull: 1900, room: 0.35, sounds: { z: sigh({ length: 0.24, wave: 'air', mouth: [0.6, 1.2], loud: 0.5 }) }, before: 'z' } },
  { forms: { pufferglass }, own: { pitch: -7, under: ['triangle', 12, 0.5], dull: 1700, wobble: [4, 0.7], room: 0.6, sounds: { z: ding({ length: 0.5, glide: [-5], wave: { ratio: 1.5, index: 0.8 }, loud: 0.8 }) }, after: 'z' } },
  { forms: { reelectric }, own: { sides: 'across', pitch: -8, wave: REED, pace: 0.8, dull: 2100, room: 0.3 } },
  { forms: { tortock }, own: { pitch: 6, wave: 'sine', dull: 1100, room: 0.55, pace: 0.9, sounds: { z: ding({ length: 0.8, glide: [19], wave: { ratio: 2, index: 0.6 }, loud: 0.7 }) }, before: 'z' } },
]
