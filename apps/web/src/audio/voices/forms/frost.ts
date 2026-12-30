import { bark, creak, honk, hum, knock, laugh, meow, moo, peep, pluck, puff, purr, sigh, squeak, toot, trill, whistle, whoosh, yawn, zap } from '../kinds.ts'
import { grown, type Family, type Voice } from '../voice.ts'
import { BRASS, FELT, GLASS, HOLLOW, NASAL, REED, SONG } from '../waves.ts'

const erminkle: Voice = {
  pitch: 1180, wave: GLASS, throat: 2500, bits: 6, pace: 1.1,
  sounds: {
    t: laugh({ length: 0.05, glide: [2, 0], breath: 0.05 }), h: squeak({ length: 0.12, glide: [5, 9, 4] }),
    c: pluck({ wave: { ratio: 3.9, index: 0.8 }, glide: [14], length: 0.2, step: 0.09 }), y: whistle({ length: 0.22, wave: undefined, glide: [4, -3], wobble: undefined }),
  },
  idle: ['t t h', 'y - t t', 'c h-3'],
  happy: 't t+2 t+4 h+5 c+7',
  curious: 'c - h+3',
  sleepy: 'y-8~, -',
  attack: "h+5;' t' t' t'",
  skill: "y~ - c c+4 c+7 h+7'",
  hurt: "h+9;' y-2",
}
const erminence = grown(erminkle, {
  pitch: 610, throat: 1550, pace: 0.9, wave: REED, under: ['sine', 24, 0.12],
  sounds: {
    a: sigh({ length: 0.12, glide: [-6, -5], breath: 0.8 }), n: toot({ length: 0.17, glide: [0, 0, 0], mouth: [0.8, 1.2, 1], step: 0.2 }),
    y: whistle({ length: 0.4, wave: undefined, glide: [5, 5, 0], mouth: [1, 1.2, 0.8] }),
  },
  idle: ['a a n+5', 'n n+5 n', 'c - y-2'],
  happy: 'n n+4 y+7',
  curious: 'a - n+4',
  sleepy: 'y-7~,',
  attack: "n+7' n' c'",
  skill: "a - n n+5 n+4 n+9 c+4 c+7 y+7'",
  hurt: "n+11;' y-3;",
})
const rimeregent = grown(erminence, {
  pitch: 262, throat: 1350, pace: 0.75, room: 0.45, wave: SONG, chord: [0, 7],
  sounds: {
    y: hum({ length: 0.8, glide: [0, 2, 0, -2], mouth: [0.6, 1.1, 0.7], wobble: [5, 0.3] }), c: pluck({ wave: { ratio: 3.9, index: 0.7 }, glide: [36], length: 0.7, step: 0.13, loud: 0.6 }),
    n: hum({ length: 0.32, glide: [0, 0], mouth: [0.8, 1.1] }), s: whoosh({ length: 0.8, mouth: [3, 5, 2.5], loud: 0.4 }),
  },
  idle: ['y', 'c c-2 c-5 n', 'n+5 y;'],
  happy: 'c c+4 c+7 y+5',
  curious: 'n - y+4;',
  sleepy: 'y-5/s,',
  attack: "n+7' n+5' c+12'",
  skill: "n n+5 n+7 y+12~'/c+12 c+9 c+7",
  hurt: "c+13' y+3;",
  grow: "n n+5 n+9 y+12'/c+12",
})
const stoatiletto = grown(erminence, {
  pitch: 420, throat: 1250, wave: 'triangle', breath: 0.55, pace: 0.95, loud: -1, room: 0.2,
  sounds: {
    s: zap({ length: 0.3, wave: { ratio: 5.3, index: 1.4 }, glide: [24, 36, 34], swell: [0.2, 1, 0.3, 0], loud: 0.8 }), m: hum({ length: 0.28, glide: [2, 0, -3], mouth: [0.8, 1.2, 0.6] }),
    n: bark({ length: 0.1, glide: [1, -1], breath: 0.6 }),
  },
  idle: ['m m-4', 'n - m-2', 's, m;'],
  happy: 'm+3; n+5 s,',
  curious: 'n - m+5',
  sleepy: 'm-5~,',
  attack: "n' s'",
  skill: "m; m-3; - - s' s+5' n-5,",
  hurt: "n+9' m-5;",
  grow: "m; m+3; m+7 s+5'",
})

