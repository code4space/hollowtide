import { bark, bubble, clang, crackle, ding, grunt, honk, hoot, howl, hum, knock, laugh, moo, munch, pluck, puff, purr, sigh, squeak, thump, tick, toot, trill, whistle, whoosh, yawn, zap } from '../kinds.ts'
import { grown, type Family, type Voice } from '../voice.ts'
import { BRASS, FELT, GLASS, HOLLOW, NASAL, ORGAN, REED, SONG, WOOD } from '../waves.ts'

const crumbino: Voice = {
  pitch: 168, wave: HOLLOW, throat: 480, under: ['sine', 12, 0.5], bits: 7, pace: 0.95, dull: 4200,
  sounds: {
    m: hum({ length: 0.42, glide: [-3, 0, 1, -2], mouth: [0.5, 1.1, 0.6], wobble: undefined }), o: moo({ length: 0.3, glide: [-2, 3, 5], mouth: [0.5, 1, 1.4] }),
    k: crackle({ length: 0.3, mouth: [4.2, 6], flutter: [36, 1, 1], swell: [1, 0.6, 0.5, 0], loud: 0.5 }), p: thump({ length: 0.13, glide: [9, -3, -9], step: 0.15 }),
  },
  idle: ['p, m~/k', 'p p, - o~', 'm; o;/k'],
  happy: 'p p+2 p+5 o+4/k',
  curious: 'k, - o+3',
  sleepy: 'm-4~/k,',
  attack: "p' p-3' k'",
  skill: "p, p m~/k p' p-2' o+7'/k'",
  hurt: "p' o+7;",
  grow: "p m; m+4; o+7~'/k",
}
const breadnought = grown(crumbino, {
  pitch: 84, wave: SONG, throat: 400, under: [FELT, 12, 0.5], pace: 0.78, room: 0.14, bits: 6,
  sounds: {
    m: hum({ length: 0.85, glide: [-2, 1, 1, -4], mouth: [0.6, 1.2, 0.6], wobble: undefined }), o: moo({ length: 0.6, glide: [-4, 3, 2, -3], mouth: [0.5, 1.4, 0.7] }),
    k: crackle({ length: 0.7, mouth: [5, 7.5, 5], flutter: [24, 1, 1], swell: [0.4, 1, 0.5, 0], loud: 0.45 }), p: thump({ length: 0.26, glide: [21, 4, -2], step: 0.24 }),
  },
  idle: ['m/k', 'p p-2 k, o;', 'o-3 k,'],
  happy: 'o+4; p p+3 o+7;/k',
  curious: 'k; - o+3;',
  sleepy: 'm-5/k,',
  attack: "p' o+7;'/k'",
  skill: "k m; m+4; p' p+2' o+7~'/k",
  hurt: "p' o+8; k,",
  grow: "p m; o+4; o+9~'/k",
})

const chimlet: Voice = {
  pitch: 520, wave: 'triangle', throat: 1250, under: [REED, 0, 0.4], breath: 0.3, bits: 6, pace: 1, dull: 5200,
  sounds: {
    c: bark({ length: 0.09, glide: [-2, -7], breath: 1.1, mouth: [1.2, 0.7], step: 0.13 }), v: hum({ length: 0.52, glide: [2, 5, 1, -4], mouth: [0.6, 1.3, 0.7], wobble: undefined, breath: 0.25 }),
    k: crackle({ length: 0.22, mouth: [1.8, 2.6], flutter: [54, 1, 1], loud: 0.55 }), u: toot({ length: 0.16, glide: [-3, 1], mouth: [0.6, 1.1], breath: 0.2 }),
  },
  idle: ['c c, - v', 'v-2 k,', 'u - c, v;'],
  happy: 'u u+3 v+5 k',
  curious: 'c, - u+4~',
  sleepy: 'v-5~ c,',
  attack: "c' c-2' k'",
  skill: "c c; v~ k k+3 v+7;'",
  hurt: "u+8;' c c-3,",
  grow: "c c u+3 u+5 v+9~'/k",
}
const fumigator = grown(chimlet, {
  pitch: 116, wave: REED, throat: 560, under: ['pulse', 12, 0.3], breath: 0.35, pace: 0.8, room: 0.2, grit: 0.5,
  sounds: {
    c: bark({ length: 0.2, glide: [4, -3, -8], breath: 1.2, mouth: [1.4, 0.6], step: 0.24 }), v: hum({ length: 0.75, glide: [0, 5, 3, -5], mouth: [0.5, 1.4, 0.7], wobble: undefined, breath: 0.3 }),
    k: crackle({ length: 0.45, mouth: [3, 4.6], flutter: [38, 1, 1], loud: 0.5 }), u: grunt({ length: 0.24, glide: [0, 4, 1], breath: 0.5, flutter: [24, 0.7, 0.4] }),
    s: puff({ length: 0.5, mouth: [2, 5, 3], swell: [0, 1, 0.4, 0], loud: 0.5 }),
  },
  idle: ['c c-2 - v;', 'v-3 k,', 'u s, u-3'],
  happy: 'u u+4 v+7;/k',
  curious: 'c, - v+3;',
  sleepy: 'v-5 s,',
  attack: "c' k'/c-4'",
  skill: "s u u+3 c' c-2' v+7~'/k",
  hurt: "u+9' k'",
  faint: 'v~,',
  grow: "c u+3 u+7 v+12~'/s",
})

