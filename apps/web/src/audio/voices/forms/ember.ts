import { bleat, chirp, clang, crackle, creak, ding, growl, grunt, howl, knock, laugh, meow, puff, purr, rise, sigh, thump, tick, trill, whoosh, yip } from '../kinds.ts'
import { grown, type Family, type Voice } from '../voice.ts'
import { BRASS, FELT, HOLLOW, NASAL, REED } from '../waves.ts'

const cinderkid: Voice = {
  pitch: 700, wave: 'thin', throat: 1500, bits: 5,
  sounds: { m: bleat(), k: knock({ wave: 'triangle', glide: [0, -9, -12], length: 0.09, step: 0.1 }), e: bleat({ length: 0.13, glide: [0, 3], step: 0.13 }) },
  idle: ['m', 'e e - m-2', 'k k - e+3'],
  happy: 'e e+2 m+5',
  curious: 'k - e+2 e+5',
  sleepy: 'm-2~ -',
  attack: "e+4' k' k'",
  skill: "e e+2 e+4 e+7 k' - k~'",
  hurt: "m+5;'",
}
const slagbuck = grown(cinderkid, {
  pitch: 335, wave: 'saw', throat: 880, grit: 1.2, pace: 1.1, bits: 5,
  sounds: { s: puff({ length: 0.14, mouth: [1.4, 0.6] }), g: grunt({ length: 0.24, glide: [2, 4, -5] }) },
  idle: ['m-4; s', 'g g-2 s', 's s - g'],
  happy: 's m+4 g+5',
  curious: 's - g+4',
  attack: "g+3' g' k'",
  skill: "s s' g+2' m+7' k' k'",
  hurt: "g+7' s",
})
const forgehorn = grown(slagbuck, {
  pitch: 142, wave: BRASS, throat: 520, grit: 0.4, pace: 0.8, room: 0.15,
  under: ['square', 12, 0.25],
  sounds: { a: clang({ length: 0.7, glide: [31], step: 0.26, wave: { ratio: 2.09, index: 2.4 } }), h: sigh({ length: 0.6, breath: 0.35, glide: [2, -5] }) },
  idle: ['a - h', 'h g', 'a a-1,'],
  happy: 'a a+3 g+7',
  curious: 'a, - g+5~',
  attack: "g' a' a'",
  skill: "a, a a+5' g~/a+12'",
  hurt: "g+5' a-3,",
})
const blazehart = grown(slagbuck, {
  pitch: 480, wave: REED, throat: 1700, grit: 0, pace: 1.15, breath: 0.12, room: 0.18,
  under: ['sine', 12, 0.3],
  sounds: {
    b: howl({ length: 0.6, glide: [-9, 0, 7, 9, 2], wobble: [7, 0.5] }),
    c: tick({ wave: 'grain', glide: [10, 4], step: 0.06 }),
    f: whoosh({ length: 0.4, mouth: [0.3, 1.2, 0.5], flutter: [30, 0.5, 0.9] }),
  },
  idle: ['f/b', 'c c c c - f,', 'b+3;'],
  happy: 'c c c b+5',
  curious: 'c c b+2',
  sleepy: 'f, b-7',
  attack: "f'/c c c b+7;'",
  skill: "c c c c c c f'/b+3 b+10;'",
  hurt: "b+9;' f",
})

const kettlewren: Voice = {
  pitch: 1180, wave: 'sine', throat: 2300, under: ['triangle', 0.15, 0.6], bits: 6, breath: 0.1,
  sounds: {
    w: rise({ length: 0.5, glide: [-9, 0, 4, 4], swell: [0.1, 0.6, 1, 0], wobble: [17, 0.4] }),
    t: chirp({ glide: [5, 0], length: 0.06 }), p: puff({ length: 0.11, mouth: [1, 2.4] }), l: trill({ length: 0.2, glide: [-7, -5], wobble: [27, 3, 'trill'] }),
  },
  idle: ['t t w;', 'l t+3', 'p p t t'],
  happy: 't t+4 w+2',
  curious: 'l - t+7',
  sleepy: 'w-9~,',
  attack: "p' w+5;'",
  skill: "l, l+1 l+2 l+4 w+3~'",
  hurt: "t+9' p' t",
}
const samovulture = grown(kettlewren, {
  pitch: 245, wave: NASAL, throat: 950, under: ['saw', -0.2, 0.5], bits: 5, pace: 0.85, breath: 0.15,
  sounds: {
    c: growl({ length: 0.32, glide: [3, 0, -4], flutter: [44, 0.8, 0.3] }),
    k: creak({ length: 0.5, glide: [19, 24, 21, 26], wave: 'thin' }),
    d: trill({ length: 0.4, wave: 'sine', glide: [26, 16], wobble: [15, 4, 'loose'] }),
    p: puff({ length: 0.35, mouth: [3, 5], swell: [0, 1, 0.5, 0] }),
  },
  idle: ['k c', 'c - p,', 'c c-3 - d,'],
  happy: 'k; d c+5',
  curious: 'c - k~',
  sleepy: 'p,~ c-4,',
  attack: "c+4' p' ",
  skill: "k p/d d+3 d+7' c+2~",
  hurt: "k+5' c-4",
})

