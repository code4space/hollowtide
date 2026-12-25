import { bark, clang, creak, ding, drip, grunt, hoot, hum, knock, laugh, pluck, puff, purr, squeak, tick, toot, trill, tweet, whoosh, yip } from '../kinds.ts'
import { grown, type Family, type Voice } from '../voice.ts'
import { BRASS, FELT, GLASS, HOLLOW, NASAL, SONG, WOOD } from '../waves.ts'

const thimbloom: Voice = {
  pitch: 1520, wave: 'triangle', throat: 2400, bits: 6, loud: -2, breath: 0.15,
  sounds: {
    s: puff({ length: 0.05, mouth: [1, 1.6], step: 0.08 }), i: squeak({ length: 0.07, glide: [0, 4, 3] }),
    d: drip({ glide: [-9, -2, -3], length: 0.2 }),
  },
  idle: ['d - i s', 's s - d', 'i~ s,'],
  happy: 'i i+3 d+5 i+7~',
  curious: 's s i+4',
  sleepy: 's, - s, - i-9~,',
  attack: "s' i+5~'",
  skill: "s s d d+4 d+7 d+12 i+9~",
  hurt: "i+7' s",
}
const brambloom = grown(thimbloom, {
  pitch: 640, wave: 'pulse', throat: 1350, loud: 0, breath: 0.1, bits: 5, pace: 1.15,
  sounds: {
    o: grunt({ length: 0.12, glide: [4, 7, 0], flutter: undefined }), r: whoosh({ length: 0.3, mouth: [1.6, 2.6, 1.8], flutter: [34, 0.8, 0.9], loud: 0.7 }),
    n: yip({ length: 0.15, glide: [-5, 4, 2] }),
  },
  idle: ['n - o o', 'r, n-2', 'o o+2 - o'],
  happy: 'o o+2 o+4 n+7 r',
  curious: 'o - n+3',
  sleepy: 'n-6~ r,',
  attack: "r' n+3' o'",
  skill: "o o+3 o+5 n+9 r' d+5 d+9",
  hurt: "n+8' o-3",
})
const hedgerow = grown(brambloom, {
  pitch: 128, wave: FELT, throat: 560, under: ['pulse', 12, 0.35], pace: 0.75, room: 0.15, breath: 0.12,
  sounds: {
    m: hum({ length: 0.75, glide: [-2, 0, 5], mouth: [0.6, 0.9, 0.8] }), g: creak({ length: 0.45, glide: [22, 27, 24], wave: 'thin', loud: 0.6 }),
    r: whoosh({ length: 0.6, mouth: [3, 5, 3.4], flutter: [22, 0.7, 1], loud: 0.6 }), d: ding({ length: 0.4, glide: [43], loud: 0.5 }),
  },
  idle: ['m', 'r/m-4', 'g - m;'],
  happy: 'm+4; m+7; d d+4',
  curious: 'g m+3',
  sleepy: 'm-5~/r,',
  attack: "g' r'/m-3;'",
  skill: "m; m+4; m+7~/r d d+4 d+7",
  hurt: "m+9;' r",
})
const briarmour = grown(brambloom, {
  pitch: 215, wave: HOLLOW, throat: 700, grit: 0.8, pace: 0.9, bits: 4,
  sounds: {
    h: grunt({ length: 0.26, glide: [0, 2, -5], flutter: [52, 0.4] }), t: tick({ wave: 'grain', glide: [30, 22], length: 0.03, step: 0.055 }),
    o: bark({ length: 0.22, glide: [3, 0, -7] }),
  },
  idle: ['h', 't t t - h-2', 'h - - t,'],
  happy: 't t t h+5',
  curious: 'h - t t+4',
  sleepy: 'h-3~,',
  attack: "t' o' o-3'",
  skill: "h - - t t t t t' o+2~'",
  hurt: "t' h-3",
})

const sporrow: Voice = {
  pitch: 1750, wave: 'pulse', throat: 3000, bits: 5, pace: 1.1,
  sounds: {
    t: tweet({ length: 0.08, glide: [4, 0, 6] }), r: trill({ length: 0.22, glide: [2, -2], wobble: [31, 5, 'trill'] }),
    c: bark({ length: 0.12, wave: 'grain', glide: [-10, -16], mouth: [0.7, 0.3], breath: 0.6, step: 0.13 }),
  },
  idle: ['t t+2 t', 'r t c', 't; t; t+3; t; r'],
  happy: 't t+4 t t+4 r+5',
  curious: 't - t+5',
  sleepy: 'r-9~ -',
  attack: "t+3' c' c-3'",
  skill: "t; t+2; t+4; r+5 c' c' c-4'",
  hurt: "t+7' c",
}
const toadstork = grown(sporrow, {
  pitch: 300, wave: WOOD, throat: 1150, pace: 0.95, bits: 5,
  sounds: {
    k: knock({ wave: 'square', glide: [17, 14], length: 0.05, step: 0.075 }), g: purr({ length: 0.45, glide: [-5, -3, -8], flutter: [29, 0.95, 0.15], breath: 0.15 }),
    s: whoosh({ length: 0.5, mouth: [0.8, 2.2, 0.6], loud: 0.6 }),
  },
  idle: ['k k k - k', 'g', 'k k - g-3;'],
  happy: 'k k k+3 k+5 g+7;',
  curious: 'g; - k+4',
  sleepy: 'g-3~, k,',
  attack: "k' k' k' g+5;'",
  skill: "k, k; k; k; k; k;' k;' k;' s'/g",
  hurt: "k+9' g-4;",
})