const capybarrow: Voice = {
  pitch: 98, wave: 'triangle', throat: 420, under: [FELT, 12, 0.45], bits: 7, pace: 0.72, room: 0.18, dull: 2600,
  sounds: {
    h: hum({ length: 1.15, glide: [0, 0, 0, -1], swell: [0, 0.8, 1, 0.8, 0], mouth: [0.7, 0.9, 0.7], wobble: undefined }), g: grunt({ length: 0.2, glide: [2, 0], breath: 0.15, flutter: [17, 0.6] }),
    n: munch({ length: 0.11, mouth: [3, 1.2], step: 0.21, loud: 0.7 }), z: hum({ length: 0.5, glide: [24, 24], wave: 'thin', wobble: [31, 0.7], loud: 0.16 }),
  },
  idle: ['h', 'n n n g', 'g h-2;'],
  happy: 'g g+4 h+5;/z',
  curious: 'n - g+3~',
  sleepy: 'h-3/z,',
  attack: "g+5' h+7;'",
  skill: "h;/z h+4;/z h+7~'/z+5",
  hurt: "g+9' h+3;",
  grow: "g h; h+5; h+9'/z",
}

const aspicle: Voice = {
  pitch: 990, wave: 'thin', throat: 1700, breath: 0.4, bits: 6, pace: 1.05, loud: -0.5,
  sounds: {
    i: squeak({ length: 0.14, glide: [-2, 3, 1], breath: 0.2 }), r: trill({ length: 0.24, wave: GLASS, glide: [5, 3], wobble: [27, 7, 'loose'], flutter: [27, 0.95, 0.2], loud: 0.8 }),
    s: whoosh({ length: 0.26, mouth: [2.6, 3.2, 1.8], loud: 0.5 }), w: whistle({ length: 0.34, wave: undefined, glide: [4, 1, -4], wobble: [13, 0.8] }),
  },
  idle: ['i r r-2 i-2', 's, w', 'r, - i+3'],
  happy: 'i i+4 r+4 w+9',
  curious: 'i - r+4',
  sleepy: 'w-7~ r,',
  attack: "s' i+7' r'",
  skill: "i r i+3 r+3 i+5 r+5' w+12'",
  hurt: "i+9;' r-3",
  grow: "i r+3 i+5 r+7 w+12~'",
}
const cobrrra = grown(aspicle, {
  pitch: 300, wave: 'pulse', throat: 1150, breath: 0.42, pace: 0.85, room: 0.22, loud: 0, bits: 5,
  sounds: {
    i: hoot({ length: 0.22, glide: [-4, 0, 2], breath: 0.4, mouth: [0.6, 1.1, 0.9] }), r: trill({ length: 0.5, wave: WOOD, glide: [12, 14, 9], wobble: [19, 5, 'loose'], flutter: [19, 0.95, 0.15], loud: 0.8 }),
    s: whoosh({ length: 0.6, mouth: [3.5, 5.2, 3], loud: 0.55 }), w: hum({ length: 0.6, glide: [5, 3, -5], wobble: [11, 0.7], mouth: [1.2, 1, 0.6] }),
  },
  idle: ['i r; i-3', 's, w-2;', 'r, i+4'],
  happy: 'i i+4 r+5; w+7;',
  curious: 's, i+4~',
  sleepy: 'w-5 r,',
  attack: "s;' r+5;' i+7'",
  skill: "s, i r; i+4 r+5;' w+9~'",
  hurt: "i+11;' r-2;",
  grow: "i r; i+5 r+5; w+12'",
})