const kilnadillo: Voice = {
  pitch: 92, wave: 'saw', throat: 480, under: ['square', 12, 0.5], bits: 5, pace: 0.9, hold: 3,
  sounds: {
    p: purr({ length: 0.8, flutter: [19, 0.95, 0.1], breath: 0.25 }),
    a: sigh({ length: 0.2, glide: [0, 9], swell: [0, 1], mouth: [1, 2] }),
    c: puff({ length: 0.16, mouth: [5, 1.4], swell: [1, 0.5, 0], step: 0.18 }),
    b: knock({ wave: 'grain', glide: [28, 20], length: 0.08, step: 0.12 }),
  },
  idle: ['p', 'p; - a c,', 'b, b, - p-2;'],
  happy: 'p+3; p+7',
  curious: 'b - p+4;',
  sleepy: 'p,~ - p-3,',
  attack: "b' b' c'",
  skill: "b b b b b p~/c'",
  hurt: "a+4' c' b",
}

const snuffox: Voice = {
  pitch: 545, wave: 'thin', throat: 1250, bits: 5, pace: 1.05, breath: 0.1,
  sounds: {
    w: yip({ length: 0.21, glide: [-2, 6, 1], mouth: [0.6, 1.6, 0.8] }),
    f: puff({ length: 0.26, mouth: [3.4, 2, 1], swell: [1, 0.5, 0.2, 0] }),
    q: ding({ length: 0.3, glide: [27], step: 0.08, wave: { ratio: 1.73, index: 1.1 } }),
    h: laugh({ length: 0.06, glide: [5, 2] }),
  },
  idle: ['w w-2', 'q - f,', 'w; h h h'],
  happy: 'w+3 w+7 h+9 h+7 q+4',
  curious: 'w - q+5',
  sleepy: 'w-5~ f,',
  attack: "w+3' f'",
  skill: "q q+3 w' f~'",
  hurt: "w+8' f,",
}
const vixtinguish = grown(snuffox, {
  pitch: 292, throat: 980, wave: HOLLOW, under: ['sine', 19, 0.25], pace: 0.85, room: 0.22, breath: 0.25,
  sounds: {
    w: howl({ length: 0.5, glide: [-2, 6, 3, -3], wobble: [6, 0.4] }),
    s: whoosh({ length: 0.6, mouth: [1, 3, 1.4] }),
    q: ding({ length: 0.5, glide: [36], step: 0.1, wave: { ratio: 1.73, index: 0.8 } }),
  },
  idle: ['w s,', 'q q-2 q-4 - s,', 'h h-2 - w-3;'],
  happy: 'q w+4 h+7 h+9',
  curious: 's, w+3;',
  sleepy: 's, w-7',
  attack: "w+5;' f' f'",
  skill: "f' f' f' - q q-4 q-9 h, h-2,",
  hurt: "w+9;' s",
})

const slagmaw: Voice = {
  pitch: 64, wave: 'saw', throat: 430, under: ['square', 12.2, 0.6], grit: 2, bits: 4, hold: 3, pace: 0.8, room: 0.25,
  sounds: {
    r: growl({ length: 1, glide: [0, 5, 3, -4], flutter: [21, 0.7, 0.4] }),
    g: ding({ length: 0.4, glide: [57], step: 0.09, loud: 0.6 }),
    x: crackle({ length: 0.7, mouth: [3, 6], flutter: [24, 1, 1], loud: 0.8 }),
    m: meow({ length: 0.6, glide: [12, 17, 10] }),
    j: thump({ length: 0.2, glide: [26, 10, 5], step: 0.2 }),
  },
  idle: ['r-2', 'x/r-4,', 'g g+3 g-2 - r;'],
  happy: 'm - r+5;',
  sleepy: 'r-5,/x,',
  attack: "r+4;' j'",
  skill: "x, r+2 r+7'/x' j'/g'",
  hurt: "m+5' x",
  grow: "r; r+4; r+9'",
}

export const EMBER: Family[] = [
  { forms: { cinderkid, slagbuck, forgehorn, blazehart }, own: { pitch: -4, dull: 1100, room: 0.55, grit: 0.8, sounds: { z: crackle({ length: 0.16, loud: 0.5, mouth: [1, 0.6] }) }, after: 'z' } },
  { forms: { kettlewren, samovulture }, own: { pitch: -8, wave: FELT, wobble: [9, 1.1], under: ['sine', 12, 0.35], pace: 0.85 } },
  { forms: { kilnadillo }, own: { pitch: -3, pace: 0.7, breath: 0.9, dull: 1300, under: ['sine', 12, 0.4] } },
  { forms: { snuffox, vixtinguish }, own: { pitch: -5, wave: 'sine', breath: 0.75, dull: 2600, pace: 0.85, sounds: { z: puff({ length: 0.3, mouth: [2, 1], loud: 0.35 }) }, before: 'z' } },
  { forms: { slagmaw } },
]