const mangrave: Voice = {
  pitch: 74, wave: WOOD, throat: 520, under: ['saw', 12, 0.3], pace: 0.75, room: 0.3, bits: 5, hold: 3,
  sounds: {
    c: creak({ length: 0.9, glide: [5, 9, 4, 12], flutter: [15, 0.95, 0.6] }), w: whoosh({ length: 1, mouth: [0.7, 1.5, 0.6], loud: 0.7 }),
    l: ding({ length: 0.6, glide: [50], loud: 0.4 }), h: hum({ length: 0.9, glide: [7, 10, 5], wave: 'triangle' }), k: knock({ glide: [26, 19], length: 0.12, step: 0.16 }),
  },
  idle: ['c', 'w/c-4', 'k k-3 - l,'],
  happy: 'h/l c+5;',
  curious: 'k - c+4',
  sleepy: 'h-4/w,',
  attack: "k' c+7;'",
  skill: "k k-3 k-5' w/c+3 h+5/l'",
  hurt: "c+12;' k-5",
}

const trumpetal: Voice = {
  pitch: 415, wave: BRASS, throat: 2300, bits: 6, pace: 1,
  sounds: {
    t: toot({ length: 0.13, glide: [-2, 0], step: 0.15 }), a: toot({ length: 0.42, glide: [-5, 0, 7, 5], wobble: [8, 0.4] }),
    p: puff({ length: 0.08, mouth: [0.5, 1], loud: 0.6 }), b: toot({ length: 0.3, glide: [-12, -12, -14], mouth: [0.4, 0.6] }),
  },
  idle: ['t t+5', 'p - a;', 'b t-5 t'],
  happy: 't t+4 t+7 a+5',
  curious: 'p p - t+2',
  sleepy: 'b~ p,',
  attack: "a+5;' b'",
  skill: "t t; t; t+5 t+9 a+7~'",
  hurt: "a+7;' b-3,",
}
const elephanfare = grown(trumpetal, {
  pitch: 176, throat: 1500, chord: [0, 7, 12], under: ['pulse', 24, 0.2], pace: 0.85, room: 0.2,
  sounds: { b: toot({ length: 0.4, glide: [-5, -5, -7], mouth: [0.5, 0.9, 0.7] }), d: clang({ length: 0.4, glide: [30], step: 0.15, wave: { ratio: 1.71, index: 4 }, loud: 0.5 }) },
  idle: ['b t t+5', 'a', 't t - b-2'],
  happy: 't t+4 t+7 a+7/d',
  curious: 'b; - t+7',
  attack: "b' a+5;'/d'",
  skill: "t t; t; t+3 t+7 a+12~'/d'",
  hurt: "a+9;' b-5",
})

const glasshush: Voice = {
  pitch: 830, wave: 'sine', throat: 2600, under: ['sine', 24.1, 0.18], pace: 0.7, room: 0.45, bits: 7, loud: -1,
  sounds: {
    g: ding({ length: 1.1, glide: [12], step: 0.3, wave: { ratio: 4.2, index: 0.35 } }), t: pluck({ wave: GLASS, glide: [24], length: 0.35, step: 0.1, loud: 0.5 }),
    s: whoosh({ length: 0.9, mouth: [1.1, 1.4, 0.7], loud: 0.5 }), o: hoot({ length: 0.7, glide: [-3, 0, -2] }),
  },
  idle: ['o', 'g - t+2 t-3', 's/t+7 t+4 - t'],
  happy: 'g t+4 t+7 g+7',
  curious: 'o; - g+4',
  sleepy: 's,/o-5',
  attack: "g+7'/s' t+9' t+3'",
  skill: "o/g g+7 t+12 t+9 t+7 t+4 s~",
  hurt: "t+12' t+5' g-2",
}

export const BLOOM: Family[] = [
  { forms: { thimbloom, brambloom, hedgerow, briarmour }, own: { pitch: -5, wave: 'sine', breath: 0.9, dull: 2200, loud: -2.5, pace: 0.75, under: ['triangle', 12, 0.2] } },
  { forms: { sporrow, toadstork }, own: { pitch: -15, grit: 1.4, room: 0.4, wave: 'saw', throat: 0.45, pace: 0.85, under: ['square', -12, 0.5] } },
  { forms: { mangrave }, own: { pitch: 5, wave: 'saw', grit: 0.4, breath: 0.15, room: 0.4, sounds: { z: creak({ length: 0.6, glide: [19, 14, 16], flutter: [9, 1, 0.5] }) }, before: 'z' } },
  { forms: { trumpetal, elephanfare }, own: { wave: SONG, pitch: 4, throat: 0.55, room: 0.3, wobble: [6, 0.5], pace: 0.85, sounds: { m: toot({ wave: 'sine', glide: [12, 14, 14], length: 0.22, loud: 0.5 }) }, after: '- m' } },
  { forms: { glasshush }, own: { pitch: -7, wave: 'triangle', chord: [0, 4], dull: 2400, sounds: { z: laugh({ wave: NASAL, length: 0.05, glide: [19, 15], loud: 0.25, mouth: undefined }) }, after: 'z z-2' } },
]