const egretful: Voice = {
  pitch: 520, wave: HOLLOW, throat: 940, under: ['sine', 12, 0.25], bits: 7, pace: 0.88, room: 0.35, dull: 3600, breath: 0.05,
  sounds: {
    h: hoot({ length: 0.26, glide: [-2, 1, -1] }), e: hoot({ length: 0.3, glide: [-1, 2, 1], wave: 'sine', loud: 0.42 }),
    l: hoot({ length: 0.44, glide: [0, 3, 2, -3], mouth: [0.5, 0.8, 0.5] }), f: hoot({ length: 0.5, glide: [0, 4, 4, 0], wave: 'sine', loud: 0.42 }),
    p: knock({ wave: 'sine', glide: [7, 2, 12], length: 0.09, loud: 0.5 }),
  },
  idle: ['h - e', 'h; - l e-2', 'p - l; f;'],
  happy: 'h+2 e+2 l+7; f+7;',
  curious: 'h - e+3 p,',
  sleepy: 'l-5 f-5,',
  attack: "h+5;' l+9;' f+9;",
  skill: "h - e h+3 - e+3 l+7' f+7",
  hurt: "h+9;' e+4;",
  grow: "h e h+4 e+4 l+9~'/f+9",
}

const hibernaut: Voice = {
  pitch: 88, wave: HOLLOW, throat: 340, under: ['sine', 12, 0.7], bits: 7, pace: 0.75, room: 0.45, dull: 880,
  sounds: {
    h: hum({ length: 0.9, glide: [-3, 0, 0, -4], mouth: [0.5, 1, 0.5], wobble: [2.5, 0.4] }), b: bubble({ length: 0.08, glide: [14, 27], step: 0.085, loud: 0.8 }),
    k: clang({ length: 0.5, glide: [19], step: 0.3, wave: { ratio: 2.1, index: 1.2 }, loud: 0.8 }), y: yawn({ length: 1, glide: [-2, 9, -7] }),
  },
  idle: ['h; b b+4 b+2 b+7', 'k - h-2;', 'b b+3 y;'],
  happy: 'h+5; k+5 b+5 b+9 b+12',
  curious: 'k - h+4;',
  sleepy: 'y-3, b,',
  attack: "k' h+9;'",
  skill: "b b+2 b+4 b+7 h+5; k' h+9'",
  hurt: "k+7' h+4; b,",
  grow: "h; h+5; y+7~'/k",
}

const chinchillow: Voice = {
  pitch: 960, wave: 'sine', throat: 1500, under: [FELT, -12, 0.35], breath: 0.35, bits: 7, pace: 0.9, room: 0.15, loud: -1,
  sounds: {
    s: sigh({ length: 0.55, glide: [5, 0, -9], breath: 0.7 }), y: yawn({ length: 0.65, glide: [0, 5, -13], mouth: [0.4, 1.5, 0.5] }),
    c: tick({ wave: 'triangle', glide: [9, 0], length: 0.03, step: 0.11 }), p: puff({ length: 0.12, mouth: [1, 0.4], loud: 0.7 }),
  },
  idle: ['s', 'c c c - y;', 'p p s-3;'],
  happy: 'c c+4 s+5; p y+7;',
  curious: 'c c - s+5;',
  sleepy: 'y-5',
  attack: "p' p' s+7;'",
  skill: "c s; s-2; p y+7~'",
  hurt: "s+9;' p,",
  faint: 'y~,',
  grow: "c c+4 s+4; y+9'",
}
const eiderdowager = grown(chinchillow, {
  pitch: 352, wave: SONG, throat: 920, under: ['sine', -12, 0.5], breath: 0.3, pace: 0.76, room: 0.3, loud: 0,
  sounds: {
    s: sigh({ length: 0.95, glide: [7, 3, -2, -10], breath: 0.8, mouth: [1.2, 0.9, 0.4] }), y: yawn({ length: 1.15, glide: [-3, 4, 7, -14], mouth: [0.3, 1.6, 1.4, 0.3] }),
    c: tick({ wave: 'triangle', glide: [16, 9], length: 0.05, step: 0.2, loud: 0.8 }), p: puff({ length: 0.3, mouth: [1.6, 0.5], swell: [1, 0.4, 0] }),
  },
  idle: ['s', 'c c y;', 'p s-4;'],
  happy: 'c c s+5; y+5;',
  curious: 'c - s+4;',
  sleepy: 'y-4',
  attack: "p' s+9;'",
  skill: "c c s; p' y+7~'",
  hurt: "s+11;' p",
  grow: "c s; s+4; y+9'",
})

