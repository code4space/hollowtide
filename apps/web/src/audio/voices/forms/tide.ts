import { bark, bubble, chirp, clang, croak, ding, drip, growl, gurgle, honk, howl, hum, knock, laugh, pluck, sigh, squeak, throb, trill, whistle, whoosh, yawn, yip } from '../kinds.ts'
import { grown, type Family, type Voice } from '../voice.ts'
import { ORGAN, REED, SONG } from '../waves.ts'

const brinepup: Voice = {
  pitch: 610, wave: 'pulse', throat: 1300, gap: 0.05,
  sounds: { y: yip(), h: bark({ length: 0.2 }), k: knock({ wave: 'triangle', glide: [16, 9, 8] }), s: squeak() },
  idle: ['k y y+2', 'k k - y+3', 'h - y-2,'],
  happy: 'y y+3 y+5 s+3',
  curious: 'y - k y+4~',
  attack: "h' h+2'",
  skill: "h' - k k k h+4'",
  hurt: "s' y-4",
}
const brinehelm = grown(brinepup, {
  pitch: 405, throat: 1000, under: ['square', -12, 0.35], pace: 0.92,
  sounds: { c: clang({ length: 0.22, glide: [19], step: 0.14 }) },
  idle: ['h y+2', 'c c - h', 'y - y-3 c'],
  happy: 'y h+4 y+7 c',
  attack: "h' c h-2'",
  skill: "c' h+3 h+3 c' h+8~'",
})
const maelshield = grown(brinehelm, {
  pitch: 196, throat: 620, under: ['saw', -12, 0.5], pace: 0.75, bits: 5, room: 0.12,
  sounds: { g: growl({ length: 0.42 }), o: gurgle({ length: 0.7, glide: [-5, 7, -8], wobble: [9, 3, 'loose'] }) },
  idle: ['g h', 'h - g-2~', 'c - g'],
  happy: 'g+3 h+5 h+7',
  attack: "g' c' h-4'",
  skill: "o/g' c' - c",
})
const buccanotter = grown(brinehelm, {
  pitch: 330, wave: 'thin', throat: 900, under: undefined, bits: 5, pace: 1.1,
  sounds: { r: growl({ length: 0.3, flutter: [27, 0.9], glide: [-3, 2, 5] }), a: laugh({ length: 0.11 }), t: ding({ length: 0.5, glide: [28] }) },
  idle: ['r a a', 'a a-2 - r', 'r~ t,'],
  happy: 'r a+2 a+4 a+2 a',
  attack: "t' r' a'",
  skill: "r a+3 - t+3' t+7'",
})

const dewmote: Voice = {
  pitch: 480, wave: 'sine', throat: 900, under: ['triangle', 0, 0.4], pace: 0.9, bits: 7, loud: -1,
  sounds: { w: yawn({ breath: 0.04 }), b: bubble(), d: drip(), n: hum({ length: 0.5, glide: [-4, 0, -4] }) },
  idle: ['n - b+5', 'b b+4 - b+9', 'w,'],
  happy: 'b b+4 b+7 b+12 n+5',
  curious: 'n b+2 b+9',
  sleepy: 'n~ - b, b+3, - n-3~',
  attack: "d' d+4' d+7'",
  skill: "w b b+3 b+5 b+8 b+12",
  hurt: "d+7' d d-7",
}
const medusong = grown(dewmote, {
  pitch: 720, wave: SONG, throat: 1900, under: ['sine', 12, 0.25], pace: 1, bits: 6, loud: 0, room: 0.2,
  sounds: {
    v: whistle({ length: 0.55, wave: undefined, glide: [-1, 0, 0], wobble: [6, 0.8], mouth: [0.5, 1, 0.8] }),
    l: whistle({ length: 0.15, wave: undefined, glide: [0], wobble: undefined, mouth: [0.8, 1] }),
  },
  idle: ['l l+4 v+7', 'v v-5', 'l+7 l+5 l+4 v'],
  happy: 'l l+4 l+7 v+12',
  curious: 'l+4 v+9',
  attack: "v+12;' v+8'",
  skill: "l l+4 l+7 l+12 v+16~'",
  hurt: "l+9' v+2",
})

const strandelope: Voice = {
  pitch: 265, wave: 'triangle', throat: 700, under: ['sine', 7, 0.4], breath: 0.12, bits: 7, room: 0.35, pace: 0.85,
  sounds: {
    r: ding({ length: 0.9, glide: [24], step: 0.22, wave: { ratio: 2.76, index: 0.7 } }),
    c: whistle({ length: 0.7, wave: undefined, glide: [-5, 2, 0, -1], wobble: [4, 0.25], mouth: [0.5, 1, 0.7] }),
  },
  idle: ['r r-5 - c', 'c - r+3', 'r, r+2, r+7'],
  happy: 'r c+4 r+7',
  attack: "r+7' c-3;'",
  skill: "r r+3 r+7 r+10 c+7'",
  hurt: "r+12' c-5",
}