const yaklet: Voice = {
  pitch: 238, wave: FELT, throat: 690, under: ['pulse', 0, 0.35], bits: 5, pace: 0.95,
  sounds: { m: moo({ length: 0.5, glide: [-5, 0, 1, -3] }), u: moo({ length: 0.22, glide: [0, 3] }), k: knock({ wave: 'sine', glide: [9, -2, -5], length: 0.12 }), s: puff({ length: 0.12, mouth: [2.4, 1.2] }) },
  idle: ['m', 'k - u', 'u u-3 s,'],
  happy: 'u u+4 m+5',
  curious: 'm - u+4',
  sleepy: 'm-3~, s,',
  attack: "s' k' u+3'",
  skill: "u u+2 u+4 m+7~'",
  hurt: "k' u+7",
}
const shiveryak = grown(yaklet, {
  pitch: 82, throat: 640, wave: BRASS, under: [FELT, 12, 0.7], pace: 0.78, room: 0.25, hold: 3,
  sounds: {
    m: moo({ length: 1.1, glide: [-3, 2, 1, -4] }), h: hum({ length: 0.9, glide: [7, 7, 5], wobble: [4, 0.3], mouth: [0.6, 0.8, 0.6] }), i: pluck({ wave: { ratio: 3.9, index: 0.9 }, glide: [52], length: 0.4, step: 0.08, loud: 0.4 }),
    k: knock({ glide: [24, 12, 8], length: 0.2, step: 0.22 }), s: puff({ length: 0.4, mouth: [5, 2.5] }),
  },
  idle: ['h', 'm;/i i-3', 's, h-5;'],
  happy: 'h+5; i i+4 i+7 m+7;',
  curious: 'i - m+3;',
  sleepy: 'h-5/s,',
  attack: "s' m+5;'/k'",
  skill: "k k' i i+3 i+5 m+5~'",
  hurt: "k' m+9;",
  grow: "h; h+4; h+7; m+9'",
})

const borealynx: Voice = {
  pitch: 268, wave: NASAL, throat: 1100, bits: 5, pace: 0.88, room: 0.35, breath: 0.12,
  sounds: {
    w: meow({ length: 0.75, glide: [-5, 7, 4, -6], mouth: [0.5, 1.6, 1.2, 0.4], flutter: [31, 0.35, 0.2] }), v: whistle({ length: 0.7, glide: [31, 36, 33, 38], wobble: [4, 0.6], loud: 0.55 }),
    p: purr({ length: 0.6, glide: [-12, -11, -13], flutter: [26, 0.95, 0.1] }), y: yawn({ glide: [-2, 9, -9] }),
  },
  idle: ['p', 'y', 'v, w-3;'],
  happy: 'p; w+5; v',
  curious: 'v; - w+2;',
  sleepy: 'y-3 p,',
  attack: "w+5;' p+9;'",
  skill: "v v+3 w~'/v+7'",
  hurt: "w+12;' p,",
  grow: "p w; w+5; w+10'/v+5",
}

const floeling: Voice = {
  pitch: 980, wave: 'square', throat: 1700, under: ['sine', 12, 0.4], bits: 6, pace: 1.05,
  sounds: {
    p: peep({ length: 0.09, glide: [-3, 2, 0], mouth: [0.7, 1.3] }), i: creak({ length: 0.22, glide: [14, 9, 15], wave: 'triangle', flutter: [31, 0.7, 0.3], loud: 0.6 }),
    w: trill({ length: 0.3, glide: [0, 3, -2], wobble: [13, 3, 'trill'], mouth: [0.8, 1.3, 0.8] }),
  },
  idle: ['p w;', 'i - p-2', 'p p p'],
  happy: 'p p+2 p+4 w+5',
  curious: 'i - p+4~',
  sleepy: 'w-8~, i,',
  attack: "p+5' p+5' i'",
  skill: "i i+3 p p p+5 w+7~'",
  hurt: "w+9;' p-3",
}
const floemperor = grown(floeling, {
  pitch: 312, throat: 1050, wave: BRASS, under: [BRASS, 0.75, 0.9], pace: 0.82, room: 0.25, bits: 5,
  sounds: {
    p: honk({ length: 0.13, glide: [0, 1], step: 0.15 }), w: honk({ length: 0.6, glide: [-2, 2, 1, -3], swell: [0.3, 1, 0.9, 0], mouth: [0.7, 1.2, 0.8] }),
    i: pluck({ wave: { ratio: 3.4, index: 0.9 }, glide: [29], length: 0.4, step: 0.1, loud: 0.5 }),
  },
  idle: ['p p p w;', 'w-3', 'i i+4 - p'],
  happy: 'p p+2 p+4 w+7',
  curious: 'i - w+3;',
  sleepy: 'w-7, i,',
  attack: "p+5' w+4;'",
  skill: "p p; p; p; w+5~'/i+7 i+12'",
  hurt: "w+9;' i-3",
  grow: "p p+4 p+7 w+12'/i+12",
})

export const FROST: Family[] = [
  { forms: { erminkle, erminence, rimeregent, stoatiletto }, own: { pitch: -3, wave: 'sine', under: ['sine', 19, 0.2], throat: 0.7, pace: 0.85, sounds: { z: pluck({ wave: { ratio: 4.7, index: 0.6 }, glide: [22], length: 0.3, step: 0.15, loud: 0.8 }) }, before: 'z z' } },
  { forms: { yaklet, shiveryak }, own: { pitch: 4, wave: HOLLOW, throat: 0.6, room: 0.6, dull: 1300, pace: 0.75, under: ['sine', 12, 0.8] } },
  { forms: { borealynx }, own: { wave: 'sine', pitch: 14, under: ['sine', 12.1, 0.4], breath: 0.03, wobble: [6, 0.5], room: 0.5, sounds: { z: yawn({ wave: NASAL, length: 0.6, glide: [-17, -9, -24], loud: 0.7 }) }, after: 'z' } },
  { forms: { floeling, floemperor }, own: { pitch: -7, wave: FELT, breath: 0.2, dull: 1900, room: 0.2, sounds: { z: trill({ wave: 'sine', length: 0.18, glide: [19, 12], wobble: [16, 6, 'loose'], loud: 0.4 }) }, after: 'z' } },
]