const stingalong: Voice = {
  pitch: 392, wave: 'saw', throat: 1400, under: ['sine', 12, 0.4], bits: 5, pace: 0.98, room: 0.1,
  sounds: {
    h: hum({ length: 0.5, glide: [0, 1, 0], wobble: [9, 0.9], mouth: [0.7, 1.1, 0.8] }), t: pluck({ wave: 'saw', glide: [19, 17, 18, 17.5], length: 0.4, step: 0.14 }),
    n: hum({ length: 0.15, glide: [0], wobble: [9, 0.7], mouth: [0.8, 1.2] }), k: tick({ wave: 'square', glide: [24, 12], step: 0.13 }),
  },
  idle: ['h t', 'k k n n+4', 't-5 h-3;'],
  happy: 'n n+4 n+7 t+5 h+9;',
  curious: 'n - t+3',
  sleepy: 'h-5~, t-12,',
  attack: "t+7' t' k'",
  skill: "n n+2 n+4 n+7 t+5' t+12' h+12'",
  hurt: "t+12' h+3;",
  grow: "k k n n+4 n+7 h+12~'/t+12",
}
const scorpylon = grown(stingalong, {
  pitch: 104, wave: 'pulse', throat: 760, under: ['saw', 7, 0.35], pace: 0.8, room: 0.28, bits: 5,
  sounds: {
    h: hum({ length: 0.95, glide: [0, 2, 0, -1], wobble: [5.5, 0.9], mouth: [0.6, 1.3, 0.7] }), t: pluck({ wave: 'saw', glide: [26, 23, 24.5, 24], length: 0.75, step: 0.2, loud: 0.8 }),
    n: hum({ length: 0.3, glide: [0], wobble: [5.5, 0.8], mouth: [0.8, 1.3] }), k: tick({ wave: 'square', glide: [40, 24], step: 0.2, loud: 0.7 }),
  },
  idle: ['h;/t', 'k k n t+4', 't-5 h-4;'],
  happy: 'n n+4 n+7 t+9 h+7;',
  curious: 't - n+5~',
  sleepy: 'h-4 t-12,',
  attack: "t+12' k' h+9;'",
  skill: "n n+4 t+4 n+7 t+7' h+12~'/t+12",
  hurt: "t+14' h+5;",
  grow: "k n n+5 n+7 h+12'/t+12",
})

const monocalf: Voice = {
  pitch: 285, wave: BRASS, throat: 980, under: ['sine', 0, 0.4], bits: 6, pace: 1,
  sounds: {
    r: purr({ length: 0.42, glide: [-2, 3, 0], flutter: [29, 0.85, 0.05], breath: 0.1, mouth: [0.6, 1.3, 0.8] }), k: tick({ wave: { ratio: 1.7, index: 2 }, glide: [36, 33], length: 0.05, step: 0.09 }),
    m: moo({ length: 0.3, glide: [-3, 2, 4, 0], mouth: [0.6, 1.4, 1] }), g: ding({ length: 0.6, glide: [31], step: 0.14, loud: 0.5, wave: { ratio: 2.76, index: 0.7 } }),
  },
  idle: ['r k k g,', 'k k k - m', 'm-3 r;'],
  happy: 'm m+4 r+5; g+5',
  curious: 'k k - m+4 g,',
  sleepy: 'r-5~ k,',
  attack: "k' k' m+7;'",
  skill: "k r k r+3 k r+5 g+5 m+12'",
  hurt: "g+9' m+5;",
  grow: "k m k m+4 k m+7~'/g+7",
}
const telescopard = grown(monocalf, {
  pitch: 126, wave: BRASS, throat: 620, under: [BRASS, 12.05, 0.35], pace: 0.8, room: 0.22,
  sounds: {
    r: purr({ length: 0.95, glide: [-3, 1, 3, -2], flutter: [21, 0.9, 0.05], breath: 0.15, mouth: [0.6, 1.5, 1.2, 0.6] }), k: tick({ wave: { ratio: 1.7, index: 2.4 }, glide: [40, 38], length: 0.07, step: 0.13, loud: 0.8 }),
    m: howl({ length: 0.6, glide: [-3, 7, 6, -2], mouth: [0.5, 1.5, 1.2, 0.6], wobble: undefined }), g: ding({ length: 0.9, glide: [45], step: 0.16, loud: 0.4, wave: { ratio: 2.76, index: 0.6 } }),
  },
  idle: ['r k g,', 'k k k m-2;', 'm-5; r;'],
  happy: 'r+4; k m+5; g+4 g+9',
  curious: 'k k k - r+5;',
  sleepy: 'r-4 g,',
  attack: "k k' m+9;'",
  skill: "k r; k r+4; k k' m+12~'/g",
  hurt: "m+12;' k k",
  grow: "k r; k r+5; m+12~'/g+5",
})