const cupidkodok: Voice = {
  pitch: 385, wave: REED, throat: 1500, under: ['sine', 12, 0.3], bits: 6, room: 0.15, pace: 0.95,
  sounds: {
    c: croak({ length: 0.3, flutter: [24, 0.85] }),
    t: throb({ glide: [-12, -17, -20], loud: 0.55 }),
    p: pluck({ glide: [19], wave: 'triangle', length: 0.5 }),
    o: hum({ length: 0.7, glide: [0, 3, 2], flutter: [24, 0.5], mouth: [0.6, 1.2, 1] }),
  },
  idle: ['t t-2, c c+3', 'c~ t, t-2,', 't t-2, - t c+5'],
  happy: 't c+4 t c+7 p+5',
  curious: 't t-2, c+2~',
  sleepy: 't, - t-2, - c-3~/t,',
  attack: "p+5' p' t",
  skill: "p p+7 t, t, o+4/t p+12 p+16'",
  hurt: "c+7;' t t-2,",
  grow: "c/t c+4 c+7/t o+12~'",
}

const tboy: Voice = {
  pitch: 158, wave: 'square', throat: 560, bits: 5, hold: 3, pace: 0.95,
  sounds: {
    f: honk({ length: 0.42, glide: [-1, 0, 0], swell: [0.2, 1, 1, 0], mouth: [0.7, 1, 1] }),
    b: clang({ length: 0.75, glide: [33], step: 0.24, wave: { ratio: 2.41, index: 1.8 } }),
    s: whoosh({ length: 0.4, mouth: [0.8, 1.6, 0.7] }),
  },
  idle: ['b - f', 'f f-5', 's b b-1,'],
  happy: 'b b+4 f+5',
  curious: 'b, f+3~',
  sleepy: 'f-2~ - s, b-2,',
  attack: "f+7;' b'",
  skill: "b' b' b' f~'",
  hurt: "b+3' - b-1, s",
}
const buoyant = grown(tboy, {
  pitch: 98, throat: 430, under: ['saw', 12, 0.4], pace: 0.85, room: 0.15,
  sounds: {
    b: clang({ length: 1.1, glide: [38], step: 0.17, wave: { ratio: 2.41, index: 1.5 } }),
    f: honk({ length: 0.65, glide: [0, 0, 0], swell: [0.2, 1, 1, 0], mouth: [0.8, 1.1, 0.9] }),
  },
  idle: ['b b+4 b+7,', 'f~', 'f; - f-4 b+7,'],
  happy: 'b+7 b+4 b f+4',
  attack: "f+7;' b/b+4'",
  skill: "b b+4 b+7 b+4 f~/b+12'",
})

const thalassar: Voice = {
  pitch: 56, wave: ORGAN, throat: 340, under: ['sine', -12, 0.5], pace: 0.8, bits: 5, room: 0.35,
  sounds: {
    d: howl({ length: 1, glide: [-3, 7, 4, -5], swell: [0, 1, 0.9, 0], wobble: [3, 0.4] }),
    w: whoosh({ length: 1, mouth: [0.8, 3, 0.9], loud: 0.8 }),
    m: trill({ length: 0.5, glide: [24, 19, 12], wobble: [7, 1], swell: [0, 1, 0] }),
  },
  idle: ['d', 'w/d-4', 'm - d-2;'],
  happy: 'm m+5 d+5',
  sleepy: 'd-4',
  attack: "w'/d+3;'",
  skill: "d;/m w~'/d+7'",
  hurt: "m+7' d-5;",
  grow: "d; d+5; d+7'",
}

export const TIDE: Family[] = [
  {
    forms: { brinepup, brinehelm, maelshield, buccanotter },
    own: { pitch: -6, wave: 'square', grit: 1, pace: 0.88, sounds: { z: squeak({ glide: [14, 20, 17], loud: 0.5 }) }, after: 'z' },
  },
  { forms: { dewmote, medusong }, own: { pitch: -3, dull: 620, wobble: [7, 1.4], under: ['sine', 12, 0.5], pace: 0.8, sounds: { u: bubble({ glide: [6, 19] }) }, after: 'u u+4,' } },
  { forms: { strandelope }, own: { sides: 'ahead', pitch: 3, room: 0.5, chord: [0, 7] } },
  { forms: { cupidkodok }, own: { pitch: -4, dull: 1500, breath: 0.35, pace: 0.85, sounds: { e: sigh({ wave: 'air', mouth: [2, 0.8], length: 0.16, loud: 0.5 }) }, before: 'e' } },
  { forms: { tboy, buoyant }, own: { wave: 'triangle', pitch: 5, dull: 1800, room: 0.4, sounds: { q: chirp({ wave: 'sine', glide: [36, 36], swell: [0, 1, 1, 0], length: 0.2, loud: 0.5 }) }, after: '- q q;' } },
  { forms: { thalassar } },
]