const dragonflute: Voice = {
  pitch: 1120, wave: 'sine', throat: 2300, under: ['triangle', 12, 0.2], breath: 0.42, bits: 7, pace: 1.2, loud: 0.5,
  sounds: {
    a: toot({ length: 0.08, glide: [-1, 0], mouth: [0.8, 1.2], step: 0.085 }), o: whistle({ length: 0.3, wave: undefined, glide: [-1, 0, -3], wobble: [6, 0.4], mouth: [0.8, 1.2, 0.6] }),
    t: trill({ length: 0.26, glide: [0, 0], wobble: [15, 2, 'trill'] }), l: laugh({ length: 0.055, glide: [5, 1], breath: 0.4, step: 0.085 }),
  },
  idle: ['a a+2 a+4 a+7 a+9 o+6 l+4 l+4 l+2', 't - a+5 a+7', 'o+4 l l-2'],
  happy: 'a a+4 a+7 a+9 a+12 l+9 l+9 l+7 l+5',
  curious: 'a a+2 - o+7',
  sleepy: 'o-7~ a-8, a-10,',
  attack: "a+7' a+9' a+12' o+14;'",
  skill: "a a+2 a+4 a+5 a+7 a+9 t+11 o+9 l+7 l+7' o+14'",
  hurt: "o+12;' a+3 a-1",
  grow: "a a+4 a+7 t+9 a+7 a+12 o+16'",
}

const astrolabrador: Voice = {
  pitch: 178, wave: SONG, throat: 820, under: [FELT, -12, 0.6], bits: 6, pace: 0.88, room: 0.55, breath: 0.08,
  sounds: {
    w: bark({ length: 0.24, glide: [-1, 5, -3], mouth: [0.5, 1.4, 0.5], breath: 0.15 }), e: bark({ length: 0.24, glide: [-1, 5, -3], mouth: [0.4, 0.8, 0.4], wave: 'sine', loud: 0.3 }),
    h: howl({ length: 0.8, glide: [-5, 4, 5, 0], mouth: [0.5, 1.1, 1, 0.5], wobble: [4, 0.25] }), s: ding({ length: 0.6, glide: [36], step: 0.12, loud: 0.3, wave: { ratio: 4, index: 0.5 } }),
    p: puff({ length: 0.09, mouth: [1.8, 0.8], step: 0.13, loud: 0.6 }), y: sigh({ wave: 'sine', length: 0.8, glide: [8, -8], breath: 0.25 }),
  },
  idle: ['w - - e', 'p p p w-3 - e-3', 'h-3; s,'],
  happy: 'w+3 w+5 - e+3 e+5 s+5 s+9',
  curious: 'p, w+2 - e+4',
  sleepy: 'h-5 e-7,',
  attack: "w+4' w+7' e+7",
  skill: "w' e w+4' e+4 h+7~'/s+7",
  hurt: "w+11;' e+7",
  faint: 'y',
  grow: "w w+4 h+9~'/s e+9/s+7",
}

const waddlet: Voice = {
  pitch: 610, wave: NASAL, throat: 1550, under: ['saw', 0, 0.3], bits: 5, pace: 1.05,
  sounds: {
    q: honk({ length: 0.17, glide: [0, 2, -3], mouth: [0.9, 1.4, 0.7] }), c: clang({ length: 0.26, glide: [17], step: 0.07, wave: { ratio: 1.83, index: 2.6 }, loud: 0.7 }),
    t: tick({ wave: 'grain', glide: [12, 4], length: 0.035, step: 0.075 }), v: honk({ length: 0.32, glide: [-2, 3, 9, 3], mouth: [0.8, 1.5, 0.8], flutter: [31, 0.4, 0.5] }),
  },
  idle: ['q c c-3 q', 't t t - q+2', 'v - q-2'],
  happy: 'q q+3 q+5 c+4 c v+5',
  curious: 't t - v+2',
  sleepy: 'q-7~ t,',
  attack: "q+5' c' c-4'",
  skill: "q q; q+4 v+7' c' c-3' c-6 t t, q+4",
  hurt: "v+7;' c",
  grow: "q q+4 q+7 c c+3 v+9~'",
}
const mallardroit = grown(waddlet, {
  pitch: 248, wave: NASAL, throat: 1080, under: [BRASS, 0, 0.5], pace: 0.85, room: 0.12,
  sounds: {
    q: honk({ length: 0.34, glide: [-1, 1, 1, -3], swell: [0.6, 1, 1, 0], mouth: [0.8, 1.5, 1.3, 0.7] }), c: clang({ length: 0.42, glide: [22], step: 0.085, wave: { ratio: 1.83, index: 2.8 }, loud: 0.65 }),
    t: tick({ wave: 'grain', glide: [21, 9], length: 0.05, step: 0.1 }), v: honk({ length: 0.5, glide: [-2, 2, 11, 1], mouth: [0.7, 1.4, 1.6, 0.7], flutter: [27, 0.45, 0.5] }),
    h: honk({ length: 0.11, glide: [-2, 0], mouth: [0.7, 1], step: 0.15 }),
  },
  idle: ['q; c c-3 c+2 q;', 'h h - q-2', 'v-2 t t,'],
  happy: 'h h+4 q+7; c+5 c+2 q+7;',
  curious: 'h - v+2;',
  sleepy: 'q-6 t, t,',
  attack: "q+5;' c' c-3' c-7'",
  skill: "h h h+4 q+7;' c' c-4' c-1' t t q+7'",
  hurt: "v+9;' c c-5,",
  grow: "h h+4 h+7 c c+3 q+12~'",
})

const jouley: Voice = {
  pitch: 143, wave: 'pulse', throat: 760, under: ['sine', -12, 0.6], bits: 6, pace: 0.92, dull: 4800,
  sounds: {
    m: hum({ length: 0.44, glide: [0, 0, 0], wobble: undefined, mouth: [0.6, 0.8, 0.7] }), z: zap({ length: 0.08, wave: 'grain', glide: [41, 31, 20], step: 0.12, loud: 0.9 }),
    u: grunt({ length: 0.16, glide: [0, 5], flutter: undefined, breath: 0.15 }), s: crackle({ length: 0.2, mouth: [5, 7], flutter: [85, 1, 0.9], loud: 0.4 }),
  },
  idle: ['m m z', 'u - m-3 z,', 's, u u+4'],
  happy: 'u u+5 m+7; z z',
  curious: 's, - u+4',
  sleepy: 'm-3~, z,',
  attack: "u+7' z' z'",
  skill: "m; m+3; m+5; m+7; s z' m+12;'/z",
  hurt: "z' u+9' u,",
  grow: "m; m+4; m+7; u+12' z'",
}
const wombattery = grown(jouley, {
  pitch: 75, wave: 'square', throat: 470, under: ['saw', 12, 0.4], pace: 0.78, room: 0.1, bits: 5,
  sounds: {
    m: hum({ length: 0.75, glide: [0, 0, 0], wobble: undefined, mouth: [1, 1.4, 1.2], flutter: [6, 0.9] }), z: zap({ length: 0.12, wave: 'grain', glide: [52, 42, 28], step: 0.18, loud: 0.8 }),
    u: grunt({ length: 0.32, glide: [0, 7, 4], flutter: undefined, breath: 0.2, mouth: [0.7, 1.2] }), s: crackle({ length: 0.4, mouth: [7, 10], flutter: [60, 1, 0.9], loud: 0.4 }),
    k: thump({ length: 0.2, glide: [24, 9, 5], step: 0.22 }),
  },
  idle: ['m z', 'k k u;', 's, m-2; z,'],
  happy: 'u u+5 m+7; z',
  curious: 's, - u+5',
  sleepy: 'm-3, z,',
  attack: "k' z' u+9'",
  skill: "k m; m+4; m+7; s z' z' m+12'",
  hurt: "z' u+12' k,",
  grow: "k m; m+5; u+12~' z'",
})

export const ARRIVALS: Family[] = [
  { forms: { crumbino, breadnought }, own: { pitch: -2, wave: 'sine', under: [HOLLOW, 12, 0.3], throat: 0.8, pace: 0.82, breath: 0.12, room: 0.25, sounds: { z: crackle({ length: 0.5, mouth: [6, 8], flutter: [30, 1, 1], loud: 0.35 }) }, after: 'z' } },
  { forms: { chimlet, fumigator }, own: { pitch: -4, wave: SONG, breath: 0.15, dull: 1900, pace: 0.85, room: 0.2, sounds: { x: puff({ length: 0.1, mouth: [1.6, 0.5], step: 0.14 }), z: crackle({ length: 0.16, mouth: [2.4, 3], flutter: [60, 1, 1], loud: 0.4 }) }, before: 'x x', after: 'z' } },
  { forms: { capybarrow }, own: { pitch: 7, wave: HOLLOW, under: ['sine', -12, 0.8], dull: 1500, room: 0.4, pace: 0.8, sounds: { z: hum({ length: 0.7, glide: [17, 17], wave: 'thin', wobble: [29, 0.6], loud: 0.22 }) }, after: 'z' } },
  { forms: { aspicle, cobrrra }, own: { pitch: -5, wave: 'sine', breath: 0.6, dull: 2800, pace: 0.85, wobble: [16, 1.6, 'loose'], room: 0.3 } },
  { forms: { egretful }, own: { sides: 'twice', pitch: -7, wave: SONG, under: ['triangle', 12, 0.5], breath: 0.3, dull: 1800, pace: 0.7, room: 0.5, wobble: [5, 0.6] } },
  { forms: { hibernaut }, own: { pitch: 5, wave: 'sine', under: [ORGAN, 0, 0.3], dull: 620, room: 0.7, pace: 0.9, sounds: { z: bubble({ length: 0.07, glide: [12, 26], step: 0.09, loud: 0.8 }) }, after: 'z z+4 z+2 z+9' } },
  { forms: { chinchillow, eiderdowager }, own: { pitch: -5, wave: HOLLOW, breath: 0.5, dull: 1700, pace: 0.8, room: 0.45, under: undefined, sounds: { z: yawn({ length: 0.6, glide: [-2, 1, -14], loud: 0.7 }) }, after: 'z' } },
  { forms: { stingalong, scorpylon }, own: { pitch: 4, wave: 'sine', under: ['thin', 12, 0.35], wobble: [6.5, 1.3], room: 0.45, pace: 0.8, sounds: { z: pluck({ wave: 'saw', glide: [7, 4, 6, 5], length: 0.5, step: 0.2, loud: 0.9 }) }, before: 'z' } },
  { forms: { monocalf, telescopard }, own: { pitch: 3, wave: ORGAN, under: ['sine', 12, 0.5], dull: 2600, pace: 0.85, room: 0.3, sounds: { z: ding({ length: 0.7, glide: [28], step: 0.2, loud: 0.8, wave: { ratio: 2.76, index: 0.6 } }) }, after: 'z' } },
  { forms: { dragonflute }, own: { pitch: -7, wave: 'triangle', breath: 0.75, dull: 2600, room: 0.25, pace: 0.9, sounds: { z: laugh({ length: 0.07, glide: [12, 8], breath: 0.5 }) }, after: 'z z-2 z-4' } },
  { forms: { astrolabrador }, own: { sides: 'twice', pitch: -3, wave: HOLLOW, dull: 1500, room: 0.7, pace: 0.8 } },
  { forms: { waddlet, mallardroit }, own: { pitch: 3, wave: REED, under: undefined, throat: 0.75, pace: 0.9, breath: 0.12, sounds: { z: clang({ length: 0.3, glide: [10], step: 0.08, wave: { ratio: 2.3, index: 1.6 }, loud: 0.7 }) }, before: 'z z-4 z+3 -' } },
  { forms: { jouley, wombattery }, own: { pitch: 5, wave: 'triangle', under: [FELT, 0, 0.6], dull: 1700, pace: 0.85, room: 0.15, sounds: { z: zap({ length: 0.05, wave: 'grain', glide: [34, 20], step: 0.09, loud: 0.9 }) }, after: 'z z' } },
]
